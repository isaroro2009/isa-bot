import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, Copy, ExternalLink, Play, Square, Wand2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { BRAINS, BRAIN_BY_ID } from "@/lib/brains";
import "@/pro.css";

export const Route = createFileRoute("/puente")({
  head: () => ({
    meta: [
      { title: "IsaPuente: lleva tus chats de una IA a otra | IsaHaven" },
      { name: "description", content: "Pasa una conversación de ChatGPT, Claude o Gemini a otra IA sin exportar archivos, y pon a dos modelos de IA a conversar entre sí." },
      { property: "og:title", content: "IsaPuente · IsaHaven" },
      { property: "og:description", content: "Lleva tus chats de una IA a otra y haz que las IAs conversen entre sí." },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://isarorostudio.com/puente" },
      { property: "og:image", content: "https://isarorostudio.com/og-image.jpg" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: "https://isarorostudio.com/puente" }],
  }),
  component: Puente,
});

/* ───────── Llevar un chat ───────── */

/**
 * Marcador ("bookmarklet"): se ejecuta en la pestaña de ChatGPT, Claude o Gemini que la persona tiene abierta,
 * lee el chat visible, lo copia al portapapeles y abre IsaPuente. No envía nada a ningún servidor.
 */
const BOOKMARKLET_SRC = `(()=>{const h=location.hostname;let a=[];const t=e=>(e.innerText||"").trim();
if(h.includes("chatgpt.com")||h.includes("openai.com")){document.querySelectorAll("[data-message-author-role]").forEach(e=>a.push([e.getAttribute("data-message-author-role")==="user"?"Yo":"ChatGPT",t(e)]))}
else if(h.includes("claude.ai")){document.querySelectorAll('[data-testid="user-message"],.font-claude-response,.font-claude-message').forEach(e=>{if(e.parentElement&&e.parentElement.closest('[data-testid="user-message"],.font-claude-response,.font-claude-message'))return;a.push([e.matches('[data-testid="user-message"]')?"Yo":"Claude",t(e)])})}
else if(h.includes("gemini.google.com")){document.querySelectorAll("user-query,model-response").forEach(e=>a.push([e.tagName.toLowerCase()==="user-query"?"Yo":"Gemini",t(e)]))}
else if(h.includes("copilot.microsoft.com")||h.includes("perplexity.ai")||h.includes("deepseek.com")||h.includes("grok.com")){const m=document.querySelector("main");if(m)a.push(["Chat",t(m)])}
a=a.filter(x=>x[1]);if(!a.length){const m=document.querySelector("main")||document.body;a=[["Chat",t(m)]]}
const s="[IsaPuente] Chat copiado de "+h+"\\n\\n"+a.map(x=>x[0]+": "+x[1]).join("\\n\\n");
const go=()=>{alert("Listo: copié "+a.length+" mensajes. Ahora pégalos en IsaPuente.");open("https://isarorostudio.com/puente","_blank")};
navigator.clipboard.writeText(s).then(go,()=>{prompt("Copia este texto (Ctrl+C) y pégalo en IsaPuente:",s.slice(0,100000));open("https://isarorostudio.com/puente","_blank")})})();`;
const BOOKMARKLET = `javascript:${encodeURIComponent(BOOKMARKLET_SRC)}`;

type Turn = { who: string; text: string };

