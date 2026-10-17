import { describe, expect, it } from "vitest";
import { newsDescription } from "./news-description";

const story = { content: "A new chip was announced.", content_es: "Se anunció un nuevo chip.", summary: "Resumen del anuncio." };

describe("news descriptions", () => {
  it("shows the Spanish description when Español is selected", () => {
    expect(newsDescription(story, "es")).toBe("Se anunció un nuevo chip.");
  });
  it("shows the English description when Inglés is selected", () => {
    expect(newsDescription(story, "en")).toBe("A new chip was announced.");
  });
  it("uses the Spanish summary when the description is missing", () => {
    expect(newsDescription({ ...story, content_es: null }, "es")).toBe("Resumen del anuncio.");
  });
  it("does not label a Spanish summary as English", () => {
    expect(newsDescription({ ...story, content: null }, "en")).toBe("");
  });
});