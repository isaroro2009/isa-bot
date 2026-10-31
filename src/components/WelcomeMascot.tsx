import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { Eraser, Pencil, RotateCcw, Save, Shirt, Sparkles, Trash2, Undo2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import body from "@/assets/isabot-animation-body.png";
import "./welcome-mascot.css";

const colors = ["--mascot-mouth", "--haven-gold", "--mascot-glow", "--haven-purple", "--mascot-ink", "--card"] as const;
type Color = typeof colors[number];
type Stroke = { points: [number, number][]; color: Color; width: number };
type Look = { hat: "none" | "beret" | "crown" | "wizard"; outfit: "none" | "scarf" | "shirt"; color: Color; strokes: Stroke[] };
const initial: Look = { hat: "none", outfit: "none", color: "--mascot-mouth", strokes: [] };
const colorStyle = (color: Color) => ({ "--wm-color": `var(${color})` }) as CSSProperties;

function Mascot({ look, edit = false, tool = "pencil", brush = 10, onChange }: { look: Look; edit?: boolean; tool?: "pencil" | "eraser"; brush?: number; onChange?: (look: Look) => void }) {
  const stage = useRef<HTMLDivElement>(null);
  const eyes = useRef<SVGGElement>(null);
  const drawing = useRef(false);
  useEffect(() => {
    const follow = (e: globalThis.PointerEvent) => {
      const rect = stage.current?.getBoundingClientRect();
      if (!rect || !eyes.current) return;
      const dx = e.clientX - rect.left - rect.width * .46;
      const dy = e.clientY - rect.top - rect.height * .32;
      const distance = Math.max(1, Math.hypot(dx, dy));
      const amount = Math.min(14, distance / 9);
      eyes.current.setAttribute("transform", `translate(${dx / distance * amount} ${dy / distance * amount})`);
    };
    window.addEventListener("pointermove", follow, { passive: true });
    return () => window.removeEventListener("pointermove", follow);
  }, []);
  const point = (e: PointerEvent<SVGSVGElement>): [number, number] => {
    const r = e.currentTarget.getBoundingClientRect();
    return [Math.max(0, Math.min(768, (e.clientX - r.left) / r.width * 768)), Math.max(0, Math.min(1102, (e.clientY - r.top) / r.height * 1102))];
  };
  const start = (e: PointerEvent<SVGSVGElement>) => {
    if (!edit || !onChange || e.button !== 0) return;
    e.preventDefault();
    if (tool === "eraser") {
      const p = point(e);
      onChange({ ...look, strokes: look.strokes.filter(s => !s.points.some(([x, y]) => Math.hypot(x - p[0], y - p[1]) < 45)) });
      return;
    }
    if (look.strokes.length >= 150) return;
    drawing.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    onChange({ ...look, strokes: [...look.strokes, { points: [point(e)], color: look.color, width: brush }] });
  };
  const move = (e: PointerEvent<SVGSVGElement>) => {
    if (!drawing.current || !onChange) return;
    const last = look.strokes.at(-1);
    if (!last || last.points.length >= 1200) return;
    onChange({ ...look, strokes: [...look.strokes.slice(0, -1), { ...last, points: [...last.points, point(e)] }] });
  };
  return <div className="wm-stage" ref={stage} style={colorStyle(look.color)} role="img" aria-label="IsaBot personalizada">
    <img src={body} alt="" draggable={false} />
    <svg viewBox="0 0 768 1102" aria-label={edit ? "Lienzo para dibujar sobre IsaBot" : undefined} onPointerDown={start} onPointerMove={move} onPointerUp={() => { drawing.current = false; }} onPointerCancel={() => { drawing.current = false; }}>
      <g className="wm-face">
        <g className="wm-eye"><ellipse className="wm-eye-white" cx="270" cy="355" rx="38" ry="48" /><ellipse className="wm-eye-white" cx="433" cy="332" rx="38" ry="48" />
          <g ref={eyes}><ellipse className="wm-pupil" cx="270" cy="355" rx="23" ry="31" /><ellipse className="wm-pupil" cx="433" cy="332" rx="23" ry="31" /><circle className="wm-shine" cx="262" cy="343" r="8" /><circle className="wm-shine" cx="425" cy="320" r="8" /></g>
        </g>
        <path className="wm-mouth" d="M324 427 Q356 448 389 416 Q388 478 357 477 Q327 476 324 427Z" />
      </g>
      {look.outfit === "shirt" && <g><path className="wm-cloth" d="M195 628 L250 591 Q359 629 494 573 L563 615 L537 685 L495 669 L511 827 Q345 925 184 831 L208 709 L158 734 L122 677Z" /><path className="wm-trim" d="M265 602 Q360 657 480 585 L465 620 Q366 693 281 643Z" /><path className="wm-gold" d="M351 710 L368 746 L408 747 L378 774 L388 814 L351 793 L316 815 L324 775 L294 749 L334 746Z" /></g>}
      {look.outfit === "scarf" && <g><path className="wm-cloth" d="M208 553 Q352 614 504 539 L514 581 Q361 658 204 600Z" /><path className="wm-cloth" d="M430 594 L494 580 L502 778 L456 758 L431 785Z" /><path className="wm-trim" d="M446 709 L500 699 L501 723 L450 734Z" /></g>}
      {look.hat === "beret" && <g><path className="wm-cloth" d="M171 211 Q135 111 300 117 Q479 78 560 185 Q430 240 171 211Z" /><path className="wm-cloth" d="M160 205 Q366 181 545 176 L542 204 Q363 215 170 233Z" /></g>}
      {look.hat === "crown" && <path className="wm-gold" d="M216 193 L194 95 L273 137 L331 60 L394 126 L478 71 L470 170 Q340 211 216 193Z" />}
      {look.hat === "wizard" && <g><path className="wm-cloth" d="M225 195 L342 6 L470 159Z" /><ellipse className="wm-cloth" cx="348" cy="191" rx="211" ry="35" transform="rotate(-8 348 191)" /><path className="wm-gold" d="M338 83 L348 103 L371 106 L353 121 L356 143 L337 133 L317 144 L321 122 L305 107 L329 103Z" /></g>}
      {look.strokes.map((s, i) => <polyline key={i} points={s.points.map(p => p.join(",")).join(" ")} fill="none" stroke={`var(${s.color})`} strokeWidth={s.width} strokeLinecap="round" strokeLinejoin="round" />)}
    </svg>
  </div>;
}

export function WelcomeMascot({ userId }: { userId?: string }) {
  const [look, setLook] = useState<Look>(initial);
  const [draft, setDraft] = useState<Look>(initial);
  const [open, setOpen] = useState(false);
  const [tool, setTool] = useState<"pencil" | "eraser">("pencil");
  const [brush, setBrush] = useState(10);
  const [error, setError] = useState(false);
  const key = `isabot-welcome-mascot:${userId ?? "guest"}`;
  useEffect(() => {
    setLook(initial);
    try {
      const raw = localStorage.getItem(key);
      if (!raw || raw.length > 1500000) return;
      const value = JSON.parse(raw) as Look;
      if (!["none", "beret", "crown", "wizard"].includes(value.hat) || !["none", "scarf", "shirt"].includes(value.outfit) || !colors.includes(value.color) || !Array.isArray(value.strokes)) return;
      if (value.strokes.length > 150 || value.strokes.some(s => !colors.includes(s.color) || !Number.isFinite(s.width) || s.width < 1 || s.width > 30 || !Array.isArray(s.points) || s.points.length > 1200 || s.points.some(p => !Array.isArray(p) || p.length !== 2 || !p.every(Number.isFinite)))) return;
      setLook(value);
    } catch { /* A corrupt local drawing must not affect the chat. */ }
  }, [key]);
  const save = () => {
    try { localStorage.setItem(key, JSON.stringify(draft)); setLook(draft); setOpen(false); setError(false); }
    catch { setError(true); }
  };
  return <div className="welcome-mascot">
    <Mascot look={look} />
    <Button variant="ghost" size="sm" className="wm-edit-trigger" onClick={() => { setDraft(look); setError(false); setOpen(true); }}><Sparkles /> Personalizar IsaBot</Button>
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="wm-dialog">
        <DialogHeader><DialogTitle>Tu IsaBot, a tu estilo</DialogTitle><DialogDescription>Dibujo y vestuario</DialogDescription></DialogHeader>
        <div className="wm-editor">
          <Mascot look={draft} edit tool={tool} brush={brush} onChange={setDraft} />
          <div className="wm-controls">
            <fieldset><legend>Sombrero</legend><div className="wm-options">{([ ["none", "Sin sombrero"], ["beret", "Boina"], ["crown", "Corona"], ["wizard", "Maga"] ] as const).map(([hat, label]) => <Button key={hat} variant="outline" size="sm" aria-pressed={draft.hat === hat} onClick={() => setDraft({ ...draft, hat })}>{label}</Button>)}</div></fieldset>
            <fieldset><legend>Vestuario</legend><div className="wm-options">{([ ["none", "Original"], ["scarf", "Bufanda"], ["shirt", "Camiseta"] ] as const).map(([outfit, label]) => <Button key={outfit} variant="outline" size="sm" aria-pressed={draft.outfit === outfit} onClick={() => setDraft({ ...draft, outfit })}><Shirt />{label}</Button>)}</div></fieldset>
            <fieldset><legend>Color</legend><div className="wm-options wm-swatches">{colors.map((color, i) => <Button key={color} style={colorStyle(color)} aria-label={["Rosa", "Dorado", "Turquesa", "Lila", "Tinta", "Claro"][i]} title={["Rosa", "Dorado", "Turquesa", "Lila", "Tinta", "Claro"][i]} aria-pressed={draft.color === color} onClick={() => setDraft({ ...draft, color })} />)}</div></fieldset>
            <fieldset><legend>Dibujo libre</legend><div className="wm-options"><Button variant="outline" size="icon" title="Lápiz" aria-label="Lápiz" aria-pressed={tool === "pencil"} onClick={() => setTool("pencil")}><Pencil /></Button><Button variant="outline" size="icon" title="Borrar trazo" aria-label="Borrar trazo" aria-pressed={tool === "eraser"} onClick={() => setTool("eraser")}><Eraser /></Button><Button variant="outline" size="icon" title="Deshacer trazo" aria-label="Deshacer trazo" disabled={!draft.strokes.length} onClick={() => setDraft({ ...draft, strokes: draft.strokes.slice(0, -1) })}><Undo2 /></Button><Button variant="outline" size="icon" title="Limpiar dibujo" aria-label="Limpiar dibujo" disabled={!draft.strokes.length} onClick={() => setDraft({ ...draft, strokes: [] })}><Trash2 /></Button></div></fieldset>
            <label className="text-sm text-muted-foreground">Grosor<input className="wm-brush" type="range" aria-label="Grosor del lápiz" min="3" max="30" value={brush} onChange={e => setBrush(Number(e.target.value))} /></label>
            <Button variant="ghost" size="sm" onClick={() => setDraft(initial)}><RotateCcw /> Restaurar original</Button>
          </div>
        </div>
        <div className="wm-footer"><small role="status">{error ? "No se pudo guardar: revisa el espacio de tu navegador." : "Se guarda en este navegador para tu cuenta."}</small><Button onClick={save}><Save /> Guardar estilo</Button></div>
      </DialogContent>
    </Dialog>
  </div>;
}