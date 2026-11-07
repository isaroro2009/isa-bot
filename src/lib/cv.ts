import { z } from "zod";

export const CvFields = z.object({ name: z.string(), headline: z.string(), contact: z.string(), summary: z.string(), experience: z.string(), skills: z.string() });
export type CvFields = z.infer<typeof CvFields>;
export type CvData = CvFields & { fileName?: string; fileData?: string; filePath?: string; fileSize?: number; sourceText?: string; preview?: string };
export const CvReview = z.object({ fields: CvFields, feedback: z.string(), changes: z.array(z.string()) });
export type CvReview = z.infer<typeof CvReview>;
export const emptyCv: CvFields = { name: "", headline: "", contact: "", summary: "", experience: "", skills: "" };
export function applyCvProposal(original: CvData, proposal: CvFields): CvData {
  return { ...original, ...proposal, name: original.name.trim() || proposal.name, contact: original.contact.trim() || proposal.contact };
}
export const cvStorageKey = (userId: string) => `isahaven_cv:${userId}`;