import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const APP_URL = "https://isa-bot.lovable.app";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function assertAdmin(supabase: any, userId: string) {
  const { data, error } = await supabase.rpc("has_role", { _user_id: userId, _role: "admin" });
  if (error || !data) throw new Error("Solo la creadora puede entrar a la Oficina de Isa");
}

type ChatMsg = { role: "system" | "user" | "assistant"; content: string };

const LOCAL_CORE = "https://grooving-jitters-divorcee.ngrok-free.dev/api/isabot";

/** LLM propio de Isa (Raspberry Pi). Devuelve null si no responde a tiempo. */
async function localAi(messages: ChatMsg[]): Promise<string | null> {
  const mensaje = messages
    .map((m) => (m.role === "system" ? `[INSTRUCCIONES]\n${m.content}` : `${m.role === "user" ? "Isa" : "IsaBot"}: ${m.content}`))
    .join("\n\n");
  try {
    const res = await fetch(LOCAL_CORE, {
      method: "POST",
      headers: { "Content-Type": "application/json", "ngrok-skip-browser-warning": "true" },
      body: JSON.stringify({ mensaje, contexto: "oficina_secretaria" }),
      signal: AbortSignal.timeout(90_000),
    });
    if (!res.ok) return null;
    const j = await res.json().catch(() => null);
    const t = String(j?.respuesta || j?.response || j?.mensaje || j?.text || "").trim();
    return t || null;
  } catch (e) {
    console.error("[office] local core", e);
    return null;
  }
}

