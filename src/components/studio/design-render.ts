import type { DesignDoc, DesignItem, ShapeKind } from "./studio-model";

/* ───────────────────────── Fuentes ───────────────────────── */

export const FONTS: Array<{ family: string; label: string; css: string; weights: number[] }> = [
  { family: "DM Sans", label: "DM Sans", css: "DM+Sans:ital,wght@0,400;0,700;0,800;1,400;1,700", weights: [400, 700, 800] },
  { family: "Fraunces", label: "Fraunces", css: "Fraunces:ital,wght@0,400;0,600;0,800;1,400;1,600", weights: [400, 600, 800] },
  { family: "Playfair Display", label: "Playfair Display", css: "Playfair+Display:ital,wght@0,400;0,700;0,800;1,400;1,700", weights: [400, 700, 800] },
  { family: "Poppins", label: "Poppins", css: "Poppins:ital,wght@0,400;0,600;0,800;1,400", weights: [400, 600, 800] },
  { family: "Montserrat", label: "Montserrat", css: "Montserrat:ital,wght@0,400;0,700;0,800;1,400", weights: [400, 700, 800] },
  { family: "Quicksand", label: "Quicksand", css: "Quicksand:wght@400;700", weights: [400, 700] },
  { family: "Nunito", label: "Nunito", css: "Nunito:ital,wght@0,400;0,800;1,400", weights: [400, 800] },
  { family: "Baloo 2", label: "Baloo 2", css: "Baloo+2:wght@400;700;800", weights: [400, 700, 800] },
  { family: "Oswald", label: "Oswald", css: "Oswald:wght@400;700", weights: [400, 700] },
  { family: "Space Grotesk", label: "Space Grotesk", css: "Space+Grotesk:wght@400;700", weights: [400, 700] },
  { family: "Bebas Neue", label: "Bebas Neue", css: "Bebas+Neue", weights: [400] },
  { family: "Abril Fatface", label: "Abril Fatface", css: "Abril+Fatface", weights: [400] },
  { family: "Lobster", label: "Lobster", css: "Lobster", weights: [400] },
  { family: "Pacifico", label: "Pacifico", css: "Pacifico", weights: [400] },
  { family: "Dancing Script", label: "Dancing Script", css: "Dancing+Script:wght@400;700", weights: [400, 700] },
  { family: "Caveat", label: "Caveat", css: "Caveat:wght@400;700", weights: [400, 700] },
  { family: "Press Start 2P", label: "Press Start 2P", css: "Press+Start+2P", weights: [400] },
];

export const FONTS_HREF = `https://fonts.googleapis.com/css2?${FONTS.map((f) => `family=${f.css}`).join("&")}&display=swap`;

const DEFAULT_FONT = "DM Sans";

export function fontStack(family?: string) {
  return `"${family || DEFAULT_FONT}", "DM Sans", system-ui, sans-serif`;
}

/** Inserta la hoja de fuentes una sola vez y resuelve cuando están listas. */
export function ensureFonts(): Promise<void> {
  if (typeof document === "undefined") return Promise.resolve();
  if (!document.getElementById("isastudio-fonts")) {
    const link = document.createElement("link");
    link.id = "isastudio-fonts";
    link.rel = "stylesheet";
    link.href = FONTS_HREF;
    document.head.appendChild(link);
  }
  return document.fonts?.ready.then(() => undefined) ?? Promise.resolve();
}

/** Carga explícitamente las fuentes que usa un diseño (para exportar sin sorpresas). */
export async function loadDocFonts(doc: DesignDoc) {
  await ensureFonts();
  if (!document.fonts?.load) return;
  const wanted = new Set<string>();
  for (const it of doc.items) {
    if (it.type !== "text") continue;
    wanted.add(`${it.italic ? "italic " : ""}${it.weight ?? 700} 40px ${fontStack(it.font)}`);
  }
  await Promise.all([...wanted].map((f) => document.fonts.load(f).catch(() => [])));
}

/* ───────────────────────── Formas ───────────────────────── */

export const SHAPES: Array<{ kind: ShapeKind; label: string }> = [
  { kind: "rect", label: "Rectángulo" },
  { kind: "ellipse", label: "Círculo" },
  { kind: "triangle", label: "Triángulo" },
  { kind: "diamond", label: "Rombo" },
  { kind: "hexagon", label: "Hexágono" },
  { kind: "star", label: "Estrella" },
  { kind: "heart", label: "Corazón" },
  { kind: "arrow", label: "Flecha" },
  { kind: "bubble", label: "Globo de diálogo" },
  { kind: "blob", label: "Mancha" },
  { kind: "arch", label: "Arco" },
  { kind: "line", label: "Línea" },
];

