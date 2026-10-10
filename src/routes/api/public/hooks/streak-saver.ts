import { createFileRoute } from "@tanstack/react-router";

const APP_URL = "https://isa-bot.lovable.app";

function authorized(request: Request): boolean {
  const key = process.env.CRON_SECRET;
  const provided = request.headers.get("x-cron-key") ?? "";
  if (!key || key.length < 16 || !provided) return false;
  const a = new TextEncoder().encode(key);
  const b = new TextEncoder().encode(provided);
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

const SUBJECTS = [
  "🔥 ¡Tu racha está en peligro! IsaBot te espera",
  "☕💔 IsaBot te está esperando con un café virtual",
  "🥺 ¿Me olvidaste? Salva tu racha en 1 minuto",
];

export const Route = createFileRoute("/api/public/hooks/streak-saver")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        if (!authorized(request)) return new Response("Unauthorized", { status: 401 });
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { sendEmail, emailLayout } = await import("@/lib/mailer.server");
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const admin = supabaseAdmin as any;

        const now = Date.now();
        const from = new Date(now - 72 * 3600000).toISOString(); // no rescatamos a quien lleva +3 días (lo cubre el recordatorio de inactividad)
        const to = new Date(now - 20 * 3600000).toISOString();
        const cooldown = new Date(now - 20 * 3600000).toISOString();

        const { data: people, error } = await admin
          .from("profiles")
          .select("id, email, display_name, unsubscribe_token, last_seen_at, last_streak_email_at")
          .eq("email_reminders_enabled", true)
          .not("email", "is", null)
          .gte("last_seen_at", from)
          .lt("last_seen_at", to)
          .limit(500);
        if (error) return Response.json({ ok: false, error: error.message }, { status: 500 });

        let sent = 0;
        for (const p of people ?? []) {
          if (p.last_streak_email_at && p.last_streak_email_at > cooldown) continue;
          const name = esc(p.display_name || "estrellita");
          const hours = Math.floor((now - new Date(p.last_seen_at).getTime()) / 3600000);
          const res = await sendEmail({
            kind: "streak_saver",
            to: p.email,
            subject: SUBJECTS[Math.floor(Math.random() * SUBJECTS.length)],
            html: emailLayout({
              title: `${name}, ¡tu racha te necesita! 🔥`,
              body: `<p>Hace <b>${hours} horas</b> que no pasas por IsaBot y me puse un poquito triste 🥺.</p><p>Si hoy no entras podrías perder:</p><ul style="padding-left:18px;"><li>🔥 Tu racha de días seguidos</li><li>🪙 Tus IBC del día</li><li>📖 El avance de tu libro en la Biblioteca</li></ul><p>Solo necesitas <b>1 minuto</b>. ¡Yo te guardo el lugar! 💕</p>`,
              ctaLabel: "Salvar mi racha ahora (1 min)",
              ctaUrl: APP_URL,
              unsubscribeUrl: `${APP_URL}/api/public/unsubscribe?token=${p.unsubscribe_token}`,
            }),
          });
          if (res.sent) {
            sent += 1;
            await admin.from("profiles").update({ last_streak_email_at: new Date().toISOString() }).eq("id", p.id);
          }
        }
        return Response.json({ ok: true, candidates: people?.length ?? 0, emailsSent: sent });
      },
    },
  },
});
