import { useServerFn } from "@tanstack/react-start";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Download } from "lucide-react";
import { listBookArtwork, selectBookArtwork } from "@/lib/editorial-chat.functions";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

export function BookArtworkGallery({ workId }: { workId: string }) {
  const list = useServerFn(listBookArtwork),
    select = useServerFn(selectBookArtwork);
  const client = useQueryClient();
  const { data: images = [], error } = useQuery({
    queryKey: ["book-artwork", workId],
    queryFn: () => list({ data: { workId } }),
  });
  if (error) return <p role="alert">{error.message}</p>;
  if (!images.length) return null;
  return (
    <section className="book-artwork">
      <h3>Imágenes del libro</h3>
      <div className="book-artwork-grid">
        {images.map((image) => (
          <figure key={image.id}>
            <img src={image.url} alt={image.prompt} />
            <figcaption>
              <label>
                <input
                  type="checkbox"
                  checked={image.include_in_pdf}
                  onChange={async (e) => {
                    try {
                      await select({ data: { id: image.id, include: e.target.checked } });
                      await client.invalidateQueries({ queryKey: ["book-artwork", workId] });
                    } catch (err) {
                      toast.error(
                        err instanceof Error ? err.message : "No se pudo guardar la selección.",
                      );
                    }
                  }}
                />{" "}
                Incluir en el PDF
              </label>
              <Button
                size="icon"
                variant="ghost"
                title="Descargar imagen"
                aria-label="Descargar imagen"
                onClick={async () => {
                  try {
                    const response = await fetch(image.url);
                    if (!response.ok) throw new Error();
                    const blob = await response.blob();
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement("a");
                    a.href = url;
                    a.download = `ilustracion-${image.id}.${blob.type.includes("png") ? "png" : "jpg"}`;
                    a.click();
                    setTimeout(() => URL.revokeObjectURL(url), 1000);
                  } catch {
                    toast.error("No se pudo descargar la imagen.");
                  }
                }}
              >
                <Download />
              </Button>
            </figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}