/** Separa "Yo: …" / "ChatGPT: …" en turnos; si no reconoce el formato, deja todo como un solo bloque. */
function parseChat(raw: string): { source: string; turns: Turn[] } {
  const text = raw.replace(/\r/g, "").trim();
  const head = text.match(/^\[IsaPuente\] Chat copiado de ([^\n]+)\n+/);
  const body = head ? text.slice(head[0].length) : text;
  const source = head ? head[1].trim() : "";
  const re = /^(Yo|Tú|Tu|Usuario|User|You|ChatGPT|Claude|Gemini|Copilot|IA|Asistente|Assistant|Chat):\s?/gim;
  const marks: Array<{ who: string; at: number; len: number }> = [];
  let m: RegExpExecArray | null;
  while ((m = re.exec(body))) {
    if (m.index === 0 || body[m.index - 1] === "\n") marks.push({ who: m[1], at: m.index, len: m[0].length });
  }
  if (marks.length < 2) return { source, turns: body ? [{ who: "Chat", text: body }] : [] };
  const turns = marks.map((mk, i) => ({
    who: /^(yo|tú|tu|usuario|user|you)$/i.test(mk.who) ? "Yo" : mk.who,
    text: body.slice(mk.at + mk.len, i + 1 < marks.length ? marks[i + 1].at : undefined).trim(),
  })).filter((t) => t.text);
  return { source, turns };
}

const DESTINOS = [
  { id: "chatgpt", name: "ChatGPT", url: "https://chatgpt.com/" },
  { id: "claude", name: "Claude", url: "https://claude.ai/new" },
  { id: "gemini", name: "Gemini", url: "https://gemini.google.com/app" },
  { id: "copilot", name: "Copilot", url: "https://copilot.microsoft.com/" },
] as const;

const MAX_CHARS = 30000;

function buildHandoff(turns: Turn[], source: string, goal: string, summary: string): string {
  const origen = source ? ` (lo tuve en ${source})` : "";
  const lines = [
    `Te paso una conversación que tuve con otra inteligencia artificial${origen}. Léela como contexto y continúa desde donde quedó, sin repetirla.`,
    goal.trim() ? `Lo que quiero ahora: ${goal.trim()}` : "Primero dime en dos frases de qué trataba y luego pregúntame cómo seguimos.",
  ];
  if (summary.trim()) lines.push("", "RESUMEN DE LA CONVERSACIÓN:", summary.trim());
  let transcript = turns.map((t) => `${t.who}: ${t.text}`).join("\n\n");
  let cut = false;
  if (transcript.length > MAX_CHARS) {
    transcript = transcript.slice(transcript.length - MAX_CHARS);
    transcript = transcript.slice(transcript.indexOf("\n") + 1);
    cut = true;
  }
  lines.push("", cut ? "ÚLTIMA PARTE DE LA CONVERSACIÓN (la primera parte era muy larga):" : "CONVERSACIÓN:", transcript);
  return lines.join("\n");
}

/* ───────── Llamada al chat de IsaBot ───────── */

const API_BASE = (import.meta.env.VITE_API_BASE_URL ?? "").replace(/\/$/, "");
const CHAT_URL = API_BASE ? `${API_BASE}/api/chat` : "/api/chat";

type Reply = { text: string; modelo?: string; aviso?: string; error?: boolean };

async function askModel(modelo: string, mensaje: string, historial: Array<{ role: "user" | "assistant"; content: string }>, contexto: string): Promise<Reply> {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (!token) return { text: "Inicia sesión en IsaHaven para usar esta parte.", error: true };
  const r = await fetch(CHAT_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify({ mensaje: mensaje.slice(0, 7800), historial, modelo, contexto }),
  });
  const d = (await r.json().catch(() => ({}))) as { respuesta?: string; modelo?: string; modeloAviso?: string };
  const text = (d.respuesta ?? "").replace(/^\s*<junta[\s\S]*?<\/junta>\s*/, "").trim();
  if (!r.ok || !text) return { text: text || "No llegó respuesta. Intenta de nuevo en un momento.", error: true };
  return { text, modelo: d.modelo, aviso: d.modeloAviso };
}

const MODEL_CHOICES = BRAINS.filter((b) => b.id !== "auto" && b.provider !== "local");

/* ───────── Página ───────── */

