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
