import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { EditorialContext, type BookArtwork } from "./editorial-chat";
import { ManuscriptReviewSchema } from "./manuscript-review";

export const createEditorialChat = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    EditorialContext.extend({ review: ManuscriptReviewSchema.nullable() }).parse(input),
  )
  .handler(async ({ data, context }) => {
    const { data: work, error: workError } = await context.supabase
      .from("notebooks")
      .select("id")
      .eq("id", data.workId)
      .eq("user_id", context.userId)
      .single();
    if (workError || !work) throw new Error("No se pudo abrir tu obra.");
    const { data: thread, error } = await context.supabase
      .from("notebook_chat_threads")
      .insert({
        user_id: context.userId,
        work_id: data.workId,
        manuscript_title: data.title,
        genre: data.genre,
        manuscript: data.text,
        review: data.review,
        title: "Chat editorial",
      })
      .select("id")
      .single();
    if (error || !thread) throw new Error("No se pudo guardar el nuevo chat.");
    return thread.id;
  });

export const loadEditorialChat = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ threadId: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    const { data: thread, error } = await context.supabase
      .from("notebook_chat_threads")
      .select("*")
      .eq("id", data.threadId)
      .eq("user_id", context.userId)
      .single();
    if (error || !thread) throw new Error("Este chat no está disponible en tu cuenta.");
    const { data: work, error: workError } = await context.supabase
      .from("notebooks")
      .select("content, title, genre")
      .eq("id", thread.work_id)
      .eq("user_id", context.userId)
      .single();
    if (workError || !work) throw new Error("No se pudo abrir el documento de esta obra.");
    const { data: threads, error: listError } = await context.supabase
      .from("notebook_chat_threads")
      .select("id, title")
      .eq("work_id", thread.work_id)
      .eq("user_id", context.userId)
      .order("created_at");
    if (listError) throw new Error("No se pudieron abrir tus conversaciones.");
    return {
      threadJson: JSON.stringify({
        ...thread,
        manuscript: work.content,
        manuscript_title: work.title,
        genre: work.genre,
      }),
      threads: threads ?? [],
    };
  });

export const listWritingWorks = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("notebooks")
      .select("id, title, genre, content, updated_at")
      .eq("user_id", context.userId)
      .order("updated_at", { ascending: false });
    if (error) throw new Error("No se pudieron abrir tus obras.");
    return data ?? [];
  });

export const createWritingWork = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("notebooks")
      .insert({
        user_id: context.userId,
        title: "Mi nueva obra",
        genre: "historia",
        content: "",
        status: "draft",
      })
      .select("id")
      .single();
    if (error || !data) throw new Error("No se pudo crear la obra.");
    return data.id;
  });

export const saveWritingDocument = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z
      .object({
        workId: z.string().uuid(),
        text: z.string().max(200000),
        previous: z.string(),
        title: z.string().trim().min(1).max(200),
      })
      .parse(input),
  )
  .handler(async ({ data, context }) => {
    const { data: row, error } = await context.supabase
      .from("notebooks")
      .update({
        content: data.text,
        title: data.title,
        status: "draft",
        published_at: null,
        updated_at: new Date().toISOString(),
      })
      .eq("id", data.workId)
      .eq("user_id", context.userId)
      .eq("content", data.previous)
      .select("id")
      .maybeSingle();
    if (error || !row)
      throw new Error(
        "El documento cambió en otro lugar. Conserva tu texto y vuelve a abrir la obra antes de guardar.",
      );
    return { saved: true };
  });

export const listEditorialChats = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ workId: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    const { data: threads, error } = await context.supabase
      .from("notebook_chat_threads")
      .select("id, title")
      .eq("work_id", data.workId)
      .eq("user_id", context.userId)
      .order("created_at");
    if (error) throw new Error("No se pudieron abrir los chats de esta obra.");
    return threads ?? [];
  });

export const listBookArtwork = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ workId: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }): Promise<BookArtwork[]> => {
    const { data: rows, error } = await context.supabase
      .from("notebook_artwork")
      .select("id, prompt, storage_path, include_in_pdf")
      .eq("work_id", data.workId)
      .eq("user_id", context.userId)
      .order("created_at");
    if (error) throw new Error("No se pudieron abrir las imágenes de tu libro.");
    return Promise.all(
      (rows ?? []).map(async (row) => {
        const { data: link, error: linkError } = await context.supabase.storage
          .from("isahaven-files")
          .createSignedUrl(row.storage_path, 3600);
        if (linkError || !link) throw new Error("No se pudo abrir una ilustración guardada.");
        // Storage must use the browser-facing origin in local and hosted environments.
        const url = new URL(link.signedUrl);
        const browserOrigin = new URL(import.meta.env.VITE_SUPABASE_URL);
        url.protocol = browserOrigin.protocol;
        url.host = browserOrigin.host;
        return { ...row, url: url.toString() };
      }),
    );
  });

export const selectBookArtwork = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z.object({ id: z.string().uuid(), include: z.boolean() }).parse(input),
  )
  .handler(async ({ data, context }) => {
    const { data: row, error } = await context.supabase
      .from("notebook_artwork")
      .update({ include_in_pdf: data.include })
      .eq("id", data.id)
      .eq("user_id", context.userId)
      .select("id")
      .single();
    if (error || !row) throw new Error("No se pudo guardar la selección de imágenes.");
    return { ok: true };
  });
