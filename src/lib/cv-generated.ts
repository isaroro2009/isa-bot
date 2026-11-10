import { z } from "zod";

/** Structured CV produced by IsaBot from a chat prompt. */
export const GeneratedCv = z.object({
  name: z.string(),
  headline: z.string(),
  contact: z.string(),
  summary: z.string(),
  experience: z.array(z.object({ role: z.string(), organization: z.string(), period: z.string(), highlights: z.array(z.string()) })),
  education: z.array(z.object({ degree: z.string(), institution: z.string(), period: z.string() })),
  skills: z.array(z.string()),
  languages: z.array(z.string()),
  certificates: z.array(z.object({ title: z.string(), issuer: z.string() })),
  projects: z.array(z.object({ name: z.string(), description: z.string() })),
});
export type GeneratedCv = z.infer<typeof GeneratedCv>;

export const CvChatReply = z.object({ reply: z.string(), cv: GeneratedCv });
export type CvChatReply = z.infer<typeof CvChatReply>;

export const cvChatStorageKey = (userId: string) => `isahaven_cv_chat:${userId}`;
