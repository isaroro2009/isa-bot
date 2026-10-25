import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const GATEWAY = "https://ai.gateway.lovable.dev";
const MODEL = "google/gemini-omni-1.1-flash";

const directorSchema = {
  type: "object",
  properties: { prompt: { type: "string" }, title: { type: "string" } },
  required: ["prompt", "title"],
  additionalProperties: false,
};

function key() {
  const k = process.env.LOVABLE_API_KEY;
  if (!k) throw new Error("Falta configurar la IA de video.");
  return k;
}

async function gatewayError(res: Response) {
  const body = (await res.json().catch(() => null)) as { message?: string } | null;
  const msg = body?.message ?? `Error ${res.status}`;
  if (res.status === 402) return new Error("No hay créditos de IA suficientes para crear el video.");
  if (res.status === 429) return new Error("Hay muchos videos en cola. Intenta de nuevo en un momento.");
  return new Error(msg);
}

/** IsaBot acts as film director: rewrites the idea into a cinematic prompt, then starts one video job. */
export const startVideo = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({
      idea: z.string().min(5).max(2000),
      style: z.enum(["cinematic", "commercial", "explainer", "animation", "social"]),
      aspect: z.enum(["16:9", "9:16"]),
      duration: z.number().int().min(4).max(10),
    }).parse(d),
  )
  .handler(async ({ data }) => {
    const { askJson } = await import("@/lib/ai/stream-json.server");
    const styles: Record<string, string> = {
      cinematic: "cinematic film look, anamorphic lens, dramatic lighting, shallow depth of field, film grain",
      commercial: "premium brand commercial, polished studio lighting, smooth dolly moves, hero product framing",
      explainer: "clean modern explainer, clear visual storytelling, crisp motion, readable on-screen text",
      animation: "high-end 3D animated short, Pixar-like quality, expressive characters, soft global illumination",
      social: "vertical social reel, dynamic energetic pacing, bold hook in the first second, trendy look",
    };
    const directed = await askJson<{ prompt: string; title: string }>(
      [
        {
          role: "system",
          content:
            "You are a professional film director writing a single prompt for an AI video model. Write in English, max 900 characters. Describe subject, setting, ONE camera move, lighting, mood, timed beats with timecodes like [0-3s], and direct the soundtrack in plain words (music style, ambience). If text must appear on screen, quote it exactly (keep Spanish wording). Add 'Consider micro-detail, expression and timing.' Keep it family-friendly. Never depict real public figures. Also return a short Spanish title.",
        },
        { role: "user", content: `Idea (Spanish): ${data.idea}\nStyle: ${styles[data.style]}\nDuration: ${data.duration}s\nAspect: ${data.aspect}` },
      ],
      { name: "video_direction", schema: directorSchema },
    );

    const res = await fetch(`${GATEWAY}/v1/videos`, {
      method: "POST",
      headers: { Authorization: `Bearer ${key()}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: MODEL,
        input: directed.prompt,
        response_format: { type: "video", resolution: "720p", duration: `${data.duration}s`, aspect_ratio: data.aspect },
      }),
    });
    if (!res.ok) throw await gatewayError(res);
    const job = (await res.json()) as { id: string };
    return { jobId: job.id, title: directed.title, prompt: directed.prompt };
  });

/** Polls the job; when finished, saves the MP4 in the user's private folder and returns a signed link. */
export const checkVideo = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ jobId: z.string().min(3).max(200) }).parse(d))
  .handler(async ({ data, context }) => {
    const path = `${context.userId}/videos/${data.jobId.replace(/[^\w-]/g, "_")}.mp4`;
    const bucket = context.supabase.storage.from("isahaven-files");
    const existing = await bucket.createSignedUrl(path, 3600);
    if (existing.data?.signedUrl) return { status: "completed" as const, url: existing.data.signedUrl, progress: 100 };

    const res = await fetch(`${GATEWAY}/v1/videos/${encodeURIComponent(data.jobId)}`, {
      headers: { Authorization: `Bearer ${key()}` },
    });
    if (!res.ok) throw await gatewayError(res);
    const job = (await res.json()) as { status: string; progress?: number; error?: { message?: string } };
    if (job.status === "failed") return { status: "failed" as const, error: job.error?.message ?? "No se pudo crear el video.", progress: 0 };
    if (job.status !== "completed") return { status: "pending" as const, progress: job.progress ?? 0 };

    const dl = await fetch(`${GATEWAY}/v1/videos/${encodeURIComponent(data.jobId)}/content`, {
      headers: { Authorization: `Bearer ${key()}` },
    });
    if (!dl.ok) throw new Error("No se pudo descargar el video.");
    const bytes = new Uint8Array(await dl.arrayBuffer());
    const up = await bucket.upload(path, bytes, { contentType: "video/mp4", upsert: true });
    if (up.error) throw new Error(`No se pudo guardar el video: ${up.error.message}`);
    const signed = await bucket.createSignedUrl(path, 3600);
    return { status: "completed" as const, url: signed.data?.signedUrl ?? "", progress: 100 };
  });