const f = (n: number) => Math.round(n * 100) / 100;

export function itemShape(it: DesignItem): ShapeKind | null {
  if (it.type === "rect") return "rect";
  if (it.type === "ellipse") return "ellipse";
  if (it.type === "shape") return it.shape ?? "rect";
  return null;
}

/** Trazo SVG de una forma en coordenadas locales (0,0)-(w,h). */
export function shapePath(kind: ShapeKind, w: number, h: number, radius = 0): string {
  switch (kind) {
    case "rect":
    case "line": {
      const r = Math.max(0, Math.min(radius, w / 2, h / 2));
      if (!r) return `M0 0H${f(w)}V${f(h)}H0Z`;
      return `M${f(r)} 0H${f(w - r)}A${f(r)} ${f(r)} 0 0 1 ${f(w)} ${f(r)}V${f(h - r)}A${f(r)} ${f(r)} 0 0 1 ${f(w - r)} ${f(h)}H${f(r)}A${f(r)} ${f(r)} 0 0 1 0 ${f(h - r)}V${f(r)}A${f(r)} ${f(r)} 0 0 1 ${f(r)} 0Z`;
    }
    case "ellipse":
      return `M0 ${f(h / 2)}A${f(w / 2)} ${f(h / 2)} 0 1 0 ${f(w)} ${f(h / 2)}A${f(w / 2)} ${f(h / 2)} 0 1 0 0 ${f(h / 2)}Z`;
    case "triangle":
      return `M${f(w / 2)} 0L${f(w)} ${f(h)}H0Z`;
    case "diamond":
      return `M${f(w / 2)} 0L${f(w)} ${f(h / 2)}L${f(w / 2)} ${f(h)}L0 ${f(h / 2)}Z`;
    case "hexagon":
      return `M${f(w * 0.25)} 0H${f(w * 0.75)}L${f(w)} ${f(h / 2)}L${f(w * 0.75)} ${f(h)}H${f(w * 0.25)}L0 ${f(h / 2)}Z`;
    case "star": {
      const pts: string[] = [];
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + (i * Math.PI) / 5;
        const r = i % 2 === 0 ? 0.5 : 0.21;
        pts.push(`${f(w / 2 + Math.cos(a) * r * w)} ${f(h * 0.53 + Math.sin(a) * r * h * 1.05)}`);
      }
      return `M${pts.join("L")}Z`;
    }
    case "heart":
      return `M${f(w / 2)} ${f(h)}C${f(w * 0.08)} ${f(h * 0.7)} 0 ${f(h * 0.42)} 0 ${f(h * 0.28)}C0 ${f(h * 0.1)} ${f(w * 0.14)} 0 ${f(w * 0.28)} 0C${f(w * 0.4)} 0 ${f(w * 0.47)} ${f(h * 0.08)} ${f(w / 2)} ${f(h * 0.18)}C${f(w * 0.53)} ${f(h * 0.08)} ${f(w * 0.6)} 0 ${f(w * 0.72)} 0C${f(w * 0.86)} 0 ${f(w)} ${f(h * 0.1)} ${f(w)} ${f(h * 0.28)}C${f(w)} ${f(h * 0.42)} ${f(w * 0.92)} ${f(h * 0.7)} ${f(w / 2)} ${f(h)}Z`;
    case "arrow":
      return `M0 ${f(h * 0.32)}H${f(w * 0.62)}V0L${f(w)} ${f(h / 2)}L${f(w * 0.62)} ${f(h)}V${f(h * 0.68)}H0Z`;
    case "bubble": {
      const bh = h * 0.8, r = Math.min(w, bh) * 0.18;
      return `M${f(r)} 0H${f(w - r)}Q${f(w)} 0 ${f(w)} ${f(r)}V${f(bh - r)}Q${f(w)} ${f(bh)} ${f(w - r)} ${f(bh)}H${f(w * 0.38)}L${f(w * 0.18)} ${f(h)}L${f(w * 0.22)} ${f(bh)}H${f(r)}Q0 ${f(bh)} 0 ${f(bh - r)}V${f(r)}Q0 0 ${f(r)} 0Z`;
    }
    case "blob":
      return `M${f(w * 0.52)} ${f(h * 0.02)}C${f(w * 0.78)} ${f(h * 0.0)} ${f(w * 0.98)} ${f(h * 0.2)} ${f(w * 0.97)} ${f(h * 0.48)}C${f(w * 0.96)} ${f(h * 0.78)} ${f(w * 0.74)} ${f(h * 0.99)} ${f(w * 0.47)} ${f(h * 0.97)}C${f(w * 0.2)} ${f(h * 0.95)} ${f(w * 0.02)} ${f(h * 0.76)} ${f(w * 0.03)} ${f(h * 0.5)}C${f(w * 0.04)} ${f(h * 0.22)} ${f(w * 0.27)} ${f(h * 0.04)} ${f(w * 0.52)} ${f(h * 0.02)}Z`;
    case "arch":
      return `M0 ${f(h)}V${f(w / 2)}A${f(w / 2)} ${f(w / 2)} 0 0 1 ${f(w)} ${f(w / 2)}V${f(h)}Z`;
  }
}

