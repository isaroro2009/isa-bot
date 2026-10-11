import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import {
  getOfficeReport,
  dispatchMorningNow,
  draftBroadcast,
  sendBroadcast,
  askOfficeBot,
  type OfficeReport,
  type Segment,
} from "@/lib/office.functions";
import "@/office.css";

export const Route = createFileRoute("/_authenticated/oficina")({
  head: () => ({
    meta: [
      { title: "Oficina de Isa — IsaBot" },
      { name: "description", content: "Centro privado de la creadora: reportes, correos a la comunidad e IsaBot copiloto." },
      { property: "og:title", content: "Oficina de Isa — IsaBot" },
      { property: "og:description", content: "La sala VIP de la creadora de IsaBot." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Office,
});

const SEGMENTS: { id: Segment; label: string }[] = [
  { id: "all", label: "A toda la comunidad" },
  { id: "inactive3", label: "Sin entrar hace 3+ días" },
  { id: "new7", label: "Nuevos de esta semana" },
];

function Office() {
  const fReport = useServerFn(getOfficeReport);
  const fMorning = useServerFn(dispatchMorningNow);
  const fDraft = useServerFn(draftBroadcast);
  const fSend = useServerFn(sendBroadcast);
  const fBot = useServerFn(askOfficeBot);

  const [report, setReport] = useState<OfficeReport | null>(null);
  const [denied, setDenied] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [idea, setIdea] = useState("");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [segment, setSegment] = useState<Segment>("all");
  const [chat, setChat] = useState<{ role: "user" | "assistant"; content: string }[]>([]);
  const [ask, setAsk] = useState("");
  const endRef = useRef<HTMLDivElement>(null);

  const load = () =>
    fReport()
      .then(setReport)
      .catch((e: Error) => setDenied(e.message));
  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => endRef.current?.scrollIntoView({ behavior: "smooth" }), [chat]);

  const run = async (key: string, fn: () => Promise<void>) => {
    setBusy(key);
    try {
      await fn();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(null);
    }
  };

  if (denied)
    return (
      <div className="ofi ofi-center">
        <h1>🔒 Oficina privada</h1>
        <p>{denied}</p>
        <Link to="/" className="ofi-btn">Volver a IsaHaven</Link>
      </div>
    );

  return (
    <div className="ofi">
      <header className="ofi-head">
        <div>
          <span className="ofi-kicker">SALA VIP · SOLO LA CREADORA</span>
          <h1>Oficina de Isa 👑</h1>
          <p>IsaBot, tu secretaria: pregúntale qué correos envió, cómo va la comunidad o pídele redactar.</p>
        </div>
        <div className="ofi-row">
          <Link to="/admin" className="ofi-btn ghost">Panel admin</Link>
          <Link to="/" className="ofi-btn ghost">IsaHaven</Link>
        </div>
      </header>

      <section className="ofi-card">
        <h2>💜 El informe de IsaBot</h2>
        {!report ? (
          <p className="ofi-muted">Revisando la agenda…</p>
        ) : (
          <>
            <p className="ofi-say">
              «Isa, hoy tenemos {report.totalUsers} personas en IsaHaven ({report.activeUsers} activas + {report.legacyPending} históricas) y {report.subscribed} aceptan correos.
              Ya les llegó el saludo matutino a {report.morningToday}. Envié {report.sentToday} correos hoy
              {report.failedToday ? ` y ${report.failedToday} fallaron` : " sin fallas"}. Ojo: {report.atRisk} están
              a punto de perder su racha, y llegaron {report.newThisWeek} nuevos esta semana.»
            </p>
            <div className="ofi-stats">
              <Stat n={report.totalUsers} l="Usuarios" />
              <Stat n={report.morningToday} l="Saludo hoy" />
              <Stat n={report.sentToday} l="Correos hoy" />
              <Stat n={report.atRisk} l="Racha en riesgo" />
            </div>
          </>
        )}
        <button
          className="ofi-btn"
          disabled={busy === "m"}
          onClick={() =>
            run("m", async () => {
              const r = await fMorning();
              toast.success(`☀️ Saludo enviado a ${r.emailsSent} personas`);
              load();
            })
          }
        >
          {busy === "m" ? "Enviando cafecitos…" : "☀️ Enviar saludo matutino de hoy"}
        </button>
        <p className="ofi-muted small">Quien ya lo recibió hoy no lo recibe dos veces.</p>
      </section>

      <section className="ofi-card">
        <h2>✉️ Dictarle un correo a IsaBot</h2>
        <textarea
          className="ofi-input"
          rows={3}
          placeholder="Ej: avísales que hay un capítulo nuevo en la biblioteca y que hoy regalo 50 IBC"
          value={idea}
          onChange={(e) => setIdea(e.target.value)}
        />
        <button
          className="ofi-btn ghost"
          disabled={!idea.trim() || busy === "d"}
          onClick={() =>
            run("d", async () => {
              const r = await fDraft({ data: { idea } });
              setSubject(r.subject);
              setBody(r.body);
            })
          }
        >
          {busy === "d" ? "Redactando…" : "✍️ Que IsaBot lo redacte"}
        </button>
        {(subject || body) && (
          <div className="ofi-preview">
            <label>Asunto</label>
            <input className="ofi-input" value={subject} onChange={(e) => setSubject(e.target.value)} />
            <label>Mensaje</label>
            <textarea className="ofi-input" rows={7} value={body} onChange={(e) => setBody(e.target.value)} />
            <label>¿A quién?</label>
            <div className="ofi-row wrap">
              {SEGMENTS.map((s) => (
                <button
                  key={s.id}
                  className={`ofi-chip ${segment === s.id ? "on" : ""}`}
                  onClick={() => setSegment(s.id)}
                >
                  {s.label}
                </button>
              ))}
            </div>
            <button
              className="ofi-btn"
              disabled={busy === "s"}
              onClick={() => {
                if (!confirm("¿Enviar este correo ahora?")) return;
                run("s", async () => {
                  const r = await fSend({ data: { subject, body, segment } });
                  toast.success(`Enviado a ${r.emailsSent} de ${r.candidates} personas`);
                  setSubject("");
                  setBody("");
                  setIdea("");
                  load();
                });
              }}
            >
              {busy === "s" ? "Despachando…" : "🚀 Aprobar y enviar"}
            </button>
          </div>
        )}
      </section>

      <section className="ofi-card grok">
        <h2>💜 IsaBot Copiloto <span className="ofi-muted small">tu secretaria</span></h2>
        <div className="ofi-chat">
          {chat.length === 0 && (
            <p className="ofi-muted">«Hola Isa 💜 Pregúntame: ¿qué correos enviaste hoy?, ¿cuántos están en riesgo?, o pídeme redactar un correo.»</p>
          )}
          {chat.map((m, i) => (
            <div key={i} className={`ofi-msg ${m.role}`}>
              {m.content}
            </div>
          ))}
          {busy === "g" && <div className="ofi-msg assistant">Revisando tus datos…</div>}
          <div ref={endRef} />
        </div>
        <form
          className="ofi-row"
          onSubmit={(e) => {
            e.preventDefault();
            if (!ask.trim() || busy) return;
            const next = [...chat, { role: "user" as const, content: ask.trim() }];
            setChat(next);
            setAsk("");
            run("g", async () => {
              const r = await fBot({ data: { messages: next } });
              setChat((c) => [...c, { role: "assistant", content: r.reply }]);
            });
          }}
        >
          <input
            className="ofi-input"
            placeholder="Ej: Ej: ¿Qué correos enviaste hoy?"
            value={ask}
            onChange={(e) => setAsk(e.target.value)}
          />
          <button className="ofi-btn" disabled={!ask.trim() || !!busy}>Enviar</button>
        </form>
      </section>

      {report && report.recent.length > 0 && (
        <section className="ofi-card">
          <h2>📜 Últimos correos enviados</h2>
          <ul className="ofi-log">
            {report.recent.map((r, i) => (
              <li key={i}>
                <span className={r.status === "sent" ? "ok" : "bad"}>{r.status === "sent" ? "✓" : "✗"}</span>
                <b>{r.subject}</b>
                <span className="ofi-muted small">
                  {r.recipient} · {new Date(r.created_at).toLocaleString("es-CO")}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function Stat({ n, l }: { n: number; l: string }) {
  return (
    <div className="ofi-stat">
      <b>{n}</b>
      <span>{l}</span>
    </div>
  );
}
