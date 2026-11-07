import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Clapperboard, Globe, LoaderCircle, Download, X, Film, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { analyzeVideoWebsite, startVideo, checkVideo } from "@/lib/video.functions";
import { publishVideo } from "@/lib/video-gallery.functions";
import { toast } from "sonner";
import type { VideoWebsite } from "@/lib/video-website";
import studioArt from "@/assets/tools/video.jpg";

const styles = [
  { id: "motion3d", label: "Motion 3D Tech" }, { id: "cinematic", label: "Cine" }, { id: "commercial", label: "Comercial" },
  { id: "explainer", label: "Explicativo" }, { id: "animation", label: "Animación 3D" }, { id: "social", label: "Reel" },
] as const;
type Clip = { jobId: string; title: string; prompt: string; status: "pending" | "completed" | "failed"; progress: number; url?: string; error?: string; aspect?: "16:9" | "9:16"; published?: boolean };

export function IsaVideo({ onClose, initialIdea = "", remixOf = null }: { onClose?: () => void; initialIdea?: string; remixOf?: string | null }) {
  const publish = useServerFn(publishVideo);
  const analyze = useServerFn(analyzeVideoWebsite);
  const start = useServerFn(startVideo);
  const check = useServerFn(checkVideo);
  const [url, setUrl] = useState("");
  const [website, setWebsite] = useState<VideoWebsite | null>(null);
  const [idea, setIdea] = useState(initialIdea);
  const [style, setStyle] = useState<(typeof styles)[number]["id"]>("motion3d");
  const [aspect, setAspect] = useState<"16:9" | "9:16">("16:9");
  const [duration, setDuration] = useState(10);
  const [busy, setBusy] = useState<"analyze" | "create" | null>(null);
  const [error, setError] = useState("");
  const [clips, setClips] = useState<Clip[]>([]);
  const pending = clips.some((c) => c.status === "pending");
  useEffect(() => {
    if (!pending) return;
    let active = true;
    const timer = setTimeout(async () => {
      for (const clip of clips.filter((c) => c.status === "pending")) {
        try {
          const result = await check({ data: { jobId: clip.jobId } });
          if (active) setClips((all) => all.map((c) => c.jobId === clip.jobId ? { ...c, ...result } : c));
        } catch (err) {
          if (active) setClips((all) => all.map((c) => c.jobId === clip.jobId ? { ...c, status: "failed", error: err instanceof Error ? err.message : "No pude consultar el video." } : c));
        }
      }
    }, 8000);
    return () => { active = false; clearTimeout(timer); };
  }, [clips, pending, check]);

  const normalizedUrl = url.trim() ? (/^https?:\/\//i.test(url.trim()) ? url.trim() : `https://${url.trim()}`) : undefined;
  async function analyzeSite() {
    if (!normalizedUrl || busy) return;
    setBusy("analyze"); setError(""); setWebsite(null);
    try { setWebsite(await analyze({ data: { url: normalizedUrl } })); }
    catch (err) { setError(err instanceof Error ? err.message : "No pude analizar la página."); }
    finally { setBusy(null); }
  }
  async function create() {
    if (busy || pending) return;
    setBusy("create"); setError("");
    try {
      const result = await start({ data: { idea, websiteUrl: normalizedUrl, style, aspect, duration } });
      setClips((all) => [{ ...result, status: "pending", progress: 0, aspect }, ...all]);
    } catch (err) { setError(err instanceof Error ? err.message : "No pude crear el video."); }
    finally { setBusy(null); }
  }

  async function share(clip: Clip) {
    try {
      await publish({ data: { jobId: clip.jobId, title: clip.title.slice(0, 80) || "Mi video", description: idea.slice(0, 300), prompt: clip.prompt.slice(0, 4000), aspect: clip.aspect ?? "16:9", remixOf } });
      setClips((all) => all.map((c) => c.jobId === clip.jobId ? { ...c, published: true } : c));
      toast.success("¡Tu video ya está en la galería!");
    } catch (err) { toast.error(err instanceof Error ? err.message : "No pude publicarlo."); }
  }

  return (
    <section aria-label="IsaVideo en IsaBot" className="isavideo-studio min-w-0 w-full bg-background text-foreground">
      <header className="flex items-center gap-3 border-b p-4">
        <img src={studioArt} alt="Estudio creativo de IsaHaven" className="size-12 rounded-md object-cover" />
        <div className="min-w-0 flex-1"><h2 className="text-xl font-bold">IsaVideo</h2><span className="text-sm text-muted-foreground">IsaBot · Dirección creativa</span></div>
        {onClose && <Button variant="ghost" size="icon" onClick={onClose} title="Volver al chat" aria-label="Volver al chat"><X /></Button>}
      </header>
      <div className="iv-workspace">
      <div className="iv-direction space-y-5 p-4 sm:p-6">
        <h3 className="iv-section-heading"><Film size={18} /> Dirección del video</h3>
        <div className="space-y-2">
          <label htmlFor="isavideo-url" className="text-sm font-medium">URL de tu página</label>
          <div className="flex flex-wrap gap-2">
            <input id="isavideo-url" type="url" value={url} onChange={(e) => { setUrl(e.target.value); setWebsite(null); }} placeholder="https://tuweb.com" className="min-w-0 flex-1 basis-48 rounded-md border bg-background p-3 text-base" />
            <Button variant="outline" onClick={() => void analyzeSite()} disabled={!!busy || !url.trim()} className="h-12"><Globe />{busy === "analyze" ? "Analizando…" : "Analizar web"}</Button>
          </div>
        </div>
        {website && <div className="border-l-2 border-primary pl-4" aria-live="polite"><h3 className="font-semibold break-words">{website.title}</h3><p className="mt-1 text-sm text-muted-foreground break-words">{website.description || website.content.slice(0, 400)}</p><a href={website.url} target="_blank" rel="noreferrer" className="mt-2 block break-all text-xs text-primary underline">{website.url}</a></div>}
        <div className="space-y-2"><label htmlFor="isavideo-idea" className="text-sm font-medium">Idea o indicaciones {url.trim() && "(opcional)"}</label>
          <textarea id="isavideo-idea" rows={3} maxLength={2000} value={idea} onChange={(e) => setIdea(e.target.value)} placeholder="Un anuncio elegante sobre mi marca, con música suave y un cierre que invite a visitar mi web." className="w-full rounded-md border bg-background p-3 text-base" />
        </div>
        <div className="flex flex-wrap gap-2" aria-label="Estilo de video">{styles.map((s) => <Button key={s.id} variant={style === s.id ? "default" : "outline"} aria-pressed={style === s.id} onClick={() => setStyle(s.id)}>{s.label}</Button>)}</div>
        <div className="flex flex-wrap gap-4 text-sm">
          <label className="space-y-1">Formato<select value={aspect} onChange={(e) => setAspect(e.target.value as "16:9" | "9:16")} className="block rounded-md border bg-background p-2"><option value="16:9">Horizontal · 16:9</option><option value="9:16">Vertical · 9:16</option></select></label>
          <label className="space-y-1">Duración<select value={duration} onChange={(e) => setDuration(Number(e.target.value))} className="block rounded-md border bg-background p-2">{[4, 6, 8, 10].map((d) => <option key={d} value={d}>{d === 10 ? "10 segundos (máximo)" : `${d} segundos`}</option>)}</select></label>
        </div>
        <Button className="min-h-11 w-full sm:w-auto" disabled={!!busy || pending || (!url.trim() && idea.trim().length < 5)} onClick={() => void create()}>{busy === "create" ? <LoaderCircle className="animate-spin" /> : <Clapperboard />}{busy === "create" ? "IsaBot está dirigiendo…" : "Crear video"}</Button>
        <p className="text-xs text-muted-foreground">Cada video consume créditos de IA. La creación puede tardar varios minutos.</p>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      </div>
      <div className="iv-preview">
        <h3 className="iv-section-heading"><Play size={18} /> Tus creaciones</h3>
        {!clips.length && <figure className="iv-empty"><img src={studioArt} alt="IsaBot dirigiendo su estudio de video" /><figcaption><h3>Tu próxima historia empieza aquí</h3><span>{styles.find((s) => s.id === style)?.label} · {aspect} · {duration} s</span></figcaption></figure>}
        {clips.map((clip) => <article key={clip.jobId} className="border-t pt-4">
          <h3 className="font-semibold">{clip.title}</h3>
          {clip.status === "completed" && clip.url ? <><video src={clip.url} controls playsInline className="mt-3 max-h-96 w-full rounded-md" /><Button asChild variant="link" className="mt-2"><a href={clip.url} download={`${clip.title}.mp4`}><Download />Descargar MP4</a></Button>{!clip.published && <Button variant="outline" className="mt-2" onClick={() => void share(clip)}>🌍 Publicar en la galería</Button>}{clip.published && <span className="ml-2 text-sm text-primary">✓ Publicado</span>}</> : clip.status === "failed" ? <p role="alert" className="mt-3 text-sm text-destructive">{clip.error}</p> : <p aria-live="polite" className="mt-3 flex items-center gap-2 text-sm"><LoaderCircle className="size-4 animate-spin" />Creando tu video… {clip.progress > 0 && `${Math.round(clip.progress)}%`}</p>}
          <details className="mt-3 text-xs text-muted-foreground"><summary>Guion de dirección</summary><p className="mt-2 break-words">{clip.prompt}</p></details>
        </article>)}
      </div>
      </div>
    </section>
  );
}