/** Puntos de un degradado lineal según el ángulo, en coordenadas locales. */
export function gradPoints(angle: number, w: number, h: number) {
  const a = ((angle - 90) * Math.PI) / 180;
  const len = Math.abs(w * Math.cos(a)) + Math.abs(h * Math.sin(a));
  const cx = w / 2, cy = h / 2, dx = (Math.cos(a) * len) / 2, dy = (Math.sin(a) * len) / 2;
  return { x1: cx - dx, y1: cy - dy, x2: cx + dx, y2: cy + dy };
}

/* ───────────────────────── Texto ───────────────────────── */

let measureCtx: CanvasRenderingContext2D | null = null;
function mctx() {
  if (!measureCtx && typeof document !== "undefined") measureCtx = document.createElement("canvas").getContext("2d");
  return measureCtx;
}

export function fontString(it: DesignItem, size = it.size ?? 48) {
  return `${it.italic ? "italic " : ""}${it.weight ?? 700} ${size}px ${fontStack(it.font)}`;
}

export function textOf(it: DesignItem) {
  const t = it.text ?? "";
  return it.upper ? t.toLocaleUpperCase("es") : t;
}

/** Corta el texto en líneas con la misma medida que usa la exportación. */
export function layoutText(it: DesignItem): string[] {
  const ctx = mctx();
  const raw = textOf(it).split("\n");
  if (!ctx) return raw;
  ctx.font = fontString(it);
  const ls = (it.ls ?? 0) * (it.size ?? 48);
  const width = (s: string) => ctx.measureText(s).width + ls * Math.max(0, [...s].length - 1);
  const out: string[] = [];
  for (const para of raw) {
    if (!para.trim()) { out.push(""); continue; }
    let line = "";
    for (const word of para.split(/ +/)) {
      const test = line ? `${line} ${word}` : word;
      if (line && width(test) > it.w + 0.5) { out.push(line); line = word; }
      else line = test;
    }
    out.push(line);
  }
  return out;
}

export function textHeight(it: DesignItem, lines = layoutText(it)) {
  return Math.ceil(Math.max(1, lines.length) * (it.size ?? 48) * (it.lh ?? 1.2));
}

/* ───────────────────────── Dibujo en canvas ───────────────────────── */

const imgCache = new Map<string, Promise<HTMLImageElement>>();
function loadImage(src: string): Promise<HTMLImageElement> {
  let p = imgCache.get(src);
  if (!p) {
    p = new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error("imagen"));
      img.src = src;
    });
    imgCache.set(src, p);
  }
  return p;
}

function paintFill(ctx: CanvasRenderingContext2D, it: { fill?: string; fill2?: string; gradAngle?: number }, w: number, h: number, fallback: string) {
  if (it.fill2) {
    const g = gradPoints(it.gradAngle ?? 135, w, h);
    const lg = ctx.createLinearGradient(g.x1, g.y1, g.x2, g.y2);
    lg.addColorStop(0, it.fill || fallback);
    lg.addColorStop(1, it.fill2);
    return lg;
  }
  return it.fill || fallback;
}

/** Ajuste por elemento para animar (videos): opacidad, desplazamiento y escala. */
export type ItemFx = (it: DesignItem, index: number) => { alpha?: number; dx?: number; dy?: number; scale?: number } | null;

