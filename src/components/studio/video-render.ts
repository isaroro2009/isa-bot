/**
 * Motor de los videos cortos de IsaStudio.
 * Cada escena es un diseño (DesignDoc). Se dibujan con drawDesign, el mismo
 * dibujo de las descargas, con animaciones de entrada y transiciones entre escenas.
 * Se graba el lienzo con MediaRecorder en el navegador: no usa servicios pagos.
 */
import { drawDesign, loadDocFonts, type ItemFx } from "./design-render";
import type { VideoDoc, VideoScene } from "./studio-model";

export const TRANSITION_SECONDS = 0.6;
const ANIM_SECONDS = 0.7;

export function videoDuration(v: VideoDoc) {
  return v.scenes.reduce((s, sc) => s + Math.max(0.5, sc.dur), 0);
}

export function sceneStarts(v: VideoDoc) {
  const starts: number[] = [];
  let t = 0;
  for (const sc of v.scenes) { starts.push(t); t += Math.max(0.5, sc.dur); }
  return starts;
}

const easeOut = (x: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);

function entranceFx(scene: VideoScene, lt: number): ItemFx | undefined {
  if (scene.anim === "none") return undefined;
  const dist = Math.min(scene.doc.w, scene.doc.h) * 0.06;
  return (_it, index) => {
    const delay = scene.anim === "cascade" ? index * 0.12 : 0;
    const p = easeOut((lt - delay) / ANIM_SECONDS);
    if (scene.anim === "pop") return { alpha: p, scale: 0.7 + 0.3 * p };
    return { alpha: p, dy: (1 - p) * dist };
  };
}

async function drawScene(ctx: CanvasRenderingContext2D, scene: VideoScene, lt: number) {
  await drawDesign(ctx, scene.doc, entranceFx(scene, lt), { skipFonts: true });
}

export async function preloadVideo(v: VideoDoc) {
  await Promise.all(v.scenes.map((s) => loadDocFonts(s.doc)));
  // Un primer dibujo de cada escena deja las imágenes en caché.
  const c = document.createElement("canvas");
  c.width = v.w; c.height = v.h;
  const ctx = c.getContext("2d");
  if (ctx) for (const s of v.scenes) await drawDesign(ctx, s.doc, undefined, { skipFonts: true });
}

/** Dibuja el cuadro del instante t (segundos) en ctx, que mide v.w × v.h. */
export async function drawVideoFrame(ctx: CanvasRenderingContext2D, v: VideoDoc, t: number, buf: { a?: HTMLCanvasElement; b?: HTMLCanvasElement } = {}) {
  if (!v.scenes.length) return;
  const starts = sceneStarts(v);
  let i = v.scenes.length - 1;
  for (let k = 0; k < starts.length; k++) if (t < starts[k] + Math.max(0.5, v.scenes[k].dur)) { i = k; break; }
  const scene = v.scenes[i];
  const lt = t - starts[i];
  const prev = i > 0 ? v.scenes[i - 1] : null;
  const p = prev && scene.trans !== "cut" ? Math.min(1, lt / TRANSITION_SECONDS) : 1;

  if (p >= 1 || !prev) {
    ctx.save();
    await drawScene(ctx, scene, lt);
    ctx.restore();
    return;
  }
  // Transición: la escena anterior queda quieta en su estado final y la nueva entra.
  const mk = (c?: HTMLCanvasElement) => {
    const cv = c ?? document.createElement("canvas");
    if (cv.width !== v.w || cv.height !== v.h) { cv.width = v.w; cv.height = v.h; }
    return cv;
  };
  buf.a = mk(buf.a); buf.b = mk(buf.b);
  const ca = buf.a.getContext("2d")!, cb = buf.b.getContext("2d")!;
  ca.clearRect(0, 0, v.w, v.h); cb.clearRect(0, 0, v.w, v.h);
  await drawScene(ca, prev, Math.max(0.5, prev.dur));
  await drawScene(cb, scene, lt);
  const e = easeOut(p);
  ctx.save();
  ctx.clearRect(0, 0, v.w, v.h);
  if (scene.trans === "slide") {
    ctx.drawImage(buf.a, -e * v.w, 0);
    ctx.drawImage(buf.b, (1 - e) * v.w, 0);
  } else if (scene.trans === "zoom") {
    ctx.drawImage(buf.a, 0, 0);
    ctx.globalAlpha = e;
    const s = 1.12 - 0.12 * e;
    ctx.translate(v.w / 2, v.h / 2); ctx.scale(s, s); ctx.translate(-v.w / 2, -v.h / 2);
    ctx.drawImage(buf.b, 0, 0);
  } else {
    ctx.drawImage(buf.a, 0, 0);
    ctx.globalAlpha = e;
    ctx.drawImage(buf.b, 0, 0);
  }
  ctx.restore();
}

