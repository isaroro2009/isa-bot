import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { findInappropriate, KID_SAFE_MESSAGE } from "@/lib/content-filter";

/** Publishes a finished video from the caller's private folder into the public gallery. */
export const publishVideo = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({
    jobId: z.string().min(3).max(200),
    title: z.string().trim().min(1).max(80),
    description: z.string().max(300),
    prompt: z.string().max(4000),
    aspect: z.enum(["16:9", "9:16"]),
    remixOf: z.string().uuid().nullable().optional(),
  }).parse(d))
  .handler(async ({ data, context }) => {
    if (findInappropriate(`${data.title}\n${data.description}`)) throw new Error(KID_SAFE_MESSAGE);
    const path = `${context.userId}/videos/${data.jobId.replace(/[^\w-]/g, "_")}.mp4`;
    const exists = await context.supabase.storage.from("isahaven-files").createSignedUrl(path, 60);
    if (!exists.data?.signedUrl) throw new Error("Ese video aún no está listo.");
    const { data: prof } = await context.supabase.from("profiles").select("display_name").eq("id", context.userId).maybeSingle();
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: row, error } = await supabaseAdmin.from("isa_videos").insert({
      user_id: context.userId, author_name: prof?.display_name ?? "Creador", title: data.title,
      description: data.description, prompt: data.prompt, storage_path: path, aspect: data.aspect, remix_of: data.remixOf ?? null,
      is_published: true,
    }).select("id").single();
    if (error) throw new Error(error.message);
    return { id: row.id };
  });

/** Public list of gallery videos with short-lived playback links (only for published rows). */
export const listPublicVideos = createServerFn({ method: "GET" })
  .inputValidator((d) => z.object({ sort: z.enum(["votes", "created_at"]) }).parse(d))
  .handler(async ({ data }) => {
    const key = process.env["SUPABASE_PUBLISHABLE_KEY"]!;
    const publicClient = createClient<Database>(process.env["SUPABASE_URL"]!, key, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: { fetch: (input, init) => {
        const headers = new Headers(init?.headers);
        if (key.startsWith("sb_") && headers.get("Authorization") === `Bearer ${key}`) headers.delete("Authorization");
        headers.set("apikey", key);
        return fetch(input, { ...init, headers });
      } },
    });
    const { data: rows, error } = await publicClient.from("isa_videos")
      .select("id,user_id,author_name,title,description,prompt,storage_path,aspect,votes,remix_of,created_at")
      .eq("is_published", true)
      .order(data.sort, { ascending: false }).limit(48);
    if (error) throw new Error(error.message);
    const list = rows ?? [];
    if (!list.length) return [];
    // Privileged storage access is limited to paths authorized by the public RLS read above.
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: signed } = await supabaseAdmin.storage.from("isahaven-files").createSignedUrls(list.map((r) => r.storage_path), 3600);
    return list.map(({ storage_path, ...r }, i) => ({ ...r, url: signed?.[i]?.signedUrl ?? "" }));
  });
