import {
  AlignCenter, AlignLeft, AlignRight, ArrowDownToLine, ArrowUpToLine, Bold, CaseUpper, ChevronDown, ChevronUp,
  Copy, Download, Eraser, Eye, EyeOff, FlipHorizontal2, FlipVertical2, ImagePlus, Italic, LayoutTemplate, Layers, Lock,
  Maximize2, Minus, PaintBucket, Plus, Redo2, Search, Shapes, Sparkles, Trash2, Type, Underline, Undo2, Unlock, Upload, X,
  ZoomIn, ZoomOut,
} from "lucide-react";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { uid, type DesignDoc, type DesignItem, type ShapeKind } from "./studio-model";
import { FONTS, SHAPES, compressImage, designToPdf, ensureFonts, fontStack, removeFlatBackground, renderDesign, shapePath, textHeight } from "./design-render";
import { BG_COLORS, GRADIENTS, PALETTE, SIZES, STICKERS, TEMPLATES, TEMPLATE_CATS, TEXT_PRESETS, TEXT_STYLES, cloneDoc } from "./design-templates";
import { DesignView, ItemView, bgCss, itemLabel } from "./DesignView";
import { downloadDataUrl } from "./studio-export";
import "./design-editor.css";

type Props = {
  doc: DesignDoc;
  onChange: (doc: DesignDoc) => void;
  onAiImage: (prompt: string) => Promise<string | null>;
  onAiText?: (prompt: string) => Promise<string | null>;
  title?: string;
};

type Panel = "templates" | "elements" | "text" | "uploads" | "background" | "ai" | "layers";
const RAIL: Array<{ key: Panel; label: string; icon: ReactNode }> = [
  { key: "templates", label: "Plantillas", icon: <LayoutTemplate /> },
  { key: "elements", label: "Elementos", icon: <Shapes /> },
  { key: "text", label: "Texto", icon: <Type /> },
  { key: "uploads", label: "Subidos", icon: <Upload /> },
  { key: "background", label: "Fondo", icon: <PaintBucket /> },
  { key: "ai", label: "Magia IA", icon: <Sparkles /> },
  { key: "layers", label: "Capas", icon: <Layers /> },
];

type Handle = "nw" | "n" | "ne" | "e" | "se" | "s" | "sw" | "w";
const HANDLES: Handle[] = ["nw", "n", "ne", "e", "se", "s", "sw", "w"];

const isTyping = (t: EventTarget | null) => {
  const el = t as HTMLElement | null;
  return !!el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.tagName === "SELECT" || el.isContentEditable);
};

function withTextHeight(it: DesignItem): DesignItem {
  return it.type === "text" ? { ...it, h: textHeight(it) } : it;
}

/* ───────────────── Selector de color ───────────────── */

function ColorPop({ value, onChange, docColors, label, allowNone }: {
  value?: string; onChange: (c: string | undefined) => void; docColors: string[]; label: string; allowNone?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: PointerEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    window.addEventListener("pointerdown", close);
    return () => window.removeEventListener("pointerdown", close);
  }, [open]);
  return (
    <div className="ds-pop-wrap" ref={ref}>
      <button className="ds-tb-btn" title={label} aria-label={label} onClick={() => setOpen((o) => !o)}>
        <span className="ds-swatch-dot" style={{ background: value || "transparent" }} data-none={!value || undefined} />
      </button>
      {open && (
        <div className="ds-pop">
          <p className="ds-pop-title">{label}</p>
          {docColors.length > 0 && (<>
            <p className="ds-pop-sub">En este diseño</p>
            <div className="ds-swatches">{docColors.map((c) => <button key={c} style={{ background: c }} onClick={() => onChange(c)} aria-label={c} />)}</div>
          </>)}
          <p className="ds-pop-sub">Colores</p>
          <div className="ds-swatches">{PALETTE.map((c) => <button key={c} style={{ background: c }} onClick={() => onChange(c)} aria-label={c} />)}</div>
          <div className="ds-pop-row">
            <input type="color" value={value && value.startsWith("#") && value.length === 7 ? value : "#000000"} onChange={(e) => onChange(e.target.value)} />
            <input className="ds-hex" value={value ?? ""} placeholder="#hex" onChange={(e) => onChange(e.target.value || undefined)} />
            {allowNone && <button className="ds-link" onClick={() => onChange(undefined)}>Quitar</button>}
          </div>
        </div>
      )}
    </div>
  );
}

function Pop({ label, icon, children, wide }: { label: string; icon: ReactNode; children: ReactNode; wide?: boolean }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: PointerEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    window.addEventListener("pointerdown", close);
    return () => window.removeEventListener("pointerdown", close);
  }, [open]);
  return (
    <div className="ds-pop-wrap" ref={ref}>
      <button className="ds-tb-btn text" onClick={() => setOpen((o) => !o)}>{icon}<span>{label}</span></button>
      {open && <div className={`ds-pop${wide ? " wide" : ""}`}>{children}</div>}
    </div>
  );
}

/* ───────────────── Editor ───────────────── */

