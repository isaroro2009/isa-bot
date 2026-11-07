export type KdpTrim = "6x9" | "8.5x8.5";
export const KDP_TRIMS: Record<KdpTrim, { w: number; h: number; label: string }> = {
  "6x9": { w: 6, h: 9, label: "Novela / relato · 6 × 9 in" },
  "8.5x8.5": { w: 8.5, h: 8.5, label: "Cuento ilustrado · 8.5 × 8.5 in" },
};

/** Standard PDF fonts only cover Latin text; drop emoji and markdown marks so jsPDF never prints garbage. */
export function cleanForPdf(s: string) {
  return s
    .replace(/[\u{1F000}-\u{1FFFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}]/gu, "")
    .replace(/\*\*|__|`/g, "")
    .replace(/^\s*[-*]\s+/, "• ")
    .replace(/[^\x09\x0A\x0D\x20-\x7E\xA0-\xFF\u2013\u2014\u2018\u2019\u201C\u201D\u2022\u2026]/g, "")
    .trim();
}

export function isChapterHeading(p: string) {
  return /^#{1,3}\s+/.test(p) || /^(cap[ií]tulo|chapter|parte|pr[oó]logo|ep[ií]logo)\b/i.test(p);
}

async function toJpeg(src: string): Promise<string> {
  const img = new Image();
  img.crossOrigin = "anonymous";
  img.src = src;
  await img.decode();
  const c = document.createElement("canvas");
  c.width = img.naturalWidth; c.height = img.naturalHeight;
  const ctx = c.getContext("2d");
  if (!ctx) throw new Error("No se pudo preparar la ilustración");
  ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, c.width, c.height);
  ctx.drawImage(img, 0, 0);
  return c.toDataURL("image/jpeg", 0.92);
}

export async function buildKdpPdf({ title, author, text, trim, images }: { title: string; author: string; text: string; trim: KdpTrim; images: string[] }) {
  const { jsPDF } = await import("jspdf");
  const { w, h } = KDP_TRIMS[trim];
  const doc = new jsPDF({ unit: "in", format: [w, h], orientation: w > h ? "landscape" : "portrait" });
  const mOut = 0.5, mIn = 0.75, mTop = 0.75, mBot = 0.75;
  const fontSize = trim === "6x9" ? 11 : 14;
  const lh = (fontSize * 1.5) / 72;
  const safeTitle = cleanForPdf(title) || "Sin título";

  // Portadilla + reverso con créditos
  doc.setFont("times", "bold"); doc.setFontSize(26);
  doc.text(doc.splitTextToSize(safeTitle, w - 2) as string[], w / 2, h * 0.38, { align: "center" });
  doc.setFont("times", "normal"); doc.setFontSize(14);
  if (author.trim()) doc.text(cleanForPdf(author), w / 2, h * 0.55, { align: "center" });
  doc.addPage();
  doc.setFontSize(8);
  doc.text(`© ${new Date().getFullYear()} ${cleanForPdf(author)}. Todos los derechos reservados.`.replace(/\s+\./, "."), mIn, h - 1);

  const jpgs: string[] = [];
  for (const src of images) { try { jpgs.push(await toJpeg(src)); } catch { /* ilustración no disponible */ } }

  const paras = text.replace(/\r/g, "").split(/\n+/).map(cleanForPdf).filter(Boolean);
  const imgEvery = jpgs.length ? Math.max(1, Math.floor(paras.length / (jpgs.length + 1))) : Infinity;
  let page = 2;
  let y = h;
  const newPage = () => {
    doc.addPage(); page += 1; y = mTop;
    doc.setFont("times", "normal"); doc.setFontSize(9);
    doc.text(String(page), w / 2, h - 0.4, { align: "center" });
    doc.setFontSize(fontSize);
  };
  // Páginas impares a la derecha: margen interior (lomo) a la izquierda.
  const left = () => (page % 2 === 1 ? mIn : mOut);
  const putImage = (data: string) => {
    newPage();
    const size = Math.min(w - mIn - mOut, h - mTop - mBot);
    doc.addImage(data, "JPEG", (w - size) / 2, (h - size) / 2, size, size);
    y = h;
  };
  let imgIdx = 0;
  doc.setFont("times", "normal"); doc.setFontSize(fontSize);
  paras.forEach((p, i) => {
    if (isChapterHeading(p)) {
      newPage(); y = mTop + 1;
      doc.setFont("times", "bold"); doc.setFontSize(fontSize + 6);
      doc.text(doc.splitTextToSize(p.replace(/^#+\s*/, ""), w - 2) as string[], w / 2, y, { align: "center" });
      y += 0.8;
      doc.setFont("times", "normal"); doc.setFontSize(fontSize);
      return;
    }
    const lines = doc.splitTextToSize(p, w - mIn - mOut) as string[];
    for (const line of lines) { if (y + lh > h - mBot) newPage(); doc.text(line, left(), y); y += lh; }
    y += lh * 0.4;
    if ((i + 1) % imgEvery === 0 && imgIdx < jpgs.length) putImage(jpgs[imgIdx++]);
  });
  while (imgIdx < jpgs.length) putImage(jpgs[imgIdx++]);
  return { blob: doc.output("blob"), pages: doc.getNumberOfPages() };
}
