import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { ArrowLeft, Briefcase, Clapperboard, ExternalLink, Heart, LayoutGrid, Link2, Repeat2, User, Users } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { IsaVideo } from "@/components/IsaVideo";
import { CollabButton } from "@/components/CollabButton";
import { listPublicVideos } from "@/lib/video-gallery.functions";
import "@/isavideo.css";

export const Route = createFileRoute("/videos")({
  head: () => ({
    meta: [
      { title: "IsaVideo · Videos de 1 a 5 minutos | IsaHaven" },
      { name: "description", content: "Crea videos profesionales de varios minutos con guion, voz y música. Mira los videos de cada persona y de cada negocio de la comunidad." },
      { property: "og:title", content: "IsaVideo · Estudio y galería" },
      { property: "og:description", content: "Videos de la comunidad de IsaHaven, organizados por persona y por negocio." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: VideosPage,
});

type Vid = Awaited<ReturnType<typeof listPublicVideos>>[number];
type Filter = "todo" | "mios" | "personas" | "negocios";

function groupBy<T>(list: T[], key: (x: T) => string) {
  const m = new Map<string, T[]>();
  for (const x of list) {
    const k = key(x);
    m.set(k, [...(m.get(k) ?? []), x]);
  }
  return [...m.entries()];
}

function VideosPage() {
  const list = useServerFn(listPublicVideos);
  const [tab, setTab] = useState<"galeria" | "estudio">("galeria");
  const [filter, setFilter] = useState<Filter>("todo");
  const [sort, setSort] = useState<"votes" | "created_at">("created_at");
  const [videos, setVideos] = useState<Vid[]>([]);
  const [loading, setLoading] = useState(true);
  const [uid, setUid] = useState<string | null>(null);
  const [voted, setVoted] = useState<Set<string>>(new Set());
  const [remix, setRemix] = useState<{ id: string; idea: string } | null>(null);

  useEffect(() => {
    setLoading(true);
    void list({ data: { sort } }).then(setVideos).catch(() => setVideos([])).finally(() => setLoading(false));
  }, [sort, list]);
  useEffect(() => {
    void supabase.auth.getUser().then(async ({ data }) => {
      setUid(data.user?.id ?? null);
      if (data.user) {
        const { data: v } = await supabase.from("isa_video_votes").select("video_id");
        setVoted(new Set((v ?? []).map((x) => x.video_id)));
      }
    });
  }, []);

  const mine = useMemo(() => videos.filter((v) => uid && v.user_id === uid), [videos, uid]);
  const business = useMemo(() => groupBy(videos.filter((v) => v.kind === "negocio" && v.user_id !== uid), (v) => v.business.trim().toLowerCase()), [videos, uid]);
  const people = useMemo(() => groupBy(videos.filter((v) => v.kind !== "negocio" && v.user_id !== uid), (v) => v.user_id), [videos, uid]);

  async function vote(v: Vid) {
    if (!uid) { toast("Inicia sesión para votar"); return; }
    const has = voted.has(v.id);
    const { error } = has
      ? await supabase.from("isa_video_votes").delete().eq("video_id", v.id).eq("user_id", uid)
      : await supabase.from("isa_video_votes").insert({ video_id: v.id, user_id: uid });
    if (error) { toast.error("No se pudo registrar el voto"); return; }
    const n = new Set(voted);
    if (has) n.delete(v.id); else n.add(v.id);
    setVoted(n);
    setVideos((l) => l.map((x) => (x.id === v.id ? { ...x, votes: x.votes + (has ? -1 : 1) } : x)));
  }
  function startRemix(v: Vid) {
    if (!uid) { toast("Inicia sesión para hacer tu versión"); return; }
    setRemix({ id: v.id, idea: `Una versión propia de «${v.title}». ${v.description}`.slice(0, 2000) });
    setTab("estudio");
  }
  function share(v: Vid) {
    void navigator.clipboard?.writeText(`${v.title} · hecho con IsaVideo ${window.location.origin}/videos`);
    toast.success("Enlace copiado");
  }

  const card = (v: Vid) => (
    <article key={v.id} className="vg2-card">
      <video src={v.url} controls playsInline preload="metadata" className={v.aspect === "9:16" ? "vertical" : ""} />
      <h4>{v.title}</h4>
      {v.description && <p>{v.description}</p>}
      <small>{new Date(v.created_at).toLocaleDateString("es-CO", { day: "numeric", month: "short", year: "numeric" })}{v.remix_of ? " · Versión de otro video" : ""}</small>
      <div className="vg2-actions">
        <button type="button" className={voted.has(v.id) ? "on" : ""} onClick={() => void vote(v)} aria-label="Me gusta"><Heart size={15} /> {v.votes}</button>
        <button type="button" onClick={() => startRemix(v)}><Repeat2 size={15} /> Mi versión</button>
        <CollabButton itemType="video" itemId={v.id} itemTitle={v.title} ownerId={v.user_id} />
        <button type="button" onClick={() => share(v)} aria-label="Copiar enlace"><Link2 size={15} /></button>
      </div>
    </article>
  );

  const show = (f: Filter) => filter === "todo" || filter === f;

  return (
    <main className="vg2">
      <header className="vg2-head">
        <Link to="/" className="vg2-back"><ArrowLeft size={16} /> IsaHaven</Link>
        <div>
          <p className="ivs-eyebrow">IsaVideo</p>
          <h1>Videos de la comunidad</h1>
          <p>Videos profesionales de 1 a 5 minutos, hechos en IsaHaven. Cada persona y cada negocio tiene su propia sección.</p>
        </div>
        <div className="vg2-tabs" role="tablist">
          <button type="button" role="tab" aria-selected={tab === "galeria"} className={tab === "galeria" ? "on" : ""} onClick={() => setTab("galeria")}><LayoutGrid size={16} /> Galería</button>
          <button type="button" role="tab" aria-selected={tab === "estudio"} className={tab === "estudio" ? "on" : ""} onClick={() => setTab("estudio")}><Clapperboard size={16} /> Crear video</button>
        </div>
      </header>

      {tab === "estudio" ? (
        uid ? <IsaVideo key={remix?.id ?? "new"} initialIdea={remix?.idea ?? ""} remixOf={remix?.id ?? null} />
          : <p className="vg2-empty"><Link to="/auth">Inicia sesión</Link> para crear tus videos.</p>
      ) : (
        <div className="vg2-body">
          <div className="vg2-filters">
            <div className="ivs-seg" role="group" aria-label="Mostrar">
              <button type="button" className={filter === "todo" ? "on" : ""} onClick={() => setFilter("todo")}>Todo</button>
              {uid && <button type="button" className={filter === "mios" ? "on" : ""} onClick={() => setFilter("mios")}><User size={15} /> Mis videos</button>}
              <button type="button" className={filter === "personas" ? "on" : ""} onClick={() => setFilter("personas")}><Users size={15} /> Personas</button>
              <button type="button" className={filter === "negocios" ? "on" : ""} onClick={() => setFilter("negocios")}><Briefcase size={15} /> Negocios</button>
            </div>
            <select value={sort} onChange={(e) => setSort(e.target.value as typeof sort)} aria-label="Ordenar">
              <option value="created_at">Más recientes</option>
              <option value="votes">Más votados</option>
            </select>
          </div>

          {loading && <p className="vg2-empty">Cargando videos…</p>}
          {!loading && videos.length === 0 && <p className="vg2-empty">Aún no hay videos publicados. Crea el primero en «Crear video».</p>}

          {!loading && uid && show("mios") && (
            <section className="vg2-section">
              <h2><User size={20} /> Mis videos</h2>
              {mine.length ? <div className="vg2-grid">{mine.map(card)}</div> : <p className="vg2-note">Cuando publiques un video aparecerá aquí.</p>}
            </section>
          )}

          {!loading && show("negocios") && business.length > 0 && (
            <section className="vg2-section">
              <h2><Briefcase size={20} /> Negocios</h2>
              {business.map(([key, vids]) => (
                <div key={key} className="vg2-group">
                  <h3>{vids[0]!.business}{vids[0]!.site && <a href={`https://${vids[0]!.site}`} target="_blank" rel="noopener noreferrer"> {vids[0]!.site} <ExternalLink size={13} /></a>}</h3>
                  <div className="vg2-grid">{vids.map(card)}</div>
                </div>
              ))}
            </section>
          )}

          {!loading && show("personas") && people.length > 0 && (
            <section className="vg2-section">
              <h2><Users size={20} /> Personas</h2>
              {people.map(([key, vids]) => (
                <div key={key} className="vg2-group">
                  <h3>Videos de {vids[0]!.author_name || "una persona de la comunidad"}</h3>
                  <div className="vg2-grid">{vids.map(card)}</div>
                </div>
              ))}
            </section>
          )}
        </div>
      )}
    </main>
  );
}
