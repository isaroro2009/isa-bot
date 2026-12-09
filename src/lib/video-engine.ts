/**
 * Motor de IsaVideo: convierte un guion en un video animado (motion graphics)
 * de varios minutos, con música generada, voz opcional y subtítulos.
 * Todo se dibuja y se graba en el navegador: no gasta créditos de IA de video.
 */

export type SceneLayout = "title" | "chapter" | "statement" | "bullets" | "stat" | "quote" | "image" | "cta";

export type Scene = {
  layout: SceneLayout;
  heading: string;
  body: string;
  bullets: string[];
  stat: string;
  narration: string;
  seconds: number;
};

export type Story = { title: string; business: string; site: string; scenes: Scene[] };

export type LookId = "editorial" | "noche" | "tech" | "calido";
export type MusicMood = "suave" | "inspiradora" | "tecnologica" | "ninguna";
export type Aspect = "16:9" | "9:16";

export type Look = {
  label: string;
  bg: string;
  bg2: string;
  ink: string;
  muted: string;
  accent: string;
  accent2: string;
  display: string;
  sans: string;
  displayWeight: number;
};

export const LOOKS: Record<LookId, Look> = {
  editorial: { label: "Editorial", bg: "#FAF7F2", bg2: "#EFE7DC", ink: "#1F1B24", muted: "#6E6575", accent: "#6B4E8C", accent2: "#B5653A", display: "Fraunces", sans: "DM Sans", displayWeight: 400 },
  noche: { label: "Noche", bg: "#14121C", bg2: "#221D33", ink: "#F3EEE6", muted: "#A9A1B7", accent: "#E2B866", accent2: "#9C86D9", display: "Fraunces", sans: "DM Sans", displayWeight: 400 },
  tech: { label: "Tecnología", bg: "#0B0F14", bg2: "#122030", ink: "#EAF2F7", muted: "#8FA3B3", accent: "#4CC9F0", accent2: "#7B61FF", display: "DM Sans", sans: "DM Sans", displayWeight: 700 },
  calido: { label: "Cálido", bg: "#F6EFE6", bg2: "#EAD9C6", ink: "#2A211C", muted: "#7A6658", accent: "#C0582F", accent2: "#3F6B5C", display: "Fraunces", sans: "DM Sans", displayWeight: 500 },
};

export const TRANSITION = 0.7;

export type TimelineItem = { start: number; dur: number; scene: Scene; index: number };
export type Timeline = { items: TimelineItem[]; duration: number };

/** Duración de cada escena: lo que pide el guion, o lo que dure la voz + un respiro. */
export function buildTimeline(scenes: Scene[], voiceSeconds: (number | null)[]): Timeline {
  let t = 0;
  const items = scenes.map((scene, index) => {
    const voice = voiceSeconds[index];
    const wanted = Math.max(3.5, Math.min(30, scene.seconds || 6));
    const dur = voice ? Math.max(voice + 1.1, 3.5) : wanted;
    const item = { start: t, dur, scene, index };
    t += dur;
    return item;
  });
  return { items, duration: t };
}

/* ───────────────────────── Audio ───────────────────────── */

const SAMPLE_RATE = 32000;

function pcmToBuffer(ctx: BaseAudioContext, bytes: Uint8Array, rate: number): AudioBuffer {
  const samples = Math.floor(bytes.byteLength / 2);
  const buf = ctx.createBuffer(1, Math.max(1, samples), rate);
  const ch = buf.getChannelData(0);
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  for (let i = 0; i < samples; i++) ch[i] = view.getInt16(i * 2, true) / 32768;
  return buf;
}

/** Decodifica el audio de la voz (WAV o PCM 16-bit de Gemini). */
export async function decodeNarration(ctx: BaseAudioContext, audio: { mime: string; data: string }): Promise<AudioBuffer> {
  const bin = atob(audio.data);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  const isWav = bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46;
  if (isWav) {
    try {
      return await ctx.decodeAudioData(bytes.buffer.slice(0));
    } catch {
      return pcmToBuffer(ctx, bytes.subarray(44), 24000);
    }
  }
  const rate = Number(/rate=(\d+)/.exec(audio.mime)?.[1] ?? 24000);
  return pcmToBuffer(ctx, bytes, rate);
}

const MOODS: Record<Exclude<MusicMood, "ninguna">, { bpm: number; root: number; chords: number[][]; pulse: boolean; bright: number }> = {
  // Acordes en semitonos sobre la tónica.
  suave: { bpm: 72, root: 57, chords: [[0, 4, 7, 11], [-3, 0, 4, 7], [5, 9, 12, 16], [7, 11, 14, 17]], pulse: false, bright: 1400 },
  inspiradora: { bpm: 88, root: 55, chords: [[0, 4, 7, 12], [7, 11, 14, 19], [9, 12, 16, 21], [5, 9, 12, 17]], pulse: false, bright: 2200 },
  tecnologica: { bpm: 100, root: 50, chords: [[0, 3, 7, 10], [-4, 0, 3, 8], [-2, 2, 5, 9], [-5, -1, 2, 7]], pulse: true, bright: 2600 },
};

