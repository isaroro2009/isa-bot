import { describe, expect, it } from "vitest";
import { ManuscriptReviewSchema } from "./manuscript-review";

const review = {
  sellScore: 6,
  writingScore: 7,
  spellingScore: 8,
  verdict: "El manuscrito tiene potencial, pero las ventas no se pueden garantizar.",
  strengths: ["Personajes claros"],
  improvements: Array.from({ length: 9 }, (_, i) => `Sugerencia ${i + 1}`),
  spelling: [{ wrong: "Frase original con un error. ".repeat(8), right: "Frase corregida sin el error. ".repeat(8) }],
  illustrationPrompts: ["Una ciudad futurista"],
};

describe("manuscript review response validation", () => {
  it("retains nine improvements and complete corrections longer than 120 characters", () => {
    expect(ManuscriptReviewSchema.parse(review)).toEqual(review);
  });
  it("retains longer feedback across all editorial sections", () => {
    const extended = {
      ...review,
      verdict: "Opinión editorial. ".repeat(70),
      strengths: Array(7).fill("Fortaleza detallada. ".repeat(20)),
      improvements: ["Mejora detallada. ".repeat(25)],
      spelling: Array(26).fill(review.spelling[0]),
      illustrationPrompts: Array(7).fill("Escena detallada. ".repeat(30)),
    };
    expect(ManuscriptReviewSchema.parse(extended)).toEqual(extended);
  });
  it("rejects invalid scores and malformed corrections", () => {
    expect(ManuscriptReviewSchema.safeParse({ ...review, sellScore: 11 }).success).toBe(false);
    expect(ManuscriptReviewSchema.safeParse({ ...review, spelling: [{ wrong: "error" }] }).success).toBe(false);
  });
});