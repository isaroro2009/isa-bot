import { QueryClient } from "@tanstack/react-query";
import { createRouter, createHashHistory } from "@tanstack/react-router";
import { routeTree } from "./routeTree.gen";
import { assertSafeClientKey } from "./lib/supabase-key-guard";

// A stale or restarting dev server can make a lazy page chunk fail to load,
// which blanks the screen. Reload once (guarded) to fetch fresh modules.
function installChunkRecovery() {
  const w = window as Window & { __isaChunkRecovery?: boolean };
  if (w.__isaChunkRecovery) return;
  w.__isaChunkRecovery = true;
  const KEY = "isa_chunk_reload_at";
  const recover = (msg: string) => {
    if (!/Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module|reading 'component'/i.test(msg)) return;
    const last = Number(sessionStorage.getItem(KEY) || 0);
    if (Date.now() - last < 15000) return;
    sessionStorage.setItem(KEY, String(Date.now()));
    // Old offline copies can mix page pieces from two versions: clear them first.
    const clear = async () => {
      try {
        const regs = (await navigator.serviceWorker?.getRegistrations()) ?? [];
        await Promise.allSettled(regs.map((r) => r.unregister()));
        if ("caches" in window) {
          const keys = await caches.keys();
          await Promise.allSettled(keys.map((k) => caches.delete(k)));
        }
      } catch {
        /* ignore */
      }
    };
    void clear().finally(() => window.location.reload());
  };
  window.addEventListener("vite:preloadError", (e) => {
    e.preventDefault();
    recover("Failed to fetch dynamically imported module");
  });
  window.addEventListener("unhandledrejection", (e) => recover(String(e.reason?.message ?? e.reason ?? "")));
  window.addEventListener("error", (e) => recover(String(e.message ?? "")));
}

export const getRouter = () => {
  if (typeof window !== "undefined") {
    assertSafeClientKey(import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY);
    installChunkRecovery();
  }
  const queryClient = new QueryClient();

  // On the server / during prerender we must use memory history (there is no
  // window). In the browser (including Capacitor's file:// WebView) we use
  // hash history so routing works with no web server and no HTML5 pushState.
  const isBrowser = typeof window !== "undefined" && typeof document !== "undefined";
  // Only the packaged app (file://) needs hash history. On the web we use real
  // URLs so shareable pages (/u/:username, /i/:code) can be server-rendered
  // with their own metadata. On the server, TanStack Start supplies the
  // request-based history; memory history is just a safe fallback.
  const isFileProtocol = isBrowser && window.location.protocol === "file:";
  const history = isFileProtocol ? createHashHistory() : undefined;

  const router = createRouter({
    routeTree,
    context: { queryClient },
    ...(history ? { history } : {}),
    scrollRestoration: true,
    defaultPreloadStaleTime: 0,
    defaultOnCatch: (err: unknown) => {
      if (typeof window === "undefined") return;
      const msg = err instanceof Error ? err.message : String(err);
      if (/Failed to fetch dynamically imported module/i.test(msg)) {
        const last = Number(sessionStorage.getItem("isa_chunk_reload_at") || 0);
        if (Date.now() - last > 15000) {
          sessionStorage.setItem("isa_chunk_reload_at", String(Date.now()));
          window.location.reload();
        }
      }
    },
  });

  return router;
};