export async function drawDesign(ctx: CanvasRenderingContext2D, doc: DesignDoc, fx?: ItemFx, opts: { skipFonts?: boolean } = {}) {
  if (!opts.skipFonts) await loadDocFonts(doc);
  ctx.save();
  ctx.fillStyle = paintFill(ctx, { fill: doc.bg, fill2: doc.bg2, gradAngle: doc.bgAngle }, doc.w, doc.h, "#ffffff");
  ctx.fillRect(0, 0, doc.w, doc.h);
  ctx.restore();

  for (const [index, it] of doc.items.entries()) {
    if (it.hidden) continue;
    const f = fx?.(it, index);
    if (f && (f.alpha ?? 1) <= 0) continue;
    ctx.save();
    ctx.globalAlpha = (it.opacity ?? 1) * (f?.alpha ?? 1);
    ctx.translate(it.x + it.w / 2 + (f?.dx ?? 0), it.y + it.h / 2 + (f?.dy ?? 0));
    if (f?.scale !== undefined && f.scale !== 1) ctx.scale(f.scale, f.scale);
    ctx.rotate(((it.rot ?? 0) * Math.PI) / 180);
    ctx.translate(-it.w / 2, -it.h / 2);
    const kind = itemShape(it);
    if (kind) {
      const path = new Path2D(shapePath(kind, it.w, it.h, it.radius ?? 0));
      ctx.fillStyle = paintFill(ctx, it, it.w, it.h, "#e9dcf5");
      ctx.fill(path);
      if (it.stroke && (it.strokeW ?? 0) > 0) {
        ctx.strokeStyle = it.stroke;
        ctx.lineWidth = it.strokeW ?? 4;
        ctx.lineJoin = "round";
        ctx.stroke(path);
      }
    } else if (it.type === "text") {
      const size = it.size ?? 48, lh = size * (it.lh ?? 1.2);
      const lines = layoutText(it);
      ctx.font = fontString(it);
      ctx.textBaseline = "middle";
      ctx.textAlign = it.align === "center" ? "center" : it.align === "right" ? "right" : "left";
      const ctxLs = ctx as CanvasRenderingContext2D & { letterSpacing?: string };
      if ("letterSpacing" in ctxLs) ctxLs.letterSpacing = `${(it.ls ?? 0) * size}px`;
      const ox = it.align === "center" ? it.w / 2 : it.align === "right" ? it.w : 0;
      lines.forEach((l, i) => {
        const y = i * lh + lh / 2;
        if (it.shadow) {
          ctx.shadowColor = "rgba(20,12,30,.35)";
          ctx.shadowBlur = size * 0.18;
          ctx.shadowOffsetY = size * 0.06;
        }
        if (it.outline) {
          ctx.strokeStyle = it.outline;
          ctx.lineWidth = Math.max(2, size * 0.12);
          ctx.lineJoin = "round";
          ctx.strokeText(l, ox, y);
        }
        ctx.fillStyle = it.color || "#1f1b24";
        ctx.fillText(l, ox, y);
        ctx.shadowColor = "transparent";
        if (it.underline) {
          const tw = ctx.measureText(l).width;
          const sx = ox - (it.align === "center" ? tw / 2 : it.align === "right" ? tw : 0);
          ctx.fillRect(sx, y + size * 0.42, tw, Math.max(1, size * 0.06));
        }
      });
    } else if (it.type === "emoji") {
      ctx.font = `${Math.min(it.w, it.h) * 0.86}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(it.emoji ?? "✨", it.w / 2, it.h / 2 + Math.min(it.w, it.h) * 0.04);
    } else if (it.type === "image" && it.src) {
      try {
        const img = await loadImage(it.src);
        if (it.clip === "circle") ctx.clip(new Path2D(shapePath("ellipse", it.w, it.h)));
        else if (it.clip === "rounded") ctx.clip(new Path2D(shapePath("rect", it.w, it.h, Math.min(it.w, it.h) * 0.08)));
        if (it.flipX || it.flipY) {
          ctx.translate(it.flipX ? it.w : 0, it.flipY ? it.h : 0);
          ctx.scale(it.flipX ? -1 : 1, it.flipY ? -1 : 1);
        }
        // object-fit: cover
        const s = Math.max(it.w / img.naturalWidth, it.h / img.naturalHeight);
        const sw = it.w / s, sh = it.h / s;
        ctx.drawImage(img, (img.naturalWidth - sw) / 2, (img.naturalHeight - sh) / 2, sw, sh, 0, 0, it.w, it.h);
      } catch {
        /* imagen no disponible */
      }
    }
    ctx.restore();
  }
}

export async function renderDesign(doc: DesignDoc, opts: { scale?: number; maxSide?: number; type?: "png" | "jpg" } = {}) {
  let scale = opts.scale ?? 1;
  if (opts.maxSide) scale = Math.min(scale, opts.maxSide / Math.max(doc.w, doc.h));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(doc.w * scale));
  canvas.height = Math.max(1, Math.round(doc.h * scale));
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";
  ctx.scale(scale, scale);
  await drawDesign(ctx, doc);
  return opts.type === "jpg" ? canvas.toDataURL("image/jpeg", 0.92) : canvas.toDataURL("image/png");
}

export async function designToPdf(doc: DesignDoc, filename: string) {
  const { jsPDF } = await import("jspdf");
  const img = await renderDesign(doc, { scale: 2, maxSide: 4000, type: "jpg" });
  const pw = doc.w * 0.75, ph = doc.h * 0.75; // px → pt (96 ppp)
  const pdf = new jsPDF({ orientation: pw > ph ? "landscape" : "portrait", unit: "pt", format: [pw, ph] });
  pdf.addImage(img, "JPEG", 0, 0, pw, ph);
  pdf.save(filename);
}

/** Reduce una imagen subida para que el diseño no pese demasiado. */
export function compressImage(file: File, maxSide = 1800): Promise<{ src: string; w: number; h: number }> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const s = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
      const c = document.createElement("canvas");
      c.width = Math.round(img.naturalWidth * s);
      c.height = Math.round(img.naturalHeight * s);
      c.getContext("2d")?.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      let src = c.toDataURL("image/webp", 0.88);
      if (!src.startsWith("data:image/webp")) src = file.type === "image/png" ? c.toDataURL("image/png") : c.toDataURL("image/jpeg", 0.88);
      resolve({ src, w: c.width, h: c.height });
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("No se pudo leer la imagen")); };
    img.src = url;
  });
}

/**
 * Quita un fondo liso (de un solo color o casi) de una imagen, en el navegador.
 * Toma el color del borde de la imagen y borra, desde los bordes hacia adentro,
 * los píxeles parecidos; los cercanos al límite quedan semitransparentes.
 * No usa servicios externos. Fotos con fondos complejos no quedan bien.
 */
export function removeFlatBackground(src: string, tolerance = 40): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      const w = img.naturalWidth, h = img.naturalHeight;
      const c = document.createElement("canvas");
      c.width = w; c.height = h;
      const ctx = c.getContext("2d");
      if (!ctx || !w || !h) return reject(new Error("No se pudo leer la imagen"));
      ctx.drawImage(img, 0, 0);
      let data: ImageData;
      try { data = ctx.getImageData(0, 0, w, h); } catch { return reject(new Error("Esta imagen no se puede editar aquí")); }
      const px = data.data;
      // Color de fondo: mediana de los píxeles del borde.
      const rs: number[] = [], gs: number[] = [], bs: number[] = [];
      const pushPx = (x: number, y: number) => { const i = (y * w + x) * 4; if (px[i + 3] > 0) { rs.push(px[i]); gs.push(px[i + 1]); bs.push(px[i + 2]); } };
      const step = Math.max(1, Math.floor(Math.max(w, h) / 400));
      for (let x = 0; x < w; x += step) { pushPx(x, 0); pushPx(x, h - 1); }
      for (let y = 0; y < h; y += step) { pushPx(0, y); pushPx(w - 1, y); }
      if (!rs.length) return resolve(src);
      const med = (a: number[]) => a.sort((p, q) => p - q)[a.length >> 1];
      const br = med(rs), bg = med(gs), bb = med(bs);
      const hard = tolerance, soft = tolerance * 1.6;
      const dist = (i: number) => Math.sqrt((px[i] - br) ** 2 + (px[i + 1] - bg) ** 2 + (px[i + 2] - bb) ** 2);
      const seen = new Uint8Array(w * h);
      const stack: number[] = [];
      const seed = (x: number, y: number) => { const p = y * w + x; if (!seen[p]) { seen[p] = 1; stack.push(p); } };
      for (let x = 0; x < w; x++) { seed(x, 0); seed(x, h - 1); }
      for (let y = 0; y < h; y++) { seed(0, y); seed(w - 1, y); }
      while (stack.length) {
        const p = stack.pop()!;
        const i = p * 4;
        const d = px[i + 3] === 0 ? 0 : dist(i);
        if (d > soft) continue;
        if (d <= hard) px[i + 3] = 0;
        else { px[i + 3] = Math.min(px[i + 3], Math.round(255 * (d - hard) / (soft - hard))); continue; }
        const x = p % w, y = (p - x) / w;
        if (x > 0) seed(x - 1, y);
        if (x < w - 1) seed(x + 1, y);
        if (y > 0) seed(x, y - 1);
        if (y < h - 1) seed(x, y + 1);
      }
      ctx.putImageData(data, 0, 0);
      resolve(c.toDataURL("image/png"));
    };
    img.onerror = () => reject(new Error("No se pudo leer la imagen"));
    img.src = src;
  });
}
