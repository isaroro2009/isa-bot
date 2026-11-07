import { BookStudio } from "@/components/BookStudio";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useCallback, useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import { ArrowUp, BookOpen, ImagePlus, LoaderCircle, Pencil, Plus, ShoppingCart, Sparkles, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { storeBooks, KDP_AUTHOR_URL, bookCheckoutUrl, type StoreBook } from "@/lib/library";
import { readingCoach } from "@/lib/library.functions";
import { bookChat } from "@/lib/projects.functions";
import { daysBetween, nextStreak, pagesPerDay, progressPercent, streakStatus, todayLocalISO } from "@/lib/reading-plan";
import { SmartNotebook } from "@/components/SmartNotebook";
import { PdfReader } from "@/components/PdfReader";
import { uploadUserFile, signedFileUrl, removeUserFile } from "@/lib/user-files";

export const Route = createFileRoute("/biblioteca")({
  head: () => ({ meta: [
    { title: "Biblioteca Virtual — Lee con IsaBot | IsaHaven" },
    { name: "description", content: "Sube tu libro o su portada, escribe lo que aprendes por capítulo y recibe preguntas de repaso de IsaBot para no abandonar la lectura." },
    { property: "og:title", content: "Biblioteca Virtual de IsaHaven" },
    { property: "og:description", content: "Tu diario de lectura acompañado por IsaBot, más libros en venta y alquiler." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: Library,
});

type Book = { id: string; title: string; author: string; cover_path: string | null; file_path: string | null; file_name: string | null; created_at: string };
type Note = { id: string; chapter: string; content: string; feedback: string | null; created_at: string };

function useSignedUrl(path: string | null) {
  const [url, setUrl] = useState("");
  useEffect(() => { let on = true; if (path) void signedFileUrl(path).then((u) => on && setUrl(u)).catch(() => undefined); return () => { on = false; }; }, [path]);
  return url;
}

function Cover({ book }: { book: Book }) {
  const url = useSignedUrl(book.cover_path);
  return url ? <img src={url} alt={`Portada de ${book.title}`} className="library-cover-img" /> : <span className="library-cover-fallback"><BookOpen /><strong>{book.title}</strong></span>;
}

function Library() {
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  const [books, setBooks] = useState<Book[]>([]);
  const [adding, setAdding] = useState(false);
  const [open, setOpen] = useState<Book | null>(null);
  const [story, setStory] = useState<StoreBook | null>(null);
  const [buying, setBuying] = useState<StoreBook | null>(null);
  const load = useCallback(async () => {
    const { data } = await supabase.from("library_books").select("id, title, author, cover_path, file_path, file_name, created_at").order("updated_at", { ascending: false });
    setBooks((data ?? []) as Book[]);
  }, []);
  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => { setSignedIn(!!data.session); if (data.session) void load(); });
  }, [load]);

  return <main className="library-page">
    <div className="library-wrap">
      <Link to="/" className="library-back">← IsaHaven</Link>
      <header className="library-heading"><div><span className="library-eyebrow">TU DIARIO DE LECTURA</span><h1>Biblioteca Virtual</h1><p>Sube tu libro o su portada, anota lo que aprendes y deja que IsaBot te acompañe hasta la última página.</p></div><BookOpen aria-hidden="true" /></header>

      <section aria-labelledby="mine">
        <div className="library-section-head"><h2 id="mine">Mis lecturas</h2>{signedIn && <Button onClick={() => setAdding(true)}><Plus /> Añadir libro</Button>}</div>
        {signedIn === false && <p className="library-empty">Para guardar tus libros y notas, <Link to="/auth" className="underline">entra a IsaHaven</Link>.</p>}
        {signedIn && !books.length && <p className="library-empty">Aún no tienes libros. Añade el PDF o solo la portada y el título del libro que estás leyendo.</p>}
        <div className="library-grid">
          {books.map((b) => <article key={b.id} className="library-book">
            <Button variant="ghost" className="library-cover" aria-label={`Abrir ${b.title}`} onClick={() => setOpen(b)}><Cover book={b} /></Button>
            <h3>{b.title}</h3>{b.author && <p>{b.author}</p>}
            <Button variant="link" onClick={() => setOpen(b)}><BookOpen /> Abrir diario</Button>
          </article>)}
        </div>
      </section>

      <SmartNotebook signedIn={signedIn} />

      <BookStudio signedIn={signedIn} />

      <section aria-labelledby="store" className="library-store">
        <div className="library-section-head"><h2 id="store">Tienda · Mis libros en Amazon KDP</h2><Button asChild variant="outline"><a href={KDP_AUTHOR_URL} target="_blank" rel="noopener noreferrer"><ShoppingCart /> Ver todos en Amazon</a></Button></div>
        <div className="library-grid">
          {storeBooks.map((b) => <article key={b.id} className="library-book">
            <Button variant="ghost" className="library-cover" aria-label={`Ver ${b.title}`} onClick={() => b.story && setStory(b)}><img src={b.cover} alt={`Portada de ${b.title}`} className="library-cover-img" /></Button>
            <h3>{b.title}</h3><p className="library-tagline">{b.tagline}</p><p>{b.description}</p>
            <div className="library-store-actions">
              {b.story && <Button variant="secondary" onClick={() => setStory(b)}><BookOpen /> Leer mini historia</Button>}
              <Button onClick={() => setBuying(b)}><ShoppingCart /> Comprar</Button>
              {b.rentUrl && <Button asChild variant="outline"><a href={b.rentUrl} target="_blank" rel="noopener noreferrer">{b.rentLabel ?? "Alquilar"}</a></Button>}
            </div>
          </article>)}
        </div>
      </section>
    </div>
    {adding && <AddBook onClose={() => setAdding(false)} onSaved={() => { setAdding(false); void load(); }} />}
    {story && <Dialog open onOpenChange={(o) => !o && setStory(null)}><DialogContent className="document-dialog library-story">
      <img src={story.cover} alt="" className="library-story-cover" />
      <DialogTitle>{story.title}</DialogTitle>
      <DialogDescription>{story.tagline}</DialogDescription>
      <div className="library-story-text">{(story.story ?? []).map((p, i) => <p key={i}>{p}</p>)}</div>
      <p className="library-tagline">¿Quieres saber cómo termina?</p>
      <Button asChild><a href={story.amazonUrl} target="_blank" rel="noopener noreferrer"><ShoppingCart /> Continuar en Amazon</a></Button>
    </DialogContent></Dialog>}
    {buying && <Dialog open onOpenChange={(o) => !o && setBuying(null)}><DialogContent className="library-buy">
      <img src={buying.cover} alt="" className="library-buy-cover" />
      <DialogTitle>{buying.title}</DialogTitle>
      <DialogDescription>¿Cómo quieres tu libro?</DialogDescription>
      <div className="library-buy-options">
        {(["print", "digital"] as const).map((f) => { const url = bookCheckoutUrl(buying.id, f); const label = f === "print" ? "📦 Libro impreso" : "📱 Libro digital"; const hint = f === "print" ? "Te llega a casa" : "Lo lees al instante"; return url
          ? <Button key={f} asChild className="library-buy-option"><a href={url} target="_blank" rel="noopener noreferrer"><strong>{label}</strong><span>{hint} · Pagar con Wompi</span></a></Button>
          : <Button key={f} disabled variant="outline" className="library-buy-option"><strong>{label}</strong><span>Próximamente</span></Button>; })}
      </div>
      <Button asChild variant="link"><a href={buying.amazonUrl} target="_blank" rel="noopener noreferrer">O cómpralo en Amazon</a></Button>
    </DialogContent></Dialog>}
    {open && <BookJournal book={open} onClose={() => setOpen(null)} onDeleted={() => { setOpen(null); void load(); }} onRenamed={() => void load()} />}
  </main>;
}

function AddBook({ onClose, onSaved }: { onClose: () => void; onSaved: () => void }) {
  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [cover, setCover] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return toast.error("Escribe el título del libro");
    setBusy(true);
    try {
      const [file_path, cover_path] = await Promise.all([file ? uploadUserFile(file, "books") : null, cover ? uploadUserFile(cover, "covers") : null]);
      const { error } = await supabase.from("library_books").insert({ title: title.trim(), author: author.trim(), file_path, cover_path, file_name: file?.name ?? null });
      if (error) throw new Error(error.message);
      toast.success("📚 Libro añadido"); onSaved();
    } catch (err) { toast.error(err instanceof Error ? err.message : "No se pudo guardar"); }
    finally { setBusy(false); }
  };
  return <Dialog open onOpenChange={(o) => !o && onClose()}><DialogContent>
    <DialogTitle>Añadir un libro</DialogTitle>
    <DialogDescription>Si tienes el libro en PDF, súbelo. Si no, sube su portada y escribe el título.</DialogDescription>
    <form onSubmit={save} className="library-form">
      <input className="haven-input" required placeholder="Título del libro" value={title} onChange={(e) => setTitle(e.target.value)} />
      <input className="haven-input" placeholder="Autor (opcional)" value={author} onChange={(e) => setAuthor(e.target.value)} />
      <label className="library-file"><Upload /> {file ? file.name : "Archivo del libro (PDF u otro, opcional)"}<input hidden type="file" onChange={(e) => setFile(e.target.files?.[0] ?? null)} /></label>
      <label className="library-file"><ImagePlus /> {cover ? cover.name : "Portada (imagen, opcional)"}<input hidden type="file" accept="image/*" onChange={(e) => setCover(e.target.files?.[0] ?? null)} /></label>
      <Button disabled={busy}>{busy ? "Guardando…" : "Guardar libro"}</Button>
    </form>
  </DialogContent></Dialog>;
}

type Prog = { total_pages: number | null; current_page: number; target_date: string | null; reading_streak: number; best_streak: number; last_read_date: string | null; reminder_enabled: boolean };
type ChatMsg = { id: string; role: string; content: string };

function BookJournal({ book, onClose, onDeleted, onRenamed }: { book: Book; onClose: () => void; onDeleted: () => void; onRenamed?: () => void }) {
  const coach = useServerFn(readingCoach);
  const [tab, setTab] = useState<"notes" | "chat" | "plan">("plan");
  const [notes, setNotes] = useState<Note[]>([]);
  const [chapter, setChapter] = useState("");
  const [content, setContent] = useState("");
  const [busy, setBusy] = useState("");
  const [reading, setReading] = useState(false);
  const [prog, setProg] = useState<Prog | null>(null);
  const fileUrl = useSignedUrl(book.file_path);
  const load = useCallback(async () => {
    const [{ data }, { data: p }] = await Promise.all([
      supabase.from("library_notes").select("id, chapter, content, feedback, created_at").eq("book_id", book.id).order("created_at"),
      supabase.from("library_books").select("total_pages, current_page, target_date, reading_streak, best_streak, last_read_date, reminder_enabled").eq("id", book.id).maybeSingle(),
    ]);
    setNotes((data ?? []) as Note[]); setProg(p as Prog | null);
  }, [book.id]);
  useEffect(() => { void load(); }, [load]);
  const ask = async (id: string) => {
    setBusy(id);
    try { await coach({ data: { noteId: id } }); await load(); }
    catch (err) { toast.error(err instanceof Error ? err.message : "IsaBot no pudo responder"); }
    finally { setBusy(""); }
  };
  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim()) return;
    setBusy("new");
    const { data, error } = await supabase.from("library_notes").insert({ book_id: book.id, chapter: chapter.trim(), content: content.trim() }).select("id").single();
    setBusy("");
    if (error || !data) return toast.error("No se pudo guardar la nota");
    setContent(""); await load(); void ask(data.id);
  };
  const remove = async () => {
    if (!confirm(`¿Eliminar "${book.title}" y sus notas?`)) return;
    await supabase.from("library_books").delete().eq("id", book.id);
    await Promise.all([book.file_path, book.cover_path].filter(Boolean).map((p) => removeUserFile(p!).catch(() => undefined)));
    onDeleted();
  };
  const [editing, setEditing] = useState(false);
  const [shownTitle, setShownTitle] = useState(book.title);
  const [title, setTitle] = useState(book.title);
  const rename = async () => {
    const t = title.trim();
    if (!t) return toast.error("El nombre no puede estar vacío");
    const { error } = await supabase.from("library_books").update({ title: t }).eq("id", book.id);
    if (error) return toast.error("No se pudo cambiar el nombre");
    setShownTitle(t); setEditing(false); onRenamed?.(); toast.success("✏️ Nombre actualizado");
  };
  const today = todayLocalISO();
  const status = prog ? streakStatus(prog.reading_streak, prog.last_read_date, today) : "none";
  return <Dialog open onOpenChange={(o) => !o && onClose()}><DialogContent className={`document-dialog library-journal${tab === "chat" ? " library-journal-chat" : ""}`}>
    <DialogTitle>{editing ? <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); void rename(); }}>
      <input className="haven-input" autoFocus value={title} maxLength={200} onChange={(e) => setTitle(e.target.value)} aria-label="Nombre del libro" />
      <Button size="sm" type="submit">Guardar</Button>
      <Button size="sm" type="button" variant="ghost" onClick={() => { setTitle(shownTitle); setEditing(false); }}>Cancelar</Button>
    </form> : <span className="flex items-center gap-2">{shownTitle}<Button size="sm" variant="ghost" aria-label="Editar nombre del libro" onClick={() => setEditing(true)}><Pencil /></Button></span>}</DialogTitle>
    <DialogDescription>{book.author || "Tu diario de lectura"} · {notes.length} notas{prog?.reading_streak ? ` · 🔥 ${prog.reading_streak} días` : ""}</DialogDescription>
    {prog?.reminder_enabled && status === "at-risk" && <div className="lib-alert">🔥 ¡Tu racha de {prog.reading_streak} días está en riesgo! Lee aunque sea 5 páginas hoy para no perderla.</div>}
    {prog?.reminder_enabled && status === "lost" && <div className="lib-alert">📖 Hace días que no lees este libro. ¡No lo abandones! Retómalo hoy con solo unas páginas.</div>}
    <div className="library-journal-actions">
      {book.file_path && <Button variant="outline" onClick={() => setReading((r) => !r)}><BookOpen /> {reading ? "Ocultar libro" : "Leer libro"}</Button>}
      <Button variant="ghost" onClick={() => void remove()}><Trash2 /> Eliminar</Button>
    </div>
    {reading && fileUrl && <PdfReader url={fileUrl} fileName={book.file_name} />}
    <div className="lib-tabs" role="tablist">
      <Button variant="ghost" role="tab" aria-selected={tab === "plan"} className={tab === "plan" ? "on" : ""} onClick={() => setTab("plan")}>📈 Avance y plan</Button>
      <Button variant="ghost" role="tab" aria-selected={tab === "notes"} className={tab === "notes" ? "on" : ""} onClick={() => setTab("notes")}>📝 Notas</Button>
      <Button variant="ghost" role="tab" aria-selected={tab === "chat"} className={tab === "chat" ? "on" : ""} onClick={() => setTab("chat")}>💬 Hablar con IsaBot</Button>
    </div>
    {tab === "plan" && prog && <ReadingPlan bookId={book.id} prog={prog} onChange={load} />}
    {tab === "chat" && <BookChat bookId={book.id} />}
    {tab === "notes" && <>
      <ol className="library-notes">
        {notes.map((n) => <li key={n.id}>
          <span className="library-chapter">{n.chapter || "Nota"}</span>
          <p>{n.content}</p>
          {n.feedback ? <div className="lib-feedback"><div className="lib-feedback-head"><span className="lib-avatar">🤖</span><strong>IsaBot te comenta</strong></div><div className="lib-md"><ReactMarkdown>{n.feedback}</ReactMarkdown></div></div>
            : <Button size="sm" variant="outline" disabled={!!busy} onClick={() => void ask(n.id)}><Sparkles /> {busy === n.id ? "IsaBot está leyendo…" : "Pedir feedback a IsaBot"}</Button>}
        </li>)}
      </ol>
      <form onSubmit={add} className="library-form">
        <input className="haven-input" placeholder="Capítulo o párrafo (ej. Capítulo 3)" value={chapter} onChange={(e) => setChapter(e.target.value)} maxLength={200} />
        <textarea className="haven-input" rows={4} required maxLength={8000} placeholder="¿Qué aprendiste, qué te gustó o qué te hizo pensar?" value={content} onChange={(e) => setContent(e.target.value)} />
        <Button disabled={!!busy}>{busy === "new" ? "Guardando…" : "Guardar y recibir feedback"}</Button>
      </form>
    </>}
  </DialogContent></Dialog>;
}

