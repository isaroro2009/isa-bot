import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { loadPdf } from "@/lib/document-files";

export function DocumentViewer({ data, title }: { data: string; title: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const isPdf = data.startsWith("data:application/pdf;");
  useEffect(() => {
    if (!isPdf) return;
    let cancelled = false;
    let cleanup: (() => void) | undefined;
    setLoading(true); setError("");
    void (async () => {
      const { pdf, destroy } = await loadPdf(data);
      cleanup = () => { void destroy(); };
      if (cancelled) { cleanup(); return; }
      setTotal(pdf.numPages);
      const pdfPage = await pdf.getPage(page);
      const target = canvas.current;
      const ctx = target?.getContext("2d");
      if (!target || !ctx || cancelled) return;
      const base = pdfPage.getViewport({ scale: 1 });
      const viewport = pdfPage.getViewport({ scale: Math.min(2, 1100 / base.width) });
      target.width = viewport.width; target.height = viewport.height;
      await pdfPage.render({ canvas: target, canvasContext: ctx, viewport }).promise;
      if (!cancelled) setLoading(false);
    })().catch(() => { if (!cancelled) { setError("No se pudo abrir este PDF. Puede estar dañado o protegido con contraseña."); setLoading(false); } });
    return () => { cancelled = true; cleanup?.(); };
  }, [data, page, isPdf]);
  return <div className="document-viewer">
    <div className="document-toolbar">
      {isPdf && <><Button variant="ghost" size="icon" aria-label="Página anterior" disabled={page <= 1 || loading} onClick={() => setPage(page - 1)}><ChevronLeft /></Button><span>{page} / {total || "…"}</span><Button variant="ghost" size="icon" aria-label="Página siguiente" disabled={page >= total || loading} onClick={() => setPage(page + 1)}><ChevronRight /></Button></>}
      <Button asChild variant="outline"><a href={data} download={`${title}.${isPdf ? "pdf" : data.startsWith("data:image/png") ? "png" : "jpg"}`}><Download /> Descargar</a></Button>
    </div>
    {error && <p role="alert">{error}</p>}
    {isPdf ? <><p role="status" hidden={!loading}>Abriendo PDF…</p><canvas ref={canvas} aria-label={title} /></> : <img src={data} alt={title} />}
  </div>;
}