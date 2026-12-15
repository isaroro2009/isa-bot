import { useEffect, useRef, useState } from "react";
import { ChevronDown, ChevronUp, Copy, Download, Film, Music, Pause, Play, Plus, Trash2, X } from "lucide-react";
import { DesignEditor } from "./DesignEditor";
import { DesignView } from "./DesignView";
import { VIDEO_FORMATS, newVideoScene, uid, type DesignDoc, type VideoAnim, type VideoDoc, type VideoScene, type VideoTransition } from "./studio-model";
import { drawVideoFrame, exportVideo, preloadVideo, videoDuration } from "./video-render";
import "./video-editor.css";

type Props = {
  doc: VideoDoc;
  onChange: (d: VideoDoc) => void;
  onAiImage: (prompt: string) => Promise<string | null>;
  onAiText?: (prompt: string) => Promise<string | null>;
  title: string;
};

const TRANSITIONS: Array<[VideoTransition, string]> = [["fade", "Disolver"], ["slide", "Deslizar"], ["zoom", "Acercar"], ["cut", "Corte directo"]];
const ANIMS: Array<[VideoAnim, string]> = [["rise", "Subir"], ["pop", "Aparecer"], ["cascade", "Uno por uno"], ["none", "Sin animación"]];

function rescale(doc: DesignDoc, w: number, h: number): DesignDoc {
  const sx = w / doc.w, sy = h / doc.h, s = Math.min(sx, sy);
  return {
    ...doc, w, h,
    items: doc.items.map((it) => {
      const cx = (it.x + it.w / 2) * sx, cy = (it.y + it.h / 2) * sy;
      const nw = it.w * s, nh = it.h * s;
      return { ...it, x: Math.round(cx - nw / 2), y: Math.round(cy - nh / 2), w: Math.round(nw), h: Math.round(nh), ...(it.size ? { size: Math.round(it.size * s) } : {}), ...(it.strokeW ? { strokeW: Math.round(it.strokeW * s) } : {}) };
    }),
  };
}

/** Una plantilla de otro tamaño se centra y escala para que quepa entera en el cuadro del video. */
function fitInto(d: DesignDoc, w: number, h: number): DesignDoc {
  const s = Math.min(w / d.w, h / d.h);
  const ox = (w - d.w * s) / 2, oy = (h - d.h * s) / 2;
  return {
    ...d, w, h,
    items: d.items.map((it) => ({
      ...it,
      x: Math.round(it.x * s + ox), y: Math.round(it.y * s + oy), w: Math.round(it.w * s), h: Math.round(it.h * s),
      ...(it.size ? { size: Math.round(it.size * s) } : {}), ...(it.strokeW ? { strokeW: Math.round(it.strokeW * s) } : {}),
    })),
  };
}