function ReadingPlan({ bookId, prog, onChange }: { bookId: string; prog: Prog; onChange: () => Promise<void> }) {
  const [total, setTotal] = useState(String(prog.total_pages ?? ""));
  const [target, setTarget] = useState(prog.target_date ?? "");
  const [page, setPage] = useState(String(prog.current_page || ""));
  const today = todayLocalISO();
  const pct = progressPercent(prog.total_pages, prog.current_page);
  const daily = prog.total_pages && prog.target_date ? pagesPerDay(prog.total_pages, prog.current_page, today, prog.target_date) : null;
  const daysLeft = prog.target_date ? daysBetween(today, prog.target_date) : null;
  const savePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    const t = parseInt(total, 10);
    if (!t || t < 1) return toast.error("Escribe cuántas páginas tiene el libro");
    await supabase.from("library_books").update({ total_pages: t, target_date: target || null }).eq("id", bookId);
    toast.success("¡Plan de lectura listo!"); await onChange();
  };
  const logRead = async (e: React.FormEvent) => {
    e.preventDefault();
    const p = parseInt(page, 10);
    if (Number.isNaN(p) || p < 0) return;
    const to = prog.total_pages ? Math.min(p, prog.total_pages) : p;
    const streak = nextStreak(prog.reading_streak, prog.last_read_date, today);
    await supabase.from("library_reading_log").insert({ book_id: bookId, from_page: prog.current_page, to_page: to, read_date: today });
    await supabase.from("library_books").update({ current_page: to, reading_streak: streak, best_streak: Math.max(streak, prog.best_streak), last_read_date: today }).eq("id", bookId);
    toast.success(prog.total_pages && to >= prog.total_pages ? "🎉 ¡Terminaste el libro!" : `🔥 Racha: ${streak} día${streak === 1 ? "" : "s"}`);
    await onChange();
  };
  const toggleReminder = async () => { await supabase.from("library_books").update({ reminder_enabled: !prog.reminder_enabled }).eq("id", bookId); await onChange(); };
  return <div className="lib-plan">
    <div className="lib-stats">
      <div><strong>{pct}%</strong><span>leído</span></div>
      <div><strong>{prog.current_page}{prog.total_pages ? `/${prog.total_pages}` : ""}</strong><span>páginas</span></div>
      <div><strong>🔥 {prog.reading_streak}</strong><span>racha (mejor {prog.best_streak})</span></div>
      <div><strong>{daily ?? "—"}</strong><span>págs/día</span></div>
    </div>
    <div className="lib-bar" aria-label={`Progreso ${pct}%`}><span style={{ width: `${pct}%` }} /></div>
    {daily !== null && <p className="lib-plan-msg">{daily === 0 ? "🎉 ¡Libro terminado!" : daysLeft !== null && daysLeft < 0 ? `Tu fecha meta ya pasó. Te faltan ${daily} páginas: ¡termínalo hoy o ajusta la meta!` : `Para terminar el ${prog.target_date} lee ${daily} páginas al día (${daysLeft! + 1} días restantes).`}</p>}
    <form onSubmit={logRead} className="lib-row"><label>¿En qué página vas hoy?<input className="haven-input" type="number" min={0} value={page} onChange={(e) => setPage(e.target.value)} /></label><Button>Registrar lectura de hoy</Button></form>
    <form onSubmit={savePlan} className="lib-row"><label>Páginas del libro<input className="haven-input" type="number" min={1} value={total} onChange={(e) => setTotal(e.target.value)} /></label><label>Terminar antes del<input className="haven-input" type="date" min={today} value={target} onChange={(e) => setTarget(e.target.value)} /></label><Button variant="outline">Armar plan</Button></form>
    <label className="lib-check"><input type="checkbox" checked={prog.reminder_enabled} onChange={() => void toggleReminder()} /> Recordarme mi racha para no abandonar el libro</label>
  </div>;
}

