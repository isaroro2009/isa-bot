import { useEffect, useState } from "react";
import { Download, LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { buildKdpPdf, type KdpTrim } from "@/lib/kdp-pdf";
import type { BookArtwork } from "@/lib/editorial-chat";

export type ChatPdfSnapshot = {
  kind: "book-pdf";
  title: string;
  text: string;
  trim: KdpTrim;
  author: string;
  artworkIds: string[];
};
export function ChatBookPdf({
  snapshot,
  artwork,
  ready,
}: {
  snapshot: ChatPdfSnapshot;
  artwork: BookArtwork[];
  ready: boolean;
}) {
  const [file, setFile] = useState<{ url: string; pages: number } | null>(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const sources = snapshot.artworkIds.map((id) => artwork.find((a) => a.id === id)?.url);
  const sourceKey = JSON.stringify(sources);
  useEffect(() => {
    if (!ready) return;
    if (sources.some((s) => !s)) {
      setError("No se pudo abrir una ilustración seleccionada. Vuelve a abrir el chat.");
      return;
    }
    let active = true;
    let url: string | undefined;
    setError("");
    setFile(null);
    void buildKdpPdf({ ...snapshot, images: sources.filter((s): s is string => Boolean(s)) })
      .then(({ blob, pages }) => {
        if (!active) return;
        url = URL.createObjectURL(blob);
        setFile({ url, pages });
      })
      .catch((e) => {
        if (active) setError(e instanceof Error ? e.message : "No se pudo generar el PDF.");
      });
    return () => {
      active = false;
      if (url) URL.revokeObjectURL(url);
    };
    // Signed image URLs are tracked by sourceKey, not the gallery array identity.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [snapshot, sourceKey, ready, attempt]);
  const name = `${snapshot.title.replace(/[^\p{L}\p{N}\- ]+/gu, "").trim() || "libro"}-KDP-${snapshot.trim}.pdf`;
  return (
    <div className="chat-book-pdf">
      <strong>{snapshot.title} · PDF</strong>
      {file ? (
        <>
          <span>
            {file.pages} páginas · {snapshot.trim} in · Interior sin sangrado
          </span>
          <Button asChild variant="outline">
            <a href={file.url} download={name}>
              <Download /> Descargar PDF final
            </a>
          </Button>
          {file.pages < 24 && (
            <small>
              Este interior tiene menos de las 24 páginas mínimas de KDP. La cubierta se entrega
              aparte.
            </small>
          )}
        </>
      ) : error ? (
        <>
          <p role="alert">{error}</p>
          <Button variant="outline" onClick={() => setAttempt((a) => a + 1)}>
            Reintentar PDF
          </Button>
        </>
      ) : (
        <span>
          <LoaderCircle className="inline animate-spin" /> Preparando PDF…
        </span>
      )}
    </div>
  );
}