function Puente() {
  const [tab, setTab] = useState<"llevar" | "conversar">("llevar");
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => setSignedIn(!!data.session));
    if (typeof location !== "undefined" && location.hash === "#conversar") setTab("conversar");
  }, []);

  return (
    <main className="pro">
      <nav className="pro-nav">
        <Link to="/" className="pro-back"><ArrowLeft size={16} /> IsaHaven</Link>
        <Link to="/gratis" className="pro-link">Herramientas gratis</Link>
      </nav>
      <header className="pro-hero calc-hero">
        <p className="pro-eyebrow">IsaPuente</p>
        <h1>Lleva tus chats de una <em>IA</em> a otra</h1>
        <p className="pro-lead">Pasa una conversación de ChatGPT, Claude o Gemini a otra IA sin exportar archivos, y pon a dos modelos a conversar entre sí.</p>
      </header>
      <section className="pro-section calc-wrap">
        <div className="qr-tabs" role="tablist" aria-label="Qué quieres hacer">
          <button type="button" role="tab" aria-selected={tab === "llevar"} className={tab === "llevar" ? "on" : ""} onClick={() => setTab("llevar")}>Llevar un chat</button>
          <button type="button" role="tab" aria-selected={tab === "conversar"} className={tab === "conversar" ? "on" : ""} onClick={() => setTab("conversar")}>Que las IAs conversen</button>
        </div>
        {tab === "llevar" ? <Llevar signedIn={signedIn} /> : <Conversar signedIn={signedIn} />}
      </section>
      <footer className="pro-foot">
        <p>Tu chat se queda en tu navegador. Solo se envía a una IA cuando tú pides un resumen o una conversación.</p>
        <small>Hecho por Isabella Rodríguez Roque en IsaroroStudio.</small>
      </footer>
    </main>
  );
}

