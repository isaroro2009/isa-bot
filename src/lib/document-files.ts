export const DOCUMENT_LIMIT = 5 * 1024 * 1024;
export const DOCUMENT_ACCEPT = ".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png";

export function fileDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("No se pudo leer el archivo."));
    reader.readAsDataURL(file);
  });
}

export function validateDocumentData(value: string): boolean {
  const match = /^data:(application\/pdf|image\/jpeg|image\/png);base64,([A-Za-z0-9+/]+={0,2})$/.exec(value);
  if (!match || match[2].length % 4 !== 0 || match[2].length > Math.ceil(DOCUMENT_LIMIT / 3) * 4) return false;
  try {
    const bytes = atob(match[2]);
    if (!bytes.length || bytes.length > DOCUMENT_LIMIT) return false;
    if (match[1] === "application/pdf") return bytes.startsWith("%PDF-");
    if (match[1] === "image/png") return bytes.startsWith("\x89PNG\r\n\x1a\n");
    return bytes.startsWith("\xff\xd8\xff");
  } catch { return false; }
}

export async function readDocument(file: File): Promise<string> {
  if (file.size > DOCUMENT_LIMIT) throw new Error("El archivo no puede superar 5 MB.");
  const data = await fileDataUrl(file);
  if (!validateDocumentData(data)) throw new Error("Elige un archivo PDF, JPG, JPEG o PNG válido.");
  return data;
}

export async function loadPdf(data: string) {
  const pdfjs = await import("pdfjs-dist");
  const worker = await import("pdfjs-dist/build/pdf.worker.min.mjs?url");
  pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
  const bytes = Uint8Array.from(atob(data.split(",")[1]), (c) => c.charCodeAt(0));
  const task = pdfjs.getDocument({ data: bytes });
  const pdf = await task.promise;
  return { pdf, destroy: () => task.destroy() };
}

export async function certificatePreview(data: string): Promise<string> {
  if (!data.startsWith("data:application/pdf;")) return data;
  const { pdf, destroy } = await loadPdf(data);
  try {
    const page = await pdf.getPage(1);
    const base = page.getViewport({ scale: 1 });
    const viewport = page.getViewport({ scale: Math.min(2, 1400 / Math.max(base.width, base.height)) });
    const canvas = document.createElement("canvas");
    canvas.width = Math.ceil(viewport.width); canvas.height = Math.ceil(viewport.height);
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("No se pudo crear la vista previa.");
    await page.render({ canvasContext: ctx, canvas, viewport }).promise;
    return canvas.toDataURL("image/jpeg", 0.8);
  } finally { await destroy(); }
}