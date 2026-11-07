import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { IsaVideo } from "@/components/IsaVideo";
import { CollabButton } from "@/components/CollabButton";
import { Button } from "@/components/ui/button";
import { Clapperboard, Globe } from "lucide-react";
import { listPublicVideos } from "@/lib/video-gallery.functions";
import "@/apps.css";

export const Route = createFileRoute("/videos")({
  head: () => ({
    meta: [
      { title: "IsaVideo — Estudio y galería de videos con IA | IsaHaven" },
      { name: "description", content: "Crea videos con IA, publícalos en la galería de la comunidad, vota tus favoritos y haz remix." },
      { property: "og:title", content: "IsaVideo — Estudio y galería" },
      { property: "og:description", content: "Videos creados con IA por la comunidad de IsaHaven." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: VideosPage,
});

type Vid = Awaited<ReturnType<typeof listPublicVideos>>[number];

function VideosPage() {
  const list = useServerFn(listPublicVideos);
  const [tab, setTab] = useState<"galeria" | "estudio">("estudio");
  const [sort, setSort] = useState<"votes" | "created_at">("votes");
  const [videos, setVideos] = useState<Vid[]>([]);
  const [uid, setUid] = useState<string | null>(null);
  const [mine, setMine] = useState<Set<string>>(new Set());
  const [remix, setRemix] = useState<{ id: string; idea: string } | null>(null);

  useEffect(() => { void list({ data: { sort } }).then(setVideos).catch(() => setVideos([])); }, [sort, list]);
  useEffect(() => {
    void supabase.auth.getUser().then(async ({ data }) => {
      setUid(data.user?.id ?? null);
      if (data.user) { const { data: v } = await supabase.from("isa_video_votes").select("video_id"); setMine(new Set((v ?? []).map((x) => x.video_id))); }
    });
  }, []);

  async function vote(v: Vid) {
    if (!uid) { toast("Inicia sesión para votar"); return; }
    const has = mine.has(v.id);
    const { error } = has ? await supabase.from("isa_video_votes").delete().eq("video_id", v.id).eq("user_id", uid) : await supabase.from("isa_video_votes").insert({ video_id: v.id, user_id: uid });
    if (error) { toast.error("No se pudo registrar el voto"); return; }
    const n = new Set(mine); if (has) n.delete(v.id); else n.add(v.id); setMine(n);
    setVideos((l) => l.map((x) => x.id === v.id ? { ...x, votes: x.votes + (has ? -1 : 1) } : x));
  }
  function startRemix(v: Vid) {
    if (!uid) { toast("Inicia sesión para hacer remix"); return; }
    setRemix({ id: v.id, idea: `Remix de «${v.title}»: ${v.prompt}`.slice(0, 2000) }); setTab("estudio");
  }
  function share(v: Vid) {
    const url = `${window.location.origin}/videos`;
    void navigator.clipboard?.writeText(`${v.title} — creado con IsaVideo ✨ ${url}`); toast.success("Enlace copiado");
  }

  return (
    <main className="ag-page isavideo-page">
      <header className="ag-hero"><h1>🎬 IsaVideo</h1><p>Crea videos con IA, publícalos y descubre los de la comunidad.</p>
        <Link to="/" className="text-sm underline">← Volver a IsaHaven</Link></header>
      <div className="vg-tabs" role="tablist">
        <Button role="tab" aria-selected={tab === "galeria"} variant={tab === "galeria" ? "default" : "ghost"} onClick={() => setTab("galeria")}><Globe />Galería</Button>
        <Button role="tab" aria-selected={tab === "estudio"} variant={tab === "estudio" ? "default" : "ghost"} onClick={() => setTab("estudio")}><Clapperboard />Estudio</Button>
      </div>
      {tab === "estudio" ? (uid ? <IsaVideo key={remix?.id ?? "new"} initialIdea={remix?.idea ?? ""} remixOf={remix?.id ?? null} />
        : <p className="ag-empty"><Link to="/auth" className="underline">Inicia sesión</Link> para crear tus videos.</p>)
      : <>
        <div className="ag-filters"><select value={sort} onChange={(e) => setSort(e.target.value as typeof sort)}><option value="votes">Más votados</option><option value="created_at">Recientes</option></select></div>
        {videos.length === 0 ? <p className="ag-empty">Aún no hay videos publicados. ¡Crea el primero en el Estudio!</p> :
          <div className="vg-grid">{videos.map((v) => <article key={v.id} className="vg-card">
            <video src={v.url} controls playsInline preload="metadata" />
            <h3 className="font-semibold">{v.title}</h3>
            {v.description && <p>{v.description}</p>}
            <small>{v.author_name || "Creador"} · {new Date(v.created_at).toLocaleDateString("es-CO")}{v.remix_of ? " · 🔀 Remix" : ""}</small>
            <div className="ag-actions">
              <button className={mine.has(v.id) ? "on" : ""} onClick={() => void vote(v)}>❤️ {v.votes}</button>
              <button onClick={() => startRemix(v)}>🔀 Remix</button>
              <CollabButton itemType="video" itemId={v.id} itemTitle={v.title} ownerId={v.user_id} />
              <button onClick={() => share(v)}>🔗</button>
            </div>
          </article>)}</div>}
      </>}
    </main>
  );
}