const midiHz = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

function scheduleMusic(ctx: OfflineAudioContext, out: AudioNode, bars: number, mood: Exclude<MusicMood, "ninguna">) {
  const m = MOODS[mood];
  const beat = 60 / m.bpm;
  const bar = beat * 4;
  const lp = ctx.createBiquadFilter();
  lp.type = "lowpass";
  lp.frequency.value = m.bright;
  lp.Q.value = 0.4;
  // Espacio: eco suave.
  const delay = ctx.createDelay(2);
  delay.delayTime.value = beat * 0.75;
  const fb = ctx.createGain();
  fb.gain.value = 0.32;
  const wet = ctx.createGain();
  wet.gain.value = 0.28;
  lp.connect(out);
  lp.connect(delay);
  delay.connect(fb);
  fb.connect(delay);
  delay.connect(wet);
  wet.connect(out);

  for (let b = 0; b < bars; b++) {
    const t0 = b * bar;
    const chord = m.chords[b % m.chords.length]!;
    // Pad
    for (const n of chord) {
      for (const det of [-6, 6]) {
        const o = ctx.createOscillator();
        o.type = "triangle";
        o.frequency.value = midiHz(m.root + n);
        o.detune.value = det;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0, t0);
        g.gain.linearRampToValueAtTime(0.028, t0 + Math.min(1.6, bar * 0.4));
        g.gain.setValueAtTime(0.028, t0 + bar - 0.4);
        g.gain.linearRampToValueAtTime(0, t0 + bar + 0.6);
        o.connect(g);
        g.connect(lp);
        o.start(t0);
        o.stop(t0 + bar + 0.7);
      }
    }
    // Bajo
    const bass = ctx.createOscillator();
    bass.type = "sine";
    bass.frequency.value = midiHz(m.root - 12 + chord[0]!);
    const bg = ctx.createGain();
    bg.gain.setValueAtTime(0, t0);
    bg.gain.linearRampToValueAtTime(0.09, t0 + 0.08);
    bg.gain.exponentialRampToValueAtTime(0.02, t0 + bar);
    bass.connect(bg);
    bg.connect(lp);
    bass.start(t0);
    bass.stop(t0 + bar + 0.05);
    // Arpegio suave (corcheas)
    for (let k = 0; k < 8; k++) {
      if (mood === "suave" && k % 2 === 1) continue;
      const tn = t0 + k * (beat / 2);
      const note = chord[(k * 3) % chord.length]! + 12;
      const o = ctx.createOscillator();
      o.type = "sine";
      o.frequency.value = midiHz(m.root + note);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, tn);
      g.gain.linearRampToValueAtTime(0.035, tn + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0008, tn + beat * 1.2);
      o.connect(g);
      g.connect(lp);
      o.start(tn);
      o.stop(tn + beat * 1.3);
    }
    // Pulso (solo tecnológica)
    if (m.pulse) {
      for (let k = 0; k < 4; k++) {
        const tk = t0 + k * beat;
        const o = ctx.createOscillator();
        o.type = "sine";
        o.frequency.setValueAtTime(110, tk);
        o.frequency.exponentialRampToValueAtTime(45, tk + 0.18);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.16, tk);
        g.gain.exponentialRampToValueAtTime(0.001, tk + 0.25);
        o.connect(g);
        g.connect(out);
        o.start(tk);
        o.stop(tk + 0.3);
      }
    }
  }
}

const loopCache = new Map<string, AudioBuffer>();

/** Genera un bucle de música sin cortes (dos vueltas de acordes) una sola vez por estilo. */
async function musicLoop(mood: Exclude<MusicMood, "ninguna">): Promise<AudioBuffer> {
  const cached = loopCache.get(mood);
  if (cached) return cached;
  const m = MOODS[mood];
  const bars = m.chords.length * 2;
  const L = Math.round(bars * (60 / m.bpm) * 4 * SAMPLE_RATE);
  const tail = Math.round(3 * SAMPLE_RATE);
  const ctx = new OfflineAudioContext(2, L + tail, SAMPLE_RATE);
  const out = ctx.createGain();
  out.connect(ctx.destination);
  scheduleMusic(ctx, out, bars, mood);
  const rendered = await ctx.startRendering();
  const loop = new AudioBuffer({ numberOfChannels: 2, length: L, sampleRate: SAMPLE_RATE });
  for (let c = 0; c < 2; c++) {
    const src = rendered.getChannelData(c);
    const dst = loop.getChannelData(c);
    dst.set(src.subarray(0, L));
    // La cola (eco y notas largas) se suma al inicio para que el bucle no se note.
    for (let i = 0; i < tail && i < L; i++) dst[i]! += src[L + i] ?? 0;
  }
  loopCache.set(mood, loop);
  return loop;
}

