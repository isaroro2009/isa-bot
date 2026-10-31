import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { findInappropriate, KID_SAFE_MESSAGE } from "@/lib/content-filter";

/** Generates or edits a single-file HTML mini-app. Runs only in a sandboxed iframe on the client. */
export const buildApp = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ prompt: z.string().trim().min(2).max(2000), code: z.string().max(120000) }).parse(d))
  .handler(async ({ data }) => {
    const { askJson } = await import("@/lib/ai/stream-json.server");
    const out = await askJson<{ code: string; summary: string }>([
      { role: "system", content: "Eres IsaBot Constructor, como Lovable. Creas mini-apps web completas en UN solo archivo HTML (HTML + CSS + JavaScript en línea; puedes usar CDNs como https://cdn.tailwindcss.com o three.js). Diseño moderno, responsive, en español, apto para todo público. No uses formularios que envíen datos a servidores externos, ni pidas contraseñas o datos personales. Si recibes código existente, aplícale el cambio pedido y devuelve el archivo completo. 'summary' explica en 1-2 frases qué hiciste." },
      { role: "user", content: `${data.code ? `Código actual:\n${data.code}\n\n` : ""}Petición: ${data.prompt}` },
    ], { name: "app_build", schema: { type: "object", properties: { code: { type: "string" }, summary: { type: "string" } }, required: ["code", "summary"], additionalProperties: false } });
    return out;
  });

/** Publishes an owned app after the kid-safe filter; written server-side because RLS keeps owners at draft. */
export const publishApp = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().uuid(), title: z.string().trim().min(1).max(80), description: z.string().max(300), category: z.enum(["Juegos", "Productividad", "Herramientas", "Diseño", "Educación"]), code: z.string().min(20).max(120000) }).parse(d))
  .handler(async ({ data, context }) => {
    if (findInappropriate(`${data.title}\n${data.description}\n${data.code}`)) throw new Error(KID_SAFE_MESSAGE);
    const { data: own } = await context.supabase.from("isa_apps").select("id, published_at").eq("id", data.id).maybeSingle();
    if (!own) throw new Error("No encontré esa app.");
    const { data: prof } = await context.supabase.from("profiles").select("display_name").eq("id", context.userId).maybeSingle();
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("isa_apps").update({ title: data.title, description: data.description, category: data.category, code: data.code, status: "public", author_name: prof?.display_name ?? "Creador", published_at: own.published_at ?? new Date().toISOString() }).eq("id", data.id).eq("user_id", context.userId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });
