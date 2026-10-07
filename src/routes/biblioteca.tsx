import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useCallback, useEffect, useState } from "react";
import ReactMarkdown from "react-markdown";
import { BookOpen, ImagePlus, Plus, ShoppingCart, Sparkles, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { storeBooks, KDP_AUTHOR_URL, type StoreBook } from "@/lib/library";
import { readingCoach } from "@/lib/library.functions";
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

      <section aria-labelledby="store" className="library-store">
        <div className="library-section-head"><h2 id="store">Tienda · Mis libros en Amazon KDP</h2><Button asChild variant="outline"><a href={KDP_AUTHOR_URL} target="_blank" rel="noopener noreferrer"><ShoppingCart /> Ver todos en Amazon</a></Button></div>
        <div className="library-grid">
          {storeBooks.map((b) => <article key={b.id} className="library-book">
            <Button variant="ghost" className="library-cover" aria-label={`Leer la mini historia de ${b.title}`} onClick={() => setStory(b)}><img src={b.cover} alt={`Portada de ${b.title}`} className="library-cover-img" /></Button>
            <h3>{b.title}</h3><p className="library-tagline">{b.tagline}</p><p>{b.description}</p>
            <div className="library-store-actions">
              <Button variant="secondary" onClick={() => setStory(b)}><BookOpen /> Leer mini historia</Button>
              <Button asChild><a href={b.amazonUrl} target="_blank" rel="noopener noreferrer"><ShoppingCart /> Comprar en Amazon</a></Button>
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
      <div className="library-story-text">{story.story.map((p, i) => <p key={i}>{p}</p>)}</div>
      <p className="library-tagline">¿Quieres saber cómo termina?</p>
      <Button asChild><a href={story.amazonUrl} target="_blank" rel="noopener noreferrer"><ShoppingCart /> Continuar en Amazon</a></Button>
    </DialogContent></Dialog>}
    {open && <BookJournal book={open} onClose={() => setOpen(null)} onDeleted={() => { setOpen(null); void load(); }} />}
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

function BookJournal({ book, onClose, onDeleted }: { book: Book; onClose: () => void; onDeleted: () => void }) {
  const coach = useServerFn(readingCoach);
  const [notes, setNotes] = useState<Note[]>([]);
  const [chapter, setChapter] = useState("");
  const [content, setContent] = useState("");
  const [busy, setBusy] = useState("");
  const [reading, setReading] = useState(false);
  const fileUrl = useSignedUrl(book.file_path);
  const load = useCallback(async () => {
    const { data } = await supabase.from("library_notes").select("id, chapter, content, feedback, created_at").eq("book_id", book.id).order("created_at");
    setNotes((data ?? []) as Note[]);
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
  return <Dialog open onOpenChange={(o) => !o && onClose()}><DialogContent className="document-dialog library-journal">
    <DialogTitle>{book.title}</DialogTitle>
    <DialogDescription>{book.author || "Tu diario de lectura"} · {notes.length} notas</DialogDescription>
    <div className="library-journal-actions">
      {book.file_path && <Button variant="outline" onClick={() => setReading((r) => !r)}><BookOpen /> {reading ? "Ocultar libro" : "Leer libro"}</Button>}
      <Button variant="ghost" onClick={() => void remove()}><Trash2 /> Eliminar</Button>
    </div>
    {reading && fileUrl && <iframe src={fileUrl} title={book.title} className="library-reader-frame" />}
    <ol className="library-notes">
      {notes.map((n) => <li key={n.id}>
        <span className="library-chapter">{n.chapter || "Nota"}</span>
        <p>{n.content}</p>
        {n.feedback ? <div className="library-feedback"><strong><Sparkles size={14} /> IsaBot</strong><ReactMarkdown>{n.feedback}</ReactMarkdown></div>
          : <Button size="sm" variant="outline" disabled={!!busy} onClick={() => void ask(n.id)}><Sparkles /> {busy === n.id ? "IsaBot está leyendo…" : "Pedir feedback a IsaBot"}</Button>}
      </li>)}
    </ol>
    <form onSubmit={add} className="library-form">
      <input className="haven-input" placeholder="Capítulo o párrafo (ej. Capítulo 3)" value={chapter} onChange={(e) => setChapter(e.target.value)} maxLength={200} />
      <textarea className="haven-input" rows={4} required maxLength={8000} placeholder="¿Qué aprendiste, qué te gustó o qué te hizo pensar?" value={content} onChange={(e) => setContent(e.target.value)} />
      <Button disabled={!!busy}>{busy === "new" ? "Guardando…" : "Guardar y recibir feedback"}</Button>
    </form>
  </DialogContent></Dialog>;
}