/** Secretaria: primero el LLM local de Isa; respaldo Gemini 2.5 Flash. Nunca lanza. */
async function freeAi(messages: ChatMsg[]): Promise<string> {
  const local = await localAi(messages);
  if (local) return local;
  const res = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${process.env.LOVABLE_API_KEY}` },
    body: JSON.stringify({ model: "google/gemini-2.5-flash", messages }),
  }).catch(() => null);
  if (!res) return "Ups Isa, tuve un parpadeo de red. ¿Me repites la consulta? 💜";
  if (!res.ok) {
    console.error("[office] ai", res.status, await res.text().catch(() => ""));
    if (res.status === 429) return "Estoy recibiendo muchas solicitudes, Isa. Inténtalo en un minuto 💜";
    if (res.status === 402) return "Nos quedamos sin créditos de IA por ahora. Recárgalos en Ajustes → Planes y créditos 💜";
    return "Ups Isa, tuve un parpadeo. ¿Me repites la consulta? 💜";
  }
  const j = await res.json().catch(() => null);
  const t = String(j?.choices?.[0]?.message?.content ?? "").trim();
  return t || "Ups Isa, no me salió la respuesta. ¿Me la repites? 💜";
}

export type OfficeReport = {
  totalUsers: number;
  activeUsers: number;
  legacyPending: number;
  subscribed: number;
  morningToday: number;
  atRisk: number;
  newThisWeek: number;
  sentToday: number;
  failedToday: number;
  recent: { recipient: string; subject: string; status: string; kind: string; created_at: string }[];
};

export const getOfficeReport = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<OfficeReport> => {
    await assertAdmin(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const a = supabaseAdmin as any;
    const day = new Date();
    day.setUTCHours(0, 0, 0, 0);
    const today = day.toISOString();
    const now = Date.now();
    const h20 = new Date(now - 20 * 3600e3).toISOString();
    const h72 = new Date(now - 72 * 3600e3).toISOString();
    const week = new Date(now - 7 * 86400e3).toISOString();
    const c = (q: { count: number | null }) => q.count ?? 0;
    const [tot, sub, morn, risk, nw, ok, bad, recent] = await Promise.all([
      a.from("profiles").select("id", { count: "exact", head: true }),
      a.from("profiles").select("id", { count: "exact", head: true }).eq("email_reminders_enabled", true),
      a.from("profiles").select("id", { count: "exact", head: true }).gt("last_morning_email_at", today),
      a.from("profiles").select("id", { count: "exact", head: true }).lt("last_seen_at", h20).gt("last_seen_at", h72),
      a.from("profiles").select("id", { count: "exact", head: true }).gt("created_at", week),
      a.from("email_log").select("id", { count: "exact", head: true }).gt("created_at", today).eq("status", "sent"),
      a.from("email_log").select("id", { count: "exact", head: true }).gt("created_at", today).neq("status", "sent"),
      a.from("email_log").select("recipient, subject, status, kind, created_at").order("created_at", { ascending: false }).limit(15),
    ]);
    const leg = await a.from("legacy_members").select("id", { count: "exact", head: true }).is("claimed_by", null);
    return {
      totalUsers: c(tot) + c(leg), activeUsers: c(tot), legacyPending: c(leg), subscribed: c(sub), morningToday: c(morn), atRisk: c(risk),
      newThisWeek: c(nw), sentToday: c(ok), failedToday: c(bad), recent: recent.data ?? [],
    };
  });

export const dispatchMorningNow = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context.supabase, context.userId);
    const { runMorningPulse } = await import("@/lib/morningPulse.server");
    return runMorningPulse();
  });

export const draftBroadcast = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { idea: string }) => ({ idea: String(d.idea ?? "").slice(0, 2000) }))
  .handler(async ({ data, context }) => {
    await assertAdmin(context.supabase, context.userId);
    const out = await freeAi([
      {
        role: "system",
        content:
          'Eres IsaBot, la secretaria cálida y galáctica de Isa (IsaRoRo Studio). Redacta un correo corto para la comunidad en español, cercano y con 1-3 emojis. Responde SOLO JSON: {"subject":"...","body":"párrafos separados por línea en blanco"}. Nada de HTML.',
      },
      { role: "user", content: data.idea },
    ]);
    const m = out.match(/\{[\s\S]*\}/);
    try {
      const j = JSON.parse(m ? m[0] : out);
      return { subject: String(j.subject ?? ""), body: String(j.body ?? "") };
    } catch {
      return { subject: "Un mensaje de IsaBot ✨", body: out };
    }
  });

export type Segment = "all" | "inactive3" | "new7";

export const sendBroadcast = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { subject: string; body: string; segment: Segment }) => ({
    subject: String(d.subject ?? "").slice(0, 200),
    body: String(d.body ?? "").slice(0, 8000),
    segment: (["all", "inactive3", "new7"].includes(d.segment) ? d.segment : "all") as Segment,
  }))
  .handler(async ({ data, context }) => {
    await assertAdmin(context.supabase, context.userId);
    if (!data.subject.trim() || !data.body.trim()) throw new Error("Falta asunto o mensaje");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { sendEmail, emailLayout } = await import("@/lib/mailer.server");
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const a = supabaseAdmin as any;
    let q = a
      .from("profiles")
      .select("id, email, display_name, unsubscribe_token")
      .eq("email_reminders_enabled", true)
      .not("email", "is", null)
      .limit(500);
    if (data.segment === "inactive3") q = q.lt("last_seen_at", new Date(Date.now() - 3 * 86400e3).toISOString());
    if (data.segment === "new7") q = q.gt("created_at", new Date(Date.now() - 7 * 86400e3).toISOString());
    const { data: people, error } = await q;
    if (error) throw new Error(error.message);
    const esc = (s: string) =>
      s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
    const bodyHtml = data.body
      .split(/\n\s*\n/)
      .map((p) => `<p>${esc(p).replace(/\n/g, "<br/>")}</p>`)
      .join("");
    let sent = 0;
    for (const p of people ?? []) {
      const r = await sendEmail({
        kind: "broadcast",
        to: p.email,
        subject: data.subject,
        html: emailLayout({
          title: `Hola, ${esc(p.display_name || "estrellita")} ✨`,
          body: bodyHtml,
          ctaLabel: "Entrar a IsaBot",
          ctaUrl: APP_URL,
          unsubscribeUrl: `${APP_URL}/api/public/unsubscribe?token=${p.unsubscribe_token}`,
        }),
      });
      if (r.sent) sent++;
    }
    return { candidates: people?.length ?? 0, emailsSent: sent };
  });

const OFFICE_PROMPT = `Eres IsaBot, la secretaria ejecutiva cálida y eficiente de Isa (creadora de IsaRoRo Studio e IsaBot), dentro de su Oficina privada. Hablas en español, claro y cercano, con 1-2 emojis. Usa SOLO los datos reales que te paso para reportar métricas y correos enviados; si no tienes un dato, dilo. Cuando Isa te pida enviar un correo, redáctalo y dile que lo pegue en "Dictar correo" o que pulse el botón para enviarlo (tú no lo envías sola). Sé breve y termina con una sugerencia útil.`;

export const askOfficeBot = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { messages: { role: "user" | "assistant"; content: string }[] }) => ({
    messages: (d.messages ?? []).slice(-16).map((m) => ({
      role: m.role === "assistant" ? ("assistant" as const) : ("user" as const),
      content: String(m.content ?? "").slice(0, 4000),
    })),
  }))
  .handler(async ({ data, context }) => {
    await assertAdmin(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const a = supabaseAdmin as any;
    const day = new Date(); day.setUTCHours(0, 0, 0, 0);
    const now = Date.now();
    const cnt = (q: { count: number | null }) => q.count ?? 0;
    const [tot, sub, risk, inact, nw, ok, bad, log] = await Promise.all([
      a.from("profiles").select("id", { count: "exact", head: true }),
      a.from("profiles").select("id", { count: "exact", head: true }).eq("email_reminders_enabled", true),
      a.from("profiles").select("id", { count: "exact", head: true }).lt("last_seen_at", new Date(now - 20 * 3600e3).toISOString()).gt("last_seen_at", new Date(now - 72 * 3600e3).toISOString()),
      a.from("profiles").select("id", { count: "exact", head: true }).lt("last_seen_at", new Date(now - 3 * 86400e3).toISOString()),
      a.from("profiles").select("id", { count: "exact", head: true }).gt("created_at", new Date(now - 7 * 86400e3).toISOString()),
      a.from("email_log").select("id", { count: "exact", head: true }).gt("created_at", day.toISOString()).eq("status", "sent"),
      a.from("email_log").select("id", { count: "exact", head: true }).gt("created_at", day.toISOString()).neq("status", "sent"),
      a.from("email_log").select("recipient, subject, status, kind, created_at").order("created_at", { ascending: false }).limit(30),
    ]);
    const leg = await a.from("legacy_members").select("id", { count: "exact", head: true }).is("claimed_by", null);
    const lines = (log.data ?? []).map((r: { recipient: string; subject: string; status: string; kind: string; created_at: string }) =>
      `- ${new Date(r.created_at).toLocaleString("es-CO", { timeZone: "America/Bogota" })} | ${r.kind} | ${r.status} | ${r.recipient} | ${r.subject}`).join("\n");
    const facts = `DATOS REALES (hora Colombia ${new Date().toLocaleString("es-CO", { timeZone: "America/Bogota" })}):
Usuarios totales: ${cnt(tot) + cnt(leg)} (${cnt(tot)} activos en la plataforma + ${cnt(leg)} miembros históricos que aún no reclaman su llave) · Suscritos a correos: ${cnt(sub)} · Racha en riesgo (20-72h sin entrar): ${cnt(risk)} · Sin entrar 3+ días: ${cnt(inact)} · Nuevos esta semana: ${cnt(nw)}
Correos hoy: ${cnt(ok)} enviados, ${cnt(bad)} fallidos.
Últimos 30 correos:\n${lines || "(ninguno)"}`;
    const reply = await freeAi([{ role: "system", content: `${OFFICE_PROMPT}\n\n${facts}` }, ...data.messages]);
    return { reply: reply.replace(/<think>[\s\S]*?<\/think>/g, "").trim() || "Perdón, no me salió la respuesta. ¿Me lo repites? 💜" };
  });
