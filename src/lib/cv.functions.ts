import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { CvFields } from "./cv";

const Cv = z.any();
export const chatCvBuilder = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({
    prompt: z.string().min(1).max(4000),
    history: z.array(z.object({ role: z.enum(["user", "assistant"]), text: z.string().max(4000) })).max(20),
    current: Cv.nullable(),
    sourceText: z.string().max(30000),
  }).parse(input))
  .handler(async ({ data, context }) => {
    const { GeneratedCv } = await import("./cv-generated");
    const current = data.current ? GeneratedCv.safeParse(data.current) : null;
    const { data: certificates } = await context.supabase.from("museum_certificates").select("title, issuer").eq("user_id", context.userId).eq("valid", true);
    const { chatCv } = await import("./ai/cv-chat.server");
    return chatCv({ ...data, current: current?.success ? current.data : null, certificates: (certificates ?? []).map((c) => ({ title: c.title, issuer: c.issuer ?? "" })) });
  });

export const improveCv = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({
    cv: CvFields.extend({ sourceText: z.string().max(30000).optional(), preview: z.string().max(2000000).regex(/^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/).optional() }),
    target: z.string().max(500),
  }).parse(input))
  .handler(async ({ data, context }) => {
    const { data: certificates } = await context.supabase.from("museum_certificates").select("title").eq("user_id", context.userId).eq("valid", true);
    const { reviewCv } = await import("./ai/cv-responses.server");
    return reviewCv({ ...data, certificates: (certificates ?? []).map((c) => c.title) });
  });