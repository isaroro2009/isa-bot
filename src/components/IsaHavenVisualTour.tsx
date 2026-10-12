import { useEffect, useLayoutEffect, useState } from "react";
import "./isahaven-tour.css";

type Step = { selector: string; emoji: string; title: string; body: string };

const STEPS: Step[] = [
  { selector: '[data-htour="hero"]', emoji: "👋", title: "¡Bienvenid@ a IsaHaven!", body: "Soy IsaBot. IsaHaven es tu universo todo en uno para estudiar, crear, leer y organizarte con ayuda de la IA." },
  { selector: '[data-htour="chat"]', emoji: "💬", title: "Habla conmigo", body: "Pregúntame lo que quieras. Para decisiones difíciles activo la Junta de Sabios: varias IAs deliberan antes de responderte." },
  { selector: '[data-htour="row-0"]', emoji: "🚀", title: "Planea tu día", body: "Convierte tus metas en un plan claro, organiza tareas y entra en foco con el Pomodoro." },
  { selector: '[data-htour="row-1"]', emoji: "🎨", title: "Estudio y creatividad", body: "IsaStudio es tu Canva galáctico: posts, slides y documentos. Aquí también vive tu Biblioteca Virtual." },
  { selector: '[data-htour="row-2"]', emoji: "🤖", title: "Agentes con IA", body: "Mi agente autónomo crea PDFs completos y mi navegador busca y abre páginas por ti." },
  { selector: '[data-htour="row-3"]', emoji: "🪙", title: "Comunidad y recompensas", body: "Gana IsaBot Coins al avanzar, canjéalas por premios, comparte en IsaSpace y desbloquea todo con PRO." },
];

const KEY = "isahaven_visual_tour_v1";
export const TOUR_RESTART_EVENT = "isahaven-tour-start";
export const WIDGET_OPEN_EVENT = "isabot-widget-open";

export function IsaHavenVisualTour() {
  const [open, setOpen] = useState(false);
  const [i, setI] = useState(0);
  const [rect, setRect] = useState<DOMRect | null>(null);

  useEffect(() => {
    const start = () => { setI(0); setOpen(true); };
    window.addEventListener(TOUR_RESTART_EVENT, start);
    let t: number | undefined;
    if (!window.localStorage.getItem(KEY)) t = window.setTimeout(start, 700);
    return () => { window.removeEventListener(TOUR_RESTART_EVENT, start); if (t) clearTimeout(t); };
  }, []);

  useEffect(() => {
    if (!open) return;
    document.querySelector(STEPS[i].selector)?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [open, i]);

  useLayoutEffect(() => {
    if (!open) return undefined;
    let raf = 0;
    const measure = () => {
      const el = document.querySelector(STEPS[i].selector);
      setRect(el ? el.getBoundingClientRect() : null);
      raf = requestAnimationFrame(measure);
    };
    measure();
    return () => cancelAnimationFrame(raf);
  }, [open, i]);

  if (!open) return null;
  const step = STEPS[i];
  const last = i === STEPS.length - 1;
  const finish = (talk: boolean) => {
    window.localStorage.setItem(KEY, "1");
    setOpen(false);
    if (talk) window.dispatchEvent(new Event(WIDGET_OPEN_EVENT));
  };

  const vw = window.innerWidth, vh = window.innerHeight;
  const cardW = Math.min(340, vw - 24);
  let style: React.CSSProperties = { top: "50%", left: "50%", transform: "translate(-50%,-50%)", width: cardW };
  if (rect) {
    const below = rect.bottom + 230 < vh;
    const top = below ? rect.bottom + 14 : Math.max(12, rect.top - 230);
    style = { top: Math.min(top, vh - 240), left: Math.max(12, Math.min(vw - cardW - 12, rect.left + rect.width / 2 - cardW / 2)), width: cardW };
  }

  return (
    <div className="hvt" role="dialog" aria-label="Recorrido por IsaHaven">
      {rect ? (
        <div className="hvt-spot" style={{ top: rect.top - 8, left: rect.left - 8, width: rect.width + 16, height: rect.height + 16 }} />
      ) : (
        <div className="hvt-mask" />
      )}
      <div className="hvt-card" style={style} key={i}>
        <div className="hvt-bot" aria-hidden="true">🤖</div>
        <span className="hvt-progress">Paso {i + 1} de {STEPS.length}</span>
        <h4>{step.emoji} {step.title}</h4>
        <p>{step.body}</p>
        <div className="hvt-dots">{STEPS.map((_, k) => <span key={k} className={k === i ? "on" : ""} />)}</div>
        <div className="hvt-actions">
          <button type="button" className="ghost" onClick={() => finish(false)}>Saltar</button>
          <div>
            {i > 0 && <button type="button" className="ghost" onClick={() => setI(i - 1)}>Anterior</button>}
            {last ? (
              <button type="button" className="main" onClick={() => finish(true)}>Hablar con IsaBot</button>
            ) : (
              <button type="button" className="main" onClick={() => setI(i + 1)}>Siguiente</button>
            )}
          </div>
        </div>
        {!last && <button type="button" className="hvt-talk" onClick={() => finish(true)}>Quiero hablar ya →</button>}
      </div>
    </div>
  );
}

export function TourRestartButton() {
  return (
    <button type="button" className="hvt-restart" onClick={() => window.dispatchEvent(new Event(TOUR_RESTART_EVENT))}>
      ✨ ¿Cómo funciona IsaHaven?
    </button>
  );
}
