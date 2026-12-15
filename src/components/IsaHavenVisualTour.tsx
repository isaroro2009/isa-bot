import { useEffect, useLayoutEffect, useState } from "react";
import "./isahaven-tour.css";
import { useI18n } from "@/lib/i18n";

type Step = { selector: string; title: { es: string; en: string }; body: { es: string; en: string } };

const STEPS: Step[] = [
  { selector: '[data-htour="hero"]', title: { es: "Bienvenida a IsaHaven", en: "Welcome to IsaHaven" }, body: { es: "Aquí puedes estudiar, escribir, crear y organizar tu día. Te muestro rápido dónde está cada cosa.", en: "Here you can study, write, create and plan your day. Let me quickly show you where everything is." } },
  { selector: '[data-htour="chat"]', title: { es: "Habla con IsaBot", en: "Talk to IsaBot" }, body: { es: "Pregúntale lo que necesites. Para decisiones difíciles puedes activar la Junta de Sabios, que compara varias respuestas antes de contestarte.", en: "Ask anything you need. For hard decisions, turn on the Council, which compares several answers before replying." } },
  { selector: '[data-htour="row-0"]', title: { es: "Tu día", en: "Your day" }, body: { es: "Arma un plan para hoy, ordena tus tareas y trabaja por bloques con el Pomodoro.", en: "Make a plan for today, sort your tasks and work in focused blocks with the Pomodoro." } },
  { selector: '[data-htour="row-1"]', title: { es: "Estudiar", en: "Study" }, body: { es: "IsaClass, IsaAcademy, la calculadora de notas y tu biblioteca para llevar las materias al día.", en: "IsaClass, IsaAcademy, the grade calculator and your library to keep your subjects on track." } },
  { selector: '[data-htour="row-2"]', title: { es: "Crear", en: "Create" }, body: { es: "Diseña en IsaStudio, haz videos en IsaVideo y escribe tus historias.", en: "Design in IsaStudio, make videos in IsaVideo and write your stories." } },
  { selector: '[data-htour="row-3"]', title: { es: "Construir con IA", en: "Build with AI" }, body: { es: "Describe un juego o una app con tus palabras e IsaBot la construye.", en: "Describe a game or an app in your own words and IsaBot builds it." } },
  { selector: '[data-htour="row-6"]', title: { es: "Comunidad y recompensas", en: "Community and rewards" }, body: { es: "Gana IsaBot Coins al avanzar, cámbialas por premios y comparte lo que haces en IsaSpace.", en: "Earn IsaBot Coins as you go, trade them for prizes and share your work on IsaSpace." } },
];

const KEY = "isahaven_visual_tour_v1";
export const TOUR_RESTART_EVENT = "isahaven-tour-start";
export const WIDGET_OPEN_EVENT = "isabot-widget-open";

/** `autoStart`: abrir solo la primera vez y solo si la persona ya tiene sesión (a los visitantes no se les tapa el registro). */
export function IsaHavenVisualTour({ autoStart = true }: { autoStart?: boolean }) {
  const { lang } = useI18n();
  const en = lang === "en";
  const [open, setOpen] = useState(false);
  const [i, setI] = useState(0);
  const [rect, setRect] = useState<DOMRect | null>(null);

  useEffect(() => {
    const start = () => { setI(0); setOpen(true); };
    window.addEventListener(TOUR_RESTART_EVENT, start);
    let t: number | undefined;
    if (autoStart && !window.localStorage.getItem(KEY)) t = window.setTimeout(start, 900);
    return () => { window.removeEventListener(TOUR_RESTART_EVENT, start); if (t) clearTimeout(t); };
  }, [autoStart]);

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
  if (vw < 640) {
    style = { left: 12, right: 12, bottom: 12, width: "auto" };
  } else if (rect) {
    const below = rect.bottom + 230 < vh;
    const top = below ? rect.bottom + 14 : Math.max(12, rect.top - 230);
    style = { top: Math.min(top, vh - 240), left: Math.max(12, Math.min(vw - cardW - 12, rect.left + rect.width / 2 - cardW / 2)), width: cardW };
  }

  return (
    <div className="hvt" role="dialog" aria-label={en ? "IsaHaven tour" : "Recorrido por IsaHaven"}>
      {rect ? (
        <div className="hvt-spot" style={{ top: rect.top - 8, left: rect.left - 8, width: rect.width + 16, height: rect.height + 16 }} />
      ) : (
        <div className="hvt-mask" />
      )}
      <div className="hvt-card" style={style} key={i}>
        <span className="hvt-progress">{en ? `Step ${i + 1} of ${STEPS.length}` : `Paso ${i + 1} de ${STEPS.length}`}</span>
        <h4>{step.title[lang]}</h4>
        <p>{step.body[lang]}</p>
        <div className="hvt-dots">{STEPS.map((_, k) => <span key={k} className={k === i ? "on" : ""} />)}</div>
        <div className="hvt-actions">
          <button type="button" className="ghost" onClick={() => finish(false)}>{en ? "Skip" : "Saltar"}</button>
          <div>
            {i > 0 && <button type="button" className="ghost" onClick={() => setI(i - 1)}>{en ? "Back" : "Anterior"}</button>}
            {last ? (
              <button type="button" className="main" onClick={() => finish(true)}>{en ? "Talk to IsaBot" : "Hablar con IsaBot"}</button>
            ) : (
              <button type="button" className="main" onClick={() => setI(i + 1)}>{en ? "Next" : "Siguiente"}</button>
            )}
          </div>
        </div>
        {!last && <button type="button" className="hvt-talk" onClick={() => finish(true)}>{en ? "Skip to the chat" : "Ir directo al chat"}</button>}
      </div>
    </div>
  );
}

export function TourRestartButton() {
  const { lang } = useI18n();
  return (
    <button type="button" className="hvt-restart" onClick={() => window.dispatchEvent(new Event(TOUR_RESTART_EVENT))}>
      {lang === "en" ? "How does IsaHaven work?" : "¿Cómo funciona IsaHaven?"}
    </button>
  );
}
