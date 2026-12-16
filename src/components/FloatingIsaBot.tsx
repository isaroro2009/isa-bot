import { useEffect, useRef, useState, type PointerEvent, type KeyboardEvent } from "react";
import { useRouterState } from '@tanstack/react-router';
import botIdle from "@/assets/mascot-bot-idle.png";
import botSleep from "@/assets/mascot-bot-sleep.png";
import botHappy from "@/assets/mascot-bot-happy.png";
import isaIdle from "@/assets/mascot-isa-idle.png";
import isaSleep from "@/assets/mascot-isa-sleep.png";
import isaHappy from "@/assets/mascot-isa-happy.png";

const SPRITES = {
  bot: { idle: botIdle, sleep: botSleep, happy: botHappy, name: "IsaBot" },
  isa: { idle: isaIdle, sleep: isaSleep, happy: isaHappy, name: "Isa" },
} as const;
type Who = keyof typeof SPRITES;
import { Button } from "@/components/ui/button";

const PHRASES = [
  "¡Tú puedes con todo hoy! 💜",
  "Recuerda tomar agua 💧",
  "Un pasito a la vez también es avanzar ✨",
  "¿Ya hiciste una pausa? Respira hondo 🌸",
  "Tu creatividad es tu superpoder 🎨",
  "Haz hoy algo que tu yo del futuro agradezca 🚀",
  "Celebra tus pequeños logros 🏆",
  "No olvides revisar tus tareas pendientes 📝",
];

