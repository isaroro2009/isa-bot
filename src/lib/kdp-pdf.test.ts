import { describe, expect, it } from "vitest";
import { buildKdpPdf, cleanForPdf, isChapterHeading } from "./kdp-pdf";

describe("PDF para KDP", () => {
  it("quita emojis que las fuentes del PDF no pueden imprimir", () => {
    expect(cleanForPdf("Hola 🎃 niña **valiente**")).toBe("Hola  niña valiente");
  });
  it("reconoce capítulos para empezarlos en página nueva", () => {
    expect(isChapterHeading("Capítulo 1: El bosque")).toBe(true);
    expect(isChapterHeading("# Capítulo 2")).toBe(true);
    expect(isChapterHeading("Había una vez")).toBe(false);
  });
  it("cada capítulo abre su propia página después de portadilla y créditos", async () => {
    const text = "Capítulo 1\nHabía una vez una niña.\nCapítulo 2\nY colorín colorado.";
    const { pages, blob } = await buildKdpPdf({ title: "Prueba", author: "Isa", text, trim: "6x9", images: [] });
    expect(pages).toBe(4);
    expect(blob.size).toBeGreaterThan(1000);
  });
});