/** Mezcla final: música (que baja cuando habla la voz) + voz de cada escena. */
export async function buildMix(timeline: Timeline, voices: (AudioBuffer | null)[], mood: MusicMood): Promise<AudioBuffer> {
  const total = timeline.duration + 1;
  const ctx = new OfflineAudioContext(2, Math.ceil(total * SAMPLE_RATE), SAMPLE_RATE);
  const master = ctx.createDynamicsCompressor();
  master.threshold.value = -14;
  master.ratio.value = 3;
  master.connect(ctx.destination);

  if (mood !== "ninguna") {
    const music = ctx.createGain();
    music.connect(master);
    const base = 0.9;
    const duck = 0.32;
    music.gain.setValueAtTime(0, 0);
    music.gain.linearRampToValueAtTime(base, 2);
    timeline.items.forEach((it, i) => {
      const v = voices[i];
      if (!v) return;
      const s = it.start + 0.25;
      music.gain.setTargetAtTime(duck, s - 0.2, 0.15);
      music.gain.setTargetAtTime(base, s + v.duration, 0.4);
    });
    music.gain.setTargetAtTime(0, Math.max(0, timeline.duration - 2), 0.6);
    const loop = await musicLoop(mood);
    const src = ctx.createBufferSource();
    src.buffer = loop;
    src.loop = true;
    src.connect(music);
    src.start(0);
  }

  timeline.items.forEach((it, i) => {
    const v = voices[i];
    if (!v) return;
    const src = ctx.createBufferSource();
    src.buffer = v;
    const g = ctx.createGain();
    g.gain.value = 1.15;
    src.connect(g);
    g.connect(master);
    src.start(it.start + 0.25);
  });
  return ctx.startRendering();
}

/* ───────────────────────── Dibujo ───────────────────────── */

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const easeOut = (t: number) => 1 - Math.pow(1 - clamp(t), 3);
const easeInOut = (t: number) => { const x = clamp(t); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };

function hexA(hex: string, a: number) {
  const h = hex.replace("#", "");
  const n = parseInt(h.length === 3 ? h.split("").map((c) => c + c).join("") : h, 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

function wrap(ctx: CanvasRenderingContext2D, text: string, maxW: number): string[] {
  const words = (text || "").split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxW && line) { lines.push(line); line = w; } else line = test;
  }
  if (line) lines.push(line);
  return lines;
}

/** Ajusta el tamaño de letra para que el texto quepa en maxLines. */
function fitText(ctx: CanvasRenderingContext2D, text: string, font: (px: number) => string, start: number, min: number, maxW: number, maxLines: number) {
  let size = start;
  let lines: string[] = [];
  while (size >= min) {
    ctx.font = font(size);
    lines = wrap(ctx, text, maxW);
    if (lines.length <= maxLines) break;
    size -= 4;
  }
  return { size, lines };
}

type DrawEnv = {
  ctx: CanvasRenderingContext2D;
  W: number;
  H: number;
  u: number; // unidad: 1% del lado corto
  look: Look;
  vertical: boolean;
};

/** Texto que aparece línea por línea, subiendo con suavidad. */
function revealLines(env: DrawEnv, lines: string[], x: number, y: number, lh: number, t: number, delay: number, color: string, align: CanvasTextAlign = "left") {
  const { ctx, u } = env;
  ctx.textAlign = align;
  ctx.textBaseline = "alphabetic";
  lines.forEach((ln, i) => {
    const p = easeOut((t - delay - i * 0.12) / 0.7);
    if (p <= 0) return;
    ctx.save();
    ctx.globalAlpha *= p;
    ctx.fillStyle = color;
    ctx.fillText(ln, x, y + i * lh + (1 - p) * u * 3);
    ctx.restore();
  });
  return y + lines.length * lh;
}

function drawBackground(env: DrawEnv, time: number, sceneIndex: number) {
  const { ctx, W, H, look, u } = env;
  ctx.fillStyle = look.bg;
  ctx.fillRect(0, 0, W, H);
  // Manchas de color que se mueven lento.
  const blobs = [
    { x: 0.82 + 0.05 * Math.sin(time * 0.07), y: 0.18 + 0.04 * Math.cos(time * 0.05), r: 0.55, c: look.accent, a: 0.1 },
    { x: 0.1 + 0.04 * Math.cos(time * 0.06 + 1), y: 0.9 + 0.03 * Math.sin(time * 0.08), r: 0.6, c: look.accent2, a: 0.08 },
  ];
  for (const b of blobs) {
    const g = ctx.createRadialGradient(b.x * W, b.y * H, 0, b.x * W, b.y * H, b.r * Math.max(W, H));
    g.addColorStop(0, hexA(b.c, b.a));
    g.addColorStop(1, hexA(b.c, 0));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  }
  // Retícula fina, discreta.
  ctx.save();
  ctx.strokeStyle = hexA(look.ink, 0.045);
  ctx.lineWidth = Math.max(1, u * 0.08);
  const step = u * 12;
  const off = (sceneIndex * step * 0.25 + time * u * 0.4) % step;
  for (let x = -step + off; x < W; x += step) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
  ctx.restore();
}

