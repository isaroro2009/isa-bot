// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - TanStack devtools (dev-only, first), tanstackStart, viteReact, tailwindcss, tsConfigPaths,
//     nitro (build-only using cloudflare as a default target), VITE_* env injection, @ path alias,
//     React/TanStack dedupe, error logger plugins, and sandbox detection (port/host/strictPort).
// You can pass additional config via defineConfig({ vite: { ... }, etc... }) if needed.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";
import { VitePWA } from "vite-plugin-pwa";
import { loadEnv } from "vite";
import path from "node:path";

// Variables de entorno del servidor (sin prefijo VITE_) para las rutas /lovable/*.
const serverEnv = loadEnv(process.env.NODE_ENV ?? "development", process.cwd(), "");
Object.assign(process.env, serverEnv);

// Public web builds need the normal TanStack server output. Capacitor native
// exports can opt into a static hash-routed bundle with `VITE_BASE=./ bun run build`.
const BASE = process.env.VITE_BASE ?? "/";
const isCapacitorBuild = BASE === "./";

export default defineConfig({
  vite: {
    base: BASE,
    build: { sourcemap: false },
    // Reject stale optimized modules rather than mixing React generations after
    // dependency changes. The renderer and hooks must share one module instance.
    optimizeDeps: {
      ignoreOutdatedRequests: false,
      // Prepare the lazy editorial surface in the initial optimization batch.
      // Discovering these one route at a time invalidates URLs in open previews.
      include: [
        "@ai-sdk/react",
        "ai",
        "@streamdown/cjk",
        "@streamdown/code",
        "@streamdown/math",
        "@streamdown/mermaid",
        "streamdown",
        "use-stick-to-bottom",
        "motion/react",
        "nanoid",
        "shiki",
      ],
    },
    resolve: {
      alias: [
        {
          find: "entities/lib/decode.js",
          replacement: path.resolve(process.cwd(), "node_modules/entities/lib/decode.js"),
        },
        {
          find: "entities/lib/encode.js",
          replacement: path.resolve(process.cwd(), "node_modules/entities/lib/encode.js"),
        },
        // Only legacy root imports need this shim; modern parse5 subpaths
        // must resolve against their own compatible entities dependency.
        { find: /^entities$/, replacement: path.resolve(process.cwd(), "node_modules/entities") },
      ],
    },

    plugins: [
      // 📱 App instalable + funciona sin internet.
      // El manifest vive en public/manifest.webmanifest y el registro del
      // service worker lo hace src/lib/pwa-register.ts (nunca en preview/dev).
      VitePWA({
        strategies: "generateSW",
        registerType: "autoUpdate",
        injectRegister: null,
        manifest: false,
        filename: "sw.js",
        devOptions: { enabled: false },
        workbox: {
          globPatterns: ["**/*.{js,css,ico,png,svg,webp,woff,woff2}"],
          // El paquete del cerebro local (~6 MB) no se precachea: se descarga
          // solo cuando la persona lo pide y queda en el caché de runtime.
          globIgnores: ["**/lib-*.js", "**/web-llm*.js", "**/isabot-animation-body-*.png"],
          maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,

          navigateFallback: undefined,
          cleanupOutdatedCaches: true,
          clientsClaim: true,
          skipWaiting: true,
          runtimeCaching: [
            {
              // Las navegaciones nunca se sirven primero desde caché.
              urlPattern: ({ request, url }) =>
                request.mode === "navigate" &&
                !url.pathname.startsWith("/api/") &&
                !url.pathname.startsWith("/~oauth") &&
                !url.pathname.startsWith("/_serverFn"),
              handler: "NetworkFirst",
              options: {
                cacheName: "isabot-pages",
                networkTimeoutSeconds: 5,
                expiration: { maxEntries: 30 },
              },
            },
            {
              urlPattern: ({ url, sameOrigin }) =>
                sameOrigin && /\.(?:js|css|woff2?|png|svg|webp|ico)$/.test(url.pathname),
              handler: "CacheFirst",
              options: {
                cacheName: "isabot-assets",
                expiration: { maxEntries: 300, maxAgeSeconds: 60 * 60 * 24 * 30 },
              },
            },
          ],
        },
      }),
    ],
  },
  tanstackStart: {
    server: { entry: "server" },
    ...(isCapacitorBuild
      ? {
          // SPA mode: prerender a static shell so Capacitor can load the app
          // from the local bundle without needing a server runtime.
          spa: { enabled: true },
        }
      : {}),
  },
  nitro: isCapacitorBuild ? false : undefined,
});
