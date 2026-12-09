import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Toaster } from "@/components/ui/sonner";
import { FloatingIsaBot } from "@/components/FloatingIsaBot";
import { ThemeToggle } from "@/components/ThemeToggle";
import { LanguageToggle } from "@/components/LanguageToggle";
import { AutoTranslate } from "@/components/AutoTranslate";

import appCss from "../styles.css?url";
import "../mobile.css";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { registerIsabotSw } from "../lib/pwa-register";
import { DEV_MODULE_RECOVERY_SCRIPT } from "../lib/dev-module-recovery";


function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Page not found</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: { error: unknown; reset: () => void }) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          This page didn't load
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Something went wrong on our end. You can try refreshing or head back home.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Try again
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      {
        name: "viewport",
        content:
          "width=device-width, initial-scale=1, maximum-scale=5, viewport-fit=cover",
      },
      { name: "theme-color", content: "#FAF7F2" },
      { name: "mobile-web-app-capable", content: "yes" },
      { name: "apple-mobile-web-app-capable", content: "yes" },
      { name: "apple-mobile-web-app-title", content: "IsaHaven" },
      { name: "apple-mobile-web-app-status-bar-style", content: "default" },

      { title: "IsaHaven · un lugar para estudiar, crear y organizarte" },
      { name: "description", content: "Herramientas para estudiar, escribir y organizar tu día, con IsaBot como acompañante. Hecho por Isabella Rodríguez Roque en IsaroroStudio." },
      { name: "author", content: "Isabella Rodríguez Roque" },
      { property: "og:title", content: "IsaHaven · un lugar para estudiar, crear y organizarte" },
      { property: "og:description", content: "Herramientas para estudiar, escribir y organizar tu día, con IsaBot como acompañante. Hecho por Isabella Rodríguez Roque en IsaroroStudio." },
      { property: "og:type", content: "website" },
      { property: "og:site_name", content: "IsaHaven" },
      { property: "og:locale", content: "es_CO" },
      { property: "og:image", content: "https://isarorostudio.com/og-image.jpg" },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      { property: "og:image:alt", content: "IsaHaven: un lugar tranquilo para estudiar, crear y organizar tu día, con IsaBot" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:image", content: "https://isarorostudio.com/og-image.jpg" },
      { name: "twitter:title", content: "IsaHaven · un lugar para estudiar, crear y organizarte" },
      { name: "twitter:description", content: "Herramientas para estudiar, escribir y organizar tu día, con IsaBot como acompañante. Hecho por Isabella Rodríguez Roque en IsaroroStudio." },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "manifest", href: "/manifest.webmanifest" },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      { rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,400..700;1,9..40,400&family=Fraunces:ital,opsz,wght@0,9..144,300..600;1,9..144,400&family=Manrope:wght@400;500;600;700;800&display=swap" },
      { rel: "icon", type: "image/png", href: "/favicon.png" },
      { rel: "apple-touch-icon", href: "/icons/isabot-icon-512.png" },
    ],

  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        {import.meta.env.DEV && <script dangerouslySetInnerHTML={{ __html: DEV_MODULE_RECOVERY_SCRIPT }} />}
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const router = useRouter();

  // 📱 App instalable / offline (nunca se registra en preview ni en desarrollo)
  useEffect(() => {
    registerIsabotSw();
  }, []);

  useEffect(() => {

    const { data: sub } = supabase.auth.onAuthStateChange((event) => {
      if (event !== "SIGNED_IN" && event !== "SIGNED_OUT" && event !== "USER_UPDATED") return;
      router.invalidate();
      if (event !== "SIGNED_OUT") queryClient.invalidateQueries();
    });
    return () => sub.subscription.unsubscribe();
  }, [router, queryClient]);

  return (
    <QueryClientProvider client={queryClient}>
      {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
      <Outlet />
      <ThemeToggle />
      <div className="haven-lang-float" translate="no">
        <LanguageToggle compact />
      </div>
      <AutoTranslate />
      <FloatingIsaBot />
      <Toaster position="top-center" richColors closeButton />
    </QueryClientProvider>
  );
}
