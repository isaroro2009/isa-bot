import { useEffect, useMemo, useState, type ReactNode } from "react";
import { ArrowLeft, BookOpen, Brush, Copy, FileText, Grid3x3, LayoutGrid, Pencil, Plus, Presentation, Printer, Search, Smartphone, Sparkles, Table2, Trash2, CalendarDays, Clapperboard } from "lucide-react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import {
  createStudioProject,
  deleteStudioProject,
  duplicateStudioProject,
  listStudioProjects,
  renameStudioProject,
  type StudioKind,
  type StudioProject,
} from "@/lib/studio.functions";
import { KIND_META, defaultContent } from "@/components/studio/studio-model";
import { DesignView } from "@/components/studio/DesignView";
import { SIZES, TEMPLATES, cloneDoc } from "@/components/studio/design-templates";
import { ensureFonts } from "@/components/studio/design-render";
import type { DesignDoc } from "@/components/studio/studio-model";
import "@/components/studio/studio-home.css";

export const Route = createFileRoute("/_authenticated/studio/")({
  head: () => ({
    meta: [
      { title: "IsaStudio — suite creativa tipo Canva con IA" },
      {
        name: "description",
        content:
          "Plantillas, lienzo editable, arrastrar y soltar y exportación instantánea a PDF o imagen. La suite creativa de IsaBot, gratis.",
      },
      { property: "og:title", content: "IsaStudio — la suite creativa de IsaBot" },
      {
        property: "og:description",
        content: "Elige una plantilla, edita en el lienzo y exporta a PDF o imagen en un clic.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: StudioGallery,
});

const ORDER: StudioKind[] = ["design", "paint", "pixel", "doc", "slides", "sheet", "video"];

type Orb = { key: string; label: string; icon: ReactNode; cats?: string[]; kind?: StudioKind; grad: string };
const ORBS: Orb[] = [
  { key: "all", label: "Para ti", icon: <Sparkles />, grad: "linear-gradient(135deg,#8b5cf6,#22d3ee)" },
  { key: "social", label: "Redes sociales", icon: <Smartphone />, cats: ["Instagram", "Stories", "YouTube"], grad: "linear-gradient(135deg,#ec4899,#f97316)" },
  { key: "books", label: "Libros", icon: <BookOpen />, cats: ["Libros"], grad: "linear-gradient(135deg,#6366f1,#a855f7)" },
  { key: "print", label: "Impresos", icon: <Printer />, cats: ["Eventos", "Negocios"], grad: "linear-gradient(135deg,#14b8a6,#3b82f6)" },
  { key: "planners", label: "Planners", icon: <CalendarDays />, cats: ["Planners"], grad: "linear-gradient(135deg,#f59e0b,#ec4899)" },
  { key: "slides", label: "Presentaciones", icon: <Presentation />, cats: ["Presentaciones"], grad: "linear-gradient(135deg,#0ea5e9,#8b5cf6)" },
  { key: "video", label: "Video corto", icon: <Clapperboard />, kind: "video", grad: "linear-gradient(135deg,#ef4444,#f59e0b)" },
  { key: "doc", label: "Documento", icon: <FileText />, kind: "doc", grad: "linear-gradient(135deg,#64748b,#334155)" },
  { key: "sheet", label: "Hoja de cálculo", icon: <Table2 />, kind: "sheet", grad: "linear-gradient(135deg,#22c55e,#0d9488)" },
  { key: "paint", label: "Pintura", icon: <Brush />, kind: "paint", grad: "linear-gradient(135deg,#f43f5e,#a855f7)" },
  { key: "pixel", label: "Pixel art", icon: <Grid3x3 />, kind: "pixel", grad: "linear-gradient(135deg,#84cc16,#06b6d4)" },
];

function StudioGallery() {
  const navigate = useNavigate();
  const fetchProjects = useServerFn(listStudioProjects);
  const create = useServerFn(createStudioProject);
  const remove = useServerFn(deleteStudioProject);
  const copy = useServerFn(duplicateStudioProject);
  const rename = useServerFn(renameStudioProject);

  const [projects, setProjects] = useState<StudioProject[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [orb, setOrb] = useState("all");
  const [query, setQuery] = useState("");

  async function load() {
    setLoading(true);
    try {
      const r = await fetchProjects();
      setProjects(r.projects);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void ensureFonts();
    void load();
    const q = new URLSearchParams(window.location.search).get("new");
    if (q && (ORDER as string[]).includes(q)) void newProject(q as StudioKind);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function newProject(k: StudioKind, title?: string, content?: unknown) {
    if (busy) return;
    setBusy(true);
    try {
      const r = await create({ data: { kind: k, title: title || `${KIND_META[k].label} sin título`, content: content ?? defaultContent(k) } });
      void navigate({ to: "/studio/$id", params: { id: r.project.id } });
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setBusy(false);
    }
  }
  const blank = (w: number, h: number, label: string) => newProject("design", label, { w, h, bg: "#ffffff", items: [] } satisfies DesignDoc);

  const q = query.trim().toLowerCase();
  const active = ORBS.find((o) => o.key === orb);
  const templates = useMemo(
    () => TEMPLATES.filter((t) => (q ? `${t.label} ${t.cat}`.toLowerCase().includes(q) : !active?.cats || active.cats.includes(t.cat))),
    [q, active],
  );
  const shownProjects = q ? projects.filter((p) => p.title.toLowerCase().includes(q)) : projects;

  return (
    <div className="sh-page">
      <header className="sh-top">
        <button className="sh-back" onClick={() => navigate({ to: "/" })}><ArrowLeft size={16} /> IsaHaven</button>
        <div className="sh-brand"><span className="sh-logo"><LayoutGrid size={18} /></span><strong>IsaStudio</strong></div>
        <button className="sh-create" disabled={busy} onClick={() => void blank(1080, 1080, "Diseño sin título")}><Plus size={18} /> Crear un diseño</button>
      </header>

      <section className="sh-hero">
        <div className="sh-hero-glow" aria-hidden />
        <div className="sh-hero-grid" aria-hidden />
        <p className="sh-hero-eyebrow">Tu estudio creativo</p>
        <h1>¿Qué vas a diseñar hoy?</h1>
        <label className="sh-search">
          <Search size={20} />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Busca plantillas o tus diseños: portada, story, planner…" />
        </label>
        <div className="sh-orbs">
          {ORBS.map((o) => (
            <button
              key={o.key}
              className={`sh-orb${orb === o.key && !o.kind ? " on" : ""}`}
              disabled={busy && !!o.kind}
              onClick={() => (o.kind ? void newProject(o.kind) : (setOrb(o.key), setQuery("")))}
            >
              <span className="sh-orb-icon" style={{ background: o.grad }}>{o.icon}</span>
              <span>{o.label}</span>
            </button>
          ))}
        </div>
      </section>

      {error && <p className="sh-error">{error}</p>}
      {busy && <p className="sh-busy">Abriendo el editor…</p>}

      {!q && (
        <section className="sh-section">
          <div className="sh-section-head"><h2>Empieza en blanco</h2></div>
          <div className="sh-sizes">
            {SIZES.slice(0, 9).map((s) => {
              const k = 64 / Math.max(s.w, s.h);
              return (
                <button key={s.key} className="sh-size" disabled={busy} onClick={() => void blank(s.w, s.h, s.label)}>
                  <span className="sh-size-box"><i style={{ width: s.w * k, height: s.h * k }} /></span>
                  <strong>{s.label}</strong>
                  <small>{s.w} × {s.h} px</small>
                </button>
              );
            })}
          </div>
        </section>
      )}

      <section className="sh-section">
        <div className="sh-section-head">
          <h2>{q ? `Plantillas para “${query.trim()}”` : orb === "all" ? "Plantillas para ti" : `Plantillas · ${active?.label ?? ""}`}</h2>
          <span>{templates.length} plantillas</span>
        </div>
        {templates.length === 0 ? <p className="sh-empty">No hay plantillas con esa búsqueda. Prueba con «post», «libro» o «planner».</p> : (
          <div className="sh-templates">
            {templates.map((t) => (
              <button key={t.key} className="sh-tpl" disabled={busy} onClick={() => void newProject("design", t.label, cloneDoc(t.doc))}>
                <span className="sh-tpl-thumb"><DesignView doc={t.doc} width={t.doc.w >= t.doc.h ? 220 : Math.round(220 * (t.doc.w / t.doc.h))} /></span>
                <strong>{t.label}</strong>
                <small>{t.cat}</small>
              </button>
            ))}
          </div>
        )}
      </section>

      <section className="sh-section">
        <div className="sh-section-head"><h2>Tus diseños</h2>{projects.length > 0 && <span>{projects.length}</span>}</div>
        {loading && <p className="sh-empty">Cargando tus diseños…</p>}
        {!loading && shownProjects.length === 0 && <p className="sh-empty">{q ? "Ningún diseño tuyo tiene ese nombre." : "Aún no tienes diseños. Elige una plantilla o empieza en blanco."}</p>}
        <div className="sh-projects">
          {shownProjects.map((p) => (
            <article key={p.id} className="sh-project">
              <button className="sh-project-thumb" style={{ background: KIND_META[p.kind]?.gradient }} onClick={() => navigate({ to: "/studio/$id", params: { id: p.id } })}>
                {p.thumbnail ? <img src={p.thumbnail} alt={p.title} /> : <span>{KIND_META[p.kind]?.emoji}</span>}
              </button>
              <div className="sh-project-body">
                <strong title={p.title}>{p.title}</strong>
                <small>{KIND_META[p.kind]?.label} · {new Date(p.updated_at).toLocaleDateString("es")}</small>
              </div>
              <div className="sh-project-actions">
                <button aria-label="Cambiar nombre" onClick={async () => { const title = window.prompt("Nuevo nombre", p.title); if (!title) return; await rename({ data: { id: p.id, title } }); void load(); }}><Pencil size={15} /></button>
                <button aria-label="Duplicar" onClick={async () => { await copy({ data: { id: p.id } }); void load(); }}><Copy size={15} /></button>
                <button aria-label="Borrar" onClick={async () => { if (!window.confirm(`¿Borrar "${p.title}"?`)) return; await remove({ data: { id: p.id } }); void load(); }}><Trash2 size={15} /></button>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