export function FloatingIsaBot() {
  const pathname = useRouterState({select: state => state.location.pathname});
  const [msg, setMsg] = useState<string | null>(null);
  const [position, setPosition] = useState<{ x: number; y: number } | null>(null);
  const [walking, setWalking] = useState(false);
  const [jumping, setJumping] = useState(false);
  const [talking, setTalking] = useState(false);
  const [gaze, setGaze] = useState(0);
  const [sleeping, setSleeping] = useState(false);
  const [stroll, setStroll] = useState(false);
  const [who, setWho] = useState<Who>("bot");
  useEffect(() => { const v = localStorage.getItem("isabot-mascot"); if (v === "isa" || v === "bot") setWho(v); }, []);
  const [enabled, setEnabled] = useState(true);
  useEffect(() => {
    const sync = () => setEnabled(localStorage.getItem("isabot-mascot-enabled") !== "off");
    sync();
    window.addEventListener("isabot-mascot-toggle", sync);
    return () => window.removeEventListener("isabot-mascot-toggle", sync);
  }, []);
  const swap = () => { const next: Who = who === "bot" ? "isa" : "bot"; setWho(next); localStorage.setItem("isabot-mascot", next); wake(); setJumping(true); };
  const lastTouch = useRef(Date.now());
  const wake = () => { lastTouch.current = Date.now(); setSleeping(false); };
  const host = useRef<HTMLDivElement>(null);
  const drag = useRef<{ pointer: number; x: number; y: number; startX: number; startY: number; moved: boolean } | null>(null);
  const suppressClick = useRef(false);

  function bounded(x: number, y: number) {
    const rect = host.current?.getBoundingClientRect();
    return { x: Math.max(8, Math.min(x, window.innerWidth - (rect?.width ?? 150) - 8)), y: Math.max(70, Math.min(y, window.innerHeight - (rect?.height ?? 215) - 8)) };
  }
  useEffect(() => {
    const look = (event: globalThis.PointerEvent) => {
      if (drag.current) return;
      const rect = host.current?.getBoundingClientRect();
      if (rect && Math.hypot(event.clientX - rect.x - rect.width / 2, event.clientY - rect.y - rect.height / 2) < 220) wake();
      if (rect) setGaze(Math.max(-5, Math.min(5, (event.clientX - rect.x - rect.width / 2) / 75)));
    };
    const resize = () => setPosition((current) => current ? bounded(current.x, current.y) : null);
    window.addEventListener("pointermove", look);
    window.addEventListener("resize", resize);
    return () => { window.removeEventListener("pointermove", look); window.removeEventListener("resize", resize); };
  }, []);
  useEffect(() => {
    const tick = window.setInterval(() => { if (!drag.current && Date.now() - lastTouch.current > 9000) setSleeping(true); }, 1000);
    return () => window.clearInterval(tick);
  }, []);
  // Paseo autónomo: cuando está despierta, de vez en cuando camina un poco.
  useEffect(() => {
    if (sleeping) return;
    const timer = window.setInterval(() => {
      if (drag.current || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const rect = host.current?.getBoundingClientRect(); if (!rect) return;
      const dx = (Math.random() > 0.5 ? 1 : -1) * (60 + Math.random() * 90);
      setGaze(Math.sign(dx) * 5); setWalking(true); setStroll(true);
      setPosition(bounded(rect.x + dx, rect.y));
      window.setTimeout(() => { setWalking(false); setStroll(false); }, 1600);
    }, 6000);
    return () => window.clearInterval(timer);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sleeping]);
  useEffect(() => {
    if (!talking) return;
    const timer = window.setTimeout(() => setTalking(false), 2400);
    return () => window.clearTimeout(timer);
  }, [talking]);
  useEffect(() => {
    if (!jumping) return;
    const timer = window.setTimeout(() => setJumping(false), 700);
    return () => window.clearTimeout(timer);
  }, [jumping]);
  const startDrag = (event: PointerEvent<HTMLButtonElement>) => {
    if (event.button !== 0) return;
    wake();
    const rect = host.current?.getBoundingClientRect();
    if (!rect) return;
    suppressClick.current = false;
    drag.current = { pointer: event.pointerId, x: event.clientX - rect.x, y: event.clientY - rect.y, startX: event.clientX, startY: event.clientY, moved: false };
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const moveDrag = (event: PointerEvent<HTMLButtonElement>) => {
    const current = drag.current;
    if (!current || current.pointer !== event.pointerId) return;
    if (Math.hypot(event.clientX - current.startX, event.clientY - current.startY) < 5 && !current.moved) return;
    current.moved = true;
    setWalking(true);
    setGaze(event.clientX < current.startX ? -5 : 5);
    setPosition(bounded(event.clientX - current.x, event.clientY - current.y));
  };
  const stopDrag = () => {
    if (!drag.current) return;
    suppressClick.current = drag.current?.moved ?? false;
    drag.current = null;
    setWalking(false);
  };
  const keyboardMove = (event: KeyboardEvent<HTMLButtonElement>) => {
    const steps: Record<string, [number, number]> = { ArrowLeft: [-24, 0], ArrowRight: [24, 0], ArrowUp: [0, -24], ArrowDown: [0, 24] };
    const step = steps[event.key];
    if (!step) return;
    event.preventDefault();
    const rect = host.current?.getBoundingClientRect();
    if (rect) { setPosition(bounded(rect.x + step[0], rect.y + step[1])); setGaze(Math.sign(step[0]) * 5); setJumping(true); }
  };
  const speak = () => {
    if (suppressClick.current) { suppressClick.current = false; return; }
    wake();
    setJumping(true);
    setTalking(true);
    setMsg((cur) => {
      let next = PHRASES[Math.floor(Math.random() * PHRASES.length)];
      if (next === cur) next = PHRASES[(PHRASES.indexOf(next) + 1) % PHRASES.length];
      return next;
    });
  };
  if (!enabled || ['/', '/auth', '/privacidad', '/terminos', '/reset-password', '/pro', '/empresas', '/pitch', '/libros', '/emprendedores', '/prensa', '/calculadora-notas', '/calculadora-precios', '/codigo-qr', '/cuenta-de-cobro', '/gratis', '/puente'].includes(pathname)) return null;
  return (
    <div ref={host}  className={`floating-isabot ${walking ? "fib-walking" : ""} ${jumping ? "fib-jumping" : ""} ${talking ? "fib-talking" : ""} ${sleeping ? "fib-sleeping" : ""} ${stroll ? "fib-stroll" : ""}`} style={position ? { left: position.x, top: position.y, right: "auto", bottom: "auto" } : undefined}>
      {msg && (
        <Button variant="ghost" className="fib-bubble" role="status" onClick={() => setMsg(null)}>{msg}</Button>
      )}
      <Button variant="ghost" type="button" className="fib-btn" onClick={speak} onPointerDown={startDrag} onPointerMove={moveDrag} onPointerUp={stopDrag} onPointerCancel={stopDrag} onLostPointerCapture={stopDrag} onKeyDown={keyboardMove} aria-label="IsaBot: dame una frase motivadora" title="IsaBot: arrastrar, saltar y conversar">
        <span className="fib-character" aria-hidden="true">
          <img className="fib-sprite" src={sleeping ? SPRITES[who].sleep : (jumping || talking) ? SPRITES[who].happy : SPRITES[who].idle} alt="" draggable={false} style={{ transform: `scaleX(${gaze < -2 ? -1 : 1})` }} />
          {sleeping && <span className="fib-zzz">z<i>z</i><b>Z</b></span>}
        </span>
      </Button>
      <Button variant="secondary" size="sm" type="button" className="fib-swap" onClick={swap} aria-label={`Cambiar a ${SPRITES[who === "bot" ? "isa" : "bot"].name}`} title="Cambiar personaje">
        ⇄ {SPRITES[who === "bot" ? "isa" : "bot"].name}
      </Button>
    </div>
  );
}
