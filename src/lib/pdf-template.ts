/**
 * 📄 Motor de PDF profesional de IsaBot (cliente).
 * Vectorial (texto seleccionable y nítido a cualquier zoom), negritas en línea,
 * jerarquía de títulos, citas, viñetas/numeración, "Página X de Y" y metadatos.
 */

export type IsaPdfResult = {
  blob: Blob;
  dataUrl: string;
  base64: string;
  filename: string;
  /** Texto original (markdown) usado para generar el PDF. */
  text: string;
};

type Rgb = [number, number, number];
const INK: Rgb = [40, 34, 52];
const MUTED: Rgb = [128, 118, 140];
const PINK: Rgb = [214, 86, 156];
const VIOLET: Rgb = [100, 58, 160];
const SOFT: Rgb = [249, 244, 251];

/** Las fuentes estándar del PDF solo cubren Latin-1: quitamos emojis/símbolos que saldrían como basura. */
function safe(s: string): string {
  return s
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/[–—]/g, "-")
    .replace(/…/g, "...")
    .replace(/[•●▪]/g, "-")
    .replace(/[^\x09\x0A\x0D\x20-\x7E\xA0-\xFF]/g, "")
    .replace(/[ \t]{2,}/g, " ");
}

type Run = { text: string; bold: boolean; italic: boolean };

function parseInline(text: string): Run[] {
  const runs: Run[] = [];
  const re = /(\*\*[^*]+\*\*|__[^_]+__|\*[^*]+\*|`[^`]+`)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    if (m.index > last) runs.push({ text: text.slice(last, m.index), bold: false, italic: false });
    const t = m[0];
    if (t.startsWith("**") || t.startsWith("__")) runs.push({ text: t.slice(2, -2), bold: true, italic: false });
    else if (t.startsWith("`")) runs.push({ text: t.slice(1, -1), bold: false, italic: false });
    else runs.push({ text: t.slice(1, -1), bold: false, italic: true });
    last = m.index + t.length;
  }
  if (last < text.length) runs.push({ text: text.slice(last), bold: false, italic: false });
  return runs.filter((r) => r.text.length);
}