export function DesignEditor({ doc, onChange, onAiImage, onAiText, title }: Props) {
  const [sel, setSel] = useState<string[]>([]);
  const [panel, setPanel] = useState<Panel | null>(() => (typeof window !== "undefined" && window.innerWidth < 860 ? null : "templates"));
  const [zoomPref, setZoomPref] = useState<number | null>(null);
  const [fit, setFit] = useState(0.5);
  const [editing, setEditing] = useState<string | null>(null);
  const [guides, setGuides] = useState<{ v: number[]; h: number[] }>({ v: [], h: [] });
  const [fontsTick, setFontsTick] = useState(0);
  const [uploads, setUploads] = useState<string[]>([]);
  const [tplCat, setTplCat] = useState(TEMPLATE_CATS[0]);
  const [query, setQuery] = useState("");
  const [aiPrompt, setAiPrompt] = useState("");
  const [aiTextPrompt, setAiTextPrompt] = useState("");
  const [aiBusy, setAiBusy] = useState<"img" | "txt" | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [hq, setHq] = useState(true);
  const [bgTol, setBgTol] = useState(40);
  const [bgBusy, setBgBusy] = useState(false);
  const [bgError, setBgError] = useState<string | null>(null);

  const docRef = useRef(doc);
  docRef.current = doc;
  const past = useRef<DesignDoc[]>([]);
  const future = useRef<DesignDoc[]>([]);
  const clip = useRef<DesignItem[]>([]);
  const wrapRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const zoom = zoomPref ?? fit;

  useEffect(() => {
    void ensureFonts().then(() => setFontsTick((t) => t + 1));
    const onLoad = () => setFontsTick((t) => t + 1);
    document.fonts?.addEventListener?.("loadingdone", onLoad);
    return () => document.fonts?.removeEventListener?.("loadingdone", onLoad);
  }, []);

  useLayoutEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      const r = el.getBoundingClientRect();
      setFit(Math.max(0.05, Math.min((r.width - 64) / doc.w, (r.height - 64) / doc.h)));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [doc.w, doc.h]);

  /* Historial */
  const commit = useCallback((next: DesignDoc, record = true) => {
    if (record) {
      past.current.push(docRef.current);
      if (past.current.length > 80) past.current.shift();
      future.current = [];
    }
    docRef.current = next;
    onChange(next);
  }, [onChange]);
  const snapshot = useCallback(() => {
    past.current.push(docRef.current);
    if (past.current.length > 80) past.current.shift();
    future.current = [];
  }, []);
  const undo = useCallback(() => {
    const prev = past.current.pop();
    if (!prev) return;
    future.current.push(docRef.current);
    docRef.current = prev;
    onChange(prev);
  }, [onChange]);
  const redo = useCallback(() => {
    const next = future.current.pop();
    if (!next) return;
    past.current.push(docRef.current);
    docRef.current = next;
    onChange(next);
  }, [onChange]);

  const items = doc.items;
  const selected = useMemo(() => items.filter((i) => sel.includes(i.id)), [items, sel]);
  const one = selected.length === 1 ? selected[0] : null;

  const patchItems = useCallback((ids: string[], p: Partial<DesignItem> | ((it: DesignItem) => Partial<DesignItem>), record = true) => {
    const d = docRef.current;
    commit({ ...d, items: d.items.map((i) => (ids.includes(i.id) ? withTextHeight({ ...i, ...(typeof p === "function" ? p(i) : p) }) : i)) }, record);
  }, [commit]);
  const patchSel = (p: Partial<DesignItem>) => patchItems(sel, p);

  const docColors = useMemo(() => {
    const s = new Set<string>();
    for (const i of items) for (const c of [i.fill, i.fill2, i.color, i.stroke, i.outline]) if (c && c.startsWith("#")) s.add(c.toLowerCase());
    if (doc.bg?.startsWith("#")) s.add(doc.bg.toLowerCase());
    return [...s].slice(0, 12);
  }, [items, doc.bg]);

  /* Añadir */
  const addItem = useCallback((p: Partial<DesignItem> & Pick<DesignItem, "type">, select = true) => {
    const d = docRef.current;
    const base = Math.min(d.w, d.h);
    const w = p.w ?? Math.round(base * 0.4), h = p.h ?? Math.round(base * 0.4);
    const it = withTextHeight({ id: uid(), x: Math.round((d.w - w) / 2), y: Math.round((d.h - h) / 2), w, h, ...p } as DesignItem);
    if (p.x === undefined) it.x = Math.round((d.w - it.w) / 2);
    if (p.y === undefined) it.y = Math.round((d.h - it.h) / 2);
    commit({ ...d, items: [...d.items, it] });
    if (select) setSel([it.id]);
    return it;
  }, [commit]);

  const addShape = (shape: ShapeKind) => {
    const base = Math.min(doc.w, doc.h);
    if (shape === "line") return addItem({ type: "shape", shape: "rect", w: Math.round(base * 0.5), h: Math.max(4, Math.round(base * 0.008)), fill: "#1F1B24", radius: 4, name: "Línea" });
    const w = Math.round(base * 0.36);
    addItem({ type: "shape", shape, w, h: shape === "arrow" ? Math.round(w * 0.5) : shape === "arch" ? Math.round(w * 1.3) : w, fill: "#6B4E8C", radius: shape === "rect" ? Math.round(w * 0.08) : 0 });
  };
  const addText = (p: Partial<DesignItem>) => {
    const size = Math.round((p.size ?? 48) * (Math.min(doc.w, doc.h) / 1080));
    addItem({ type: "text", color: "#1F1B24", align: "center", lh: 1.15, ...p, size, w: Math.round(doc.w * 0.7) });
  };
  const addEmoji = (emoji: string) => {
    const s = Math.round(Math.min(doc.w, doc.h) * 0.18);
    addItem({ type: "emoji", emoji, w: s, h: s });
  };
  const addImage = (src: string, iw = 1, ih = 1) => {
    const max = Math.min(doc.w, doc.h) * 0.6;
    const k = max / Math.max(iw, ih);
    addItem({ type: "image", src, w: Math.round(iw * k), h: Math.round(ih * k) });
  };

  async function onFiles(files: FileList | null) {
    if (!files) return;
    for (const file of Array.from(files).slice(0, 10)) {
      if (!file.type.startsWith("image/")) continue;
      try {
        setBusy("Subiendo imagen…");
        const { src, w, h } = await compressImage(file);
        setUploads((u) => [src, ...u]);
        addImage(src, w, h);
      } catch { /* archivo ilegible */ } finally { setBusy(null); }
    }
  }

  /* Ordenar, borrar, duplicar */
  const removeSel = useCallback(() => {
    if (!sel.length) return;
    const d = docRef.current;
    commit({ ...d, items: d.items.filter((i) => !sel.includes(i.id) || i.locked) });
    setSel([]);
  }, [sel, commit]);
  const duplicateSel = useCallback(() => {
    const d = docRef.current;
    const copies = d.items.filter((i) => sel.includes(i.id)).map((i) => ({ ...i, id: uid(), x: i.x + 24, y: i.y + 24, locked: false }));
    if (!copies.length) return;
    commit({ ...d, items: [...d.items, ...copies] });
    setSel(copies.map((c) => c.id));
  }, [sel, commit]);
  const reorder = (dir: "front" | "back" | "up" | "down") => {
    const d = docRef.current;
    const list = [...d.items];
    if (dir === "front" || dir === "back") {
      const moving = list.filter((i) => sel.includes(i.id)), rest = list.filter((i) => !sel.includes(i.id));
      commit({ ...d, items: dir === "front" ? [...rest, ...moving] : [...moving, ...rest] });
      return;
    }
    const idxs = list.map((i, k) => (sel.includes(i.id) ? k : -1)).filter((k) => k >= 0);
    if (dir === "up") for (const k of idxs.reverse()) { if (k < list.length - 1 && !sel.includes(list[k + 1].id)) [list[k], list[k + 1]] = [list[k + 1], list[k]]; }
    else for (const k of idxs) { if (k > 0 && !sel.includes(list[k - 1].id)) [list[k], list[k - 1]] = [list[k - 1], list[k]]; }
    commit({ ...d, items: list });
  };
  const alignPage = (where: "left" | "hcenter" | "right" | "top" | "vcenter" | "bottom") => {
    const d = docRef.current;
    patchItems(sel, (i) => {
      if (where === "left") return { x: 0 };
      if (where === "hcenter") return { x: Math.round((d.w - i.w) / 2) };
      if (where === "right") return { x: d.w - i.w };
      if (where === "top") return { y: 0 };
      if (where === "vcenter") return { y: Math.round((d.h - i.h) / 2) };
      return { y: d.h - i.h };
    });
  };

  /* Teclado */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (isTyping(e.target) || editing) return;
      const mod = e.metaKey || e.ctrlKey;
      if (mod && e.key.toLowerCase() === "z") { e.preventDefault(); if (e.shiftKey) redo(); else undo(); return; }
      if (mod && e.key.toLowerCase() === "y") { e.preventDefault(); redo(); return; }
      if (mod && e.key.toLowerCase() === "d") { e.preventDefault(); duplicateSel(); return; }
      if (mod && e.key.toLowerCase() === "c") { clip.current = docRef.current.items.filter((i) => sel.includes(i.id)); return; }
      if (mod && e.key.toLowerCase() === "v" && clip.current.length) {
        e.preventDefault();
        const d = docRef.current;
        const copies = clip.current.map((i) => ({ ...i, id: uid(), x: i.x + 32, y: i.y + 32 }));
        clip.current = copies;
        commit({ ...d, items: [...d.items, ...copies] });
        setSel(copies.map((c) => c.id));
        return;
      }
      if (mod && e.key.toLowerCase() === "a") { e.preventDefault(); setSel(docRef.current.items.filter((i) => !i.hidden).map((i) => i.id)); return; }
      if (!sel.length) return;
      if (e.key === "Delete" || e.key === "Backspace") { e.preventDefault(); removeSel(); return; }
      if (e.key === "Escape") { setSel([]); return; }
      const step = e.shiftKey ? 10 : 1;
      const mv: Record<string, [number, number]> = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
      if (mv[e.key]) {
        e.preventDefault();
        const [dx, dy] = mv[e.key];
        patchItems(sel, (i) => (i.locked ? {} : { x: i.x + dx, y: i.y + dy }));
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [sel, editing, undo, redo, duplicateSel, removeSel, patchItems, commit]);

  /* Coordenadas */
  const toDoc = (cx: number, cy: number) => {
    const r = stageRef.current?.getBoundingClientRect();
    return r ? { x: (cx - r.left) / zoom, y: (cy - r.top) / zoom } : { x: 0, y: 0 };
  };

  /* Mover con imán a guías */
  function startMove(e: React.PointerEvent, it: DesignItem) {
    if (e.button !== 0) return;
    e.stopPropagation();
    if (editing === it.id) return;
    let ids = sel;
    if (e.shiftKey) { ids = sel.includes(it.id) ? sel.filter((s) => s !== it.id) : [...sel, it.id]; setSel(ids); return; }
    if (!sel.includes(it.id)) { ids = [it.id]; setSel(ids); }
    const d0 = docRef.current;
    const moving = d0.items.filter((i) => ids.includes(i.id) && !i.locked);
    if (!moving.length) return;
    const bases = new Map(moving.map((i) => [i.id, { x: i.x, y: i.y }]));
    const bx = Math.min(...moving.map((i) => i.x)), by = Math.min(...moving.map((i) => i.y));
    const bw = Math.max(...moving.map((i) => i.x + i.w)) - bx, bh = Math.max(...moving.map((i) => i.y + i.h)) - by;
    const others = d0.items.filter((i) => !ids.includes(i.id) && !i.hidden);
    const vx = [0, d0.w / 2, d0.w, ...others.flatMap((o) => [o.x, o.x + o.w / 2, o.x + o.w])];
    const vy = [0, d0.h / 2, d0.h, ...others.flatMap((o) => [o.y, o.y + o.h / 2, o.y + o.h])];
    const sx = e.clientX, sy = e.clientY;
    let started = false;
    const th = 7 / zoom;
    const move = (ev: PointerEvent) => {
      let dx = (ev.clientX - sx) / zoom, dy = (ev.clientY - sy) / zoom;
      if (!started) { if (Math.abs(dx) + Math.abs(dy) < 2 / zoom) return; started = true; snapshot(); }
      const gv: number[] = [], gh: number[] = [];
      let best = th + 1;
      for (const off of [0, bw / 2, bw]) for (const v of vx) { const diff = v - (bx + dx + off); if (Math.abs(diff) < Math.min(best, th)) { best = Math.abs(diff); dx += diff; gv.splice(0, gv.length, v); } }
      best = th + 1;
      for (const off of [0, bh / 2, bh]) for (const v of vy) { const diff = v - (by + dy + off); if (Math.abs(diff) < Math.min(best, th)) { best = Math.abs(diff); dy += diff; gh.splice(0, gh.length, v); } }
      setGuides({ v: gv, h: gh });
      const d = docRef.current;
      commit({ ...d, items: d.items.map((i) => { const b = bases.get(i.id); return b ? { ...i, x: Math.round(b.x + dx), y: Math.round(b.y + dy) } : i; }) }, false);
    };
    const up = () => {
      setGuides({ v: [], h: [] });
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  }

  /* Redimensionar (respeta la rotación) */
  function startResize(e: React.PointerEvent, it: DesignItem, hd: Handle) {
    e.stopPropagation();
    e.preventDefault();
    snapshot();
    const base = { ...it };
    const th = ((it.rot ?? 0) * Math.PI) / 180, cos = Math.cos(th), sin = Math.sin(th);
    const cx0 = it.x + it.w / 2, cy0 = it.y + it.h / 2;
    const hx = hd.includes("e") ? 1 : hd.includes("w") ? -1 : 0;
    const hy = hd.includes("s") ? 1 : hd.includes("n") ? -1 : 0;
    const corner = hx !== 0 && hy !== 0;
    const sx = e.clientX, sy = e.clientY;
    const move = (ev: PointerEvent) => {
      const wx = (ev.clientX - sx) / zoom, wy = (ev.clientY - sy) / zoom;
      const lx = wx * cos + wy * sin, ly = -wx * sin + wy * cos;
      let w = base.w + hx * lx, h = base.h + hy * ly;
      const keep = corner && (ev.shiftKey ? false : base.type !== "shape" && base.type !== "rect" && base.type !== "ellipse") || base.type === "emoji";
      let k = 1;
      if (keep || (base.type === "text" && corner)) {
        k = Math.max(0.05, corner ? Math.max(w / base.w, h / base.h) : hx ? w / base.w : h / base.h);
        w = base.w * k; h = base.h * k;
      }
      w = Math.max(12, w); h = Math.max(12, h);
      const p: Partial<DesignItem> = { w: Math.round(w) };
      if (base.type === "text") {
        if (corner) p.size = Math.max(6, Math.round((base.size ?? 48) * k));
      } else p.h = Math.round(h);
      const probe = withTextHeight({ ...base, ...p });
      const dw = probe.w - base.w, dh = probe.h - base.h;
      const clx = hx * dw / 2, cly = base.type === "text" ? dh / 2 : hy * dh / 2;
      const cx = cx0 + clx * cos - cly * sin, cy = cy0 + clx * sin + cly * cos;
      p.x = Math.round(cx - probe.w / 2);
      p.y = Math.round(cy - probe.h / 2);
      patchItems([it.id], p, false);
    };
    const up = () => { window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  }

  function startRotate(e: React.PointerEvent, it: DesignItem) {
    e.stopPropagation();
    e.preventDefault();
    snapshot();
    const cx = it.x + it.w / 2, cy = it.y + it.h / 2;
    const move = (ev: PointerEvent) => {
      const p = toDoc(ev.clientX, ev.clientY);
      let a = (Math.atan2(p.y - cy, p.x - cx) * 180) / Math.PI + 90;
      a = ((a % 360) + 360) % 360;
      if (ev.shiftKey) a = Math.round(a / 15) * 15;
      else for (const s of [0, 45, 90, 135, 180, 225, 270, 315, 360]) if (Math.abs(a - s) < 4) a = s % 360;
      patchItems([it.id], { rot: Math.round(a) }, false);
    };
    const up = () => { window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  }

  /* Exportar */
  const fileBase = (title || "isastudio").replace(/[^\p{L}\p{N}\s_-]+/gu, "").trim() || "isastudio";
  async function exportAs(kind: "png" | "jpg" | "pdf") {
    setBusy("Preparando la descarga…");
    try {
      const d = docRef.current;
      if (kind === "pdf") await designToPdf(d, `${fileBase}.pdf`);
      else downloadDataUrl(await renderDesign(d, { scale: hq ? 2 : 1, maxSide: 6000, type: kind }), `${fileBase}.${kind}`);
    } finally { setBusy(null); }
  }

  /* IA */
  async function aiImage() {
    if (!aiPrompt.trim()) return;
    setAiBusy("img");
    const img = await onAiImage(aiPrompt.trim());
    setAiBusy(null);
    if (img) {
      const probe = new Image();
      probe.onload = () => { setUploads((u) => [img, ...u]); addImage(img, probe.naturalWidth || 1, probe.naturalHeight || 1); };
      probe.onerror = () => addImage(img);
      probe.src = img;
      setAiPrompt("");
    }
  }
  async function aiText() {
    if (!onAiText || !aiTextPrompt.trim()) return;
    setAiBusy("txt");
    const t = await onAiText(`Escribe solo el texto final, sin comillas ni explicaciones, corto y listo para un diseño: ${aiTextPrompt.trim()}`);
    setAiBusy(null);
    if (t) { addText({ text: t.trim().replace(/^["“]|["”]$/g, ""), size: 56, weight: 700 }); setAiTextPrompt(""); }
  }

  /* Tamaño del diseño */
  function resizeDoc(w: number, h: number) {
    const d = docRef.current;
    const k = Math.min(w / d.w, h / d.h);
    const ox = (w - d.w * k) / 2, oy = (h - d.h * k) / 2;
    commit({
      ...d, w, h,
      items: d.items.map((i) => withTextHeight({
        ...i, x: Math.round(i.x * k + ox), y: Math.round(i.y * k + oy), w: Math.round(i.w * k), h: Math.round(i.h * k),
        ...(i.size ? { size: Math.round(i.size * k) } : {}), ...(i.radius ? { radius: Math.round(i.radius * k) } : {}),
        ...(i.strokeW ? { strokeW: Math.max(1, Math.round(i.strokeW * k)) } : {}),
      })),
    });
    setZoomPref(null);
  }

  /* ───────── Paneles ───────── */

  const allImages = useMemo(() => {
    const s = new Set(uploads);
    for (const i of items) if (i.type === "image" && i.src) s.add(i.src);
    return [...s];
  }, [uploads, items]);

  const q = query.trim().toLowerCase();
  function renderPanel() {
    switch (panel) {
      case "templates":
        return (<>
          {!query && <div className="ds-chips">{TEMPLATE_CATS.map((c) => <button key={c} className={c === tplCat ? "on" : ""} onClick={() => setTplCat(c)}>{c}</button>)}</div>}
          <div className="ds-tpl-grid">
            {TEMPLATES.filter((t) => (q ? `${t.label} ${t.cat}`.toLowerCase().includes(q) : t.cat === tplCat)).map((t) => (
              <button key={t.key} className="ds-tpl" onClick={() => {
                if (docRef.current.items.length && !window.confirm("¿Reemplazar el diseño actual por esta plantilla? Puedes deshacerlo con Ctrl+Z.")) return;
                commit(cloneDoc(t.doc)); setSel([]); setZoomPref(null);
              }}>
                <DesignView doc={t.doc} width={124} />
                <span>{t.label}</span>
              </button>
            ))}
          </div>
        </>);
      case "elements":
        return (<>
          <p className="ds-panel-sub">Formas</p>
          <div className="ds-shape-grid">
            {SHAPES.filter((s) => !q || s.label.toLowerCase().includes(q) || "formas".includes(q)).map((s) => (
              <button key={s.kind} title={s.label} aria-label={s.label} onClick={() => addShape(s.kind)}>
                <svg viewBox="0 0 60 60"><path d={s.kind === "line" ? "M4 28H56V32H4Z" : shapePath(s.kind, 52, s.kind === "arrow" ? 30 : 52, s.kind === "rect" ? 6 : 0)} transform={s.kind === "line" ? undefined : `translate(4 ${s.kind === "arrow" ? 15 : 4})`} /></svg>
              </button>
            ))}
          </div>
          {STICKERS.filter((g) => !q || g.cat.toLowerCase().includes(q)).map((g) => (
            <div key={g.cat}>
              <p className="ds-panel-sub">{g.cat}</p>
              <div className="ds-emoji-grid">{g.list.map((em, k) => <button key={g.cat + k} onClick={() => addEmoji(em)}>{em}</button>)}</div>
            </div>
          ))}
        </>);
      case "text":
        return (<>
          {TEXT_PRESETS.map((p) => (
            <button key={p.label} className="ds-text-preset" style={{ fontFamily: fontStack(p.item.font), fontWeight: p.item.weight, fontSize: Math.min(30, (p.item.size ?? 40) / 3.2) }} onClick={() => addText({ ...p.item })}>{p.label}</button>
          ))}
          <p className="ds-panel-sub">Estilos</p>
          <div className="ds-style-grid">
            {TEXT_STYLES.map((s) => (
              <button key={s.label} onClick={() => addText({ ...s.item })} style={{
                fontFamily: fontStack(s.item.font), fontWeight: s.item.weight, fontStyle: s.item.italic ? "italic" : undefined, color: s.item.color,
                WebkitTextStroke: s.item.outline ? `1px ${s.item.outline}` : undefined, letterSpacing: s.item.ls ? `${s.item.ls}em` : undefined,
                background: s.item.color === "#ffffff" ? "#1F1B24" : undefined,
              }}>{s.item.text}</button>
            ))}
          </div>
        </>);
      case "uploads":
        return (<>
          <button className="ds-primary" onClick={() => fileRef.current?.click()}><ImagePlus size={18} /> Subir imágenes</button>
          <p className="ds-panel-note">Fotos, ilustraciones o logos. Se guardan dentro del diseño.</p>
          <div className="ds-upload-grid">{allImages.map((src, k) => <button key={k} onClick={() => addImage(src)}><img src={src} alt="" /></button>)}</div>
        </>);
      case "background":
        return (<>
          <p className="ds-panel-sub">Color de fondo</p>
          <div className="ds-swatches big">
            {BG_COLORS.map((c) => <button key={c} style={{ background: c }} aria-label={c} onClick={() => commit({ ...docRef.current, bg: c, bg2: undefined })} />)}
            <label className="ds-swatch-custom" title="Otro color"><input type="color" value={doc.bg?.startsWith("#") ? doc.bg : "#ffffff"} onChange={(e) => commit({ ...docRef.current, bg: e.target.value, bg2: undefined }, false)} />+</label>
          </div>
          <p className="ds-panel-sub">Degradados</p>
          <div className="ds-swatches big">
            {GRADIENTS.map(([a, b, ang]) => <button key={a + b} style={{ background: `linear-gradient(${ang}deg, ${a}, ${b})` }} aria-label="Degradado" onClick={() => commit({ ...docRef.current, bg: a, bg2: b, bgAngle: ang })} />)}
          </div>
          <p className="ds-panel-sub">Tamaño del diseño</p>
          <p className="ds-panel-note">Ahora: {doc.w} × {doc.h} px. Al cambiarlo, los elementos se ajustan solos.</p>
          <div className="ds-size-list">
            {SIZES.map((s) => (
              <button key={s.key} className={s.w === doc.w && s.h === doc.h ? "on" : ""} onClick={() => resizeDoc(s.w, s.h)}>
                <span>{s.label}</span><small>{s.w}×{s.h}</small>
              </button>
            ))}
          </div>
        </>);
      case "ai":
        return (<>
          <p className="ds-panel-sub">Crear una imagen</p>
          <textarea className="ds-input" rows={3} placeholder="Ej.: un dragón tierno leyendo un libro, acuarela" value={aiPrompt} onChange={(e) => setAiPrompt(e.target.value)} />
          <button className="ds-primary" disabled={aiBusy !== null || !aiPrompt.trim()} onClick={() => void aiImage()}>
            <Sparkles size={18} /> {aiBusy === "img" ? "Creando imagen…" : "Crear imagen"}
          </button>
          {onAiText && (<>
            <p className="ds-panel-sub">Escribir un texto</p>
            <textarea className="ds-input" rows={3} placeholder="Ej.: una frase corta para anunciar mi nuevo libro" value={aiTextPrompt} onChange={(e) => setAiTextPrompt(e.target.value)} />
            <button className="ds-primary ghost" disabled={aiBusy !== null || !aiTextPrompt.trim()} onClick={() => void aiText()}>
              <Type size={18} /> {aiBusy === "txt" ? "Escribiendo…" : "Escribir y añadir"}
            </button>
          </>)}
        </>);
      case "layers":
        return (
          <div className="ds-layers">
            {items.length === 0 && <p className="ds-panel-note">Tu diseño aún no tiene elementos.</p>}
            {[...items].reverse().map((it) => (
              <div key={it.id} className={`ds-layer${sel.includes(it.id) ? " on" : ""}`} onClick={(e) => setSel(e.shiftKey ? (sel.includes(it.id) ? sel.filter((s) => s !== it.id) : [...sel, it.id]) : [it.id])}>
                <span className="ds-layer-name">{itemLabel(it)}</span>
                <button aria-label={it.hidden ? "Mostrar" : "Ocultar"} onClick={(e) => { e.stopPropagation(); patchItems([it.id], { hidden: !it.hidden }); }}>{it.hidden ? <EyeOff size={15} /> : <Eye size={15} />}</button>
                <button aria-label={it.locked ? "Desbloquear" : "Bloquear"} onClick={(e) => { e.stopPropagation(); patchItems([it.id], { locked: !it.locked }); }}>{it.locked ? <Lock size={15} /> : <Unlock size={15} />}</button>
              </div>
            ))}
          </div>
        );
      default:
        return null;
    }
  }

  /* ───────── Barra contextual ───────── */

  function toolbar() {
    if (!selected.length) {
      return (
        <div className="ds-tb">
          <span className="ds-tb-label">Fondo</span>
          <ColorPop label="Color de fondo" value={doc.bg} docColors={docColors} onChange={(c) => commit({ ...docRef.current, bg: c || "#ffffff", bg2: undefined })} />
          <span className="ds-tb-sep" />
          <span className="ds-tb-hint">Haz clic en un elemento para editarlo · doble clic en un texto para escribir</span>
        </div>
      );
    }
    const t = one?.type === "text" ? one : null;
    const shp = one && (one.type === "shape" || one.type === "rect" || one.type === "ellipse") ? one : null;
    const img = one?.type === "image" ? one : null;
    return (
      <div className="ds-tb">
        {t && (<>
          <select className="ds-font" value={t.font ?? "DM Sans"} style={{ fontFamily: fontStack(t.font) }} onChange={(e) => patchSel({ font: e.target.value })}>
            {FONTS.map((f) => <option key={f.family} value={f.family} style={{ fontFamily: fontStack(f.family) }}>{f.label}</option>)}
          </select>
          <div className="ds-num">
            <button aria-label="Más pequeño" onClick={() => patchSel({ size: Math.max(6, Math.round((t.size ?? 48) * 0.9)) })}><Minus size={14} /></button>
            <input value={t.size ?? 48} inputMode="numeric" onChange={(e) => { const v = parseInt(e.target.value, 10); if (v > 0) patchSel({ size: Math.min(800, v) }); }} />
            <button aria-label="Más grande" onClick={() => patchSel({ size: Math.round((t.size ?? 48) * 1.1) + 1 })}><Plus size={14} /></button>
          </div>
          <ColorPop label="Color del texto" value={t.color} docColors={docColors} onChange={(c) => patchSel({ color: c || "#1F1B24" })} />
          <button className={`ds-tb-btn${(t.weight ?? 700) >= 700 ? " on" : ""}`} aria-label="Negrita" onClick={() => patchSel({ weight: (t.weight ?? 700) >= 700 ? 400 : 800 })}><Bold size={17} /></button>
          <button className={`ds-tb-btn${t.italic ? " on" : ""}`} aria-label="Cursiva" onClick={() => patchSel({ italic: !t.italic })}><Italic size={17} /></button>
          <button className={`ds-tb-btn${t.underline ? " on" : ""}`} aria-label="Subrayado" onClick={() => patchSel({ underline: !t.underline })}><Underline size={17} /></button>
          <button className={`ds-tb-btn${t.upper ? " on" : ""}`} aria-label="Mayúsculas" onClick={() => patchSel({ upper: !t.upper })}><CaseUpper size={17} /></button>
          <button className="ds-tb-btn" aria-label="Alineación" onClick={() => patchSel({ align: t.align === "left" ? "center" : t.align === "center" ? "right" : "left" })}>
            {t.align === "center" ? <AlignCenter size={17} /> : t.align === "right" ? <AlignRight size={17} /> : <AlignLeft size={17} />}
          </button>
          <Pop label="Espaciado" icon={<span className="ds-ico-text">↕</span>}>
            <label className="ds-range">Interlineado <span>{(t.lh ?? 1.2).toFixed(2)}</span>
              <input type="range" min={0.7} max={2.5} step={0.05} value={t.lh ?? 1.2} onChange={(e) => patchItems(sel, { lh: Number(e.target.value) }, false)} onPointerDown={snapshot} />
            </label>
            <label className="ds-range">Espacio entre letras <span>{Math.round((t.ls ?? 0) * 100)}</span>
              <input type="range" min={-0.1} max={0.5} step={0.01} value={t.ls ?? 0} onChange={(e) => patchItems(sel, { ls: Number(e.target.value) }, false)} onPointerDown={snapshot} />
            </label>
          </Pop>
          <Pop label="Efectos" icon={<Sparkles size={16} />}>
            <label className="ds-check"><input type="checkbox" checked={!!t.shadow} onChange={() => patchSel({ shadow: !t.shadow })} /> Sombra</label>
            <div className="ds-check"><input type="checkbox" checked={!!t.outline} onChange={() => patchSel({ outline: t.outline ? undefined : "#1F1B24" })} /> Contorno
              {t.outline && <ColorPop label="Color del contorno" value={t.outline} docColors={docColors} onChange={(c) => patchSel({ outline: c })} allowNone />}
            </div>
          </Pop>
        </>)}
        {shp && (<>
          <ColorPop label="Color" value={shp.fill} docColors={docColors} onChange={(c) => patchSel({ fill: c || "#e9dcf5" })} />
          <Pop label="Degradado" icon={<span className="ds-grad-dot" style={{ background: shp.fill2 ? `linear-gradient(135deg, ${shp.fill}, ${shp.fill2})` : undefined }} />}>
            <label className="ds-check"><input type="checkbox" checked={!!shp.fill2} onChange={() => patchSel({ fill2: shp.fill2 ? undefined : "#E7BF6A" })} /> Usar degradado</label>
            {shp.fill2 && (<>
              <div className="ds-pop-row"><span>Segundo color</span><ColorPop label="Segundo color" value={shp.fill2} docColors={docColors} onChange={(c) => patchSel({ fill2: c })} /></div>
              <label className="ds-range">Ángulo <span>{shp.gradAngle ?? 135}°</span>
                <input type="range" min={0} max={360} value={shp.gradAngle ?? 135} onChange={(e) => patchItems(sel, { gradAngle: Number(e.target.value) }, false)} onPointerDown={snapshot} />
              </label>
            </>)}
          </Pop>
          <Pop label="Borde" icon={<span className="ds-border-dot" style={{ borderColor: shp.stroke || "#1F1B24" }} />}>
            <label className="ds-range">Grosor <span>{shp.strokeW ?? 0}</span>
              <input type="range" min={0} max={60} value={shp.strokeW ?? 0} onChange={(e) => patchItems(sel, { strokeW: Number(e.target.value), stroke: shp.stroke || "#1F1B24" }, false)} onPointerDown={snapshot} />
            </label>
            <div className="ds-pop-row"><span>Color</span><ColorPop label="Color del borde" value={shp.stroke} docColors={docColors} onChange={(c) => patchSel({ stroke: c })} /></div>
            {(shp.type === "rect" || shp.shape === "rect") && (
              <label className="ds-range">Esquinas redondeadas <span>{shp.radius ?? 0}</span>
                <input type="range" min={0} max={Math.round(Math.min(shp.w, shp.h) / 2)} value={shp.radius ?? 0} onChange={(e) => patchItems(sel, { radius: Number(e.target.value) }, false)} onPointerDown={snapshot} />
              </label>
            )}
          </Pop>
        </>)}
        {img && (<>
          <Pop label="Recorte" icon={<span className="ds-ico-text">◐</span>}>
            {(["none", "rounded", "circle"] as const).map((c) => (
              <button key={c} className={`ds-menu-item${(img.clip ?? "none") === c ? " on" : ""}`} onClick={() => patchSel({ clip: c, ...(c === "circle" ? { h: img.w } : {}) })}>
                {c === "none" ? "Original" : c === "rounded" ? "Esquinas redondeadas" : "Círculo"}
              </button>
            ))}
          </Pop>
          <Pop label="Quitar fondo" icon={<Eraser size={16} />}>
            <p className="ds-pop-sub">Quita fondos lisos, de un solo color (por ejemplo, un producto sobre fondo blanco).</p>
            <label className="ds-range">Sensibilidad <span>{bgTol}</span>
              <input type="range" min={10} max={120} value={bgTol} onChange={(e) => setBgTol(Number(e.target.value))} />
            </label>
            <button className="ds-menu-item on" disabled={bgBusy || !img.src} onClick={async () => {
              if (!img.src) return;
              setBgBusy(true); setBgError(null);
              try { patchSel({ src: await removeFlatBackground(img.src, bgTol) }); }
              catch (e) { setBgError(e instanceof Error ? e.message : "No se pudo quitar el fondo"); }
              finally { setBgBusy(false); }
            }}>{bgBusy ? "Quitando…" : "Quitar fondo"}</button>
            {bgError && <p className="ds-pop-sub" role="alert">{bgError}</p>}
            <p className="ds-pop-sub">Si queda mal, deshaz con Ctrl+Z y prueba otra sensibilidad.</p>
          </Pop>
          <button className="ds-tb-btn" aria-label="Voltear horizontal" onClick={() => patchSel({ flipX: !img.flipX })}><FlipHorizontal2 size={17} /></button>
          <button className="ds-tb-btn" aria-label="Voltear vertical" onClick={() => patchSel({ flipY: !img.flipY })}><FlipVertical2 size={17} /></button>
          <button className="ds-tb-btn text" onClick={() => patchSel({ x: 0, y: 0, w: doc.w, h: doc.h, rot: 0, clip: "none" })}><Maximize2 size={16} /><span>Llenar fondo</span></button>
        </>)}
        <span className="ds-tb-sep" />
        <Pop label="Transparencia" icon={<span className="ds-ico-text">◌</span>}>
          <label className="ds-range">Opacidad <span>{Math.round((one?.opacity ?? 1) * 100)}%</span>
            <input type="range" min={0.05} max={1} step={0.01} value={one?.opacity ?? 1} onChange={(e) => patchItems(sel, { opacity: Number(e.target.value) }, false)} onPointerDown={snapshot} />
          </label>
        </Pop>
        <Pop label="Posición" icon={<Layers size={16} />} wide>
          <p className="ds-pop-sub">Capas</p>
          <div className="ds-grid2">
            <button className="ds-menu-item" onClick={() => reorder("front")}><ArrowUpToLine size={15} /> Al frente</button>
            <button className="ds-menu-item" onClick={() => reorder("up")}><ChevronUp size={15} /> Subir</button>
            <button className="ds-menu-item" onClick={() => reorder("back")}><ArrowDownToLine size={15} /> Al fondo</button>
            <button className="ds-menu-item" onClick={() => reorder("down")}><ChevronDown size={15} /> Bajar</button>
          </div>
          <p className="ds-pop-sub">Alinear en la página</p>
          <div className="ds-grid3">
            <button className="ds-menu-item" onClick={() => alignPage("left")}>Izquierda</button>
            <button className="ds-menu-item" onClick={() => alignPage("hcenter")}>Centro</button>
            <button className="ds-menu-item" onClick={() => alignPage("right")}>Derecha</button>
            <button className="ds-menu-item" onClick={() => alignPage("top")}>Arriba</button>
            <button className="ds-menu-item" onClick={() => alignPage("vcenter")}>Medio</button>
            <button className="ds-menu-item" onClick={() => alignPage("bottom")}>Abajo</button>
          </div>
          {one && (<>
            <p className="ds-pop-sub">Giro</p>
            <label className="ds-range"><span>{one.rot ?? 0}°</span>
              <input type="range" min={0} max={359} value={one.rot ?? 0} onChange={(e) => patchItems(sel, { rot: Number(e.target.value) }, false)} onPointerDown={snapshot} />
            </label>
          </>)}
        </Pop>
        <button className="ds-tb-btn" aria-label={one?.locked ? "Desbloquear" : "Bloquear"} onClick={() => patchSel({ locked: !(one?.locked) })}>{one?.locked ? <Lock size={17} /> : <Unlock size={17} />}</button>
        <button className="ds-tb-btn" aria-label="Duplicar" onClick={duplicateSel}><Copy size={17} /></button>
        <button className="ds-tb-btn danger" aria-label="Eliminar" onClick={removeSel}><Trash2 size={17} /></button>
      </div>
    );
  }

  /* ───────── Render ───────── */

  const editItem = editing ? items.find((i) => i.id === editing) : null;

  return (
    <div className={`ds-editor${panel ? " with-panel" : ""}`}>
      <nav className="ds-rail" aria-label="Herramientas">
        {RAIL.map((r) => (
          <button key={r.key} className={panel === r.key ? "on" : ""} onClick={() => setPanel(panel === r.key ? null : r.key)}>
            {r.icon}<span>{r.label}</span>
          </button>
        ))}
      </nav>

      {panel && (
        <aside className="ds-panel">
          <div className="ds-panel-head">
            <h3>{RAIL.find((r) => r.key === panel)?.label}</h3>
            <button aria-label="Cerrar panel" onClick={() => setPanel(null)}><X size={18} /></button>
          </div>
          <div className="ds-panel-body">
            {(panel === "templates" || panel === "elements") && (
              <div className="ds-search">
                <Search size={16} />
                <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={panel === "templates" ? "Buscar plantillas" : "Buscar formas y stickers"} />
                {query && <button aria-label="Borrar búsqueda" onClick={() => setQuery("")}><X size={14} /></button>}
              </div>
            )}
            {renderPanel()}
          </div>
        </aside>
      )}

      <section className="ds-main">
        <div className="ds-topbar">
          <div className="ds-topbar-left">
            <button className="ds-tb-btn" aria-label="Deshacer" onClick={undo} disabled={!past.current.length}><Undo2 size={17} /></button>
            <button className="ds-tb-btn" aria-label="Rehacer" onClick={redo} disabled={!future.current.length}><Redo2 size={17} /></button>
            <span className="ds-tb-sep" />
          </div>
          {toolbar()}
          <div className="ds-topbar-right">
            {busy && <span className="ds-busy">{busy}</span>}
            <Pop label="Descargar" icon={<Download size={16} />}>
              <p className="ds-pop-title">Descargar diseño</p>
              <button className="ds-menu-item" onClick={() => void exportAs("png")}>PNG · mejor calidad</button>
              <button className="ds-menu-item" onClick={() => void exportAs("jpg")}>JPG · archivo liviano</button>
              <button className="ds-menu-item" onClick={() => void exportAs("pdf")}>PDF · para imprimir</button>
              <label className="ds-check"><input type="checkbox" checked={hq} onChange={() => setHq(!hq)} /> Alta resolución (×2)</label>
            </Pop>
          </div>
        </div>

        <div
          className="ds-canvas-wrap"
          ref={wrapRef}
          onPointerDown={() => { if (!editing) setSel([]); }}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => { e.preventDefault(); void onFiles(e.dataTransfer.files); }}
        >
          <div className="ds-stage" ref={stageRef} style={{ width: doc.w * zoom, height: doc.h * zoom }}>
            <div className="ds-page-label"><span>Página 1</span>{title ? <em> · {title}</em> : null}</div>
            <div className="ds-page" style={{ width: doc.w, height: doc.h, transform: `scale(${zoom})`, background: bgCss(doc) }}>
              {items.map((it) => <ItemView key={it.id} it={it} editingText={editing === it.id} tick={fontsTick} />)}
            </div>

            {/* Zonas para tocar cada elemento */}
            <div className="ds-hits">
              {items.map((it) => it.hidden ? null : (
                <div
                  key={it.id}
                  className="ds-hit"
                  onPointerDown={(e) => startMove(e, it)}
                  onDoubleClick={() => { if (it.type === "text" && !it.locked) { snapshot(); setEditing(it.id); setSel([it.id]); } }}
                  style={hitStyle(it, zoom)}
                />
              ))}
            </div>

            {/* Guías */}
            {guides.v.map((v, k) => <div key={`v${k}`} className="ds-guide v" style={{ left: v * zoom }} />)}
            {guides.h.map((h, k) => <div key={`h${k}`} className="ds-guide h" style={{ top: h * zoom }} />)}

            {/* Selección */}
            {selected.map((it) => (
              <div key={it.id} className={`ds-sel${it.locked ? " locked" : ""}`} style={hitStyle(it, zoom)}>
                {one && !it.locked && !editing && (<>
                  {HANDLES.filter((h) => it.type === "text" ? !["n", "s"].includes(h) : it.type === "emoji" ? h.length === 2 : true).map((h) => (
                    <span key={h} className={`ds-h ${h}`} onPointerDown={(e) => startResize(e, it, h)} />
                  ))}
                  <span className="ds-rot" title="Girar" onPointerDown={(e) => startRotate(e, it)}>↻</span>
                </>)}
              </div>
            ))}

            {/* Escribir sobre el lienzo */}
            {editItem && (
              <textarea
                className="ds-inline-text"
                autoFocus
                value={editItem.text ?? ""}
                onPointerDown={(e) => e.stopPropagation()}
                onChange={(e) => patchItems([editItem.id], { text: e.target.value }, false)}
                onBlur={() => setEditing(null)}
                onKeyDown={(e) => { if (e.key === "Escape") (e.target as HTMLTextAreaElement).blur(); }}
                style={{
                  ...hitStyle(editItem, zoom),
                  height: Math.max(editItem.h, (editItem.size ?? 48) * (editItem.lh ?? 1.2)) * zoom + 4,
                  fontFamily: fontStack(editItem.font),
                  fontSize: (editItem.size ?? 48) * zoom,
                  fontWeight: editItem.weight ?? 700,
                  fontStyle: editItem.italic ? "italic" : "normal",
                  lineHeight: `${(editItem.size ?? 48) * (editItem.lh ?? 1.2) * zoom}px`,
                  letterSpacing: `${editItem.ls ?? 0}em`,
                  textAlign: editItem.align ?? "left",
                  color: editItem.color,
                  textTransform: editItem.upper ? "uppercase" : "none",
                }}
              />
            )}
          </div>
        </div>

        <div className="ds-zoombar">
          <button aria-label="Alejar" onClick={() => setZoomPref(Math.max(0.05, +(zoom / 1.2).toFixed(3)))}><ZoomOut size={16} /></button>
          <input className="ds-zoom-range" type="range" min={5} max={300} value={Math.round(zoom * 100)} aria-label="Zoom" onChange={(e) => setZoomPref(Number(e.target.value) / 100)} />
          <button className="ds-zoom-val" onClick={() => setZoomPref(null)} title="Ajustar a la pantalla">{Math.round(zoom * 100)}%</button>
          <button aria-label="Acercar" onClick={() => setZoomPref(Math.min(4, +(zoom * 1.2).toFixed(3)))}><ZoomIn size={16} /></button>
          <span className="ds-zoom-size">{doc.w} × {doc.h}</span>
        </div>
      </section>

      <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={(e) => { void onFiles(e.target.files); e.target.value = ""; }} />
    </div>
  );
}

function hitStyle(it: DesignItem, zoom: number): CSSProperties {
  return {
    position: "absolute",
    left: it.x * zoom,
    top: it.y * zoom,
    width: Math.max(4, it.w * zoom),
    height: Math.max(4, it.h * zoom),
    transform: it.rot ? `rotate(${it.rot}deg)` : undefined,
  };
}
