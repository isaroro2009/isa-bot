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

export const Route = createFileRoute("/api/public/hooks/daily-morning-pulse")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        if (!authorized(request)) return new Response("Unauthorized", { status: 401 });
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { sendEmail, emailLayout } = await import("@/lib/mailer.server");
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const admin = supabaseAdmin as any;

        try {
          const { refreshTechNews } = await import("@/lib/techNews.server");
          await refreshTechNews();
        } catch (e) {
          console.error("[morning-pulse] refresh news", e);
        }
        const { data: news } = await admin
          .from("tech_news")
          .select("title, url, source")
          .order("published_at", { ascending: false })
          .limit(3);

        const newsHtml = (news ?? []).length
          ? `<ul style="padding-left:18px;margin:10px 0;">${(news ?? [])
              .map(
                (n: { title: string; url: string; source: string }) =>
                  `<li style="margin-bottom:8px;"><a href="${esc(n.url)}" style="color:#6b3fa0;font-weight:600;text-decoration:none;">${esc(n.title)}</a> <span style="color:#a08bb0;font-size:12px;">· ${esc(n.source)}</span></li>`,
              )
              .join("")}</ul>`
          : "<p>Hoy el mundo tech está tranquilo... ¡perfecto para crear algo tuyo! ✨</p>";

        const startOfDay = new Date();
        startOfDay.setUTCHours(0, 0, 0, 0);

        const { data: people, error } = await admin
          .from("profiles")
          .select("id, email, display_name, unsubscribe_token, last_morning_email_at")
          .eq("email_reminders_enabled", true)
          .eq("morning_emails_enabled", true)
          .not("email", "is", null)
          .limit(500);
        if (error) return Response.json({ ok: false, error: error.message }, { status: 500 });

        let sent = 0;
        for (const p of people ?? []) {
          if (p.last_morning_email_at && p.last_morning_email_at > startOfDay.toISOString()) continue;
          const name = esc(p.display_name || "estrellita");
          const res = await sendEmail({
            kind: "morning_pulse",
            to: p.email,
            subject: `☕ Buenos días, ${p.display_name || "estrellita"}: tu Tech & Café con IsaBot`,
            html: emailLayout({
              title: `¡Buenos días, ${name}! ☀️`,
              body: `<p>Aquí IsaBot con su cafecito ☕. Mientras dormías, pasaron cosas interesantes en el mundo de la tecnología:</p>${newsHtml}<p>Tus <b>IBC del día</b> te están esperando y tu racha también 🔥. ¡Entra un minutito y empecemos el día juntos!</p>`,
              ctaLabel: "Entrar a IsaBot y reclamar mis IBC",
              ctaUrl: APP_URL,
              unsubscribeUrl: `${APP_URL}/api/public/unsubscribe?token=${p.unsubscribe_token}`,
            }),
          });
          if (res.sent) {
            sent += 1;
            await admin.from("profiles").update({ last_morning_email_at: new Date().toISOString() }).eq("id", p.id);
          }
        }
        return Response.json({ ok: true, candidates: people?.length ?? 0, emailsSent: sent });
      },
    },
  },
});
