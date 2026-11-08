import { describe, it, expect } from "vitest";
import { applyDocumentEdit } from "./writing-document";

describe("Studio document edits", () => {
  it("adds a chat chapter without deleting the existing story", () => {
    expect(
      applyDocumentEdit("Capítulo 1\nOryon despertó.", {
        mode: "append",
        text: "Capítulo 2\nLumo llegó.",
        fragment: null,
      }),
    ).toBe("Capítulo 1\nOryon despertó.\n\nCapítulo 2\nLumo llegó.");
  });
  it("replaces only the exact selected fragment", () => {
    expect(
      applyDocumentEdit("Lumo llego. Aria sonrió.", {
        mode: "replaceFragment",
        text: "Lumo llegó.",
        fragment: "Lumo llego.",
      }),
    ).toBe("Lumo llegó. Aria sonrió.");
  });
  it("rejects missing fragments without overwriting the story", () => {
    expect(() =>
      applyDocumentEdit("Original", {
        mode: "replaceFragment",
        text: "Cambio",
        fragment: "Ausente",
      }),
    ).toThrow();
  });
  it("replaces the full text when explicit replacement is selected", () => {
    expect(
      applyDocumentEdit("Anterior", { mode: "replace", text: "Nueva historia", fragment: null }),
    ).toBe("Nueva historia");
  });
});
