import { createStart, createMiddleware } from "@tanstack/react-start";
import { isRedirect, isNotFound } from "@tanstack/react-router";

import { renderErrorPage } from "./lib/error-page";
import { attachSupabaseAuth } from "@/integrations/supabase/auth-attacher";

const errorMiddleware = createMiddleware().server(async ({ next, request }) => {
  const url = new URL(request.url);
  if (url.pathname.startsWith("/lovable/")) return next();
  try {
    const result = await next();
    result.response.headers.set('X-Content-Type-Options', 'nosniff');
    result.response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
    result.response.headers.set('Permissions-Policy', 'geolocation=(), payment=()');
    if (url.pathname.includes('_serverFn') || url.pathname.startsWith('/api/')) result.response.headers.set('Cache-Control', 'no-store');
    return result;
  } catch (error) {
    if (isRedirect(error) || isNotFound(error)) throw error;
    if (error != null && typeof error === "object" && ("statusCode" in error || "status" in error)) {
      throw error;
    }
    const accept = request.headers.get("accept") ?? "";
    const isApiOrRpc =
      url.pathname.startsWith("/api/") || url.pathname.includes("_serverFn") || url.pathname.includes("_server") ||
      accept.includes("application/json");
    if (isApiOrRpc) throw error;
    console.error(error);
    return new Response(renderErrorPage(), {
      status: 500,
      headers: { "content-type": "text/html; charset=utf-8" },
    });
  }
});

export const startInstance = createStart(() => ({
  functionMiddleware: [attachSupabaseAuth],
  requestMiddleware: [errorMiddleware],
}));
