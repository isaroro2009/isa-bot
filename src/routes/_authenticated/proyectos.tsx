import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useCallback, useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { projectChat } from "@/lib/projects.functions";
import "@/projects.css";

export const Route = createFileRoute("/_authenticated/proyectos")({
  head: () => ({ meta: [
    { title: "Proyectos — Trabaja con IsaBot | IsaHaven" },
    { name: "description", content: "Crea proyectos con instrucciones y conocimiento propio; IsaBot recuerda el contexto de cada uno." },
    { property: "og:title", content: "Proyectos de IsaBot" },
    { property: "og:description", content: "Espacios de trabajo con memoria propia, estilo Claude Projects." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }),
  component: ProjectsPage,
});

type Project = { id: string; name: string; emoji: string; description: string; instructions: string; knowledge: string; updated_at: string };
type Msg = { id: string; role: string; content: string };

function ProjectsPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [active, setActive] = useState<Project | null>(null);
  const [editing, setEditing] = useState<Partial<Project> | null>(null);
  const load = useCallback(async () => {
    const { data } = await supabase.from("isa_projects").select("*").order("updated_at", { ascending: false });
    const list = (data ?? []) as Project[];
    setProjects(list);
    setActive((a) => (a ? list.find((p) => p.id === a.id) ?? null : list[0] ?? null));
  }, []);
  useEffect(() => { void load(); }, [load]);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing?.name?.trim()) return;
    const row = { name: editing.name.trim(), emoji: editing.emoji || "📁", description: editing.description ?? "", instructions: editing.instructions ?? "", knowledge: editing.knowledge ?? "" };
    const res = editing.id ? await supabase.from("isa_projects").update(row).eq("id", editing.id).select().single() : await supabase.from("isa_projects").insert(row).select().single();
    if (res.error) return toast.error("No se pudo guardar el proyecto");
    setEditing(null); setActive(res.data as Project); void load();
  };
  const remove = async (p: Project) => {
    if (!confirm(`¿Eliminar el proyecto «${p.name}» y su conversación?`)) return;
    await supabase.from("isa_projects").delete().eq("id", p.id);
    setActive(null); void load();
  };

  return <main className="proj-page">
    <aside className="proj-side">
      <Link to="/" className="proj-back">← IsaHaven</Link>
      <h1>Proyectos</h1>
      <button className="proj-new" onClick={() => setEditing({ emoji: "📁" })}>+ Nuevo proyecto</button>
      <ul>
        {projects.map((p) => <li key={p.id}><button className={active?.id === p.id ? "on" : ""} onClick={() => setActive(p)}><span>{p.emoji}</span><span className="proj-side-name">{p.name}</span></button></li>)}
      </ul>
      {!projects.length && <p className="proj-muted">Crea tu primer proyecto: un libro, tu tesis, tu emprendimiento o tu código.</p>}
    </aside>
    <section className="proj-main">
      {active ? <ProjectChat key={active.id} project={active} onEdit={() => setEditing(active)} onDelete={() => void remove(active)} /> :
        <div className="proj-empty"><h2>Trabaja con IsaBot por proyectos</h2><p>Cada proyecto tiene sus propias instrucciones, su conocimiento y su conversación. IsaBot nunca mezcla contextos.</p><button className="proj-new" onClick={() => setEditing({ emoji: "📁" })}>+ Crear proyecto</button></div>}
    </section>
    {editing && <div className="proj-modal" onClick={() => setEditing(null)}>
      <form className="proj-form" onClick={(e) => e.stopPropagation()} onSubmit={save}>
        <h2>{editing.id ? "Editar proyecto" : "Nuevo proyecto"}</h2>
        <div className="proj-row"><input aria-label="Emoji" className="proj-emoji" maxLength={4} value={editing.emoji ?? ""} onChange={(e) => setEditing({ ...editing, emoji: e.target.value })} />
          <input required maxLength={120} placeholder="Nombre del proyecto" value={editing.name ?? ""} onChange={(e) => setEditing({ ...editing, name: e.target.value })} /></div>
        <input maxLength={300} placeholder="¿De qué trata? (opcional)" value={editing.description ?? ""} onChange={(e) => setEditing({ ...editing, description: e.target.value })} />
        <label>Instrucciones para IsaBot<textarea rows={4} maxLength={6000} placeholder="Ej: Actúa como desarrolladora senior de React. Responde con código completo." value={editing.instructions ?? ""} onChange={(e) => setEditing({ ...editing, instructions: e.target.value })} /></label>
        <label>Conocimiento del proyecto<textarea rows={6} maxLength={30000} placeholder="Pega notas, documentos, código o datos que IsaBot debe tener siempre en cuenta." value={editing.knowledge ?? ""} onChange={(e) => setEditing({ ...editing, knowledge: e.target.value })} /></label>
        <div className="proj-row end"><button type="button" className="proj-ghost" onClick={() => setEditing(null)}>Cancelar</button><button className="proj-new">Guardar</button></div>
      </form>
    </div>}
  </main>;
}

function ProjectChat({ project, onEdit, onDelete }: { project: Project; onEdit: () => void; onDelete: () => void }) {
  const send = useServerFn(projectChat);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  const load = useCallback(async () => {
    const { data } = await supabase.from("isa_project_messages").select("id, role, content").eq("project_id", project.id).order("created_at");
    setMsgs((data ?? []) as Msg[]);
  }, [project.id]);
  useEffect(() => { void load(); }, [load]);
  useEffect(() => { end.current?.scrollIntoView({ behavior: "smooth" }); }, [msgs, busy]);
  const submit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const m = text.trim(); if (!m || busy) return;
    setText(""); setBusy(true);
    setMsgs((x) => [...x, { id: `tmp-${Date.now()}`, role: "user", content: m }]);
    try { await send({ data: { projectId: project.id, message: m } }); }
    catch (err) { toast.error(err instanceof Error ? err.message : "IsaBot no pudo responder"); }
    finally { setBusy(false); void load(); }
  };
  return <div className="proj-chat">
    <header className="proj-head"><div><h2>{project.emoji} {project.name}</h2>{project.description && <p>{project.description}</p>}</div>
      <div className="proj-row"><button className="proj-ghost" onClick={onEdit}>⚙️ Instrucciones y conocimiento</button><button className="proj-ghost" onClick={onDelete}>🗑️</button></div></header>
    <div className="proj-msgs">
      {!msgs.length && <div className="proj-muted proj-hint">Escribe tu primera tarea. IsaBot usará las instrucciones y el conocimiento de este proyecto.</div>}
      {msgs.map((m) => <div key={m.id} className={`proj-msg ${m.role}`}>{m.role === "assistant" ? <div className="proj-md"><ReactMarkdown>{m.content}</ReactMarkdown></div> : <p>{m.content}</p>}</div>)}
      {busy && <div className="proj-msg assistant"><p className="proj-muted">IsaBot está trabajando en tu proyecto…</p></div>}
      <div ref={end} />
    </div>
    <form className="proj-input" onSubmit={submit}>
      <textarea rows={2} maxLength={8000} placeholder={`Pídele algo a IsaBot en «${project.name}»…`} value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); void submit(); } }} />
      <button className="proj-new" disabled={busy || !text.trim()}>Enviar</button>
    </form>
  </div>;
}