export function pickVideoMime(): { mime: string; ext: "mp4" | "webm" } {
  const options: Array<[string, "mp4" | "webm"]> = [
    ["video/mp4;codecs=avc1.640028,mp4a.40.2", "mp4"],
    ["video/mp4", "mp4"],
    ["video/webm;codecs=vp9,opus", "webm"],
    ["video/webm;codecs=vp8,opus", "webm"],
    ["video/webm", "webm"],
  ];
  if (typeof MediaRecorder === "undefined") return { mime: "", ext: "webm" };
  for (const [m, ext] of options) if (MediaRecorder.isTypeSupported(m)) return { mime: m, ext };
  return { mime: "", ext: "webm" };
}

export type ExportOptions = { music?: File | null; onProgress?: (p: number) => void; signal?: AbortSignal };

/** Graba el video en tiempo real y devuelve el archivo. Tarda lo que dura el video. */
export async function exportVideo(v: VideoDoc, opts: ExportOptions = {}): Promise<{ blob: Blob; ext: "mp4" | "webm" }> {
  if (typeof MediaRecorder === "undefined") throw new Error("Este navegador no puede grabar video. Prueba con Chrome, Edge o Safari actualizados.");
  await preloadVideo(v);
  const canvas = document.createElement("canvas");
  canvas.width = v.w; canvas.height = v.h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("No se pudo preparar el lienzo");
  const total = videoDuration(v);
  const buf: { a?: HTMLCanvasElement; b?: HTMLCanvasElement } = {};
  await drawVideoFrame(ctx, v, 0, buf);

  const stream = canvas.captureStream(30);
  let audioCtx: AudioContext | null = null;
  let gain: GainNode | null = null;
  let source: AudioBufferSourceNode | null = null;
  if (opts.music) {
    audioCtx = new AudioContext();
    const data = await audioCtx.decodeAudioData(await opts.music.arrayBuffer());
    source = audioCtx.createBufferSource();
    source.buffer = data;
    source.loop = data.duration < total;
    gain = audioCtx.createGain();
    const dest = audioCtx.createMediaStreamDestination();
    source.connect(gain).connect(dest);
    dest.stream.getAudioTracks().forEach((tr) => stream.addTrack(tr));
  }

  const { mime, ext } = pickVideoMime();
  const rec = new MediaRecorder(stream, { ...(mime ? { mimeType: mime } : {}), videoBitsPerSecond: 8_000_000 });
  const chunks: Blob[] = [];
  rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
  const done = new Promise<void>((resolve) => { rec.onstop = () => resolve(); });

  rec.start(250);
  if (audioCtx && source && gain) {
    const now = audioCtx.currentTime;
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(0.9, now + 0.5);
    gain.gain.setValueAtTime(0.9, now + Math.max(0.6, total - 1));
    gain.gain.linearRampToValueAtTime(0, now + total);
    source.start();
  }
  const t0 = performance.now();
  await new Promise<void>((resolve, reject) => {
    let busy = false;
    const tick = async () => {
      if (opts.signal?.aborted) { reject(new DOMException("Cancelado", "AbortError")); return; }
      const t = (performance.now() - t0) / 1000;
      if (t >= total) { resolve(); return; }
      if (!busy) {
        busy = true;
        try { await drawVideoFrame(ctx, v, t, buf); } finally { busy = false; }
        opts.onProgress?.(t / total);
      }
      requestAnimationFrame(() => void tick());
    };
    void tick();
  }).finally(() => {
    if (rec.state !== "inactive") rec.stop();
    try { source?.stop(); } catch { /* ya terminó */ }
    void audioCtx?.close();
  });
  await done;
  opts.onProgress?.(1);
  return { blob: new Blob(chunks, { type: mime || "video/webm" }), ext };
}
