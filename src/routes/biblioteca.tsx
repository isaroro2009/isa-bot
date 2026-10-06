import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { BookOpen, Search, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { DocumentViewer } from "@/components/DocumentViewer";
import { publications } from "@/lib/library";
import { listPdfs, savePdf, type PdfDoc } from "@/lib/pdf-gallery";
import { readDocument } from "@/lib/document-files";
import covers from "@/assets/library-covers.jpg";

export const Route = createFileRoute("/biblioteca")({
  head: () => ({ meta: [
    { title: "Biblioteca Virtual — Lecturas de IsaHaven" },
    { name: "description", content: "Explora publicaciones de bienestar, creatividad e inteligencia artificial y lee tus PDFs en la Biblioteca Virtual de IsaHaven." },
    { property: "og:title", content: "Biblioteca Virtual de IsaHaven" },
    { property: "og:description", content: "Un universo de lecturas y publicaciones digitales con visor integrado." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }
  ] }), component: Library
});

function Library() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("Todas");
  const [local, setLocal] = useState<PdfDoc[]>([]);
  const [selected, setSelected] = useState<(typeof publications)[number] | null>(null);
  const [pdf, setPdf] = useState<PdfDoc | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => { void listPdfs().then(setLocal).catch(() => setError("No se pudieron cargar los documentos de este dispositivo.")); }, []);
  const importPdf = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true); setError("");
    try {
      const data = await readDocument(file);
      if (!data.startsWith("data:application/pdf;")) throw new Error("Elige un archivo PDF.");
      await savePdf({ title: file.name.replace(/\.pdf$/i, ""), filename: file.name, base64: data.split(",")[1] });
      setLocal(await listPdfs()); setCategory("Mis documentos");
    } catch (err) { setError(err instanceof Error ? err.message : "No se pudo añadir el PDF."); }
    finally { setBusy(false); }
  };
  const matches = (title: string) => title.toLocaleLowerCase().includes(query.toLocaleLowerCase());
  const books = publications.filter((b) => (category === "Todas" || category === b.category) && matches(b.title));
  const docs = local.filter((b) => (category === "Todas" || category === "Mis documentos") && matches(b.title));
  return <main className="library-page">
    <div className="library-wrap">
      <Link to="/" className="library-back">← IsaHaven</Link>
      <header className="library-heading"><div><span className="library-eyebrow">LECTURAS EN ÓRBITA</span><h1>Biblioteca Virtual</h1><p>Bienestar, ideas y nuevos mundos por descubrir.</p></div><BookOpen aria-hidden="true" /></header>
      <div className="library-tools"><label className="library-search"><Search aria-hidden="true" /><input aria-label="Buscar libros" placeholder="Buscar una lectura…" value={query} onChange={(e) => setQuery(e.target.value)} /></label><Button asChild variant="outline"><label><Upload />{busy ? "Añadiendo…" : "Añadir PDF"}<input hidden type="file" accept=".pdf,application/pdf" disabled={busy} onChange={(e) => { void importPdf(e.target.files?.[0]); e.target.value = ""; }} /></label></Button></div>
      <div className="library-filters" aria-label="Categorías">{["Todas", "Bienestar", "Inteligencia artificial", "Creatividad", "Mis documentos"].map((c) => <Button key={c} variant={category === c ? "secondary" : "ghost"} aria-pressed={category === c} onClick={() => setCategory(c)}>{c}</Button>)}</div>
      {error && <p role="alert">{error}</p>}
      <p className="library-count">{books.length + docs.length} lecturas{category === "Mis documentos" ? " · guardadas en este dispositivo" : ""}</p>
      <div className="library-grid">
        {books.map((b) => <article key={b.id} className="library-book"><Button variant="ghost" className={`library-cover library-cover-${b.cover}`} aria-label={`Leer ${b.title}`} onClick={() => setSelected(b)}><img src={covers} width={1536} height={768} loading="lazy" alt="" /><span><small>ISAHAVEN · LECTURA BREVE</small><strong>{b.title}</strong></span></Button><span className="library-category">{b.category}</span><h2>{b.title}</h2><p>{b.description}</p><Button variant="link" onClick={() => setSelected(b)}><BookOpen /> Leer publicación</Button></article>)}
        {docs.map((d) => <article className="library-book" key={d.id}><Button variant="ghost" className="library-cover library-cover-local" onClick={() => setPdf(d)} aria-label={`Leer ${d.title}`}><BookOpen /><strong>{d.title}</strong><small>PDF · MIS DOCUMENTOS</small></Button><h2>{d.title}</h2><p>Documento guardado en este dispositivo.</p><Button variant="link" onClick={() => setPdf(d)}><BookOpen /> Abrir PDF</Button></article>)}
      </div>
      {!books.length && !docs.length && <p className="library-empty">No hay lecturas en esta selección.</p>}
    </div>
    <Dialog open={!!selected || !!pdf} onOpenChange={(open) => { if (!open) { setSelected(null); setPdf(null); } }}><DialogContent className="document-dialog"><DialogTitle>{selected?.title ?? pdf?.title}</DialogTitle><DialogDescription>{selected?.description ?? "Documento PDF"}</DialogDescription>{selected && <div className="library-reading">{selected.chapters.map(([heading, text]) => <section key={heading}><h2>{heading}</h2><p>{text}</p></section>)}<small>Lectura original de muestra · IsaHaven</small></div>}{pdf && <DocumentViewer key={pdf.id} data={`data:application/pdf;base64,${pdf.base64}`} title={pdf.title} />}</DialogContent></Dialog>
  </main>;
}