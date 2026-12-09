import { useEffect, useMemo, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import {
  ArrowDown, ArrowLeft, ArrowUp, Briefcase, Clapperboard, Download, LoaderCircle, Mic, MicOff, Music,
  Plus, RotateCcw, Share2, Trash2, User, Wand2, X,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { planVideoOutline, planVideoChapter, narrateLine } from "@/lib/video-story.functions";
import { publishVideo } from "@/lib/video-gallery.functions";
import { VIDEO_VOICES, type VideoTone } from "@/lib/video-voices";
import {
  LOOKS, VideoPlayer, buildMix, buildTimeline, decodeNarration, formatTime, loadFonts, loadImages,
  type Aspect, type LookId, type MusicMood, type Scene, type SceneLayout, type Story,
} from "@/lib/video-engine";
import "@/isavideo.css";

const LAYOUT_LABEL: Record<SceneLayout, string> = {
  title: "Portada", chapter: "Capítulo", statement: "Idea", bullets: "Lista", stat: "Dato", quote: "Cita", image: "Imagen", cta: "Cierre",
};
const MUSIC: Array<{ id: MusicMood; label: string }> = [
  { id: "suave", label: "Suave" }, { id: "inspiradora", label: "Inspiradora" }, { id: "tecnologica", label: "Tecnológica" }, { id: "ninguna", label: "Sin música" },
];
const TONES: Array<{ id: VideoTone; label: string }> = [
  { id: "profesional", label: "Profesional" }, { id: "cercano", label: "Cercano" }, { id: "inspirador", label: "Inspirador" }, { id: "divertido", label: "Divertido" },
];

type Plan = Story & { images: string[] };
type Result = { url: string; blob: Blob; ext: "mp4" | "webm" };

async function mapLimit<T, R>(items: T[], limit: number, fn: (item: T, i: number) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(items.length);
  let next = 0;
  const worker = async () => {
    while (next < items.length) {
      const i = next++;
      out[i] = await fn(items[i]!, i);
    }
  };
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return out;
}

export function IsaVideo({ onClose, initialIdea = "", remixOf = null }: { onClose?: () => void; initialIdea?: string; remixOf?: string | null }) {
  const outline = useServerFn(planVideoOutline);
  const chapter = useServerFn(planVideoChapter);
  const narrate = useServerFn(narrateLine);
  const publish = useServerFn(publishVideo);

  const [step, setStep] = useState<"brief" | "script" | "video">("brief");
  const [kind, setKind] = useState<"persona" | "negocio">("persona");
  const [businessName, setBusinessName] = useState("");
  const [url, setUrl] = useState("");
  const [idea, setIdea] = useState(initialIdea);
  const [minutes, setMinutes] = useState(2);
  const [look, setLook] = useState<LookId>("editorial");
  const [aspect, setAspect] = useState<Aspect>("16:9");
  const [voiceOn, setVoiceOn] = useState(true);
  const [voice, setVoice] = useState<string>(VIDEO_VOICES[0].id);
  const [tone, setTone] = useState<VideoTone>("profesional");
  const [music, setMusic] = useState<MusicMood>("suave");
  const [captions, setCaptions] = useState(true);

  const [story, setStory] = useState<Plan | null>(null);
  const [busy, setBusy] = useState<string>("");
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState("");

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const playerRef = useRef<VideoPlayer | null>(null);
  const voiceCache = useRef(new Map<string, AudioBuffer>());
  const [, setTime] = useState(0);
  const [, setDuration] = useState(0);
  const [, setPlaying] = useState(false);
  const [recording, setRecording] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const [published, setPublished] = useState(false);

  useEffect(() => () => { playerRef.current?.destroy(); }, []);
  useEffect(() => () => { if (result) URL.revokeObjectURL(result.url); }, [result]);

  const normalizedUrl = url.trim() ? (/^https?:\/\//i.test(url.trim()) ? url.trim() : `https://${url.trim()}`) : undefined;
  const estimate = useMemo(() => {
    if (!story) return 0;
    return story.scenes.reduce((sum, s) => sum + (voiceOn && s.narration ? Math.max(s.narration.split(/\s+/).length / 2.3 + 1.1, 3.5) : s.seconds), 0);
  }, [story, voiceOn]);

  const audioRef = useRef<AudioContext | null>(null);
  /** El sonido solo se permite si se activa durante el clic: se crea aquí, antes de cualquier espera. */
  function unlockAudio() {
    try {
      if (!audioRef.current || audioRef.current.state === "closed") audioRef.current = new AudioContext();
      void audioRef.current.resume();
    } catch { /* sin audio: el video se graba igual */ }
  }

  /** Escribe el guion completo (esquema + capítulos en paralelo). */
  async function generateScript(report: (label: string, p: number) => void): Promise<Plan> {
    report("Pensando la estructura del video…", 0.03);
    const o = await outline({
      data: {
        idea, kind, minutes, tone, voice: voiceOn,
        businessName: kind === "negocio" ? businessName.trim() || undefined : undefined,
        websiteUrl: kind === "negocio" ? normalizedUrl : undefined,
      },
    });
    let done = 0;
    const total = o.chapters.length;
    report(`Escribiendo el guion (0 de ${total} capítulos)…`, 0.1);
    const parts = await mapLimit(o.chapters, 3, async (c, i) => {
      const req = {
        data: {
          videoTitle: o.title, business: o.business, idea: idea.slice(0, 3000), chapterTitle: c.title, focus: c.focus,
          index: i, total, scenes: Math.min(12, o.scenesPerChapter), tone, voice: voiceOn, facts: o.facts ? o.facts.slice(0, 8000) : undefined,
        },
      };
      let r;
      try { r = await chapter(req); } catch { r = await chapter(req); } // un reintento si falla
      done++;
      report(`Escribiendo el guion (${done} de ${total} capítulos)…`, 0.1 + 0.25 * (done / total));
      return r.scenes as Scene[];
    });
    return { title: o.title, business: o.business, site: o.site, scenes: [...(o.opening as Scene[]), ...parts.flat(), ...(o.closing as Scene[])], images: o.images };
  }

  /** Voz, música y animación listas para reproducir o grabar. */
  async function prepareVideo(p: Plan, report: (label: string, pr: number) => void): Promise<VideoPlayer> {
    playerRef.current?.destroy(true); playerRef.current = null;
    const lk = LOOKS[look];
    report("Preparando letras e imágenes…", 0.36);
    const [images] = await Promise.all([loadImages(p.images), loadFonts(lk)]);
    const decoder = new OfflineAudioContext(1, 1, 24000);
    let voices: (AudioBuffer | null)[] = p.scenes.map(() => null);
    if (voiceOn) {
      let done = 0;
      const total = p.scenes.filter((s) => s.narration.trim()).length;
      report(`Grabando la voz (0 de ${total} escenas)…`, 0.38);
      voices = await mapLimit(p.scenes, 4, async (s) => {
        const text = s.narration.trim();
        if (!text) return null;
        const key = `${voice}|${tone}|${text}`;
        let buf = voiceCache.current.get(key);
        if (!buf) {
          const audio = await narrate({ data: { text, voice, tone } });
          buf = await decodeNarration(decoder, audio);
          voiceCache.current.set(key, buf);
        }
        done++;
        report(`Grabando la voz (${done} de ${total} escenas)…`, 0.38 + 0.22 * (done / Math.max(1, total)));
        return buf;
      });
    }
    const timeline = buildTimeline(p.scenes, voices.map((v) => (v ? v.duration : null)));
    report("Componiendo la música…", 0.61);
    const mix = music === "ninguna" && !voices.some(Boolean) ? null : await buildMix(timeline, voices, music);
    if (!canvasRef.current) throw new Error("No pude preparar el lienzo del video.");
    const player = new VideoPlayer(canvasRef.current, { story: p, timeline, look: lk, aspect, images, mix, captions }, audioRef.current ?? undefined);
    player.onTime = (t) => setTime(t);
    player.onEnd = () => setPlaying(false);
    playerRef.current = player;
    setDuration(player.duration);
    setTime(0);
    return player;
  }

  /** Graba el video completo y deja el archivo listo para ver, descargar o publicar. */
  async function recordVideo(player: VideoPlayer, report: (label: string, pr: number) => void) {
    setRecording(true); setPlaying(true);
    try {
      const r = await player.record((x) => report(`Grabando el video… ${formatTime(x * player.duration)} de ${formatTime(player.duration)}`, 0.62 + 0.38 * x), { mute: true });
      setResult((old) => { if (old) URL.revokeObjectURL(old.url); return { url: URL.createObjectURL(r.blob), blob: r.blob, ext: r.ext }; });
    } finally { setRecording(false); setPlaying(false); }
  }

  /** Un clic: guion, voz, música y video grabado. */
  async function createAll(fromStory?: Plan) {
    if (busy || recording) return;
    unlockAudio();
    setError(""); setPublished(false); setResult(null);
    const report = (label: string, p: number) => { setBusy(label); setProgress(p); };
    try {
      const p = fromStory ?? (await generateScript(report));
      setStory(p);
      setStep("video");
      const player = await prepareVideo(p, report);
      await recordVideo(player, report);
      toast.success("Tu video está listo.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "No pude crear el video.");
    } finally { setBusy(""); setProgress(0); }
  }

  function updateScene(i: number, patch: Partial<Scene>) {
    setStory((s) => s && { ...s, scenes: s.scenes.map((sc, k) => (k === i ? { ...sc, ...patch } : sc)) });
  }
  function moveScene(i: number, d: -1 | 1) {
    setStory((s) => {
      if (!s) return s;
      const j = i + d;
      if (j < 0 || j >= s.scenes.length) return s;
      const sc = [...s.scenes];
      [sc[i], sc[j]] = [sc[j]!, sc[i]!];
      return { ...s, scenes: sc };
    });
  }
  function addScene(i: number) {
    setStory((s) => s && { ...s, scenes: [...s.scenes.slice(0, i + 1), { layout: "statement", heading: "Nueva idea", body: "", bullets: [], stat: "", narration: "", seconds: 6 }, ...s.scenes.slice(i + 1)] });
  }
  function removeScene(i: number) {
    setStory((s) => s && s.scenes.length > 2 ? { ...s, scenes: s.scenes.filter((_, k) => k !== i) } : s);
  }

  async function togglePlay() {
    const p = playerRef.current;
    if (!p || recording || busy) return;
    unlockAudio();
    if (p.isPlaying) { p.pause(); setPlaying(false); } else { await p.play(); setPlaying(true); }
  }

  async function share() {
    if (!result || !story) return;
    setBusy("Publicando…");
    try {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) throw new Error("Inicia sesión para publicar.");
      const id = crypto.randomUUID();
      const path = `${u.user.id}/videos/${id}.${result.ext}`;
      const up = await supabase.storage.from("isahaven-files").upload(path, result.blob, { contentType: result.blob.type, upsert: false });
      if (up.error) throw new Error(up.error.message.includes("size") ? "El video pesa demasiado para publicarlo. Prueba con una versión más corta." : up.error.message);
      const script = story.scenes.map((s) => s.heading).join(" · ");
      await publish({
        data: {
          jobId: id, ext: result.ext, title: story.title.slice(0, 80) || "Mi video", description: (idea || story.scenes[0]?.body || "").slice(0, 300),
          prompt: script.slice(0, 4000), aspect, remixOf, kind: story.business ? "negocio" : "persona",
          business: story.business || undefined, site: story.site || undefined,
        },
      });
      setPublished(true);
      toast.success(story.business ? `Publicado en la sección de ${story.business}.` : "Publicado en la galería.");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "No pude publicarlo.");
    } finally { setBusy(""); }
  }

  const fileName = `${(story?.title || "video").toLowerCase().normalize("NFD").replace(/[^\w\s-]/g, "").trim().replace(/\s+/g, "-") || "video"}`;

  return (
    <section aria-label="IsaVideo" className="ivs">
      <header className="ivs-head">
        <div>
          <p className="ivs-eyebrow">IsaVideo</p>
          <h2>Videos profesionales de 1 a 5 minutos</h2>
        </div>
        <ol className="ivs-steps" aria-label="Pasos">
          <li className={step === "brief" ? "on" : ""}><span>1</span>Idea</li>
          <li className={step !== "brief" ? "on" : ""}><span>2</span>Tu video</li>
        </ol>
        {onClose && <button type="button" className="ivs-icon" onClick={onClose} aria-label="Cerrar"><X size={18} /></button>}
      </header>

      {error && <p role="alert" className="ivs-error">{error}</p>}

      {step === "brief" && (
        <div className="ivs-brief">
          <div className="ivs-col">
            <fieldset className="ivs-field">
              <legend>¿De quién es el video?</legend>
              <div className="ivs-seg">
                <button type="button" className={kind === "persona" ? "on" : ""} onClick={() => setKind("persona")}><User size={16} /> Mío (personal)</button>
                <button type="button" className={kind === "negocio" ? "on" : ""} onClick={() => setKind("negocio")}><Briefcase size={16} /> De un negocio</button>
              </div>
              <small>{kind === "negocio" ? "Se publica en la sección del negocio, con su nombre como título." : "Se publica en tu sección personal de la galería."}</small>
            </fieldset>
            {kind === "negocio" && (
              <div className="ivs-row2">
                <label className="ivs-field"><span>Nombre del negocio</span><input value={businessName} maxLength={80} onChange={(e) => setBusinessName(e.target.value)} placeholder="Ej.: Panadería La Espiga" /></label>
                <label className="ivs-field"><span>Página web (opcional)</span><input type="url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://tunegocio.com" /></label>
              </div>
            )}
            <label className="ivs-field">
              <span>¿De qué trata el video?</span>
              <textarea rows={5} maxLength={3000} value={idea} onChange={(e) => setIdea(e.target.value)} placeholder={kind === "negocio" ? "Qué ofrece el negocio, para quién es y qué quieres que la gente haga al final." : "Cuéntalo con tus palabras: el tema, a quién va dirigido y qué quieres transmitir."} />
            </label>
            <div className="ivs-row2">
              <label className="ivs-field"><span>Duración</span>
                <select value={minutes} onChange={(e) => setMinutes(Number(e.target.value))}>
                  {[1, 2, 3, 4, 5].map((m) => <option key={m} value={m}>{m} {m === 1 ? "minuto" : "minutos"}</option>)}
                </select>
              </label>
              <label className="ivs-field"><span>Tono</span>
                <select value={tone} onChange={(e) => setTone(e.target.value as VideoTone)}>{TONES.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}</select>
              </label>
            </div>
          </div>
          <div className="ivs-col">
            <fieldset className="ivs-field">
              <legend>Estilo visual</legend>
              <div className="ivs-looks">
                {(Object.keys(LOOKS) as LookId[]).map((id) => {
                  const l = LOOKS[id];
                  return (
                    <button key={id} type="button" className={look === id ? "on" : ""} onClick={() => setLook(id)} aria-pressed={look === id}>
                      <span className="ivs-swatch" style={{ background: l.bg, color: l.ink, borderColor: l.accent }}>
                        <b style={{ fontFamily: l.display, fontWeight: l.displayWeight }}>Aa</b><i style={{ background: l.accent }} />
                      </span>
                      {l.label}
                    </button>
                  );
                })}
              </div>
            </fieldset>
            <fieldset className="ivs-field">
              <legend>Formato</legend>
              <div className="ivs-seg">
                <button type="button" className={aspect === "16:9" ? "on" : ""} onClick={() => setAspect("16:9")}>Horizontal 16:9</button>
                <button type="button" className={aspect === "9:16" ? "on" : ""} onClick={() => setAspect("9:16")}>Vertical 9:16</button>
              </div>
            </fieldset>
            <fieldset className="ivs-field">
              <legend>Voz</legend>
              <div className="ivs-seg">
                <button type="button" className={!voiceOn ? "on" : ""} onClick={() => setVoiceOn(false)}><MicOff size={16} /> Sin voz</button>
                <button type="button" className={voiceOn ? "on" : ""} onClick={() => setVoiceOn(true)}><Mic size={16} /> Voz realista (Google Gemini)</button>
              </div>
              {voiceOn && (
                <div className="ivs-voices">
                  {VIDEO_VOICES.map((v) => (
                    <button key={v.id} type="button" className={voice === v.id ? "on" : ""} onClick={() => setVoice(v.id)}><strong>{v.label}</strong><small>{v.hint}</small></button>
                  ))}
                </div>
              )}
            </fieldset>
            <div className="ivs-row2">
              <label className="ivs-field"><span><Music size={14} /> Música</span>
                <select value={music} onChange={(e) => setMusic(e.target.value as MusicMood)}>{MUSIC.map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}</select>
              </label>
              <label className="ivs-check"><input type="checkbox" checked={captions} onChange={(e) => setCaptions(e.target.checked)} /> Subtítulos</label>
            </div>
            <button type="button" className="ivs-primary" disabled={!!busy || (kind === "negocio" ? !businessName.trim() && !url.trim() : idea.trim().length < 8)} onClick={() => void createAll()}>
              <Wand2 size={18} /> Crear mi video
            </button>
            <small className="ivs-note">IsaBot escribe el guion, pone la voz y la música y te entrega el video listo para descargar o publicar. Se arma en tu navegador, así que no gasta créditos de video.</small>
          </div>
        </div>
      )}

      {step === "script" && story && (
        <div className="ivs-script">
          <div className="ivs-script-head">
            <button type="button" className="ivs-ghost" onClick={() => setStep("video")}><ArrowLeft size={16} /> Volver al video</button>
            <label className="ivs-field ivs-title-field"><span>Título</span><input value={story.title} maxLength={80} onChange={(e) => setStory({ ...story, title: e.target.value })} /></label>
            {story.business && <label className="ivs-field"><span>Negocio</span><input value={story.business} maxLength={80} onChange={(e) => setStory({ ...story, business: e.target.value })} /></label>}
            <p className="ivs-meta">{story.scenes.length} escenas · aprox. {formatTime(estimate)} min</p>
          </div>
          <ol className="ivs-scenes">
            {story.scenes.map((s, i) => (
              <li key={i} className="ivs-scene">
                <div className="ivs-scene-top">
                  <span className="ivs-num">{String(i + 1).padStart(2, "0")}</span>
                  <select value={s.layout} onChange={(e) => updateScene(i, { layout: e.target.value as SceneLayout })} aria-label="Tipo de escena">
                    {(Object.keys(LAYOUT_LABEL) as SceneLayout[]).map((l) => <option key={l} value={l}>{LAYOUT_LABEL[l]}</option>)}
                  </select>
                  {!voiceOn && <label className="ivs-secs"><input type="number" min={3} max={30} value={s.seconds} onChange={(e) => updateScene(i, { seconds: Number(e.target.value) || 6 })} /> s</label>}
                  <span className="ivs-sp" />
                  <button type="button" className="ivs-icon" onClick={() => moveScene(i, -1)} aria-label="Subir"><ArrowUp size={15} /></button>
                  <button type="button" className="ivs-icon" onClick={() => moveScene(i, 1)} aria-label="Bajar"><ArrowDown size={15} /></button>
                  <button type="button" className="ivs-icon" onClick={() => addScene(i)} aria-label="Agregar escena después"><Plus size={15} /></button>
                  <button type="button" className="ivs-icon" onClick={() => removeScene(i)} aria-label="Quitar escena"><Trash2 size={15} /></button>
                </div>
                <div className="ivs-scene-grid">
                  <label className="ivs-field"><span>{s.layout === "quote" ? "Autor de la cita" : "Título en pantalla"}</span><input value={s.heading} maxLength={140} onChange={(e) => updateScene(i, { heading: e.target.value })} /></label>
                  {s.layout === "stat" && <label className="ivs-field"><span>Dato</span><input value={s.stat} maxLength={16} onChange={(e) => updateScene(i, { stat: e.target.value })} /></label>}
                  {s.layout === "bullets" ? (
                    <label className="ivs-field"><span>Puntos (uno por línea)</span><textarea rows={3} value={s.bullets.join("\n")} onChange={(e) => updateScene(i, { bullets: e.target.value.split("\n").map((x) => x.trim()).filter(Boolean).slice(0, 5) })} /></label>
                  ) : (
                    <label className="ivs-field"><span>{s.layout === "quote" ? "Cita" : "Texto en pantalla"}</span><textarea rows={2} maxLength={260} value={s.body} onChange={(e) => updateScene(i, { body: e.target.value })} /></label>
                  )}
                  <label className="ivs-field ivs-narr"><span>{voiceOn ? "Lo que dice la voz" : "Subtítulo"}</span><textarea rows={2} maxLength={600} value={s.narration} onChange={(e) => updateScene(i, { narration: e.target.value })} /></label>
                </div>
              </li>
            ))}
          </ol>
          <div className="ivs-bar">
            <span />
            <button type="button" className="ivs-primary" disabled={!!busy || recording} onClick={() => void createAll(story)}><Clapperboard size={18} /> Crear el video con estos cambios</button>
          </div>
        </div>
      )}

      {step === "video" && (busy || recording) && (
        <div className="ivs-working" aria-live="polite">
          <LoaderCircle className="ivs-spin" size={22} />
          <div>
            <strong>{busy || "Creando tu video…"}</strong>
            <div className="ivs-progress"><i style={{ width: `${Math.round(progress * 100)}%` }} /></div>
            <small>{recording ? "Estoy grabando el video en tiempo real. No cambies de pestaña ni minimices la ventana hasta que termine." : "Esto toma unos minutos. Puedes quedarte viendo cómo avanza."}</small>
          </div>
        </div>
      )}

      <div className={`ivs-stage ${aspect === "9:16" ? "vertical" : ""}`} hidden={step !== "video" || !!result || !recording}>
        <canvas ref={canvasRef} onClick={() => void togglePlay()} />
      </div>

      {step === "video" && !busy && !recording && (
        <div className="ivs-video">
          {result ? (
            <div className="ivs-result">
              {story && <h3 className="ivs-result-title">{story.title}</h3>}
              <video src={result.url} controls playsInline className={aspect === "9:16" ? "vertical" : ""} />
              <div className="ivs-bar">
                <a className="ivs-ghost" href={result.url} download={`${fileName}.${result.ext}`}><Download size={16} /> Descargar ({result.ext.toUpperCase()}, {(result.blob.size / 1048576).toFixed(1)} MB)</a>
                {published
                  ? <span className="ivs-done">Publicado en la galería</span>
                  : story && <button type="button" className="ivs-primary" onClick={() => void share()}><Share2 size={16} /> {story.business ? `Publicar en ${story.business}` : "Publicar en mi sección"}</button>}
              </div>
              <div className="ivs-bar ivs-bar-soft">
                <button type="button" className="ivs-ghost" onClick={() => setStep("script")}><Wand2 size={16} /> Editar escenas</button>
                <button type="button" className="ivs-ghost" onClick={() => { setResult(null); setStory(null); setStep("brief"); }}><Plus size={16} /> Crear otro video</button>
              </div>
            </div>
          ) : (
            <div className="ivs-bar">
              <button type="button" className="ivs-ghost" onClick={() => setStep("brief")}><ArrowLeft size={16} /> Cambiar la idea</button>
              <button type="button" className="ivs-primary" onClick={() => void createAll(story ?? undefined)}><RotateCcw size={16} /> Intentar de nuevo</button>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
