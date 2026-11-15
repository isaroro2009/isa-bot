import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import "@/apps.css";
import { CollabButton } from "@/components/CollabButton";
import { shareAppLink } from "@/lib/share-app";

export const Route = createFileRoute("/apps")({
  head: () => ({ meta: [
    { title: "Galería de apps de la comunidad | IsaHaven" },
    { name: "description", content: "Prueba y vota las mini-apps creadas con IsaBot Constructor por la comunidad de IsaHaven." },
    { property: "og:title", content: "Galería de apps IsaHaven" },
    { property: "og:description", content: "Mini-apps creadas con IA por la comunidad. ¡Vota tu favorita!" },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: Gallery,
});

type App = { id: string; user_id: string; remix_of: string | null; title: string; description: string; category: string; code: string; votes: number; author_name: string; published_at: string | null };
const CATS = ["Todas", "Juegos", "Productividad", "Herramientas", "Diseño", "Educación"];

function Gallery() {
  const [apps, setApps] = useState<App[]>([]); const [mine, setMine] = useState<Set<string>>(new Set());
  const [sort, setSort] = useState<"votes" | "published_at">("votes"); const [cat, setCat] = useState("Todas");
  const [open, setOpen] = useState<App | null>(null); const [uid, setUid] = useState<string | null>(null);

  async function load() {
    let q = supabase.from("isa_apps").select("id,user_id,remix_of,title,description,category,code,votes,author_name,published_at").eq("status", "public").order(sort, { ascending: false }).limit(60);
    if (cat !== "Todas") q = q.eq("category", cat);
    const { data } = await q; setApps((data ?? []) as App[]);
  }
  useEffect(() => { void load(); }, [sort, cat]);
  useEffect(() => { void supabase.auth.getUser().then(async ({ data }) => {
    setUid(data.user?.id ?? null);
    if (data.user) { const { data: v } = await supabase.from("isa_app_votes").select("app_id"); setMine(new Set((v ?? []).map((x) => x.app_id))); }
  }); }, []);

  async function vote(a: App) {
    if (!uid) { toast("Inicia sesión para votar"); return; }
    const has = mine.has(a.id);
    const { error } = has ? await supabase.from("isa_app_votes").delete().eq("app_id", a.id).eq("user_id", uid) : await supabase.from("isa_app_votes").insert({ app_id: a.id, user_id: uid });
    if (error) { toast.error("No se pudo registrar el voto"); return; }
    const n = new Set(mine); has ? n.delete(a.id) : n.add(a.id); setMine(n);
    setApps((l) => l.map((x) => x.id === a.id ? { ...x, votes: x.votes + (has ? -1 : 1) } : x));
  }

  return (
    <main className="ag-page">
      <header className="ag-hero"><h1>🚀 Galería de apps</h1><p>Mini-apps creadas con IsaBot por la comunidad. Pruébalas y vota tu favorita.</p>
        <Link to="/constructor" className="ab-pub ag-cta">Crear mi app con IsaBot</Link></header>
      <div className="ag-filters">
        <select value={sort} onChange={(e) => setSort(e.target.value as typeof sort)}><option value="votes">Más votadas</option><option value="published_at">Recientes</option></select>
        {CATS.map((c) => <button key={c} className={cat === c ? "on" : ""} onClick={() => setCat(c)}>{c}</button>)}
      </div>
      {apps.length === 0 ? <p className="ag-empty">Aún no hay apps aquí. ¡Sé la primera persona en publicar una!</p> :
        <div className="ag-grid">{apps.map((a) => (
          <article key={a.id} className="ag-card">
            <div className="ag-thumb" onClick={() => setOpen(a)}><iframe title={a.title} sandbox="allow-scripts" srcDoc={a.code} tabIndex={-1} /></div>
            <h3>{a.title}</h3><p>{a.description}</p>
            <footer><small>{a.category} · {a.author_name || "Creador"}</small>
              <button className={mine.has(a.id) ? "on" : ""} onClick={() => void vote(a)}>❤️ {a.votes}</button></footer>
            {a.remix_of && <small className="ag-remix">🔀 Remix de otra creación</small>}
            <div className="ag-actions"><button onClick={() => void shareAppLink(a.id, a.title)}>🔗 Compartir</button><a className="ab-pub" href={`/constructor?remix=${a.id}`}>🔀 Remix</a><CollabButton itemType="app" itemId={a.id} itemTitle={a.title} ownerId={a.user_id} /></div>
          </article>))}</div>}
      {open && <div className="ab-modal" onClick={() => setOpen(null)}><div className="ag-player" onClick={(e) => e.stopPropagation()}>
        <div className="ab-row"><strong>{open.title}</strong><button onClick={() => void shareAppLink(open.id, open.title)}>🔗 Compartir</button><button onClick={() => setOpen(null)}>Cerrar</button></div>
        <iframe title={open.title} sandbox="allow-scripts" srcDoc={open.code} />
      </div></div>}
    </main>
  );
}
