import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { FolderClosed, FolderPlus, Home, LogOut, MessageSquare, Monitor, PanelLeftClose, Pin, Plus, Search, Shield, Trash2, Wand2, Crown, UserRound } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { setWorkContext } from "@/lib/work-context";
import { computer, linkFolder, projectFolder, revokeComputer, type FolderGrant } from '@/lib/computer';
import { ProjectFiles } from '@/components/ProjectFiles';

export type WsChat = { id: string; title?: string; pinned: boolean; createdAt: string; projectId?: string | null };
export type WsProject = { id: string; name: string; emoji: string; description: string; instructions: string; knowledge: string };
export type WsSkill = { id: string; name: string; emoji: string; description: string; instructions: string; enabled: boolean };

/** Loads the user's projects and skills and keeps the chat context (project + enabled skills) in sync. */
export function useWorkspace(signedIn: boolean, activeProjectId: string | null) {
  const [projects, setProjects] = useState<WsProject[]>([]);
  const [skills, setSkills] = useState<WsSkill[]>([]);
  const reload = useCallback(async () => {
    if (!signedIn) { setProjects([]); setSkills([]); void revokeComputer(); return; }
    const [p, s] = await Promise.all([
      supabase.from("isa_projects").select("id, name, emoji, description, instructions, knowledge").order("updated_at", { ascending: false }),
      supabase.from("custom_skills").select("id, name, emoji, description, instructions, enabled").order("created_at"),
    ]);
    setProjects((p.data ?? []) as WsProject[]);
    setSkills((s.data ?? []) as WsSkill[]);
  }, [signedIn]);
  useEffect(() => { void reload(); }, [reload]);
  const project = useMemo(() => projects.find((p) => p.id === activeProjectId) ?? null, [projects, activeProjectId]);
  useEffect(() => {
    const parts: string[] = [];
    if (project) parts.push(`PROYECTO «${project.name}»\nInstrucciones: ${project.instructions}\nConocimiento: ${project.knowledge}`);
    const on = skills.filter((s) => s.enabled);
    if (on.length) parts.push(`SKILLS ACTIVAS (aplícalas cuando la petición encaje):\n${on.map((s) => `- ${s.name}: ${s.instructions}`).join("\n")}`);
    setWorkContext(parts.join("\n\n"));
  }, [project, skills]);
  return { projects, skills, project, reload };
}

type SidebarProps = {
  open: boolean; onClose: () => void;
  chats: WsChat[]; currentChatId: string | null; projects: WsProject[]; activeProjectId: string | null;
  onNewChat: (projectId?: string | null) => void; onOpenChat: (id: string) => void; onDeleteChat: (id: string) => void; onTogglePin: (id: string) => void;
  onOpenProjects: () => void; onOpenSkills: () => void; onHome: () => void; onComputer: () => void;
  email?: string | null; isAdmin: boolean; isPremium: boolean; onUpgrade: () => void; onSignOut: () => void; signedIn: boolean;
};

