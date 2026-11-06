import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";

type Doc = { numPages: number; getPage: (n: number) => Promise<any>; destroy: () => void };

/** Renders a PDF page by page on a canvas so it works on phones and with private storage files. */
export function PdfReader({ url, fileName }: { url: string; fileName?: string | null }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const [doc, setDoc] = useState<Doc | null>(null);
  const [page, setPage] = useState(1);
  const [error, setError] = useState(false);
  const isPdf = !fileName || /\.pdf$/i.test(fileName);

  useEffect(() => {
    if (!isPdf) return;
    let alive = true;
    let loaded: Doc | null = null;
    (async () => {
      try {
        const pdfjs = await import("pdfjs-dist");
        const worker = await import("pdfjs-dist/build/pdf.worker.min.mjs?url");
        pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
        const bytes = new Uint8Array(await (await fetch(url)).arrayBuffer());
        loaded = (await pdfjs.getDocument({ data: bytes }).promise) as unknown as Doc;
        if (alive) setDoc(loaded);
      } catch { if (alive) setError(true); }
    })();
    return () => { alive = false; loaded?.destroy(); };
  }, [url, isPdf]);

  useEffect(() => {
    if (!doc || !canvas.current) return;
    let task: any;
    (async () => {
      const p = await doc.getPage(page);
      const width = box.current?.clientWidth || 600;
      const base = p.getViewport({ scale: 1 });
      const dpr = window.devicePixelRatio || 1;
      const viewport = p.getViewport({ scale: (width / base.width) * dpr });
      const c = canvas.current!;
      c.width = viewport.width; c.height = viewport.height;
      c.style.width = `${width}px`;
      task = p.render({ canvasContext: c.getContext("2d")!, viewport, canvas: c });
      await task.promise.catch(() => undefined);
    })();
    return () => task?.cancel?.();
  }, [doc, page]);

  if (!isPdf || error) return <div className="library-reader-fallback">
    <p>{error ? "No pudimos mostrar este archivo aquí." : "Este archivo no es PDF."}</p>
    <Button asChild variant="outline"><a href={url} target="_blank" rel="noopener noreferrer">Abrir archivo</a></Button>
  </div>;

  return <div className="library-reader" ref={box}>
    {!doc && <p className="library-reader-loading"><LoaderCircle className="animate-spin" /> Abriendo libro…</p>}
    <canvas ref={canvas} />
    {doc && <div className="library-reader-nav">
      <Button size="icon" variant="outline" aria-label="Página anterior" disabled={page <= 1} onClick={() => setPage((n) => n - 1)}><ChevronLeft /></Button>
      <span>Página {page} de {doc.numPages}</span>
      <Button size="icon" variant="outline" aria-label="Página siguiente" disabled={page >= doc.numPages} onClick={() => setPage((n) => n + 1)}><ChevronRight /></Button>
    </div>}
  </div>;
}