function drawChrome(env: DrawEnv, story: Story, t: number, duration: number, scene: TimelineItem, total: number) {
  const { ctx, W, H, u, look } = env;
  const pad = u * 6;
  ctx.save();
  ctx.font = `600 ${u * 2.3}px "${look.sans}"`;
  ctx.fillStyle = look.ink;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  const brand = story.business || "IsaHaven";
  ctx.fillText(brand, pad, pad);
  ctx.fillStyle = look.muted;
  ctx.textAlign = "right";
  ctx.font = `500 ${u * 2}px "${look.sans}"`;
  ctx.fillText(`${String(scene.index + 1).padStart(2, "0")} / ${String(total).padStart(2, "0")}`, W - pad, pad);
  // Barra de progreso
  const y = H - u * 2.2;
  ctx.fillStyle = hexA(look.ink, 0.1);
  ctx.fillRect(pad, y, W - pad * 2, Math.max(2, u * 0.35));
  ctx.fillStyle = look.accent;
  ctx.fillRect(pad, y, (W - pad * 2) * clamp(t / duration), Math.max(2, u * 0.35));
  // Firma
  ctx.font = `500 ${u * 1.45}px "${look.sans}"`;
  ctx.fillStyle = hexA(look.muted, 0.85);
  ctx.textAlign = "right";
  ctx.textBaseline = "alphabetic";
  ctx.fillText("Hecho con IsaVideo", W - pad, y - u * 1.6);
  ctx.restore();
}

function drawCaption(env: DrawEnv, text: string, local: number, dur: number) {
  if (!text) return;
  const { ctx, W, H, u, look } = env;
  const words = text.split(/\s+/).filter(Boolean);
  const chunk = env.vertical ? 7 : 12;
  const groups: string[] = [];
  for (let i = 0; i < words.length; i += chunk) groups.push(words.slice(i, i + chunk).join(" "));
  const speak = Math.max(0.5, dur - 1.1);
  const idx = Math.min(groups.length - 1, Math.floor(clamp((local - 0.25) / speak) * groups.length));
  const line = groups[Math.max(0, idx)] ?? "";
  if (!line || local < 0.25) return;
  ctx.save();
  ctx.font = `500 ${u * (env.vertical ? 3.4 : 2.9)}px "${look.sans}"`;
  const lines = wrap(ctx, line, W * 0.8);
  const lh = u * (env.vertical ? 4.6 : 3.9);
  const boxH = lines.length * lh + u * 1.6;
  const y0 = H - u * (env.vertical ? 22 : 9) - boxH;
  const w = Math.max(...lines.map((l) => ctx.measureText(l).width)) + u * 3;
  ctx.fillStyle = "rgba(10,8,14,0.72)";
  const x0 = (W - w) / 2;
  ctx.beginPath();
  ctx.roundRect(x0, y0, w, boxH, u * 0.8);
  ctx.fill();
  ctx.fillStyle = "#FFFFFF";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  lines.forEach((l, i) => ctx.fillText(l, W / 2, y0 + u * 0.8 + lh * (i + 0.5)));
  ctx.restore();
}

function drawImageCover(ctx: CanvasRenderingContext2D, img: HTMLImageElement, x: number, y: number, w: number, h: number, zoom: number, panX: number) {
  const ir = img.naturalWidth / img.naturalHeight;
  const r = w / h;
  let dw = w * zoom;
  let dh = h * zoom;
  if (ir > r) dw = dh * ir; else dh = dw / ir;
  const dx = x + (w - dw) / 2 + panX * (dw - w) * 0.5;
  const dy = y + (h - dh) / 2;
  ctx.drawImage(img, dx, dy, dw, dh);
}