export function ClaudeSidebar(p: SidebarProps) {
  const [q, setQ] = useState("");
  const [searching, setSearching] = useState(false);
  const name = (c: WsChat) => c.title?.trim() || "Chat sin título";
  const list = [...p.chats].filter((c) => !q || name(c).toLowerCase().includes(q.toLowerCase())).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const pinned = list.filter((c) => c.pinned);
  const recent = list.filter((c) => !c.pinned && !c.projectId);
  const row = (c: WsChat) => <div key={c.id} className={`cw-row ${c.id === p.currentChatId ? "on" : ""}`}>
    <button type="button" className="cw-row-main" onClick={() => p.onOpenChat(c.id)} title={name(c)}>{name(c)}</button>
    <button type="button" className="cw-row-act" aria-label="Fijar" onClick={() => p.onTogglePin(c.id)}><Pin size={13} /></button>
    <button type="button" className="cw-row-act" aria-label="Eliminar" onClick={() => p.onDeleteChat(c.id)}><Trash2 size={13} /></button>
  </div>;
  return <aside className={`cw-sidebar ${p.open ? "open" : ""}`} aria-label="Navegación de IsaBot">
    <div className="cw-top">
      <strong className="cw-brand">IsaBot</strong>
      <button type="button" className="cw-icon" aria-label="Cerrar barra lateral" onClick={p.onClose}><PanelLeftClose size={18} /></button>
    </div>
    <nav className="cw-nav">
      <button type="button" className="cw-item cw-new" onClick={() => p.onNewChat(null)}><Plus size={16} /> Nuevo chat</button>
      <button type="button" className="cw-item" onClick={() => setSearching((s) => !s)}><Search size={16} /> Buscar</button>
      {searching && <input autoFocus className="cw-search" placeholder="Buscar chats…" value={q} onChange={(e) => setQ(e.target.value)} />}
      <button type="button" className="cw-item" onClick={p.onOpenProjects}><FolderClosed size={16} /> Proyectos</button>
      <button type="button" className="cw-item" onClick={p.onOpenSkills}><Wand2 size={16} /> Skills</button>
      <Button variant="ghost" className="cw-item justify-start" onClick={p.onComputer}><Monitor size={16} /> Mi PC</Button>
      <button type="button" className="cw-item" onClick={p.onHome}><Home size={16} /> IsaHaven</button>
    </nav>
    <div className="cw-scroll">
      {pinned.length > 0 && <><h4>Fijados</h4>{pinned.map(row)}</>}
      {p.projects.length > 0 && <><h4>Proyectos</h4>{p.projects.map((pr) => {
        const pc = list.filter((c) => c.projectId === pr.id && !c.pinned);
        return <div key={pr.id} className="cw-proj">
          <button type="button" className={`cw-item ${p.activeProjectId === pr.id ? "on" : ""}`} onClick={() => p.onNewChat(pr.id)} title="Nuevo chat en este proyecto"><span>{pr.emoji}</span> {pr.name}</button>
          {pc.length ? pc.map(row) : <p className="cw-empty">No hay chats</p>}
        </div>;
      })}</>}
      <h4>Recientes</h4>
      {recent.length ? recent.map(row) : <p className="cw-empty">{p.signedIn ? "Aún no hay chats" : "Inicia sesión para guardar chats"}</p>}
    </div>
    <footer className="cw-foot">
      {p.signedIn ? <>
        {!p.isPremium && <button type="button" className="cw-item cw-pro" onClick={p.onUpgrade}><Crown size={16} /> Obtener PRO</button>}
        {p.isAdmin && <Link to="/admin" className="cw-item"><Shield size={16} /> Panel admin</Link>}
        <div className="cw-user">
          <Link to="/profile" className="cw-item cw-user-link"><UserRound size={16} /> <span>{p.email ?? "Mi cuenta"}</span></Link>
          <button type="button" className="cw-icon" aria-label="Cerrar sesión" title="Cerrar sesión" onClick={p.onSignOut}><LogOut size={16} /></button>
        </div>
      </> : <Link to="/auth" className="cw-item"><UserRound size={16} /> Iniciar sesión</Link>}
    </footer>
  </aside>;
}

export function greetingFor(name?: string | null, hour?: number) {
  const g = hour === undefined ? "Hola" : hour < 12 ? "Buenos días" : hour < 19 ? "Buenas tardes" : "Buenas noches";
  return name ? `${g}, ${name}` : g;
}