function Llevar({ signedIn }: { signedIn: boolean | null }) {
  const [raw, setRaw] = useState("");
  const [goal, setGoal] = useState("");
  const [summary, setSummary] = useState("");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const linkRef = useRef<HTMLAnchorElement>(null);
  const { source, turns } = useMemo(() => parseChat(raw), [raw]);
  const handoff = useMemo(() => (turns.length ? buildHandoff(turns, source, goal, summary) : ""), [turns, source, goal, summary]);

  // React no deja poner "javascript:" en href; se asigna directo al elemento.
  useEffect(() => { linkRef.current?.setAttribute("href", BOOKMARKLET); }, []);

  const pasteFromClipboard = async () => {
    try { setRaw(await navigator.clipboard.readText()); setSummary(""); }
    catch { setNote("Tu navegador no dejó leer el portapapeles. Haz clic en el cuadro y pega con Ctrl+V (o Cmd+V)."); }
  };
  const copyAndOpen = async (url?: string, name?: string) => {
    try {
      await navigator.clipboard.writeText(handoff);
      setNote(name ? `Copiado. En ${name}, pega con Ctrl+V (o Cmd+V) y envía.` : "Copiado.");
    } catch { setNote("No pude copiar. Selecciona el texto de abajo y cópialo a mano."); }
    if (url) window.open(url, "_blank", "noopener,noreferrer");
  };
  const summarize = async () => {
    setBusy(true); setNote(null);
    const transcript = turns.map((t) => `${t.who}: ${t.text}`).join("\n\n").slice(-7000);
    const r = await askModel("gemini-flash", `Resume esta conversación en máximo 8 viñetas: tema, decisiones tomadas, datos importantes y lo que quedó pendiente. Solo el resumen.\n\n${transcript}`, [], "Herramienta IsaPuente: solo resume, sin saludar.");
    setBusy(false);
    if (r.error) setNote(r.text); else setSummary(r.text);
  };

  return (
    <div className="pu-grid">
      <div className="calc-form">
        <h2>1. Trae el chat</h2>
        <p className="pu-text"><b>La forma rápida:</b> arrastra este botón a tu barra de favoritos. Cuando estés en un chat de ChatGPT, Claude o Gemini, haz clic en él: copia la conversación que tienes abierta y te trae aquí.</p>
        <a ref={linkRef} className="pu-bookmarklet" onClick={(e) => { e.preventDefault(); setNote("Ese botón se arrastra a la barra de favoritos; no funciona haciendo clic aquí."); }} draggable>Llevar a IsaPuente</a>
        <p className="pu-text pu-muted"><b>Sin instalar nada:</b> en el chat, selecciona toda la conversación con el mouse, cópiala y pégala abajo.</p>
        <label className="calc-field"><span>Tu chat</span>
          <textarea rows={9} value={raw} onChange={(e) => { setRaw(e.target.value); setSummary(""); }} placeholder="Pega aquí la conversación" />
        </label>
        <div className="pu-row">
          <button type="button" className="pro-link pu-btn" onClick={() => void pasteFromClipboard()}><Copy size={15} /> Pegar lo que copié</button>
          {raw && <button type="button" className="pro-link pu-btn" onClick={() => { setRaw(""); setSummary(""); }}>Borrar</button>}
        </div>
        {turns.length > 0 && <p className="pu-text pu-muted">Encontré {turns.length} {turns.length === 1 ? "bloque" : "mensajes"}{source ? ` de ${source}` : ""}.</p>}

        <h2>2. Dile qué quieres hacer</h2>
        <label className="calc-field"><span>Qué quieres que haga la otra IA (opcional)</span>
          <textarea rows={3} value={goal} onChange={(e) => setGoal(e.target.value)} placeholder="Por ejemplo: sigue mejorando el plan de mi negocio y hazlo más corto" />
        </label>
        <div className="pu-row">
          <button type="button" className="pro-link pu-btn" disabled={!turns.length || busy || signedIn === false} onClick={() => void summarize()}><Wand2 size={15} /> {busy ? "Resumiendo…" : "Agregar un resumen con IA"}</button>
          {signedIn === false && <small className="pu-muted">Para el resumen, <Link to="/auth">inicia sesión</Link>.</small>}
        </div>
        {summary && <p className="pu-text pu-muted">Resumen listo: va al comienzo del texto.</p>}
      </div>

      <aside className="calc-summary">
        <h2>3. Llévalo a otra IA</h2>
        {!handoff ? <p className="pu-text pu-muted">Cuando pegues un chat, aquí aparece el texto listo para la otra IA.</p> : (
          <>
            <div className="pu-dest">
              {DESTINOS.map((d) => (
                <button key={d.id} type="button" className="pro-btn" onClick={() => void copyAndOpen(d.url, d.name)}>
                  Copiar y abrir {d.name} <ExternalLink size={15} />
                </button>
              ))}
              <button type="button" className="pro-link pu-btn" onClick={() => void copyAndOpen()}><Copy size={15} /> Solo copiar</button>
            </div>
            {note && <p className="calc-note" role="status">{note}</p>}
            <label className="calc-field"><span>Texto que se va a pegar ({handoff.length.toLocaleString("es-CO")} caracteres)</span>
              <textarea rows={14} readOnly value={handoff} />
            </label>
          </>
        )}
        {!handoff && note && <p className="calc-note" role="status">{note}</p>}
      </aside>
    </div>
  );
}

type Line = { side: "a" | "b"; name: string; text: string; aviso?: string; error?: boolean };

