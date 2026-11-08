import { createClient } from "@supabase/supabase-js";
import { createOpenAI } from "@ai-sdk/openai";
import {
  convertToModelMessages,
  streamText,
  tool,
  stepCountIs,
  validateUIMessages,
  type UIMessage,
} from "ai";
import { z } from "zod";
import { editorialInstructions, type EditorialThread } from "./editorial-chat";
import { generateIsaImage } from "./image-generation.server";
import {
  createLovableAiGatewayRunIdFetch,
  getLovableAiGatewayRunId,
  withLovableAiGatewayRunIdHeader,
} from "./ai/run-id.server.ts";
import type { Database } from "@/integrations/supabase/types";
import { applyDocumentEdit, DocumentEdit } from "./writing-document";

export async function handleEditorialChat(request: Request) {
  const origin = request.headers.get("origin");
  if (origin && origin !== new URL(request.url).origin)
    return new Response("Solicitud no permitida.", { status: 403 });
  const auth = request.headers.get("authorization");
  const url = process.env["SUPABASE_URL"],
    key = process.env["SUPABASE_PUBLISHABLE_KEY"],
    aiKey = process.env["LOVABLE_API_KEY"];
  if (!url || !key || !aiKey)
    return new Response("El chat editorial no está configurado.", { status: 500 });
  if (!auth?.startsWith("Bearer "))
    return new Response("Inicia sesión para hablar con IsaBot.", { status: 401 });
  const db = createClient<Database>(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      headers: { Authorization: auth },
      fetch: (input, init) => {
        const headers = new Headers(init?.headers);
        headers.set("apikey", key);
        return fetch(input, { ...init, headers });
      },
    },
  });
  const { data: user, error: authError } = await db.auth.getUser(auth.slice(7));
  if (authError || !user.user)
    return new Response("Tu sesión terminó. Vuelve a entrar.", { status: 401 });
  const userId = user.user.id;
  let threadId: string, incoming: UIMessage;
  try {
    const body = z
      .object({ threadId: z.string().uuid(), messages: z.array(z.unknown()).min(1) })
      .parse(await request.json());
    threadId = body.threadId;
    const last = body.messages.at(-1);
    const messages = await validateUIMessages({ messages: [last] });
    const message = messages[0];
    if (
      !message ||
      message.role !== "user" ||
      message.parts.some((p) => p.type !== "text") ||
      !message.parts.some((p) => p.type === "text" && p.text.trim())
    )
      throw new Error();
    if (JSON.stringify(message).length > 16000) throw new Error();
    incoming = message;
  } catch {
    return new Response("Escribe un mensaje de hasta 16.000 caracteres.", { status: 400 });
  }
  const { data: row, error } = await db
    .from("notebook_chat_threads")
    .select("*")
    .eq("id", threadId)
    .eq("user_id", userId)
    .single();
  if (error || !row) return new Response("Este chat no pertenece a tu cuenta.", { status: 404 });
  const thread = row as unknown as EditorialThread;
  const { data: work, error: workError } = await db
    .from("notebooks")
    .select("content, title, genre, author_name")
    .eq("id", thread.work_id)
    .eq("user_id", userId)
    .single();
  if (workError || !work) return new Response("No se pudo abrir tu documento.", { status: 404 });
  thread.manuscript = work.content;
  thread.manuscript_title = work.title;
  thread.genre = work.genre;
  const messages = [...thread.messages, incoming];
  const { error: saveError } = await db
    .from("notebook_chat_threads")
    .update({
      messages: JSON.parse(JSON.stringify(messages)),
      title: thread.messages.length
        ? thread.title
        : incoming.parts
            .filter((p) => p.type === "text")
            .map((p) => p.text)
            .join(" ")
            .slice(0, 70),
      updated_at: new Date().toISOString(),
    })
    .eq("id", threadId)
    .eq("user_id", userId);
  if (saveError)
    return new Response("No se pudo guardar tu mensaje; no se ha enviado a IsaBot.", {
      status: 500,
    });
  const gateway = createLovableAiGatewayRunIdFetch(getLovableAiGatewayRunId(request));
  let upstreamStatus: number | undefined;
  let upstreamMessage: string | undefined;
  const provider = createOpenAI({
    apiKey: aiKey,
    baseURL: "https://ai.gateway.lovable.dev/v1",
    headers: { "Lovable-API-Key": aiKey, "X-Lovable-AIG-SDK": "vercel-ai-sdk" },
    fetch: async (input, init) => {
      const response = await gateway.fetch(input, init);
      if (!response.ok) {
        upstreamStatus = response.status;
        const body = await response
          .clone()
          .json()
          .catch(() => null);
        upstreamMessage =
          body?.message ?? body?.error?.message ?? "IsaBot no pudo completar la respuesta.";
      }
      return response;
    },
  });
  let imageUsed = false;
  const result = streamText({
    model: provider.responses("openai/gpt-6-astra"),
    instructions: editorialInstructions(thread),
    messages: await convertToModelMessages(messages),
    maxRetries: 0,
    stopWhen: stepCountIs(50),
    providerOptions: {
      openai: {
        forceReasoning: true,
        reasoningEffort: "low",
        reasoningSummary: "auto",
        store: false,
        include: ["reasoning.encrypted_content"],
      },
    },
    tools: {
      editarDocumento: tool({
        description:
          "Guardar texto directamente en el documento únicamente cuando la autora lo pide. append añade, replaceFragment sustituye un fragmento exacto, replace reemplaza todo por petición explícita.",
        inputSchema: DocumentEdit,
        execute: async (edit) => {
          const previous = thread.manuscript;
          const content = applyDocumentEdit(previous, edit);
          const { data: changed, error: editError } = await db
            .from("notebooks")
            .update({
              content,
              status: "draft",
              published_at: null,
              updated_at: new Date().toISOString(),
            })
            .eq("id", thread.work_id)
            .eq("user_id", userId)
            .eq("content", previous)
            .select("id")
            .maybeSingle();
          if (editError || !changed)
            throw new Error(
              "El documento cambió en otro lugar. No se sobrescribió; vuelve a abrirlo.",
            );
          thread.manuscript = content;
          return { saved: true, mode: edit.mode, characters: content.length };
        },
      }),
      generarPdf: tool({
        description:
          "Preparar el PDF final descargable dentro del chat con el documento actualizado y las ilustraciones seleccionadas. Interior sin sangrado; no es la cubierta.",
        inputSchema: z.object({ trim: z.enum(["6x9", "8.5x8.5"]), author: z.string().nullable() }),
        execute: async ({ trim, author }) => {
          if (!thread.manuscript.trim())
            throw new Error("El documento está vacío. Primero escribe o añade tu historia.");
          const { data: art, error: artError } = await db
            .from("notebook_artwork")
            .select("id")
            .eq("work_id", thread.work_id)
            .eq("user_id", userId)
            .eq("include_in_pdf", true)
            .order("created_at");
          if (artError) throw new Error("No se pudieron cargar las ilustraciones para el PDF.");
          return {
            kind: "book-pdf",
            title: thread.manuscript_title,
            text: thread.manuscript,
            trim,
            author: author ?? work.author_name,
            artworkIds: (art ?? []).map((a) => a.id),
          };
        },
      }),
      crearImagen: tool({
        description:
          "Crear y guardar una imagen para la maquetación del libro. Una imagen por petición.",
        inputSchema: z.object({ prompt: z.string() }),
        execute: async ({ prompt }) => {
          if (!prompt.trim() || prompt.length > 1500)
            throw new Error("Describe la imagen con entre 1 y 1500 caracteres.");
          if (imageUsed)
            throw new Error(
              "Ya se intentó crear una imagen en este mensaje. Espera una nueva petición de la autora.",
            );
          imageUsed = true;
          const generated = await generateIsaImage(prompt);
          if (!generated.image) throw new Error(generated.error || "La imagen no se pudo generar.");
          const match = generated.image.match(/^data:(image\/[\w.+-]+);base64,(.+)$/s);
          if (!match) throw new Error("La imagen no se pudo guardar de forma privada.");
          const bytes = Uint8Array.from(atob(match[2]), (c) => c.charCodeAt(0));
          const storagePath = `${userId}/notebook-art/${thread.work_id}/${crypto.randomUUID()}.image`;
          const { error: uploadError } = await db.storage
            .from("isahaven-files")
            .upload(storagePath, bytes, { contentType: match[1], upsert: false });
          if (uploadError)
            throw new Error("La imagen se creó, pero no se pudo guardar en tu libro.");
          const { data: art, error: artError } = await db
            .from("notebook_artwork")
            .insert({
              work_id: thread.work_id,
              thread_id: threadId,
              user_id: userId,
              prompt,
              storage_path: storagePath,
            })
            .select("id")
            .single();
          if (artError || !art) {
            await db.storage.from("isahaven-files").remove([storagePath]);
            throw new Error("No se pudo asociar la imagen a tu obra.");
          }
          return { artworkId: art.id, prompt, saved: true };
        },
      }),
    },
  });
  const response = result.toUIMessageStreamResponse({
    originalMessages: messages,
    sendReasoning: true,
    onError: (e) =>
      upstreamMessage ??
      (e instanceof Error ? e.message : "IsaBot no pudo completar la respuesta."),
    onFinish: async ({ messages: completed }) => {
      const { error: finishError } = await db
        .from("notebook_chat_threads")
        .update({
          messages: JSON.parse(JSON.stringify(completed)),
          updated_at: new Date().toISOString(),
        })
        .eq("id", threadId)
        .eq("user_id", userId);
      if (finishError)
        throw new Error("La respuesta llegó, pero no pudo guardarse. No cierres este chat.");
    },
  });
  const wrapped = await withLovableAiGatewayRunIdHeader(response, gateway);
  if (upstreamStatus) return new Response(upstreamMessage, { status: upstreamStatus });
  return wrapped;
}