export function ProjectsDialog({ projects, onClose, onChanged, onStart }: { projects: WsProject[]; onClose: () => void; onChanged: () => void; onStart: (id: string) => void }) {
  const [edit, setEdit] = useState<Partial<WsProject> | null>(null);
  const [localFiles, setLocalFiles] = useState<{projectId: string; grant: FolderGrant} | null>(null);
  const [connectOnSave, setConnectOnSave] = useState(false);
  const [desktopReady, setDesktopReady] = useState(false);
  const [saving, setSaving] = useState(false);
  useEffect(() => {setDesktopReady(!!computer());}, []);
  const connect = async (id: string) => {try {const grant = projectFolder(id) ?? await linkFolder(id);if(grant) setLocalFiles({projectId:id,grant});}catch(e){toast.error(e instanceof Error ? e.message : 'No se pudo vincular la carpeta');}};
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!edit?.name?.trim()) return toast.error("Ponle un nombre al proyecto");
    const row = { name: edit.name.trim(), emoji: edit.emoji || "📁", description: edit.description ?? "", instructions: edit.instructions ?? "", knowledge: edit.knowledge ?? "" };
    if (saving) return;
    setSaving(true);
    try {
      const res = edit.id ? await supabase.from("isa_projects").update(row).eq("id", edit.id).select('id').single() : await supabase.from("isa_projects").insert(row).select('id').single();
      if (res.error) return toast.error("No se pudo guardar el proyecto");
      toast.success("Proyecto guardado"); setEdit(null); onChanged();
      if (connectOnSave && res.data?.id) await connect(res.data.id);
      setConnectOnSave(false);
    } finally {setSaving(false);}
  };
  const remove = async (id: string) => { if (!confirm("¿Eliminar este proyecto?")) return; await supabase.from("isa_projects").delete().eq("id", id); onChanged(); };
  if (localFiles) return <ProjectFiles projectId={localFiles.projectId} grant={localFiles.grant} onClose={() => setLocalFiles(null)} />;
  return <Dialog open onOpenChange={(o) => !o && onClose()}><DialogContent className="cw-dialog">
    <DialogTitle>Proyectos</DialogTitle>
    <DialogDescription>Cada proyecto tiene sus propias instrucciones y conocimiento. Los chats dentro del proyecto los usan siempre.</DialogDescription>
    {edit ? <form onSubmit={save} className="cw-form">
      <div className="cw-form-row"><input className="cw-input cw-emoji" value={edit.emoji ?? "📁"} maxLength={4} onChange={(e) => setEdit({ ...edit, emoji: e.target.value })} aria-label="Emoji" /><input className="cw-input" autoFocus placeholder="Nombre del proyecto" value={edit.name ?? ""} maxLength={80} onChange={(e) => setEdit({ ...edit, name: e.target.value })} /></div>
      <input className="cw-input" placeholder="¿De qué trata? (opcional)" value={edit.description ?? ""} maxLength={300} onChange={(e) => setEdit({ ...edit, description: e.target.value })} />
      <label>Instrucciones del proyecto<textarea className="cw-input" rows={4} maxLength={4000} placeholder="Ej. Responde como experta en marketing para IsaHaven, en tono cercano…" value={edit.instructions ?? ""} onChange={(e) => setEdit({ ...edit, instructions: e.target.value })} /></label>
      <label>Conocimiento (pega textos, datos, notas)<textarea className="cw-input" rows={6} maxLength={8000} value={edit.knowledge ?? ""} onChange={(e) => setEdit({ ...edit, knowledge: e.target.value })} /></label>
      {desktopReady && <label className="flex items-center gap-2"><input type="checkbox" checked={connectOnSave} onChange={e => setConnectOnSave(e.target.checked)} /> Elegir carpeta de mi PC al guardar</label>}
      <div className="cw-form-row"><Button type="submit" disabled={saving}>Guardar</Button><Button type="button" variant="ghost" onClick={() => setEdit(null)}>Cancelar</Button></div>
    </form> : <>
      <Button onClick={() => setEdit({ emoji: "📁" })}><FolderPlus /> Crear proyecto</Button>
      <div className="cw-cards">
        {!projects.length && <p className="cw-empty">Aún no tienes proyectos.</p>}
        {projects.map((pr) => <article key={pr.id} className="cw-card">
          <strong>{pr.emoji} {pr.name}</strong><p>{pr.description || pr.instructions.slice(0, 120) || "Sin descripción"}</p>
          <div className="cw-form-row"><Button size="sm" onClick={() => onStart(pr.id)}><MessageSquare /> Nuevo chat</Button><Button size="sm" variant="outline" onClick={() => setEdit(pr)}>Editar</Button><Button size="sm" variant="outline" onClick={() => void connect(pr.id)}><FolderClosed /> {projectFolder(pr.id) ? 'Archivos' : 'Vincular carpeta'}</Button><Button size="sm" variant="ghost" onClick={() => void remove(pr.id)}><Trash2 /></Button></div>
        </article>)}
      </div>
    </>}
  </DialogContent></Dialog>;
}

