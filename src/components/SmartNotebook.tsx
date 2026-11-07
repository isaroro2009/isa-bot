import { useCallback, useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import ReactMarkdown from "react-markdown";
import { FileDown, NotebookPen, Plus, Sparkles, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { notebookAssist, saveNotebook } from "@/lib/notebook.functions";
import { KdpPublisher } from "@/components/KdpPublisher";

type Status = "draft" | "private" | "public";
type Nb = { id: string; title: string; genre: string; content: string; status: Status; author_name: string; updated_at: string };
const STATUS_LABEL: Record<Status, string> = { draft: "📝 Borrador", private: "🔒 Privado", public: "🌍 Público" };
const GENRES = ["historia", "libro", "cuento infantil", "novela", "poesía", "ensayo"];
const AI_ACTIONS = [["continue", "Continuar"], ["improve", "Mejorar estilo"], ["ideas", "Ideas de trama"], ["characters", "Personajes"], ["fix", "Corregir ortografía"], ["summary", "Resumir"]] as const;

export function SmartNotebook({ signedIn }: { signedIn: boolean | null }) {
  const [mine, setMine] = useState<Nb[]>([]);
  const [community, setCommunity] = useState<Nb[]>([]);
  const [editing, setEditing] = useState<Nb | null>(null);
  const [reading, setReading] = useState<Nb | null>(null);
  const load = useCallback(async () => {
    const cols = "id, title, genre, content, status, author_name, updated_at";
    const { data: pub } = await supabase.from("notebooks").select(cols).eq("status", "public").order("published_at", { ascending: false }).limit(24);
    setCommunity((pub ?? []) as Nb[]);
    const { data: s } = await supabase.auth.getSession();
    if (s.session) {
      const { data } = await supabase.from("notebooks").select(cols).eq("user_id", s.session.user.id).order("updated_at", { ascending: false });
      setMine((data ?? []) as Nb[]);
    }
  }, []);
  useEffect(() => { void load(); }, [load, signedIn]);
  const create = async () => {
    const { data, error } = await supabase.from("notebooks").insert({ title: "Mi nueva obra", status: "draft" }).select("id, title, genre, content, status, author_name, updated_at").single();
    if (error || !data) return toast.error("No se pudo crear el cuaderno");
    setEditing(data as Nb); void load();
  };
  return <>
    <section aria-labelledby="notebook" className="nb-section">
      <div className="library-section-head"><h2 id="notebook"><NotebookPen className="inline" /> Mi Cuaderno Inteligente</h2>{signedIn && <Button onClick={() => void create()}><Plus /> Nueva obra</Button>}</div>
      <p className="library-tagline">Escribe libros, historias y cuentos con IsaBot. Tú decides: borrador, privado o público.</p>
      {signedIn === false && <p className="library-empty">Entra a IsaHaven para escribir en tu cuaderno.</p>}
      {signedIn && !mine.length && <p className="library-empty">Aún no tienes obras. Crea la primera con «Nueva obra».</p>}
      <div className="nb-grid">{mine.map((n) => <button key={n.id} className="nb-card" onClick={() => setEditing(n)}>
        <span className="nb-status">{STATUS_LABEL[n.status]}</span><strong>{n.title}</strong><small>{n.genre} · {n.content.split(/\s+/).filter(Boolean).length} palabras</small>
      </button>)}</div>
    </section>
    <section aria-labelledby="community-works" className="nb-section">
      <div className="library-section-head"><h2 id="community-works">Obras de la comunidad</h2></div>
      {!community.length && <p className="library-empty">Todavía no hay obras públicas. ¡Sé la primera persona en publicar!</p>}
      <div className="nb-grid">{community.map((n) => <button key={n.id} className="nb-card" onClick={() => setReading(n)}>
        <span className="nb-status">{n.genre}</span><strong>{n.title}</strong><small>por {n.author_name || "Autor/a de IsaHaven"}</small><p>{n.content.slice(0, 140)}…</p>
      </button>)}</div>
    </section>
    {editing && <Editor nb={editing} onClose={() => { setEditing(null); void load(); }} />}
    {reading && <Dialog open onOpenChange={(o) => !o && setReading(null)}><DialogContent className="document-dialog nb-reader">
      <DialogTitle>{reading.title}</DialogTitle><DialogDescription>por {reading.author_name || "Autor/a de IsaHaven"} · {reading.genre}</DialogDescription>
      <div className="lib-md nb-reader-text"><ReactMarkdown>{reading.content}</ReactMarkdown></div>
    </DialogContent></Dialog>}
  </>;
}

function Editor({ nb, onClose }: { nb: Nb; onClose: () => void }) {
  const assist = useServerFn(notebookAssist);
  const save = useServerFn(saveNotebook);
  const [title, setTitle] = useState(nb.title);
  const [genre, setGenre] = useState(nb.genre);
  const [content, setContent] = useState(nb.content);
  const [status, setStatus] = useState<Status>(nb.status);
  const [share, setShare] = useState(true);
  const [busy, setBusy] = useState("");
  const [suggestion, setSuggestion] = useState<{ action: string; text: string } | null>(null);
  const ask = async (action: (typeof AI_ACTIONS)[number][0]) => {
    setBusy(action);
    try { const r = await assist({ data: { action, title, genre, content } }); setSuggestion({ action, text: r.text }); }
    catch (e) { toast.error(e instanceof Error ? e.message : "IsaBot no pudo ayudar ahora"); }
    finally { setBusy(""); }
  };
  const apply = () => {
    if (!suggestion) return;
    if (suggestion.action === "fix") setContent(suggestion.text);
    else setContent((c) => `${c.trimEnd()}\n\n${suggestion.text}`);
    setSuggestion(null);
  };
  const persist = async () => {
    setBusy("save");
    try { await save({ data: { id: nb.id, title: title.trim() || "Sin título", genre, content, status, shareToIsaSpace: share } }); toast.success(status === "public" ? "🌍 Obra publicada" : "Guardado"); onClose(); }
    catch (e) { toast.error(e instanceof Error ? e.message : "No se pudo guardar"); }
    finally { setBusy(""); }
  };
  const remove = async () => {
    if (!confirm(`¿Eliminar «${title}»?`)) return;
    await supabase.from("notebooks").delete().eq("id", nb.id); onClose();
  };
  const exportPdf = async () => {
    const { downloadMarkdownPdf } = await import("@/lib/notebook-pdf");
    await downloadMarkdownPdf(title, content);
  };
  return <Dialog open onOpenChange={(o) => !o && onClose()}><DialogContent className="document-dialog nb-editor">
    <DialogTitle><input className="haven-input nb-title" value={title} maxLength={200} onChange={(e) => setTitle(e.target.value)} aria-label="Título de la obra" /></DialogTitle>
    <DialogDescription>Escribe libremente. Usa «# Capítulo 1» para separar capítulos.</DialogDescription>
    <div className="nb-toolbar">
      <select className="haven-input" value={genre} onChange={(e) => setGenre(e.target.value)} aria-label="Género">{GENRES.map((g) => <option key={g}>{g}</option>)}</select>
      {AI_ACTIONS.map(([a, l]) => <Button key={a} size="sm" variant="outline" disabled={!!busy} onClick={() => void ask(a)}><Sparkles /> {busy === a ? "Pensando…" : l}</Button>)}
    </div>
    <textarea className="haven-input nb-text" value={content} onChange={(e) => setContent(e.target.value)} placeholder="Había una vez…" maxLength={200000} />
    {suggestion && <div className="lib-feedback"><div className="lib-feedback-head"><span className="lib-avatar">🤖</span><strong>Propuesta de IsaBot</strong></div>
      <div className="lib-md"><ReactMarkdown>{suggestion.text}</ReactMarkdown></div>
      <div className="nb-toolbar"><Button size="sm" onClick={apply}>{suggestion.action === "fix" ? "Reemplazar texto" : "Añadir al texto"}</Button><Button size="sm" variant="ghost" onClick={() => setSuggestion(null)}>Descartar</Button></div>
    </div>}
    <KdpPublisher workId={nb.id} title={title} genre={genre} text={content} authorName={nb.author_name} />
    <fieldset className="nb-status-pick"><legend>¿Cómo guardarla?</legend>
      {(Object.keys(STATUS_LABEL) as Status[]).map((s) => <label key={s} className={status === s ? "on" : ""}><input type="radio" name="st" checked={status === s} onChange={() => setStatus(s)} />{STATUS_LABEL[s]}</label>)}
    </fieldset>
    {status === "public" && nb.status !== "public" && <label className="lib-check"><input type="checkbox" checked={share} onChange={(e) => setShare(e.target.checked)} /> Compartir también en IsaSpace</label>}
    <div className="nb-toolbar">
      <Button disabled={!!busy} onClick={() => void persist()}>{busy === "save" ? "Guardando…" : "Guardar"}</Button>
      <Button variant="outline" onClick={() => void exportPdf()}><FileDown /> PDF</Button>
      <Button variant="ghost" onClick={() => void remove()}><Trash2 /> Eliminar</Button>
    </div>
  </DialogContent></Dialog>;
}
