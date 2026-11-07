import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { CvFields } from "./cv";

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