export async function buildIsaBotPdf(title: string, content: string, meta?: Record<string, string>): Promise<IsaPdfResult> {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ unit: "pt", format: "a4", compress: true, putOnlyUsedFonts: true });
  const cleanTitle = safe(title).trim() || "Documento de IsaBot";
  doc.setProperties({ title: cleanTitle, author: "IsaBot", creator: "IsaBot - IsaRoRo Studio", subject: cleanTitle });

  const W = doc.internal.pageSize.getWidth();
  const H = doc.internal.pageSize.getHeight();
  const M = 56;
  const width = W - M * 2;
  const BOTTOM = H - 70;
  let y = 0;

  const color = (c: Rgb) => doc.setTextColor(c[0], c[1], c[2]);
  const font = (bold: boolean, italic = false) =>
    doc.setFont("helvetica", bold && italic ? "bolditalic" : bold ? "bold" : italic ? "italic" : "normal");

  const drawCover = () => {
    const hH = 150;
    const steps = 120;
    const from: Rgb = [236, 128, 184];
    const to: Rgb = [74, 60, 128];
    for (let i = 0; i < steps; i++) {
      const t = i / (steps - 1);
      doc.setFillColor(
        Math.round(from[0] + (to[0] - from[0]) * t),
        Math.round(from[1] + (to[1] - from[1]) * t),
        Math.round(from[2] + (to[2] - from[2]) * t),
      );
      doc.rect((W / steps) * i, 0, W / steps + 0.6, hH, "F");
    }
    // Destellos decorativos
    doc.setFillColor(255, 255, 255);
    for (const [cx, cy, r] of [[W - 40, 22, 2.2], [W - 28, 128, 1.4], [W - 120, 136, 1.8], [W - 220, 16, 1.2]] as const)
      doc.circle(cx, cy, r, "F");
    // Emblema
    doc.circle(M + 22, 62, 22, "F");
    color(PINK);
    font(true);
    doc.setFontSize(17);
    doc.text("IB", M + 22, 68, { align: "center" });
    // Título
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(22);
    const tl = (doc.splitTextToSize(cleanTitle, width - 64) as string[]).slice(0, 2);
    tl.forEach((l, i) => doc.text(l, M + 56, 58 + i * 26));
    font(false);
    doc.setFontSize(10);
    doc.text("IsaBot  ·  Documento profesional", M + 56, 58 + tl.length * 26 + 2);
    y = hH + 40;
  };

  const drawSmallHeader = () => {
    doc.setFillColor(PINK[0], PINK[1], PINK[2]);
    doc.rect(0, 0, W, 4, "F");
    font(true);
    doc.setFontSize(8.5);
    color(MUTED);
    doc.text(cleanTitle.slice(0, 80), M, 30);
    doc.text("IsaBot", W - M, 30, { align: "right" });
    doc.setDrawColor(236, 222, 240);
    doc.setLineWidth(0.6);
    doc.line(M, 38, W - M, 38);
    y = 66;
  };

  const ensure = (need: number) => {
    if (y + need > BOTTOM) {
      doc.addPage();
      drawSmallHeader();
    }
  };

  /** Escribe texto con negritas/cursivas en línea y ajuste de línea real por palabra. */
  const writeRich = (text: string, x: number, maxW: number, size: number, lh: number, base: Rgb, forceBold = false) => {
    doc.setFontSize(size);
    const words: Run[] = [];
    for (const r of parseInline(safe(text)))
      for (const w of r.text.split(/(\s+)/)) if (w) words.push({ ...r, text: w, bold: r.bold || forceBold });
    let line: Run[] = [];
    let lw = 0;
    const flush = () => {
      ensure(lh);
      doc.setFontSize(size);
      let cx = x;
      while (line.length && /^\s+$/.test(line[line.length - 1].text)) line.pop();
      for (const r of line) {
        font(r.bold, r.italic);
        color(r.bold && !forceBold ? VIOLET : base);
        doc.text(r.text, cx, y);
        cx += doc.getTextWidth(r.text);
      }
      y += lh;
      line = [];
      lw = 0;
    };
    for (const w of words) {
      font(w.bold, w.italic);
      const ww = doc.getTextWidth(w.text);
      if (lw + ww > maxW && line.length && !/^\s+$/.test(w.text)) flush();
      if (!line.length && /^\s+$/.test(w.text)) continue;
      line.push(w);
      lw += ww;
    }
    if (line.length) flush();
  };

  drawCover();

  // Ficha de metadatos
  const rows = Object.entries({
    Fecha: new Date().toLocaleDateString("es-CO", { year: "numeric", month: "long", day: "numeric" }),
    Documento: cleanTitle.slice(0, 70),
    ...(meta ?? {}),
  });
  const boxH = rows.length * 18 + 18;
  doc.setFillColor(SOFT[0], SOFT[1], SOFT[2]);
  doc.setDrawColor(238, 220, 236);
  doc.roundedRect(M, y - 20, width, boxH, 10, 10, "FD");
  doc.setFillColor(PINK[0], PINK[1], PINK[2]);
  doc.rect(M, y - 20 + 10, 3, boxH - 20, "F");
  doc.setFontSize(9.5);
  for (const [k, v] of rows) {
    font(true);
    color(PINK);
    doc.text(safe(k), M + 16, y);
    font(false);
    color(INK);
    doc.text((doc.splitTextToSize(safe(v), width - 130) as string[])[0] ?? "", M + 110, y);
    y += 18;
  }
  y += 30;

  const lines = content.split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i].trimEnd();
    if (!raw.trim()) {
      y += 7;
      continue;
    }
    const h = raw.match(/^\s*(#{1,4})\s*(.+)$/);
    if (h) {
      const level = h[1].length;
      const size = level === 1 ? 17 : level === 2 ? 14 : 12;
      ensure(size + 48); // evita títulos huérfanos al final de la página
      y += level <= 2 ? 10 : 4;
      writeRich(h[2].replace(/\*\*/g, ""), M, width, size, size + 5, level <= 2 ? VIOLET : INK, true);
      if (level <= 2) {
        doc.setDrawColor(PINK[0], PINK[1], PINK[2]);
        doc.setLineWidth(1.4);
        doc.line(M, y - size + 6, M + 42, y - size + 6);
        y += 8;
      }
      y += 4;
      continue;
    }
    if (/^\s*(-{3,}|\*{3,})\s*$/.test(raw)) {
      ensure(20);
      doc.setDrawColor(236, 222, 240);
      doc.setLineWidth(0.8);
      doc.line(M, y, W - M, y);
      y += 18;
      continue;
    }
    const quote = raw.match(/^\s*>\s?(.*)$/);
    if (quote) {
      ensure(30);
      const start = y - 12;
      writeRich(quote[1], M + 18, width - 30, 10.5, 15.5, MUTED);
      doc.setFillColor(PINK[0], PINK[1], PINK[2]);
      doc.rect(M + 4, start, 2.5, y - start - 6, "F");
      y += 6;
      continue;
    }
    const bullet = raw.match(/^(\s*)[-*•]\s+(.+)$/);
    const num = raw.match(/^(\s*)(\d+)[.)]\s+(.+)$/);
    if (bullet || num) {
      const indent = Math.min(((bullet ?? num)![1].length >> 1) * 14, 42);
      ensure(16);
      font(true);
      doc.setFontSize(10.5);
      color(PINK);
      if (bullet) {
        doc.setFillColor(PINK[0], PINK[1], PINK[2]);
        doc.circle(M + indent + 4, y - 3.5, 2, "F");
      } else doc.text(`${num![2]}.`, M + indent, y);
      writeRich(bullet ? bullet[2] : num![3], M + indent + 18, width - indent - 18, 10.5, 15.5, INK);
      y += 3;
      continue;
    }
    writeRich(raw, M, width, 10.5, 15.5, INK);
    y += 5;
  }

  // Pie con "Página X de Y"
  const total = doc.getNumberOfPages();
  for (let p = 1; p <= total; p++) {
    doc.setPage(p);
    doc.setDrawColor(236, 222, 240);
    doc.setLineWidth(0.6);
    doc.line(M, H - 46, W - M, H - 46);
    font(false);
    doc.setFontSize(8.5);
    color(MUTED);
    doc.text("Generado por IsaBot - isarorostudio.com", M, H - 30);
    doc.text(`Página ${p} de ${total}`, W - M, H - 30, { align: "right" });
  }

  const blob = doc.output("blob") as Blob;
  const dataUrl = doc.output("datauristring") as string;
  const base64 = dataUrl.split(",")[1] ?? "";
  const filename = `${cleanTitle.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "isabot"}.pdf`;
  return { blob, dataUrl, base64, filename, text: content };
}