function Conversar({ signedIn }: { signedIn: boolean | null }) {
  const [a, setA] = useState("gemini-flash");
  const [b, setB] = useState("gpt-oss-120b");
  const [topic, setTopic] = useState("");
  const [turns, setTurns] = useState(4);
  const [lines, setLines] = useState<Line[]>([]);
  const [running, setRunning] = useState(false);
  const stop = useRef(false);
  const nameOf = (id: string) => BRAIN_BY_ID[id]?.name ?? id;

  const run = async () => {
    if (!topic.trim()) return;
    stop.current = false; setRunning(true); setLines([]);
    const log: Line[] = [];
    let last = topic.trim();
    for (let i = 0; i < turns && !stop.current; i++) {
      const side: "a" | "b" = i % 2 === 0 ? "a" : "b";
      const me = side === "a" ? a : b, other = side === "a" ? b : a;
      const contexto = `Herramienta IsaPuente: estás conversando con otra inteligencia artificial (${nameOf(other)}) sobre el tema que propuso la persona. Responde a lo último que dijo la otra IA: puedes estar de acuerdo, discrepar con respeto o aportar algo nuevo. Máximo 120 palabras, sin saludar ni presentarte, en español.`;
      // Lo dicho antes (sin la última respuesta, que va en el mensaje): lo suyo es "assistant", lo de la otra es "user".
      const historial = log.slice(-7, -1).map((l) => ({ role: (l.side === side ? "assistant" : "user") as "user" | "assistant", content: l.text.slice(0, 1500) }));
      // El historial empieza siempre con un mensaje de la persona: el tema.
      if (historial.length && historial[0].role === "user") historial[0] = { role: "user", content: `Tema: ${topic.trim()}\n\n${historial[0].content}` };
      else if (historial.length) historial.unshift({ role: "user", content: `Tema: ${topic.trim()}` });
      const mensaje = i === 0
        ? `Tema para conversar con ${nameOf(other)}: ${last}`
        : `${historial.length ? "" : `Tema que propuso la persona: ${topic.trim()}\n\n`}${nameOf(other)} dijo: ${last}`;
      const r = await askModel(me, mensaje, historial, contexto);
      const line: Line = { side, name: r.modelo ? nameOf(r.modelo) : nameOf(me), text: r.text, aviso: r.aviso, error: r.error };
      log.push(line); setLines([...log]);
      if (r.error) break;
      last = r.text;
    }
    setRunning(false);
  };

  return (
    <div className="pu-talk">
      <div className="calc-form">
        <div className="pu-row pu-models">
          <label className="calc-field"><span>Primera IA</span>
            <select value={a} onChange={(e) => setA(e.target.value)}>{MODEL_CHOICES.map((m) => <option key={m.id} value={m.id}>{m.emoji} {m.name}</option>)}</select>
          </label>
          <label className="calc-field"><span>Segunda IA</span>
            <select value={b} onChange={(e) => setB(e.target.value)}>{MODEL_CHOICES.map((m) => <option key={m.id} value={m.id}>{m.emoji} {m.name}</option>)}</select>
          </label>
          <label className="calc-field"><span>Turnos</span>
            <select value={turns} onChange={(e) => setTurns(Number(e.target.value))}>{[2, 4, 6, 8].map((n) => <option key={n} value={n}>{n}</option>)}</select>
          </label>
        </div>
        <label className="calc-field"><span>¿De qué quieres que hablen?</span>
          <textarea rows={3} value={topic} onChange={(e) => setTopic(e.target.value)} placeholder="Por ejemplo: ¿cuál es la mejor forma de aprender inglés en 6 meses?" />
        </label>
        <div className="pu-row">
          {running
            ? <button type="button" className="pro-btn" onClick={() => { stop.current = true; }}><Square size={15} /> Detener</button>
            : <button type="button" className="pro-btn" disabled={!topic.trim() || signedIn === false} onClick={() => void run()}><Play size={15} /> Empezar la conversación</button>}
          {signedIn === false && <small className="pu-muted">Para usar esta parte, <Link to="/auth">inicia sesión</Link>.</small>}
        </div>
        <p className="pu-text pu-muted">Cada IA es un modelo real con su nombre real. Si uno no puede responder, IsaBot responde con otro y lo dice. Los modelos de pago tienen un límite de mensajes al día.</p>
      </div>
      {lines.length > 0 && (
        <ol className="pu-log" aria-live="polite">
          {lines.map((l, i) => (
            <li key={i} className={`pu-msg ${l.side}${l.error ? " err" : ""}`}>
              <strong>{l.name}</strong>
              <p>{l.text}</p>
              {l.aviso && <small>{l.aviso}</small>}
            </li>
          ))}
          {running && <li className="pu-msg wait">Pensando…</li>}
        </ol>
      )}
    </div>
  );
}