function BookChat({ bookId }: { bookId: string }) {
  const send = useServerFn(bookChat);
  const [msgs, setMsgs] = useState<ChatMsg[]>([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const messagesRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const input = inputRef.current;
    if (!input) return;
    input.style.height = "auto";
    input.style.height = `${Math.min(input.scrollHeight, 160)}px`;
  }, [text]);
  useEffect(() => {
    const messages = messagesRef.current;
    if (messages) messages.scrollTop = messages.scrollHeight;
  }, [msgs, busy]);
  const load = useCallback(async () => {
    const { data } = await supabase.from("library_book_chat").select("id, role, content").eq("book_id", bookId).order("created_at");
    setMsgs((data ?? []) as ChatMsg[]);
  }, [bookId]);
  useEffect(() => { void load(); }, [load]);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); const m = text.trim(); if (!m || busy) return;
    setText(""); setBusy(true); setMsgs((x) => [...x, { id: `t${Date.now()}`, role: "user", content: m }]);
    try { await send({ data: { bookId, message: m } }); } catch (err) { toast.error(err instanceof Error ? err.message : "IsaBot no pudo responder"); }
    finally { setBusy(false); void load(); }
  };
  return <div className="lib-chat">
    <div className="lib-chat-msgs" ref={messagesRef} role="log" aria-label="Conversación con IsaBot" aria-live="polite" aria-busy={busy}>
      {!msgs.length && !busy && <div className="lib-chat-welcome">
        <BookOpen aria-hidden="true" />
        <h2>¿Qué descubrimos en tu lectura?</h2>
        <div className="lib-chat-prompts">
          {["Ayúdame a entender una idea", "Analicemos un personaje", "Hazme preguntas de repaso"].map((prompt) => <Button key={prompt} variant="outline" size="sm" onClick={() => { setText(prompt); inputRef.current?.focus(); }}>{prompt}</Button>)}
        </div>
      </div>}
      {msgs.map((m) => <div key={m.id} className={`lib-bubble ${m.role}`}>{m.role === "assistant" ? <><span className="lib-chat-author"><Sparkles aria-hidden="true" /> IsaBot</span><div className="lib-md"><ReactMarkdown>{m.content}</ReactMarkdown></div></> : m.content}</div>)}
      {busy && <div className="lib-chat-thinking" role="status"><LoaderCircle aria-hidden="true" /> IsaBot está pensando…</div>}
    </div>
    <form onSubmit={submit} className="lib-chat-composer">
      <textarea ref={inputRef} rows={2} maxLength={4000} aria-label="Mensaje para IsaBot sobre el libro" placeholder="Escribe a IsaBot sobre tu libro…" value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); e.currentTarget.form?.requestSubmit(); } }} />
      <div className="lib-chat-composer-tools"><span><BookOpen aria-hidden="true" /> Tu lectura · IsaBot</span><Button type="submit" size="icon" className="lib-chat-send" aria-label="Enviar mensaje" title="Enviar mensaje" disabled={busy || !text.trim()}>{busy ? <LoaderCircle className="lib-chat-spinner" /> : <ArrowUp />}</Button></div>
    </form>
  </div>;
}
