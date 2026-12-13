import type { DesignDoc } from "./studio-model";

export function downloadDataUrl(dataUrl: string, filename: string) {
  const a = document.createElement("a");
  a.href = dataUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

/** Dibuja un documento de diseño y devuelve el PNG (miniaturas y exportación rápida). */
export async function renderDesignToPng(doc: DesignDoc, maxSide = 1600): Promise<string> {
  const { renderDesign } = await import("./design-render");
  return renderDesign(doc, { maxSide });
}

/** Imprime HTML en una ventana nueva para guardarlo como PDF. */
export function printHtml(title: string, bodyHtml: string, extraCss = "") {
  const win = window.open("", "_blank", "width=900,height=1200");
  if (!win) {
    alert("Tu navegador bloqueó la ventana de impresión. Permite las ventanas emergentes e intenta de nuevo.");
    return;
  }
  win.document.write(`<!doctype html><html lang="es"><head><meta charset="utf-8"><title>${title}</title>
<style>
  body{font-family:system-ui,-apple-system,'Segoe UI',sans-serif;color:#3d2450;padding:48px;line-height:1.6;}
  h1,h2,h3{color:#6b3fa0;}
  img{max-width:100%;}
  @page{margin:16mm;}
  ${extraCss}
</style></head><body>${bodyHtml}</body></html>`);
  win.document.close();
  win.focus();
  setTimeout(() => win.print(), 400);
}

export function toCsv(rows: string[][]): string {
  return rows
    .map((r) => r.map((c) => (/[",\n]/.test(c) ? `"${c.replace(/"/g, '""')}"` : c)).join(","))
    .join("\n");
}

export function downloadText(text: string, filename: string, mime = "text/plain") {
  const blob = new Blob([text], { type: `${mime};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  downloadDataUrl(url, filename);
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("no se pudo leer el archivo"));
    reader.readAsDataURL(file);
  });
}
