import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { startVideo, checkVideo } from "@/lib/video.functions";
import "@/projects.css";

export const Route = createFileRoute("/_authenticated/videos")({
  head: () => ({
    meta: [
      { title: "IsaVideo Studio — Videos profesionales con IA | IsaHaven" },
      { name: "description", content: "Describe tu idea e IsaBot la dirige como un cineasta: crea videos profesionales con IA, música y movimiento de cámara." },
      { property: "og:title", content: "IsaVideo Studio — IsaHaven" },
      { property: "og:description", content: "IsaBot convierte tus ideas en videos profesionales con IA." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: VideoStudio,
});

type Style = "cinematic" | "commercial" | "explainer" | "animation" | "social";
const STYLES: { id: Style; label: string }[] = [
  { id: "cinematic", label: "🎥 Cine" },
  { id: "commercial", label: "✨ Comercial" },
  { id: "explainer", label: "📚 Explicativo" },
  { id: "animation", label: "🧸 Animación 3D" },
  { id: "social", label: "📱 Reel" },
];

type Clip = { jobId: string; title: string; prompt: string; status: "pending" | "completed" | "failed"; url?: string; error?: string; progress: number };

function VideoStudio() {
  const start = useServerFn(startVideo);
  const check = useServerFn(checkVideo);
  const [idea, setIdea] = useState("");
  const [style, setStyle] = useState<Style>("cinematic");
  const [aspect, setAspect] = useState<"16:9" | "9:16">("16:9");
  const [duration, setDuration] = useState(8);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [clips, setClips] = useState<Clip[]>([]);
  const polling = useRef(false);

  useEffect(() => {
    const pending = clips.filter((c) => c.status === "pending");
    if (!pending.length || polling.current) return;
    polling.current = true;
    const t = setTimeout(async () => {
      for (const c of pending) {
        try {
          const r = await check({ data: { jobId: c.jobId } });
          setClips((all) => all.map((x) => (x.jobId === c.jobId ? { ...x, ...r } : x)));
        } catch (e) {
          setClips((all) => all.map((x) => (x.jobId === c.jobId ? { ...x, status: "failed", error: (e as Error).message } : x)));
        }
      }
      polling.current = false;
      setClips((all) => [...all]);
    }, 8000);
    return () => { clearTimeout(t); polling.current = false; };
  }, [clips, check]);

  async function create() {
    setBusy(true); setError("");
    try {
      const r = await start({ data: { idea, style, aspect, duration } });
      setClips((c) => [{ ...r, status: "pending", progress: 0 }, ...c]);
      setIdea("");
    } catch (e) {
      setError((e as Error).message);
    } finally { setBusy(false); }
  }

  return (
    <main className="mx-auto max-w-4xl px-4 py-8">
      <Link to="/" className="text-sm underline">← Volver a IsaHaven</Link>
      <h1 className="mt-4 text-3xl font-bold">🎬 IsaVideo Studio</h1>
      <p className="mt-2 text-muted-foreground">Cuéntale tu idea a IsaBot. Ella la dirige como una cineasta (cámara, luz, ritmo y música) y crea un video profesional con IA.</p>

      <section className="mt-6 space-y-4 rounded-2xl border bg-card p-5">
        <textarea value={idea} onChange={(e) => setIdea(e.target.value)} rows={4} maxLength={2000}
          placeholder="Ej: Un anuncio de mi café artesanal: el vapor sube de la taza al amanecer en las montañas de Colombia, con el texto «Café Isa»."
          className="w-full rounded-xl border bg-background p-3" />
        <div className="flex flex-wrap gap-2">
          {STYLES.map((s) => (
            <button key={s.id} onClick={() => setStyle(s.id)}
              className={`rounded-full border px-3 py-1 text-sm ${style === s.id ? "bg-primary text-primary-foreground" : "bg-background"}`}>{s.label}</button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-4 text-sm">
          <label>Formato{" "}
            <select value={aspect} onChange={(e) => setAspect(e.target.value as "16:9" | "9:16")} className="rounded border bg-background p-1">
              <option value="16:9">Horizontal 16:9 (YouTube)</option>
              <option value="9:16">Vertical 9:16 (TikTok / Reels)</option>
            </select>
          </label>
          <label>Duración{" "}
            <select value={duration} onChange={(e) => setDuration(Number(e.target.value))} className="rounded border bg-background p-1">
              {[4, 6, 8, 10].map((d) => <option key={d} value={d}>{d} s</option>)}
            </select>
          </label>
        </div>
        <button disabled={busy || idea.trim().length < 5} onClick={create}
          className="rounded-xl bg-primary px-5 py-2 font-semibold text-primary-foreground disabled:opacity-50">
          {busy ? "IsaBot está dirigiendo…" : "Crear video"}
        </button>
        {error && <p className="text-sm text-destructive">{error}</p>}
        <p className="text-xs text-muted-foreground">Cada video tarda unos minutos. Puedes seguir aquí mientras se crea.</p>
      </section>

      <section className="mt-8 grid gap-6 sm:grid-cols-2">
        {clips.map((c) => (
          <article key={c.jobId} className="rounded-2xl border bg-card p-4">
            <h2 className="font-semibold">{c.title}</h2>
            {c.status === "completed" && c.url ? (
              <>
                <video src={c.url} controls playsInline className="mt-3 w-full rounded-xl" />
                <a href={c.url} download={`${c.title}.mp4`} className="mt-2 inline-block text-sm underline">Descargar MP4</a>
              </>
            ) : c.status === "failed" ? (
              <p className="mt-3 text-sm text-destructive">{c.error}</p>
            ) : (
              <p className="mt-3 animate-pulse text-sm">🎞️ Creando tu video… {c.progress ? `${Math.round(c.progress)}%` : ""}</p>
            )}
            <details className="mt-2 text-xs text-muted-foreground"><summary>Guion de dirección</summary>{c.prompt}</details>
          </article>
        ))}
      </section>
    </main>
  );
}
