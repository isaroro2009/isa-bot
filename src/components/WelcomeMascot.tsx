import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { Download, Eraser, Pencil, RotateCcw, Save, Shuffle, Sparkles, Trash2, Undo2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import "./welcome-mascot.css";

const EYES = ["bars", "dots", "rings", "happy", "closed", "wink"] as const;
const MOUTHS = ["line", "smile", "wave"] as const;
const BLUSH = ["lines", "soft", "subtle"] as const;
const SHAPES = ["bunny", "cat", "drop", "bear"] as const;
const COLORS = ["--wm-sky", "--wm-pink", "--wm-mint", "--wm-lilac", "--wm-butter", "--wm-peach"] as const;
const ACCS = ["hat", "bow", "scarf", "glasses"] as const;
const STATES = ["normal", "happy", "surprised", "sleepy", "angry"] as const;
const INKS = ["--wm-ink", "--wm-pink", "--wm-sky", "--wm-mint", "--wm-butter", "--wm-white"] as const;

type Stroke = { points: [number, number][]; color: string; width: number };
type Look = {
  eyes: typeof EYES[number]; eyeSize: number; eyeSpacing: number; eyeHeight: number;
  mouth: typeof MOUTHS[number]; mouthSize: number;
  blush: boolean; blushStyle: typeof BLUSH[number]; blushIntensity: number;
  shape: typeof SHAPES[number]; color: typeof COLORS[number];
  accessories: typeof ACCS[number][]; state: typeof STATES[number];
  strokes: Stroke[];
};
const initial: Look = { eyes: "bars", eyeSize: 1.3, eyeSpacing: 1, eyeHeight: 0, mouth: "wave", mouthSize: 1, blush: true, blushStyle: "soft", blushIntensity: 0.65, shape: "bunny", color: "--wm-sky", accessories: [], state: "normal", strokes: [] };
const pick = <T,>(a: readonly T[]) => a[Math.floor(Math.random() * a.length)];
const LABELS: Record<string, string> = { bunny: "Conejito", cat: "Gatito", drop: "Gotita", bear: "Osito", hat: "Gorro", bow: "Moño", scarf: "Bufanda", glasses: "Gafas", normal: "Normal", happy: "Feliz", surprised: "Sorprendida", sleepy: "Dormida", angry: "Enojada", line: "Recta", smile: "Sonrisa", wave: "Ondulada", lines: "Rayitas", soft: "Suave", subtle: "Sutil" };

function sanitize(v: unknown): Look | null {
  if (!v || typeof v !== "object") return null;
  const l = { ...initial, ...(v as Partial<Look>) };
  const num = (n: unknown, lo: number, hi: number) => typeof n === "number" && Number.isFinite(n) && n >= lo && n <= hi;
  if (!EYES.includes(l.eyes) || !MOUTHS.includes(l.mouth) || !BLUSH.includes(l.blushStyle) || !SHAPES.includes(l.shape) || !COLORS.includes(l.color) || !STATES.includes(l.state)) return null;
  if (!num(l.eyeSize, .5, 2) || !num(l.eyeSpacing, .5, 1.6) || !num(l.eyeHeight, -1, 1) || !num(l.mouthSize, .5, 2) || !num(l.blushIntensity, 0, 1)) return null;
  if (!Array.isArray(l.accessories) || l.accessories.some(a => !ACCS.includes(a))) return null;
  if (!Array.isArray(l.strokes) || l.strokes.length > 150 || l.strokes.some(s => !INKS.includes(s.color as never) || !num(s.width, 1, 30) || !Array.isArray(s.points) || s.points.length > 1200)) return null;
  return l;
}

function Ears({ shape }: { shape: Look["shape"] }) {
  if (shape === "bunny") return <path className="wm-body" d="M118 170 Q92 60 140 52 Q180 48 186 150 Z M214 150 Q222 48 262 52 Q308 60 282 170 Z" />;
  if (shape === "cat") return <path className="wm-body" d="M92 190 L110 78 L190 140 Z M210 140 L290 78 L308 190 Z" />;
  if (shape === "bear") return <><circle className="wm-body" cx="102" cy="140" r="42" /><circle className="wm-body" cx="298" cy="140" r="42" /></>;
  return null;
}

function Eye({ x, y, s, kind }: { x: number; y: number; s: number; kind: string }) {
  if (kind === "dots") return <circle className="wm-ink" cx={x} cy={y} r={9 * s} />;
  if (kind === "rings") return <><circle className="wm-ink" cx={x} cy={y} r={17 * s} /><circle className="wm-shine" cx={x - 5 * s} cy={y - 6 * s} r={5 * s} /></>;
  if (kind === "happy") return <path className="wm-line" d={`M${x - 16 * s} ${y + 6} Q${x} ${y - 16 * s} ${x + 16 * s} ${y + 6}`} />;
  if (kind === "closed") return <path className="wm-line" d={`M${x - 16 * s} ${y} H${x + 16 * s}`} />;
  return <rect className="wm-ink" x={x - 11 * s} y={y - 22 * s} width={22 * s} height={44 * s} rx={11 * s} />;
}

function Mascot({ look, edit = false, tool = "pencil", ink = "--wm-ink", brush = 6, onChange, svgRef }: { look: Look; edit?: boolean; tool?: "pencil" | "eraser"; ink?: string; brush?: number; onChange?: (l: Look) => void; svgRef?: React.Ref<SVGSVGElement> }) {
  const stage = useRef<HTMLDivElement>(null);
  const eyes = useRef<SVGGElement>(null);
  const drawing = useRef(false);
  const [squish, setSquish] = useState(false);
  const [blink, setBlink] = useState(false);
  useEffect(() => {
    const follow = (e: globalThis.PointerEvent) => {
      const r = stage.current?.getBoundingClientRect();
      if (!r || !eyes.current) return;
      const dx = e.clientX - r.left - r.width / 2, dy = e.clientY - r.top - r.height * .6;
      const d = Math.max(1, Math.hypot(dx, dy)), a = Math.min(12, d / 12);
      eyes.current.setAttribute("transform", `translate(${dx / d * a} ${dy / d * a * .7})`);
    };
    window.addEventListener("pointermove", follow, { passive: true });
    let t: ReturnType<typeof setTimeout>;
    const loop = () => { t = setTimeout(() => { setBlink(true); setTimeout(() => setBlink(false), 140); loop(); }, 2500 + Math.random() * 3500); };
    loop();
    return () => { window.removeEventListener("pointermove", follow); clearTimeout(t); };
  }, []);

  const st = look.state;
  let kind: string = look.eyes;
  if (st === "happy") kind = "happy"; else if (st === "sleepy") kind = "closed"; else if (st === "surprised") kind = "rings";
  if (blink && kind !== "closed" && kind !== "happy") kind = "closed";
  const s = look.eyeSize, gap = 62 * look.eyeSpacing, ey = 250 + look.eyeHeight * 30;
  const left = <Eye x={200 - gap} y={ey} s={s} kind={kind} />;
  const right = <Eye x={200 + gap} y={ey} s={s} kind={look.eyes === "wink" && kind === "wink" ? "happy" : kind} />;
  const m = look.mouthSize, my = ey + 50;
  const mouth = st === "surprised" ? <ellipse className="wm-ink" cx="200" cy={my} rx={9 * m} ry={12 * m} />
    : st === "angry" ? <path className="wm-line" d={`M${200 - 16 * m} ${my + 6} Q200 ${my - 8} ${200 + 16 * m} ${my + 6}`} />
    : look.mouth === "line" ? <path className="wm-line" d={`M${200 - 14 * m} ${my} H${200 + 14 * m}`} />
    : look.mouth === "smile" ? <path className="wm-line" d={`M${200 - 16 * m} ${my - 4} Q200 ${my + 14 * m} ${200 + 16 * m} ${my - 4}`} />
    : <path className="wm-line" d={`M${200 - 24 * m} ${my - 3} q${6 * m} ${10 * m} ${12 * m} 0 q${6 * m} ${10 * m} ${12 * m} 0 q${6 * m} ${10 * m} ${12 * m} 0 q${6 * m} ${10 * m} ${12 * m} 0`} />;
  const bx = gap + 42, by = ey + 34, bo = look.blushIntensity;
  const blush = look.blush && (look.blushStyle === "lines"
    ? [-1, 1].map(k => <path key={k} className="wm-blush-line" style={{ opacity: bo }} d={`M${200 + k * bx - 14} ${by + 6} l8 -12 M${200 + k * bx - 2} ${by + 6} l8 -12 M${200 + k * bx + 10} ${by + 6} l8 -12`} />)
    : [-1, 1].map(k => <ellipse key={k} className="wm-blush" style={{ opacity: bo * (look.blushStyle === "subtle" ? .5 : 1) }} cx={200 + k * bx} cy={by} rx="24" ry="13" />));
  const acc = look.accessories;

  const point = (e: PointerEvent<SVGSVGElement>): [number, number] => { const r = e.currentTarget.getBoundingClientRect(); return [Math.round((e.clientX - r.left) / r.width * 400), Math.round((e.clientY - r.top) / r.height * 400)]; };
  const start = (e: PointerEvent<SVGSVGElement>) => {
    if (!edit || !onChange) { setSquish(true); setTimeout(() => setSquish(false), 260); return; }
    if (e.button !== 0) return;
    e.preventDefault();
    if (tool === "eraser") { const p = point(e); onChange({ ...look, strokes: look.strokes.filter(x => !x.points.some(([a, b]) => Math.hypot(a - p[0], b - p[1]) < 20)) }); return; }
    if (look.strokes.length >= 150) return;
    drawing.current = true; e.currentTarget.setPointerCapture(e.pointerId);
    onChange({ ...look, strokes: [...look.strokes, { points: [point(e)], color: ink, width: brush }] });
  };
  const move = (e: PointerEvent<SVGSVGElement>) => {
    if (!drawing.current || !onChange) return;
    const last = look.strokes.at(-1); if (!last || last.points.length >= 1200) return;
    onChange({ ...look, strokes: [...look.strokes.slice(0, -1), { ...last, points: [...last.points, point(e)] }] });
  };

  return <div className={`wm-stage${squish ? " wm-squish" : ""}${edit ? " wm-editing" : ""}`} ref={stage} style={{ "--wm-color": `var(${look.color})` } as CSSProperties}>
    <svg ref={svgRef} viewBox="0 0 400 400" role="img" aria-label="Mascota de bienvenida" onPointerDown={start} onPointerMove={move} onPointerUp={() => { drawing.current = false; }} onPointerCancel={() => { drawing.current = false; }}>
      <g className="wm-figure">
        <Ears shape={look.shape} />
        {acc.includes("bow") && <path className="wm-acc-pink" d="M200 150 L160 126 L162 176 Z M200 150 L240 126 L238 176 Z" />}
        <path className="wm-body" d="M200 140 C300 140 360 220 360 285 C360 345 290 372 200 372 C110 372 40 345 40 285 C40 220 100 140 200 140 Z" />
        {acc.includes("hat") && <g><path className="wm-acc-gold" d="M150 160 L200 40 L250 160 Z" /><circle className="wm-acc-pink" cx="200" cy="40" r="12" /></g>}
        {acc.includes("bow") && <circle className="wm-acc-pink" cx="200" cy="150" r="10" />}
        {acc.includes("scarf") && <path className="wm-acc-pink" d="M70 330 Q200 372 330 330 L326 352 Q200 392 74 352 Z M240 352 L280 345 L274 392 L246 388 Z" />}
        {blush}
        <g ref={eyes}>{left}{right}{st === "angry" && <path className="wm-line" d={`M${200 - gap - 18} ${ey - 34} L${200 - gap + 14} ${ey - 24} M${200 + gap + 18} ${ey - 34} L${200 + gap - 14} ${ey - 24}`} />}</g>
        {acc.includes("glasses") && <g className="wm-glasses"><circle cx={200 - gap} cy={ey} r="34" /><circle cx={200 + gap} cy={ey} r="34" /><path d={`M${200 - gap + 34} ${ey} H${200 + gap - 34}`} /></g>}
        {mouth}
        {st === "sleepy" && <text className="wm-zzz" x="300" y="170">z z</text>}
      </g>
      {look.strokes.map((x, i) => <polyline key={i} points={x.points.map(p => p.join(",")).join(" ")} fill="none" stroke={`var(${x.color})`} strokeWidth={x.width} strokeLinecap="round" strokeLinejoin="round" />)}
    </svg>
  </div>;
}

function Opt<T extends string>({ items, value, onPick, render }: { items: readonly T[]; value: T; onPick: (v: T) => void; render?: (v: T) => React.ReactNode }) {
  return <div className="wm-options">{items.map(i => <Button key={i} variant="outline" size="sm" aria-pressed={value === i} onClick={() => onPick(i)}>{render ? render(i) : LABELS[i] ?? i}</Button>)}</div>;
}
const EYE_ICONS: Record<string, string> = { bars: "▮▮", dots: "••", rings: "◉◉", happy: "^^", closed: "——", wink: "^▮" };

export function WelcomeMascot({ userId }: { userId?: string }) {
  const [look, setLook] = useState<Look>(initial);
  const [draft, setDraftRaw] = useState<Look>(initial);
  const [history, setHistory] = useState<Look[]>([]);
  const [open, setOpen] = useState(false);
  const [tool, setTool] = useState<"pencil" | "eraser">("pencil");
  const [ink, setInk] = useState<string>("--wm-ink");
  const [error, setError] = useState(false);
  const svg = useRef<SVGSVGElement>(null);
  const key = `isabot-welcome-mascot-v2:${userId ?? "guest"}`;

  useEffect(() => {
    setLook(initial);
    try { const raw = localStorage.getItem(key); if (raw && raw.length < 1500000) { const v = sanitize(JSON.parse(raw)); if (v) setLook(v); } } catch { /* corrupt data ignored */ }
  }, [key]);

  const setDraft = (next: Look) => { setHistory(h => [...h.slice(-40), draft]); setDraftRaw(next); };
  const up = (p: Partial<Look>) => setDraft({ ...draft, ...p });
  const undo = () => setHistory(h => { if (!h.length) return h; setDraftRaw(h[h.length - 1]); return h.slice(0, -1); });
  const surprise = () => up({ eyes: pick(EYES), eyeSize: .9 + Math.random() * .7, eyeSpacing: .8 + Math.random() * .5, mouth: pick(MOUTHS), blush: Math.random() > .3, blushStyle: pick(BLUSH), shape: pick(SHAPES), color: pick(COLORS), accessories: ACCS.filter(() => Math.random() > .7), state: "normal" });
  const save = () => { try { localStorage.setItem(key, JSON.stringify(draft)); setLook(draft); setOpen(false); setError(false); } catch { setError(true); } };
  const exportPng = () => {
    const src = svg.current; if (!src) return;
    const clone = src.cloneNode(true) as SVGSVGElement;
    const a = src.querySelectorAll("*"), b = clone.querySelectorAll("*");
    a.forEach((el, i) => { const cs = getComputedStyle(el); const t = b[i] as SVGElement; t.setAttribute("fill", cs.fill); t.setAttribute("stroke", cs.stroke); t.setAttribute("stroke-width", cs.strokeWidth); t.setAttribute("opacity", cs.opacity); });
    clone.setAttribute("width", "800"); clone.setAttribute("height", "800");
    const img = new Image();
    img.onload = () => { const c = document.createElement("canvas"); c.width = c.height = 800; c.getContext("2d")!.drawImage(img, 0, 0); const l = document.createElement("a"); l.download = "mi-mascota.png"; l.href = c.toDataURL("image/png"); l.click(); };
    img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(new XMLSerializer().serializeToString(clone));
  };
  const toggleAcc = (a: typeof ACCS[number]) => up({ accessories: draft.accessories.includes(a) ? draft.accessories.filter(x => x !== a) : [...draft.accessories, a] });
  const row = (label: string, value: number, min: number, max: number, on: (n: number) => void) => <label className="wm-slider"><span>{label}<em>{value.toFixed(2)}</em></span><Slider min={min} max={max} step={0.05} value={[value]} onValueChange={([n]) => setDraftRaw({ ...draft, ...{} }) || on(n)} /></label>;

  return <div className="welcome-mascot">
    <Mascot look={look} />
    <small className="wm-hint">Toca para apretarla</small>
    <Button variant="ghost" size="sm" className="wm-edit-trigger" onClick={() => { setDraftRaw(look); setHistory([]); setError(false); setOpen(true); }}><Sparkles /> Personalizar</Button>
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="wm-dialog">
        <DialogHeader><DialogTitle>Crea tu mascota</DialogTitle><DialogDescription>Cara, cuerpo, expresiones y dibujo libre</DialogDescription></DialogHeader>
        <div className="wm-toolbar">
          <Button variant="outline" size="sm" onClick={surprise}><Shuffle /> Sorpréndeme</Button>
          <Button variant="outline" size="sm" disabled={!history.length} onClick={undo}><Undo2 /> Deshacer</Button>
          <Button variant="outline" size="sm" onClick={exportPng}><Download /> Exportar PNG</Button>
        </div>
        <div className="wm-editor">
          <div className="wm-canvas">
            <Mascot look={draft} edit tool={tool} ink={ink} onChange={setDraft} svgRef={svg} />
            <div className="wm-options wm-draw">
              <Button variant="outline" size="icon" aria-label="Lápiz" aria-pressed={tool === "pencil"} onClick={() => setTool("pencil")}><Pencil /></Button>
              <Button variant="outline" size="icon" aria-label="Borrar trazo" aria-pressed={tool === "eraser"} onClick={() => setTool("eraser")}><Eraser /></Button>
              <Button variant="outline" size="icon" aria-label="Limpiar dibujo" disabled={!draft.strokes.length} onClick={() => up({ strokes: [] })}><Trash2 /></Button>
              {INKS.map(c => <button key={c} className="wm-swatch" style={{ "--wm-color": `var(${c})` } as CSSProperties} aria-label="Color de lápiz" aria-pressed={ink === c} onClick={() => { setInk(c); setTool("pencil"); }} />)}
            </div>
          </div>
          <Tabs defaultValue="face" className="wm-tabs">
            <TabsList className="w-full"><TabsTrigger value="face">Cara</TabsTrigger><TabsTrigger value="body">Cuerpo</TabsTrigger><TabsTrigger value="states">Estados</TabsTrigger></TabsList>
            <TabsContent value="face" className="wm-panel">
              <h4>Ojos</h4>
              <Opt items={EYES} value={draft.eyes} onPick={eyes => up({ eyes })} render={v => EYE_ICONS[v]} />
              {row("Tamaño", draft.eyeSize, .5, 2, eyeSize => setDraftRaw({ ...draft, eyeSize }))}
              {row("Separación", draft.eyeSpacing, .5, 1.6, eyeSpacing => setDraftRaw({ ...draft, eyeSpacing }))}
              {row("Altura", draft.eyeHeight, -1, 1, eyeHeight => setDraftRaw({ ...draft, eyeHeight }))}
              <h4>Boca</h4>
              <Opt items={MOUTHS} value={draft.mouth} onPick={mouth => up({ mouth })} />
              {row("Tamaño", draft.mouthSize, .5, 2, mouthSize => setDraftRaw({ ...draft, mouthSize }))}
              <label className="wm-switch"><span>Rubor</span><Switch checked={draft.blush} onCheckedChange={blush => up({ blush })} /></label>
              {draft.blush && <><Opt items={BLUSH} value={draft.blushStyle} onPick={blushStyle => up({ blushStyle })} />{row("Intensidad", draft.blushIntensity, 0, 1, blushIntensity => setDraftRaw({ ...draft, blushIntensity }))}</>}
            </TabsContent>
            <TabsContent value="body" className="wm-panel">
              <h4>Forma</h4>
              <Opt items={SHAPES} value={draft.shape} onPick={shape => up({ shape })} />
              <h4>Color</h4>
              <div className="wm-options">{COLORS.map(c => <button key={c} className="wm-swatch wm-swatch-lg" style={{ "--wm-color": `var(${c})` } as CSSProperties} aria-label="Color del cuerpo" aria-pressed={draft.color === c} onClick={() => up({ color: c })} />)}</div>
              <h4>Accesorios</h4>
              <div className="wm-options">{ACCS.map(a => <Button key={a} variant="outline" size="sm" aria-pressed={draft.accessories.includes(a)} onClick={() => toggleAcc(a)}>{LABELS[a]}</Button>)}</div>
            </TabsContent>
            <TabsContent value="states" className="wm-panel">
              <h4>Expresión</h4>
              <Opt items={STATES} value={draft.state} onPick={state => up({ state })} />
            </TabsContent>
          </Tabs>
        </div>
        <div className="wm-footer">
          <Button variant="ghost" size="sm" onClick={() => setDraft(initial)}><RotateCcw /> Restaurar</Button>
          <small role="status">{error ? "No se pudo guardar en este navegador." : "Se guarda en este navegador para tu cuenta."}</small>
          <Button onClick={save}><Save /> Guardar</Button>
        </div>
      </DialogContent>
    </Dialog>
  </div>;
}
