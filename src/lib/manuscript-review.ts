import { z } from "zod";

export const ManuscriptReviewSchema = z.object({
  sellScore: z.number().min(0).max(10),
  writingScore: z.number().min(0).max(10),
  spellingScore: z.number().min(0).max(10),
  // Editorial feedback is variable-length: never discard complete corrections.
  verdict: z.string().min(1),
  strengths: z.array(z.string()),
  improvements: z.array(z.string()),
  spelling: z.array(z.object({ wrong: z.string(), right: z.string() })),
  illustrationPrompts: z.array(z.string()),
});

export type ManuscriptReview = z.infer<typeof ManuscriptReviewSchema>;