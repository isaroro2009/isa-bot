import { describe, it, expect } from "vitest";
import { editorialInstructions, type EditorialThread } from "./editorial-chat";

describe("editorial context isolation", () => {
  const thread = {
    id: "a",
    work_id: "book-a",
    title: "Chat editorial",
    manuscript_title: "Historia A",
    genre: "novela",
    manuscript: "Lumo descubre Oryon.",
    review: {
      sellScore: 4,
      writingScore: 7,
      spellingScore: 8,
      verdict: "Mejorar el conflicto",
      strengths: [],
      improvements: [],
      spelling: [],
      illustrationPrompts: [],
    },
    messages: [],
  } satisfies EditorialThread;
  it("includes the exact manuscript and editorial verdict for this work", () => {
    const instructions = editorialInstructions(thread);
    expect(instructions).toContain("Lumo descubre Oryon.");
    expect(instructions).toContain("Mejorar el conflicto");
    expect(
      editorialInstructions({ ...thread, manuscript: "Otro libro", review: null }),
    ).not.toContain("Lumo descubre Oryon.");
  });
});
