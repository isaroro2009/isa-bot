import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { BookUp, Download, ImagePlus, LoaderCircle, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { reviewManuscript, type ManuscriptReview } from "@/lib/creative-ai.functions";
import { studioAiImage } from "@/lib/studio.functions";
import { buildKdpPdf, KDP_TRIMS, type KdpTrim } from "@/lib/kdp-pdf";
import {
  createEditorialChat,
  listBookArtwork,
  listEditorialChats,
} from "@/lib/editorial-chat.functions";
import { Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { BookArtworkGallery } from "@/components/BookArtworkGallery";

/** Herramientas de publicación KDP que viven dentro de cada obra del Cuaderno. */
export function KdpPublisher({
  workId,
  title,
  genre,
  text,
  authorName,
  initialReview = null,
  hideChatLink = false,
}: {
  workId: string;
  title: string;
  genre: string;
  text: string;
  authorName: string;
  initialReview?: ManuscriptReview | null;
  hideChatLink?: boolean;
}) {
  const review = useServerFn(reviewManuscript);
  const createChat = useServerFn(createEditorialChat),
    listArt = useServerFn(listBookArtwork),
    navigate = useNavigate();
  const listChats = useServerFn(listEditorialChats);
  const genImage = useServerFn(studioAiImage);
  const [open, setOpen] = useState(false);
  const { data: threads = [] } = useQuery({
    queryKey: ["work-editorial-chats", workId],
    queryFn: () => listChats({ data: { workId } }),
    enabled: !hideChatLink && open,
  });
  const [author, setAuthor] = useState(authorName);
  const [trim, setTrim] = useState<KdpTrim>(genre.includes("infantil") ? "8.5x8.5" : "6x9");
  const [result, setResult] = useState<ManuscriptReview | null>(initialReview);
  const [images, setImages] = useState<string[]>([]);
  const [busy, setBusy] = useState<"review" | "images" | "pdf" | null>(null);
  const [pdf, setPdf] = useState<{ url: string; name: string; pages: number } | null>(null);
  useEffect(
    () => () => {
      if (pdf) URL.revokeObjectURL(pdf.url);
    },
    [pdf],
  );
  useEffect(() => {
    setResult(initialReview);
    setImages([]);
    setPdf(null);
  }, [workId, initialReview]);

  async function runReview() {
    if (text.trim().length < 200) {
      toast("Escribe al menos un párrafo largo (200 letras) para que IsaBot opine.");
      return;
    }
    setBusy("review");
    try {
      setResult(
        await review({ data: { title: title || "Sin título", genre, text: text.slice(0, 60000) } }),
      );
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "IsaBot no pudo revisar la obra.");
    } finally {
      setBusy(null);
    }
  }

  async function runImages() {
    const prompts = result?.illustrationPrompts ?? [];
    if (!prompts.length) {
      toast("Primero pide la opinión de IsaBot para elegir las escenas.");
      return;
    }
    setBusy("images");
    const out: string[] = [];
    try {
      for (const p of prompts.slice(0, 4)) {
        const r = await genImage({
          data: {
            prompt: `Ilustración de libro ${genre} "${title}", estilo cálido y profesional, sin texto: ${p}`,
          },
        });
        if (r.image) {
          out.push(r.image);
          setImages([...out]);
        } else if (r.error) {
          toast.error(r.error);
          break;
        }
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "No se pudieron crear las ilustraciones.");
    } finally {
      setBusy(null);
    }
  }

  async function makePdf() {
    if (!text.trim()) {
      toast("La obra está vacía.");
      return;
    }
    setBusy("pdf");
    try {
      const savedImages = await listArt({ data: { workId } });
      const { blob, pages } = await buildKdpPdf({
        title: title || "Sin título",
        author,
        text,
        trim,
        images: [...images, ...savedImages.filter((i) => i.include_in_pdf).map((i) => i.url)],
      });
      const name = `${(title || "libro").replace(/[^\p{L}\p{N}\- ]+/gu, "").trim() || "libro"}-KDP-${trim}.pdf`;
      if (pdf) URL.revokeObjectURL(pdf.url);
      const url = URL.createObjectURL(blob);
      setPdf({ url, name, pages });
      const a = document.createElement("a");
      a.href = url;
      a.download = name;
      document.body.appendChild(a);
      a.click();
      a.remove();
      toast.success(`📕 PDF listo: ${pages} páginas`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "No se pudo crear el PDF.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <section className="kdp-panel" aria-label="Publicar en Amazon KDP">
      <Button
        type="button"
        variant="outline"
        className="kdp-panel-toggle"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        <BookUp /> {open ? "Ocultar publicación en Amazon KDP" : "Publicar en Amazon KDP"}
      </Button>
      {open && (
        <div className="kdp-panel-body">
          {!hideChatLink && !!threads.length && (
            <nav className="editorial-threads" aria-label="Chats guardados de esta obra">
              {threads.map((t, i) => (
                <Button asChild variant="ghost" key={t.id}>
                  <Link to="/biblioteca/chat/$threadId" params={{ threadId: t.id }}>
                    {t.title === "Chat editorial" ? `Chat ${i + 1}` : t.title}
                  </Link>
                </Button>
              ))}
            </nav>
          )}
          <div className="studio-fields">
            <input
              className="haven-input"
              value={author}
              onChange={(e) => setAuthor(e.target.value)}
              placeholder="Nombre de autora o autor"
              aria-label="Autor"
            />
            <select
              className="haven-input"
              value={trim}
              onChange={(e) => setTrim(e.target.value as KdpTrim)}
              aria-label="Tamaño del libro"
            >
              {(Object.keys(KDP_TRIMS) as KdpTrim[]).map((t) => (
                <option key={t} value={t}>
                  {KDP_TRIMS[t].label}
                </option>
              ))}
            </select>
          </div>
          <div className="library-store-actions">
            {!hideChatLink && (
              <Button
                type="button"
                variant="secondary"
                disabled={!!busy}
                onClick={async () => {
                  if (!text.trim()) {
                    toast("Escribe tu historia antes de abrir el chat.");
                    return;
                  }
                  try {
                    const id = await createChat({
                      data: { workId, title: title || "Sin título", genre, text, review: result },
                    });
                    await navigate({ to: "/biblioteca/chat/$threadId", params: { threadId: id } });
                  } catch (e) {
                    toast.error(e instanceof Error ? e.message : "No se pudo abrir el chat.");
                  }
                }}
              >
                Hablar con IsaBot sobre esta obra
              </Button>
            )}
            <Button type="button" onClick={() => void runReview()} disabled={!!busy}>
              {busy === "review" ? <LoaderCircle className="animate-spin" /> : <Sparkles />} Opinión
              de IsaBot
            </Button>
            <Button
              type="button"
              variant="secondary"
              onClick={() => void runImages()}
              disabled={!!busy || !result}
            >
              {busy === "images" ? <LoaderCircle className="animate-spin" /> : <ImagePlus />} Crear
              ilustraciones
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => void makePdf()}
              disabled={!!busy}
            >
              {busy === "pdf" ? <LoaderCircle className="animate-spin" /> : <Download />} PDF listo
              para KDP
            </Button>
          </div>
          {pdf && (
            <p className="kdp-ready">
              📕 Tu PDF tiene {pdf.pages} páginas.{" "}
              <a href={pdf.url} download={pdf.name} target="_blank" rel="noopener noreferrer">
                Descargar PDF
              </a>
              {pdf.pages < 24 && " · Amazon KDP pide mínimo 24 páginas para libros impresos."}
            </p>
          )}
          {result && (
            <div className="studio-review">
              <div className="studio-scores">
                <span>
                  📈 Venta <b>{result.sellScore}/10</b>
                </span>
                <span>
                  ✍️ Escritura <b>{result.writingScore}/10</b>
                </span>
                <span>
                  🔤 Ortografía <b>{result.spellingScore}/10</b>
                </span>
              </div>
              <p>{result.verdict}</p>
              {!!result.strengths.length && (
                <>
                  <h4>Lo que funciona</h4>
                  <ul>
                    {result.strengths.map((s, i) => (
                      <li key={i}>{s}</li>
                    ))}
                  </ul>
                </>
              )}
              {!!result.improvements.length && (
                <>
                  <h4>Para mejorar</h4>
                  <ul>
                    {result.improvements.map((s, i) => (
                      <li key={i}>{s}</li>
                    ))}
                  </ul>
                </>
              )}
              {!!result.spelling.length && (
                <>
                  <h4>Ortografía</h4>
                  <ul>
                    {result.spelling.map((s, i) => (
                      <li key={i}>
                        <s>{s.wrong}</s> → <b>{s.right}</b>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </div>
          )}
          {!!images.length && (
            <div className="studio-images">
              {images.map((src, i) => (
                <img key={i} src={src} alt={`Ilustración ${i + 1}`} />
              ))}
            </div>
          )}
          {!hideChatLink && <BookArtworkGallery workId={workId} />}
        </div>
      )}
    </section>
  );
}