const SKILL_TEMPLATES = [
  { emoji: "📝", name: "Escritora de libros", description: "Ayuda a escribir capítulos con estructura narrativa", instructions: "Cuando la persona escriba ficción, propone estructura en tres actos, diálogos vivos y cierra con una pregunta para continuar." },
  { emoji: "📊", name: "Informe ejecutivo", description: "Convierte ideas en informes claros", instructions: "Cuando pidan un informe, responde con: resumen ejecutivo, hallazgos en viñetas, tabla si aplica y próximos pasos." },
  { emoji: "💼", name: "CV y empleo", description: "Mejora hojas de vida y cartas", instructions: "Al revisar un CV, usa verbos de acción, logros medibles y adapta al puesto; señala qué datos faltan." },
];

export function SkillsDialog({ skills, onClose, onChanged }: { skills: WsSkill[]; onClose: () => void; onChanged: () => void }) {
  const [edit, setEdit] = useState<Partial<WsSkill> | null>(null);
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!edit?.name?.trim() || !edit.instructions?.trim()) return toast.error("La skill necesita nombre e instrucciones");
    const row = { name: edit.name.trim(), emoji: edit.emoji || "⚡", description: edit.description ?? "", instructions: edit.instructions.trim() };
    const res = edit.id ? await supabase.from("custom_skills").update(row).eq("id", edit.id) : await supabase.from("custom_skills").insert(row);
    if (res.error) return toast.error("No se pudo guardar la skill");
    toast.success("Skill guardada"); setEdit(null); onChanged();
  };
  const toggle = async (s: WsSkill) => { await supabase.from("custom_skills").update({ enabled: !s.enabled }).eq("id", s.id); onChanged(); };
  const remove = async (id: string) => { if (!confirm("¿Eliminar esta skill?")) return; await supabase.from("custom_skills").delete().eq("id", id); onChanged(); };
  return <Dialog open onOpenChange={(o) => !o && onClose()}><DialogContent className="cw-dialog">
    <DialogTitle>Skills</DialogTitle>
    <DialogDescription>Enséñale a IsaBot cómo hacer algo una vez y lo aplicará en todos tus chats mientras esté activada.</DialogDescription>
    {edit ? <form onSubmit={save} className="cw-form">
      <div className="cw-form-row"><input className="cw-input cw-emoji" value={edit.emoji ?? "⚡"} maxLength={4} onChange={(e) => setEdit({ ...edit, emoji: e.target.value })} aria-label="Emoji" /><input className="cw-input" autoFocus placeholder="Nombre de la skill" value={edit.name ?? ""} maxLength={80} onChange={(e) => setEdit({ ...edit, name: e.target.value })} /></div>
      <input className="cw-input" placeholder="Descripción corta" value={edit.description ?? ""} maxLength={200} onChange={(e) => setEdit({ ...edit, description: e.target.value })} />
      <label>Instrucciones (qué debe hacer IsaBot y cuándo)<textarea className="cw-input" rows={7} maxLength={4000} value={edit.instructions ?? ""} onChange={(e) => setEdit({ ...edit, instructions: e.target.value })} /></label>
      <div className="cw-form-row"><Button type="submit">Guardar skill</Button><Button type="button" variant="ghost" onClick={() => setEdit(null)}>Cancelar</Button></div>
    </form> : <>
      <div className="cw-form-row"><Button onClick={() => setEdit({ emoji: "⚡" })}><Plus /> Crear skill</Button></div>
      <div className="cw-cards">
        {skills.map((s) => <article key={s.id} className="cw-card">
          <strong>{s.emoji} {s.name}</strong><p>{s.description || s.instructions.slice(0, 120)}</p>
          <div className="cw-form-row"><label className="cw-switch"><input type="checkbox" checked={s.enabled} onChange={() => void toggle(s)} /> {s.enabled ? "Activa" : "Inactiva"}</label><Button size="sm" variant="outline" onClick={() => setEdit(s)}>Editar</Button><Button size="sm" variant="ghost" onClick={() => void remove(s.id)}><Trash2 /></Button></div>
        </article>)}
      </div>
      <h4 className="cw-sub">Ideas para empezar</h4>
      <div className="cw-cards">{SKILL_TEMPLATES.map((t) => <article key={t.name} className="cw-card"><strong>{t.emoji} {t.name}</strong><p>{t.description}</p><Button size="sm" variant="outline" onClick={() => setEdit(t)}>Usar plantilla</Button></article>)}</div>
    </>}
  </DialogContent></Dialog>;
}
