import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Download, ImagePlus, LoaderCircle, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { reviewManuscript, type ManuscriptReview } from "@/lib/creative-ai.functions";
import { studioAiImage } from "@/lib/studio.functions";

type Trim = "6x9" | "8.5x8.5";
const TRIMS: Record<Trim, { w: number; h: number; label: string }> = {
  "6x9": { w: 6, h: 9, label: "Novela / relato · 6 × 9 in" },
  "8.5x8.5": { w: 8.5, h: 8.5, label: "Cuento ilustrado · 8.5 × 8.5 in" },
};
const DRAFT_KEY = "isahaven-kdp-draft";

export function BookStudio({ signedIn }: { signedIn: boolean | null }) {
  const review = useServerFn(reviewManuscript);
  const genImage = useServerFn(studioAiImage);
  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState("");
  const [genre, setGenre] = useState("Cuento");
  const [trim, setTrim] = useState<Trim>("6x9");
  const [text, setText] = useState("");
  const [result, setResult] = useState<ManuscriptReview | null>(null);
  const [images, setImages] = useState<string[]>([]);
  const [busy, setBusy] = useState<"review" | "images" | "pdf" | null>(null);

  useEffect(() => {
    try {
      const d = JSON.parse(localStorage.getItem(DRAFT_KEY) ?? "null");
      if (d) { setTitle(d.title ?? ""); setAuthor(d.author ?? ""); setGenre(d.genre ?? "Cuento"); setTrim(d.trim ?? "6x9"); setText(d.text ?? ""); }
    } catch { /* borrador dañado */ }
  }, []);
  useEffect(() => {
    const t = setTimeout(() => localStorage.setItem(DRAFT_KEY, JSON.stringify({ title, author, genre, trim, text })), 500);
    return () => clearTimeout(t);
  }, [title, author, genre, trim, text]);

  const words = text.trim() ? text.trim().split(/\s+/).length : 0;

  async function runReview() {
    if (!title.trim() || text.trim().length < 200) { toast("Escribe un título y al menos un párrafo largo (200 letras)."); return; }
    setBusy("review");
    try { setResult(await review({ data: { title, genre, text: text.slice(0, 60000) } })); }
    catch (e) { toast.error(e instanceof Error ? e.message : "IsaBot no pudo revisar el libro."); }
    finally { setBusy(null); }
  }

  async function runImages() {
    const prompts = result?.illustrationPrompts ?? [];
    if (!prompts.length) { toast("Primero pide la opinión de IsaBot para elegir las escenas."); return; }
    setBusy("images");
    const out: string[] = [];
    for (const p of prompts.slice(0, 4)) {
      const r = await genImage({ data: { prompt: `Ilustración de libro ${genre.toLowerCase()} "${title}", estilo cálido y profesional, sin texto: ${p}` } });
      if (r.image) { out.push(r.image); setImages([...out]); } else if (r.error) { toast.error(r.error); break; }
    }
    setBusy(null);
  }

  async function makePdf() {
    if (!title.trim() || !text.trim()) { toast("Falta el título o el texto."); return; }
    setBusy("pdf");
    try {
      const { jsPDF } = await import("jspdf");
      const { w, h } = TRIMS[trim];
      const doc = new jsPDF({ unit: "in", format: [w, h] });
      const mOut = 0.5, mIn = 0.75, mTop = 0.75, mBot = 0.75;
      const fontSize = trim === "6x9" ? 11 : 14, lh = (fontSize * 1.5) / 72;
      // Portadilla
      doc.setFont("times", "bold"); doc.setFontSize(26);
      doc.text(doc.splitTextToSize(title, w - 2), w / 2, h * 0.38, { align: "center" });
      doc.setFont("times", "normal"); doc.setFontSize(14);
      if (author) doc.text(author, w / 2, h * 0.55, { align: "center" });
      doc.addPage(); // reverso en blanco con créditos
      doc.setFontSize(8); doc.text(`© ${new Date().getFullYear()} ${author || ""}. Todos los derechos reservados.`, mIn, h - 1);

      const paras = text.replace(/\r/g, "").split(/\n{2,}|\n/).map((p) => p.trim()).filter(Boolean);
      const imgEvery = images.length ? Math.max(1, Math.floor(paras.length / (images.length + 1))) : Infinity;
      let page = 2, y = h;
      const newPage = () => { doc.addPage(); page += 1; y = mTop; doc.setFont("times", "normal"); doc.setFontSize(9); doc.text(String(page), w / 2, h - 0.4, { align: "center" }); doc.setFontSize(fontSize); };
      const left = () => (page % 2 === 1 ? mIn : mOut);
      let imgIdx = 0;
      paras.forEach((p, i) => {
        const isHeading = /^(cap[ií]tulo|chapter|parte)\b/i.test(p) || p.startsWith("#");
        if (isHeading) { newPage(); y = mTop + 1; doc.setFont("times", "bold"); doc.setFontSize(fontSize + 6); doc.text(p.replace(/^#+\s*/, ""), w / 2, y, { align: "center" }); y += 0.6; doc.setFont("times", "normal"); doc.setFontSize(fontSize); return; }
        const lines = doc.splitTextToSize(p, w - mIn - mOut) as string[];
        for (const line of lines) { if (y + lh > h - mBot) newPage(); doc.text(line, left(), y); y += lh; }
        y += lh * 0.4;
        if ((i + 1) % imgEvery === 0 && imgIdx < images.length) {
          newPage();
          const size = Math.min(w - mIn - mOut, h - mTop - mBot);
          doc.addImage(images[imgIdx++], "PNG", (w - size) / 2, (h - size) / 2, size, size);
          y = h;
        }
      });
      while (imgIdx < images.length) { newPage(); const s = Math.min(w - 1.25, h - 1.5); doc.addImage(images[imgIdx++], "PNG", (w - s) / 2, (h - s) / 2, s, s); }
      if (doc.getNumberOfPages() < 24) toast("Aviso: Amazon KDP pide mínimo 24 páginas para libros impresos.");
      doc.save(`${title.replace(/[^\w\- ]+/g, "").trim() || "libro"}-KDP-${trim}.pdf`);
    } catch (e) { toast.error(e instanceof Error ? e.message : "No se pudo crear el PDF."); }
    finally { setBusy(null); }
  }

  return <section aria-labelledby="studio" className="library-studio">
    <div className="library-section-head"><h2 id="studio">Taller editorial · Maqueta tu libro para Amazon KDP</h2></div>
    {!signedIn ? <p className="library-empty">Entra a IsaHaven para usar el taller editorial.</p> : <>
      <div className="studio-fields">
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Título del libro" aria-label="Título" />
        <input value={author} onChange={(e) => setAuthor(e.target.value)} placeholder="Nombre de autora o autor" aria-label="Autor" />
        <select value={genre} onChange={(e) => setGenre(e.target.value)} aria-label="Tipo de historia">
          {["Cuento", "Cuento infantil", "Novela", "Relato", "Poesía", "Fantasía", "Misterio", "Romance"].map((g) => <option key={g}>{g}</option>)}
        </select>
        <select value={trim} onChange={(e) => setTrim(e.target.value as Trim)} aria-label="Tamaño">
          {(Object.keys(TRIMS) as Trim[]).map((t) => <option key={t} value={t}>{TRIMS[t].label}</option>)}
        </select>
      </div>
      <textarea className="studio-text" value={text} onChange={(e) => setText(e.target.value)} placeholder={"Escribe o pega tu historia aquí.\nEmpieza cada capítulo con «Capítulo 1…» para que salga en página nueva."} />
      <p className="library-tagline">{words.toLocaleString("es")} palabras · se guarda solo en este dispositivo</p>
      <div className="library-store-actions">
        <Button onClick={runReview} disabled={!!busy}>{busy === "review" ? <LoaderCircle className="animate-spin" /> : <Sparkles />} Opinión de IsaBot</Button>
        <Button variant="secondary" onClick={runImages} disabled={!!busy || !result}>{busy === "images" ? <LoaderCircle className="animate-spin" /> : <ImagePlus />} Crear ilustraciones</Button>
        <Button variant="outline" onClick={makePdf} disabled={!!busy}>{busy === "pdf" ? <LoaderCircle className="animate-spin" /> : <Download />} PDF listo para KDP</Button>
      </div>
      {result && <div className="studio-review">
        <div className="studio-scores">
          <span>📈 Venta <b>{result.sellScore}/10</b></span><span>✍️ Escritura <b>{result.writingScore}/10</b></span><span>🔤 Ortografía <b>{result.spellingScore}/10</b></span>
        </div>
        <p>{result.verdict}</p>
        {!!result.strengths.length && <><h4>Lo que funciona</h4><ul>{result.strengths.map((s, i) => <li key={i}>{s}</li>)}</ul></>}
        {!!result.improvements.length && <><h4>Para mejorar</h4><ul>{result.improvements.map((s, i) => <li key={i}>{s}</li>)}</ul></>}
        {!!result.spelling.length && <><h4>Ortografía</h4><ul>{result.spelling.map((s, i) => <li key={i}><s>{s.wrong}</s> → <b>{s.right}</b></li>)}</ul></>}
      </div>}
      {!!images.length && <div className="studio-images">{images.map((src, i) => <img key={i} src={src} alt={`Ilustración ${i + 1}`} />)}</div>}
    </>}
  </section>;
}
