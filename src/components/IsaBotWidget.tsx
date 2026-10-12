import { useEffect, useRef, useState } from "react";
import "./isabot-widget.css";

const ENDPOINT = "https://grooving-jitters-divorcee.ngrok-free.dev/api/isabot";

type Msg = { from: "user" | "bot"; text: string };

async function askIsaBot(mensaje: string): Promise<string> {
  const res = await fetch(ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json", "ngrok-skip-browser-warning": "true" },
    body: JSON.stringify({ mensaje, contexto: "landing_screen" }),
  });
  if (!res.ok) throw new Error(String(res.status));
  const data = await res.json().catch(() => ({}));
  return data.respuesta || data.response || data.mensaje || data.text || "…";
}

export function IsaBotWidget() {
  const [open, setOpen] = useState(true);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);
  const greeted = useRef(false);

  const send = async (mensaje: string, silent = false) => {
    if (!silent) setMsgs((m) => [...m, { from: "user", text: mensaje }]);
    setLoading(true);
    try {
      const text = await askIsaBot(mensaje);
      setMsgs((m) => [...m, { from: "bot", text }]);
    } catch {
      setMsgs((m) => [...m, { from: "bot", text: "Mi núcleo local está desconectado ahora mismo 💤 Intenta de nuevo en un momento." }]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (greeted.current) return;
    greeted.current = true;
    if (window.matchMedia("(max-width: 640px)").matches) setOpen(false);
    void send(
      "Un visitante acaba de entrar a la landing de IsaHaven. Dale la bienvenida, explícale brevemente qué es IsaHaven y ofrécele un tour guiado.",
      true,
    );
  }, []);

  useEffect(() => {
    const openIt = () => setOpen(true);
    window.addEventListener("isabot-widget-open", openIt);
    return () => window.removeEventListener("isabot-widget-open", openIt);
  }, []);

  useEffect(() => {
    boxRef.current?.scrollTo({ top: boxRef.current.scrollHeight, behavior: "smooth" });
  }, [msgs, loading]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const t = input.trim();
    if (!t || loading) return;
    setInput("");
    void send(t);
  };

  if (!open)
    return (
      <button type="button" className="ibw-fab" onClick={() => setOpen(true)} aria-label="Abrir IsaBot">
        🤖<span className="ibw-dot" />
      </button>
    );

  return (
    <section className="ibw" aria-label="Chat con IsaBot">
      <header className="ibw-head">
        <span className="ibw-status"><span className="ibw-dot" /> IsaBot (Local Core)</span>
        <button type="button" onClick={() => setOpen(false)} aria-label="Minimizar">—</button>
      </header>
      <div className="ibw-box" ref={boxRef}>
        {msgs.map((m, i) => (
          <div key={i} className={`ibw-msg ${m.from}`}>{m.text}</div>
        ))}
        {loading && <div className="ibw-msg bot ibw-loading">IsaBot está pensando localmente...</div>}
      </div>
      <form className="ibw-form" onSubmit={submit}>
        <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Escribe a IsaBot…" />
        <button type="submit" disabled={loading || !input.trim()}>Enviar</button>
      </form>
    </section>
  );
}
