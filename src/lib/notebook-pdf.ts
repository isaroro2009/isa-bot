import { buildIsaBotPdf } from "@/lib/pdf-template";

export async function downloadMarkdownPdf(title: string, content: string) {
  const pdf = await buildIsaBotPdf(title, content, { Fuente: "Cuaderno Inteligente · IsaHaven" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(pdf.blob);
  a.download = pdf.filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