function drawScene(env: DrawEnv, item: TimelineItem, local: number, story: Story, images: HTMLImageElement[]) {
  const { ctx, W, H, u, look, vertical } = env;
  const s = item.scene;
  const pad = u * (vertical ? 7 : 9);
  const maxW = W - pad * 2;
  const display = (px: number) => `${look.displayWeight} ${px}px "${look.display}"`;
  const sans = (px: number, w = 400) => `${w} ${px}px "${look.sans}"`;
  const T = local;
  // Las imágenes se reparten entre las escenas.
  const img = images.length ? images[item.index % images.length] : undefined;

  if (s.layout === "image" && img) {
    const zoom = 1.06 + 0.1 * easeInOut(T / item.dur);
    ctx.save();
    drawImageCover(ctx, img, 0, 0, W, H, zoom, Math.sin(item.index) * 0.6 * (T / item.dur - 0.5));
    const g = ctx.createLinearGradient(0, H * 0.35, 0, H);
    g.addColorStop(0, "rgba(10,8,14,0)");
    g.addColorStop(1, "rgba(10,8,14,0.82)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
    const h = fitText(ctx, s.heading, display, u * (vertical ? 8 : 7.6), u * 3.5, maxW, 3);
    ctx.font = display(h.size);
    const bodyLines = s.body ? (ctx.font = sans(u * 2.6), wrap(ctx, s.body, maxW * 0.85)) : [];
    const yStart = H - u * (vertical ? 32 : 20) - h.lines.length * h.size * 1.05 - bodyLines.length * u * 3.6;
    ctx.font = display(h.size);
    const y = revealLines(env, h.lines, pad, yStart, h.size * 1.05, T, 0.3, "#FFFFFF");
    ctx.font = sans(u * 2.6);
    revealLines(env, bodyLines, pad, y + u * 2.5, u * 3.6, T, 0.7, "rgba(255,255,255,0.86)");
    return;
  }

  if (s.layout === "title" || s.layout === "cta") {
    const h = fitText(ctx, s.heading, display, u * 10.5, u * 4, maxW * (vertical ? 1 : 0.85), 4);
    ctx.font = sans(u * 3.2);
    const bl = s.body ? wrap(ctx, s.body, maxW * (vertical ? 0.95 : 0.7)) : [];
    const blockH = u * 7 + h.lines.length * h.size * 1.02 + (bl.length ? u * 3.5 + bl.length * u * 4.6 : 0);
    const top = (H - blockH) / 2 - (vertical ? u * 6 : 0);
    // Línea de acento que se dibuja
    ctx.fillStyle = look.accent;
    const lw = u * 10 * easeOut((T - 0.1) / 0.8);
    ctx.fillRect(pad, top, lw, Math.max(2, u * 0.45));
    ctx.font = sans(u * 2.1, 600);
    ctx.save();
    ctx.globalAlpha *= easeOut((T - 0.2) / 0.6);
    ctx.fillStyle = look.accent;
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    const eyebrow = s.layout === "cta" ? (story.site || story.business || "IsaHaven") : (story.business || story.title);
    ctx.fillText(eyebrow.toUpperCase(), pad, top + u * 4.2);
    ctx.restore();
    ctx.font = display(h.size);
    const y = revealLines(env, h.lines, pad, top + u * 7 + h.size * 0.85, h.size * 1.02, T, 0.35, look.ink);
    if (bl.length) {
      ctx.font = sans(u * 3.2);
      revealLines(env, bl, pad, y + u * 3.5, u * 4.6, T, 0.9, look.muted);
    }
    if (s.layout === "cta" && (story.site || story.business)) {
      const p = easeOut((T - 1.3) / 0.6);
      if (p > 0) {
        ctx.save();
        ctx.globalAlpha *= p;
        ctx.font = sans(u * 2.4, 600);
        const label = story.site || story.business;
        const w = ctx.measureText(label).width + u * 5;
        const py = H - u * (vertical ? 30 : 20);
        ctx.fillStyle = look.accent;
        ctx.beginPath();
        ctx.roundRect(pad, py, w, u * 6, u * 1);
        ctx.fill();
        ctx.fillStyle = look.bg;
        ctx.textBaseline = "middle";
        ctx.textAlign = "left";
        ctx.fillText(label, pad + u * 2.5, py + u * 3);
        ctx.restore();
      }
    }
    return;
  }

  if (s.layout === "chapter") {
    const num = String(item.index + 1).padStart(2, "0");
    ctx.save();
    ctx.globalAlpha *= easeOut(T / 0.8) * 0.16;
    ctx.font = `${look.displayWeight} ${u * (vertical ? 40 : 34)}px "${look.display}"`;
    ctx.fillStyle = look.accent;
    ctx.textAlign = vertical ? "left" : "right";
    ctx.fillText(num, vertical ? pad - u * 2 : W - pad + u * 2, H * (vertical ? 0.38 : 0.62) + (1 - easeOut(T)) * u * 4);
    ctx.restore();
    ctx.font = sans(u * 2, 600);
    ctx.fillStyle = look.accent;
    ctx.textAlign = "left";
    ctx.save();
    ctx.globalAlpha *= easeOut((T - 0.2) / 0.5);
    ctx.fillText(`CAPÍTULO ${num}`, pad, H * 0.5 - u * 9);
    ctx.restore();
    const h = fitText(ctx, s.heading, display, u * (vertical ? 9.4 : 9), u * 4, maxW * (vertical ? 1 : 0.8), 3);
    ctx.font = display(h.size);
    const y = revealLines(env, h.lines, pad, H * 0.5, h.size * 1.04, T, 0.35, look.ink);
    if (s.body) {
      ctx.font = sans(u * 3.1);
      revealLines(env, wrap(ctx, s.body, maxW * (vertical ? 0.95 : 0.62)), pad, y + u * 3, u * 4.5, T, 0.85, look.muted);
    }
    return;
  }

  if (s.layout === "stat") {
    const p = easeOut((T - 0.2) / 0.9);
    const statText = s.stat || "";
    const m = /^([^\d]*)(\d+(?:[.,]\d+)?)(.*)$/.exec(statText);
    let shown = statText;
    if (m) {
      const target = parseFloat(m[2]!.replace(",", "."));
      const dec = (m[2]!.split(/[.,]/)[1] ?? "").length;
      shown = `${m[1]}${(target * p).toFixed(dec).replace(".", m[2]!.includes(",") ? "," : ".")}${m[3]}`;
    }
    const big = fitText(ctx, shown, display, u * (vertical ? 22 : 20), u * 8, maxW, 1);
    ctx.save();
    ctx.globalAlpha *= p;
    ctx.font = display(big.size);
    ctx.fillStyle = look.accent;
    ctx.textAlign = "left";
    ctx.fillText(shown, pad, H * (vertical ? 0.44 : 0.5) + (1 - p) * u * 4);
    ctx.restore();
    const h = fitText(ctx, s.heading, display, u * 6.2, u * 3, maxW * 0.85, 2);
    ctx.font = display(h.size);
    const y = revealLines(env, h.lines, pad, H * (vertical ? 0.44 : 0.5) + u * 8, h.size * 1.1, T, 0.6, look.ink);
    if (s.body) {
      ctx.font = sans(u * 3.1);
      revealLines(env, wrap(ctx, s.body, maxW * 0.75), pad, y + u * 2, u * 4.5, T, 1, look.muted);
    }
    return;
  }

  if (s.layout === "quote") {
    ctx.save();
    ctx.globalAlpha *= easeOut(T / 0.7);
    ctx.font = `${look.displayWeight} ${u * 26}px "${look.display}"`;
    ctx.fillStyle = hexA(look.accent, 0.5);
    ctx.textAlign = "left";
    ctx.fillText("“", pad - u * 2, H * 0.36);
    ctx.restore();
    const text = s.body || s.heading;
    const q = fitText(ctx, text, (px) => `italic ${look.displayWeight} ${px}px "${look.display}"`, u * (vertical ? 7.2 : 6.6), u * 3, maxW * 0.86, 6);
    ctx.font = `italic ${look.displayWeight} ${q.size}px "${look.display}"`;
    const y = revealLines(env, q.lines, pad, H * 0.42, q.size * 1.25, T, 0.3, look.ink);
    if (s.body && s.heading) {
      ctx.font = sans(u * 2.2, 600);
      revealLines(env, [`— ${s.heading}`], pad, y + u * 3, u * 3, T, 1.1, look.accent);
    }
    return;
  }

  if (s.layout === "bullets") {
    const h = fitText(ctx, s.heading, display, u * (vertical ? 7.6 : 7), u * 3.6, maxW * 0.9, 3);
    const nItems = Math.min(5, (s.bullets.length ? s.bullets.length : s.body ? 1 : 0));
    const est = h.lines.length * h.size * 1.05 + u * 5 + nItems * u * (vertical ? 9 : 7.4);
    ctx.font = display(h.size);
    const top = Math.max(u * 14, (H - est) / 2 + h.size * 0.8);
    const y = revealLines(env, h.lines, pad, top, h.size * 1.05, T, 0.2, look.ink);
    const items = (s.bullets.length ? s.bullets : s.body ? [s.body] : []).slice(0, 5);
    const step = Math.max(0.5, Math.min(1.4, (item.dur - 2) / Math.max(1, items.length)));
    let by = y + u * 5;
    items.forEach((b, i) => {
      const p = easeOut((T - 0.8 - i * step) / 0.6);
      if (p <= 0) return;
      ctx.save();
      ctx.globalAlpha *= p;
      ctx.fillStyle = look.accent;
      ctx.fillRect(pad, by - u * 1.6 + (1 - p) * u * 2, u * 1.1, u * 1.1);
      ctx.font = sans(u * (vertical ? 3.8 : 3.5), 500);
      ctx.fillStyle = look.ink;
      ctx.textAlign = "left";
      const lines = wrap(ctx, b, maxW - u * 4);
      lines.forEach((ln, k) => ctx.fillText(ln, pad + u * 3.4 + (1 - p) * u * 2, by + k * u * 4.8));
      ctx.restore();
      by += Math.max(1, lines.length) * u * 4.8 + u * 2.8;
      ctx.fillStyle = hexA(look.ink, 0.08 * p);
      ctx.fillRect(pad, by - u * 2.4, maxW, Math.max(1, u * 0.1));
    });
    return;
  }

  // statement (y escenas de imagen sin imagen disponible)
  const split = !vertical && !!img;
  if (split) {
    const p = easeOut(T / 0.9);
    const x = W * 0.56;
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(x + (1 - p) * u * 6, u * 12, W - x - pad, H - u * 24, u * 1.5);
    ctx.clip();
    ctx.globalAlpha *= p;
    drawImageCover(ctx, img, x, u * 12, W - x - pad, H - u * 24, 1.04 + 0.06 * (T / item.dur), 0);
    ctx.restore();
  }
  const area = split ? W * 0.56 - pad * 1.6 : maxW * 0.9;
  const h = fitText(ctx, s.heading, display, u * (vertical ? 8.6 : 8.2), u * 4, area, 4);
  ctx.font = sans(u * (vertical ? 3.4 : 3.1));
  const bodyLines = s.body ? wrap(ctx, s.body, area * 0.95) : [];
  const blh = u * (vertical ? 4.8 : 4.5);
  const blockH = h.lines.length * h.size * 1.06 + (bodyLines.length ? u * 3.5 + bodyLines.length * blh : 0);
  const top = (H - blockH) / 2 + h.size * 0.8;
  ctx.font = display(h.size);
  const y = revealLines(env, h.lines, pad, top, h.size * 1.06, T, 0.25, look.ink);
  if (bodyLines.length) {
    ctx.font = sans(u * (vertical ? 3.4 : 3.1));
    revealLines(env, bodyLines, pad, y + u * 3.5, blh, T, 0.8, look.muted);
  }
}

export type RenderOptions = { captions: boolean };

/** Dibuja el cuadro del instante t (en segundos). */
export function drawFrame(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  story: Story,
  timeline: Timeline,
  look: Look,
  images: HTMLImageElement[],
  t: number,
  opts: RenderOptions,
) {
  const env: DrawEnv = { ctx, W, H, u: Math.min(W, H) / 100, look, vertical: H > W };
  const items = timeline.items;
  if (!items.length) return;
  const time = clamp(t, 0, timeline.duration - 0.001);
  let i = items.findIndex((it) => time >= it.start && time < it.start + it.dur);
  if (i < 0) i = items.length - 1;
  const cur = items[i]!;
  const local = time - cur.start;
  drawBackground(env, time, i);

  // Transición: la escena anterior se desvanece mientras entra la nueva.
  const prev = i > 0 ? items[i - 1] : undefined;
  if (prev && local < TRANSITION) {
    const k = easeInOut(local / TRANSITION);
    ctx.save();
    ctx.globalAlpha = 1 - k;
    ctx.translate(0, -k * env.u * 3);
    drawScene(env, prev, prev.dur + local, story, images);
    ctx.restore();
    ctx.save();
    ctx.globalAlpha = k;
    drawScene(env, cur, local, story, images);
    ctx.restore();
  } else {
    // Salida suave al final del video
    const end = timeline.duration - time;
    ctx.save();
    if (i === items.length - 1 && end < 1) ctx.globalAlpha = clamp(end);
    drawScene(env, cur, local, story, images);
    ctx.restore();
  }
  if (cur.scene.layout !== "image") drawChrome(env, story, time, timeline.duration, cur, items.length);
  if (opts.captions) drawCaption(env, cur.scene.narration, local, cur.dur);
  // Entrada desde negro al inicio
  if (time < 0.6) {
    ctx.fillStyle = `rgba(0,0,0,${1 - time / 0.6})`;
    ctx.fillRect(0, 0, W, H);
  }
}

/* ───────────────────────── Reproductor y grabación ───────────────────────── */

export type Project = {
  story: Story;
  timeline: Timeline;
  look: Look;
  aspect: Aspect;
  images: HTMLImageElement[];
  mix: AudioBuffer | null;
  captions: boolean;
};

export function sizeFor(aspect: Aspect) {
  return aspect === "9:16" ? { W: 1080, H: 1920 } : { W: 1920, H: 1080 };
}

export function pickRecorderMime(): { mime: string; ext: "mp4" | "webm" } {
  const options: Array<[string, "mp4" | "webm"]> = [
    ["video/mp4;codecs=avc1.640028,mp4a.40.2", "mp4"],
    ["video/mp4;codecs=avc1,mp4a", "mp4"],
    ["video/mp4", "mp4"],
    ["video/webm;codecs=vp9,opus", "webm"],
    ["video/webm;codecs=vp8,opus", "webm"],
    ["video/webm", "webm"],
  ];
  if (typeof MediaRecorder === "undefined") return { mime: "", ext: "webm" };
  for (const [m, ext] of options) if (MediaRecorder.isTypeSupported(m)) return { mime: m, ext };
  return { mime: "", ext: "webm" };
}

export class VideoPlayer {
  private ctx2d: CanvasRenderingContext2D;
  private audio: AudioContext | null = null;
  private source: AudioBufferSourceNode | null = null;
  private raf = 0;
  private startedAt = 0;
  private offset = 0;
  private playing = false;
  private speakers: GainNode | null = null;
  private recordDest: MediaStreamAudioDestinationNode | null = null;
  private clock: "audio" | "wall" = "audio";
  onTime: (t: number) => void = () => {};
  onEnd: () => void = () => {};

  /** `audio`: contexto creado durante el clic de la persona, para que el navegador permita el sonido. */
  constructor(private canvas: HTMLCanvasElement, private project: Project, audio?: AudioContext) {
    if (audio) {
      this.audio = audio;
      this.speakers = audio.createGain();
      this.speakers.connect(audio.destination);
    }
    const { W, H } = sizeFor(project.aspect);
    canvas.width = W;
    canvas.height = H;
    const c = canvas.getContext("2d");
    if (!c) throw new Error("Tu navegador no permite dibujar el video.");
    this.ctx2d = c;
    this.draw(0);
  }

  get duration() { return this.project.timeline.duration; }
  get isPlaying() { return this.playing; }

  private now() {
    if (!this.playing) return this.offset;
    if (this.audio && this.clock === "audio") return this.offset + (this.audio.currentTime - this.startedAt);
    return this.offset + (performance.now() / 1000 - this.startedAt);
  }

  draw(t: number) {
    const { W, H } = sizeFor(this.project.aspect);
    const p = this.project;
    drawFrame(this.ctx2d, W, H, p.story, p.timeline, p.look, p.images, t, { captions: p.captions });
  }

  private ensureAudio() {
    if (this.audio) return this.audio;
    const a = new AudioContext();
    this.speakers = a.createGain();
    this.speakers.connect(a.destination);
    this.audio = a;
    return a;
  }

  async play(from = this.offset, opts: { mute?: boolean; record?: boolean } = {}) {
    this.stopSource();
    if (from >= this.duration - 0.05) from = 0;
    this.offset = from;
    const a = this.ensureAudio();
    if (a.state === "suspended") await Promise.race([a.resume(), new Promise((r) => setTimeout(r, 400))]);
    // Si el navegador no deja sonar el audio, el video avanza con el reloj normal.
    this.clock = a.state === "running" ? "audio" : "wall";
    if (this.speakers) this.speakers.gain.value = opts.mute ? 0 : 1;
    if (this.project.mix) {
      const src = a.createBufferSource();
      src.buffer = this.project.mix;
      src.connect(this.speakers!);
      if (opts.record) {
        this.recordDest = this.recordDest ?? a.createMediaStreamDestination();
        src.connect(this.recordDest);
      }
      src.start(0, from);
      this.source = src;
    }
    this.startedAt = this.clock === "audio" ? a.currentTime : performance.now() / 1000;
    this.playing = true;
    const loop = () => {
      const t = this.now();
      this.draw(t);
      this.onTime(t);
      if (t >= this.duration) {
        this.playing = false;
        this.offset = this.duration;
        this.stopSource();
        this.onEnd();
        return;
      }
      this.raf = requestAnimationFrame(loop);
    };
    cancelAnimationFrame(this.raf);
    this.raf = requestAnimationFrame(loop);
  }

  pause() {
    if (!this.playing) return;
    this.offset = this.now();
    this.playing = false;
    cancelAnimationFrame(this.raf);
    this.stopSource();
  }

  seek(t: number) {
    const was = this.playing;
    this.pause();
    this.offset = clamp(t, 0, this.duration);
    this.draw(this.offset);
    this.onTime(this.offset);
    if (was) void this.play(this.offset);
  }

  private stopSource() {
    if (this.source) {
      try { this.source.stop(); } catch { /* ya terminó */ }
      this.source.disconnect();
      this.source = null;
    }
  }

  /** Graba el video completo en tiempo real. */
  async record(onProgress: (p: number) => void, opts: { mute: boolean }): Promise<{ blob: Blob; ext: "mp4" | "webm"; mime: string }> {
    const { mime, ext } = pickRecorderMime();
    if (typeof MediaRecorder === "undefined") throw new Error("Tu navegador no puede grabar video. Prueba con Chrome, Edge o Safari actualizados.");
    this.pause();
    const a = this.ensureAudio();
    this.recordDest = a.createMediaStreamDestination();
    const stream = new MediaStream([
      ...this.canvas.captureStream(30).getVideoTracks(),
      ...(this.project.mix ? this.recordDest.stream.getAudioTracks() : []),
    ]);
    const rec = new MediaRecorder(stream, {
      ...(mime ? { mimeType: mime } : {}),
      videoBitsPerSecond: this.project.aspect === "9:16" ? 3_000_000 : 3_000_000,
      audioBitsPerSecond: 128_000,
    });
    const chunks: Blob[] = [];
    rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
    const done = new Promise<void>((resolve) => { rec.onstop = () => resolve(); });
    const prevTime = this.onTime;
    const prevEnd = this.onEnd;
    this.draw(0);
    rec.start(1000);
    await new Promise<void>((resolve) => {
      this.onTime = (t) => { prevTime(t); onProgress(t / this.duration); };
      this.onEnd = () => resolve();
      void this.play(0, { mute: opts.mute, record: true });
    });
    await new Promise((r) => setTimeout(r, 300));
    rec.stop();
    await done;
    this.onTime = prevTime;
    this.onEnd = prevEnd;
    stream.getTracks().forEach((tr) => tr.stop());
    this.recordDest = null;
    const type = (mime.split(";")[0] || (ext === "mp4" ? "video/mp4" : "video/webm"));
    return { blob: new Blob(chunks, { type }), ext, mime: type };
  }

  destroy(keepAudio = false) {
    this.pause();
    if (!keepAudio) void this.audio?.close().catch(() => undefined);
    this.audio = null;
  }
}

/** Carga imágenes (data URLs) para usarlas en el lienzo. */
export async function loadImages(urls: string[]): Promise<HTMLImageElement[]> {
  const out = await Promise.all(
    urls.map(
      (src) =>
        new Promise<HTMLImageElement | null>((resolve) => {
          const img = new Image();
          img.onload = () => resolve(img.naturalWidth > 80 ? img : null);
          img.onerror = () => resolve(null);
          img.src = src;
        }),
    ),
  );
  return out.filter((x): x is HTMLImageElement => !!x);
}

/** Espera a que las fuentes del video estén listas para dibujarlas. */
export async function loadFonts(look: Look) {
  if (typeof document === "undefined" || !document.fonts) return;
  const specs = [`${look.displayWeight} 64px "${look.display}"`, `italic ${look.displayWeight} 64px "${look.display}"`, `400 32px "${look.sans}"`, `600 32px "${look.sans}"`];
  await Promise.all(specs.map((s) => document.fonts.load(s).catch(() => undefined)));
}

export function formatTime(t: number) {
  const s = Math.max(0, Math.floor(t));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}
