import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { shareAppLink } from "@/lib/share-app";
import { supabase } from "@/integrations/supabase/client";
import "@/apps.css";

export const Route = createFileRoute("/apps_/$id")({
  loader: async ({ params }) => {
    const { data } = await supabase.from("isa_apps").select("id,title,description,category,code,author_name").eq("id", params.id).eq("status", "public").maybeSingle();
    if (!data) throw notFound();
    return data;
  },
  head: ({ params, loaderData }) => {
    const title = loaderData ? `${loaderData.title} — app de IsaHaven` : "App no disponible | IsaHaven";
    const desc = loaderData?.description || "Mini-app creada con IsaBot Constructor en IsaHaven.";
    const url = `https://isarorostudio.com/apps/${params.id}`;
    return {
      meta: [
        { title }, { name: "description", content: desc },
        { property: "og:title", content: title }, { property: "og:description", content: desc },
        { property: "og:type", content: "website" }, { property: "og:url", content: url },
        { name: "twitter:card", content: "summary_large_image" },
      ],
      links: [{ rel: "canonical", href: url }],
    };
  },
  notFoundComponent: () => <main className="ag-page"><p className="ag-empty">Esta app no existe o ya no está publicada.</p><Link to="/apps" className="ab-pub">Ver galería</Link></main>,
  component: SharedApp,
});

function SharedApp() {
  const a = Route.useLoaderData();
  return (
    <main style={{ display: "flex", flexDirection: "column", height: "100dvh" }}>
      <div className="ab-bar">
        <strong>{a.title}</strong><small>{a.category} · {a.author_name || "Creador"}</small>
        <span className="ab-sp" />
        <button onClick={() => void shareAppLink(a.id, a.title)}>🔗 Compartir</button>
        <a className="ab-pub" href={`/constructor?remix=${a.id}`}>🔀 Remix</a>
        <Link to="/apps">Galería</Link>
      </div>
      <iframe title={a.title} sandbox="allow-scripts" srcDoc={a.code} style={{ flex: 1, border: 0, width: "100%" }} />
    </main>
  );
}