export function VideoEditor({ doc, onChange, onAiImage, onAiText, title }: Props) {
  const [active, setActive] = useState(doc.scenes[0]?.id ?? "");
  const [preview, setPreview] = useState(false);
  const [exporting, setExporting] = useState(false);
  const scene = doc.scenes.find((s) => s.id === active) ?? doc.scenes[0];
  const idx = doc.scenes.findIndex((s) => s.id === scene?.id);
  const total = videoDuration(doc);
  const format = VIDEO_FORMATS.find((f) => f.w === doc.w && f.h === doc.h)?.key ?? "custom";

  const setScenes = (scenes: VideoScene[]) => onChange({ ...doc, scenes });
  const patchScene = (id: string, p: Partial<VideoScene>) => setScenes(doc.scenes.map((s) => (s.id === id ? { ...s, ...p } : s)));
  const addScene = () => {
    const last = doc.scenes[doc.scenes.length - 1];
    const s = newVideoScene(doc.w, doc.h, "Nueva escena", last?.doc.bg ?? "#6B4E8C");
    const scenes = [...doc.scenes];
    scenes.splice(idx + 1, 0, s);
    setScenes(scenes);
    setActive(s.id);
  };
  const duplicate = () => {
    if (!scene) return;
    const copy: VideoScene = { ...JSON.parse(JSON.stringify(scene)) as VideoScene, id: uid() };
    copy.doc.items = copy.doc.items.map((it) => ({ ...it, id: uid() }));
    const scenes = [...doc.scenes];
    scenes.splice(idx + 1, 0, copy);
    setScenes(scenes);
    setActive(copy.id);
  };
  const remove = () => {
    if (!scene || doc.scenes.length <= 1) return;
    const scenes = doc.scenes.filter((s) => s.id !== scene.id);
    setScenes(scenes);
    setActive(scenes[Math.max(0, idx - 1)].id);
  };
  const move = (dir: -1 | 1) => {
    const j = idx + dir;
    if (j < 0 || j >= doc.scenes.length) return;
    const scenes = [...doc.scenes];
    [scenes[idx], scenes[j]] = [scenes[j], scenes[idx]];
    setScenes(scenes);
  };
  const changeFormat = (key: string) => {
    const f = VIDEO_FORMATS.find((x) => x.key === key);
    if (!f || (f.w === doc.w && f.h === doc.h)) return;
    onChange({ w: f.w, h: f.h, scenes: doc.scenes.map((s) => ({ ...s, doc: rescale(s.doc, f.w, f.h) })) });
  };

  if (!scene) return null;

  return (
    <div className="ve">
      <aside className="ve-scenes" aria-label="Escenas">
        <div className="ve-scenes-head">
          <strong>Escenas</strong>
          <small>{doc.scenes.length} · {total.toFixed(1).replace(".", ",")} s</small>
        </div>
        <ol>
          {doc.scenes.map((s, i) => (
            <li key={s.id}>
              <button type="button" className={`ve-thumb${s.id === scene.id ? " on" : ""}`} onClick={() => setActive(s.id)} aria-label={`Escena ${i + 1}`}>
                <span className="ve-thumb-n">{i + 1}</span>
                <DesignView doc={s.doc} width={doc.w > doc.h ? 112 : doc.w === doc.h ? 100 : 80} />
                <span className="ve-thumb-dur">{s.dur.toFixed(1).replace(".", ",")} s</span>
              </button>
            </li>
          ))}
        </ol>
        <button type="button" className="ve-add" onClick={addScene}><Plus size={16} /> Agregar escena</button>
      </aside>

      <section className="ve-main">
        <div className="ve-bar">
          <span className="ve-bar-title">Escena {idx + 1}</span>
          <label className="ve-field">Duración
            <input type="range" min={1} max={15} step={0.5} value={scene.dur} onChange={(e) => patchScene(scene.id, { dur: Number(e.target.value) })} />
            <span>{scene.dur.toFixed(1).replace(".", ",")} s</span>
          </label>
          <label className="ve-field">Entrada
            <select value={scene.trans} disabled={idx === 0} onChange={(e) => patchScene(scene.id, { trans: e.target.value as VideoTransition })}>
              {TRANSITIONS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
            </select>
          </label>
          <label className="ve-field">Animación
            <select value={scene.anim} onChange={(e) => patchScene(scene.id, { anim: e.target.value as VideoAnim })}>
              {ANIMS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
            </select>
          </label>
          <span className="ve-sep" />
          <button type="button" className="ve-icon" onClick={() => move(-1)} disabled={idx === 0} aria-label="Mover antes"><ChevronUp size={18} /></button>
          <button type="button" className="ve-icon" onClick={() => move(1)} disabled={idx === doc.scenes.length - 1} aria-label="Mover después"><ChevronDown size={18} /></button>
          <button type="button" className="ve-icon" onClick={duplicate} aria-label="Duplicar escena"><Copy size={17} /></button>
          <button type="button" className="ve-icon" onClick={remove} disabled={doc.scenes.length <= 1} aria-label="Eliminar escena"><Trash2 size={17} /></button>
          <span className="ve-sep" />
          <select className="ve-format" value={format} onChange={(e) => changeFormat(e.target.value)} aria-label="Formato del video">
            {VIDEO_FORMATS.map((f) => <option key={f.key} value={f.key}>{f.label}</option>)}
            {format === "custom" && <option value="custom">{doc.w} × {doc.h}</option>}
          </select>
          <button type="button" className="ve-btn ghost" onClick={() => setPreview(true)}><Play size={16} /> Ver</button>
          <button type="button" className="ve-btn" onClick={() => setExporting(true)}><Film size={16} /> Exportar</button>
        </div>
        <div className="ve-editor">
          <DesignEditor key={scene.id} doc={scene.doc} onChange={(d) => patchScene(scene.id, { doc: d.w === doc.w && d.h === doc.h ? d : fitInto(d, doc.w, doc.h) })} onAiImage={onAiImage} onAiText={onAiText} title={`${title} · escena ${idx + 1}`} />
        </div>
      </section>

      {preview && <PreviewModal doc={doc} onClose={() => setPreview(false)} />}
      {exporting && <ExportModal doc={doc} title={title} onClose={() => setExporting(false)} />}
    </div>
  );
}

function PreviewModal({ doc, onClose }: { doc: VideoDoc; onClose: () => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [playing, setPlaying] = useState(true);
  const [t, setT] = useState(0);
  const [ready, setReady] = useState(false);
  const total = videoDuration(doc);
  const state = useRef({ t: 0, last: 0, playing: true, busy: false });

  useEffect(() => { void preloadVideo(doc).then(() => setReady(true)); }, [doc]);
  useEffect(() => { state.current.playing = playing; }, [playing]);
  useEffect(() => {
    if (!ready) return;
    const ctx = ref.current?.getContext("2d");
    if (!ctx) return;
    let raf = 0;
    const buf = {};
    state.current.last = performance.now();
    const loop = (now: number) => {
      const s = state.current;
      const dt = (now - s.last) / 1000;
      s.last = now;
      if (s.playing) s.t = (s.t + dt) % total;
      if (!s.busy) {
        s.busy = true;
        void drawVideoFrame(ctx, doc, s.t, buf).finally(() => { s.busy = false; });
        setT(s.t);
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [ready, doc, total]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); if (e.key === " ") { e.preventDefault(); setPlaying((p) => !p); } };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="ve-modal" role="dialog" aria-modal="true" aria-label="Vista previa del video" onClick={onClose}>
      <div className="ve-modal-box" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="ve-close" onClick={onClose} aria-label="Cerrar"><X size={18} /></button>
        <canvas ref={ref} width={doc.w} height={doc.h} className={`ve-canvas ${doc.w > doc.h ? "wide" : "tall"}`} />
        {!ready && <p className="ve-loading">Preparando…</p>}
        <div className="ve-controls">
          <button type="button" className="ve-icon" onClick={() => setPlaying((p) => !p)} aria-label={playing ? "Pausar" : "Reproducir"}>{playing ? <Pause size={18} /> : <Play size={18} />}</button>
          <input type="range" min={0} max={total} step={0.01} value={t} aria-label="Tiempo" onChange={(e) => { state.current.t = Number(e.target.value); setT(state.current.t); }} />
          <span>{t.toFixed(1).replace(".", ",")} / {total.toFixed(1).replace(".", ",")} s</span>
        </div>
      </div>
    </div>
  );
}

function ExportModal({ doc, title, onClose }: { doc: VideoDoc; title: string; onClose: () => void }) {
  const [music, setMusic] = useState<File | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [result, setResult] = useState<{ url: string; name: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const abort = useRef<AbortController | null>(null);
  const total = videoDuration(doc);

  useEffect(() => () => { abort.current?.abort(); if (result) URL.revokeObjectURL(result.url); }, [result]);

  const start = async () => {
    setError(null); setResult(null); setProgress(0);
    abort.current = new AbortController();
    try {
      const { blob, ext } = await exportVideo(doc, { music, onProgress: setProgress, signal: abort.current.signal });
      const name = `${(title || "video").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^A-Za-z0-9\s_-]+/g, "").trim() || "video"}.${ext}`;
      setResult({ url: URL.createObjectURL(blob), name });
    } catch (e) {
      if ((e as Error).name !== "AbortError") setError(e instanceof Error ? e.message : "No se pudo exportar el video");
      setProgress(null);
    }
  };

  return (
    <div className="ve-modal" role="dialog" aria-modal="true" aria-label="Exportar video">
      <div className="ve-modal-box ve-export">
        <button type="button" className="ve-close" onClick={() => { abort.current?.abort(); onClose(); }} aria-label="Cerrar"><X size={18} /></button>
        <h2>Exportar video</h2>
        <p>Dura {total.toFixed(1).replace(".", ",")} segundos. La grabación tarda lo mismo que el video; deja esta pestaña abierta mientras tanto.</p>
        <label className="ve-music">
          <Music size={18} />
          <span>{music ? music.name : "Agregar música (opcional): un MP3 o audio tuyo"}</span>
          <input type="file" accept="audio/*" onChange={(e) => setMusic(e.target.files?.[0] ?? null)} disabled={progress !== null && !result} />
        </label>
        <small className="ve-hint">Usa música propia o con permiso para publicarla.</small>
        {progress !== null && !result && (
          <div className="ve-progress" aria-live="polite"><span style={{ width: `${Math.round(progress * 100)}%` }} /><small>Grabando… {Math.round(progress * 100)} %</small></div>
        )}
        {error && <p className="ve-error" role="alert">{error}</p>}
        <div className="ve-export-actions">
          {result ? (
            <a className="ve-btn" href={result.url} download={result.name}><Download size={16} /> Descargar {result.name.split(".").pop()?.toUpperCase()}</a>
          ) : (
            <button type="button" className="ve-btn" onClick={() => void start()} disabled={progress !== null}><Film size={16} /> {progress !== null ? "Grabando…" : "Empezar"}</button>
          )}
        </div>
      </div>
    </div>
  );
}
