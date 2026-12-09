import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import "@/projects.css";

export const Route = createFileRoute("/herramientas")({
  head: () => ({ meta: [
    { title: "Herramientas Recomendadas por IsaBot | IsaHaven" },
    { name: "description", content: "Las mejores herramientas de IA, diseño, video y productividad elegidas por IsaBot. Marcas: aparezcan aquí." },
    { property: "og:title", content: "Herramientas Recomendadas — IsaHaven" },
    { property: "og:description", content: "Directorio curado de herramientas y colaboraciones con marcas." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }),
  component: ToolsPage,
});

type Tool = { id: string; name: string; description: string; category: string; url: string; emoji: string; sponsored: boolean };

function ToolsPage() {
  const [tools, setTools] = useState<Tool[]>([]);
  const [cat, setCat] = useState("Todas");
  const [applying, setApplying] = useState(false);
  useEffect(() => { void supabase.from("recommended_tools").select("id, name, description, category, url, emoji, sponsored").eq("active", true).order("sponsored", { ascending: false }).order("sort_order").then(({ data }) => setTools((data ?? []) as Tool[])); }, []);
  const cats = useMemo(() => ["Todas", ...Array.from(new Set(tools.map((t) => t.category)))], [tools]);
  const shown = cat === "Todas" ? tools : tools.filter((t) => t.category === cat);
  return <main className="tools-page">
    <div className="tools-wrap">
      <Link to="/" className="proj-back">← IsaHaven</Link>
      <header className="tools-hero"><span className="tools-eyebrow">Elegidas por Isabella</span><h1>Herramientas Recomendadas</h1><p>Lo que de verdad usamos para estudiar, crear y emprender.</p></header>
      <div className="tools-chips">{cats.map((c) => <button key={c} className={c === cat ? "on" : ""} onClick={() => setCat(c)}>{c}</button>)}</div>
      {tools.length === 0 && <p className="tools-empty">Muy pronto compartiré aquí las herramientas que uso para estudiar, crear y emprender.</p>}
      <div className="tools-grid">
        {shown.map((t) => <a key={t.id} href={t.url} target="_blank" rel={t.sponsored ? "sponsored noopener noreferrer" : "noopener noreferrer"} className={`tools-card ${t.sponsored ? "sponsored" : ""}`}>
          {t.sponsored && <span className="tools-badge">⭐ Aliado destacado</span>}
          <span className="tools-emoji">{t.emoji}</span><h3>{t.name}</h3><p>{t.description}</p><span className="tools-cat">{t.category}</span>
        </a>)}
      </div>
      <section className="tools-partner">
        <h2>¿Tienes una marca o herramienta?</h2>
        <p>Aparece frente a la comunidad de IsaHaven: listado destacado, menciones de IsaBot en redes y colaboraciones de contenido.</p>
        <button className="proj-new" onClick={() => setApplying(true)}>Quiero colaborar con IsaHaven</button>
      </section>
    </div>
    {applying && <PartnerForm onClose={() => setApplying(false)} />}
  </main>;
}

function PartnerForm({ onClose }: { onClose: () => void }) {
  const [f, setF] = useState({ brand: "", contact_name: "", email: "", website: "", kind: "listing", budget: "", message: "" });
  const [busy, setBusy] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true);
    const { error } = await supabase.from("partner_applications").insert({ ...f, website: f.website || null, budget: f.budget || null });
    setBusy(false);
    if (error) return toast.error("No se pudo enviar. Revisa los datos.");
    toast.success("¡Gracias! Te contactaremos muy pronto."); onClose();
  };
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value });
  return <div className="proj-modal" onClick={onClose}>
    <form className="proj-form" onClick={(e) => e.stopPropagation()} onSubmit={submit}>
      <h2>Colaborar con IsaHaven</h2>
      <input required maxLength={200} placeholder="Marca o herramienta" value={f.brand} onChange={set("brand")} />
      <input required maxLength={120} placeholder="Tu nombre" value={f.contact_name} onChange={set("contact_name")} />
      <input required type="email" maxLength={254} placeholder="Correo de contacto" value={f.email} onChange={set("email")} />
      <input maxLength={300} placeholder="Sitio web" value={f.website} onChange={set("website")} />
      <select value={f.kind} onChange={set("kind")}>
        <option value="listing">Aparecer en Herramientas Recomendadas</option>
        <option value="featured">Aliado destacado del mes</option>
        <option value="content">Colaboración de contenido / influencer</option>
        <option value="other">Otra propuesta</option>
      </select>
      <input maxLength={120} placeholder="Presupuesto aproximado (opcional)" value={f.budget} onChange={set("budget")} />
      <textarea rows={4} maxLength={4000} placeholder="Cuéntanos tu propuesta" value={f.message} onChange={set("message")} />
      <div className="proj-row end"><button type="button" className="proj-ghost" onClick={onClose}>Cancelar</button><button className="proj-new" disabled={busy}>{busy ? "Enviando…" : "Enviar propuesta"}</button></div>
    </form>
  </div>;
}
