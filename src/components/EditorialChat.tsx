import { useEffect, useMemo, useRef, useState } from "react";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, isToolUIPart, type UIMessage } from "ai";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { listBookArtwork } from "@/lib/editorial-chat.functions";
import { supabase } from "@/integrations/supabase/client";
import {
  Conversation,
  ConversationContent,
  ConversationScrollButton,
} from "@/components/ai-elements/conversation";
import { Message, MessageContent, MessageResponse } from "@/components/ai-elements/message";
import {
  PromptInput,
  PromptInputTextarea,
  PromptInputFooter,
  PromptInputSubmit,
} from "@/components/ai-elements/prompt-input";
import {
  Tool,
  ToolHeader,
  ToolContent,
  ToolInput,
  ToolOutput,
} from "@/components/ai-elements/tool";
import { Shimmer } from "@/components/ai-elements/shimmer";
import { Button } from "@/components/ui/button";
import mascot from "@/assets/isabot-mascot-current.png.asset.json";
import type { EditorialThread } from "@/lib/editorial-chat";
import { ChatBookPdf, type ChatPdfSnapshot } from "./ChatBookPdf";

export function EditorialChat({
  thread,
  beforeSend,
}: {
  thread: EditorialThread;
  beforeSend?: () => Promise<void>;
}) {
  const [input, setInput] = useState("");
  const textarea = useRef<HTMLTextAreaElement>(null);
  const client = useQueryClient();
  const listArt = useServerFn(listBookArtwork);
  const { data: artwork = [], isSuccess: artReady } = useQuery({
    queryKey: ["book-artwork", thread.work_id],
    queryFn: () => listArt({ data: { workId: thread.work_id } }),
  });
  const transport = useMemo(
    () =>
      new DefaultChatTransport({
        api: "/api/editorial-chat",
        body: { threadId: thread.id },
        headers: async () => {
          const { data } = await supabase.auth.getSession();
          return { Authorization: `Bearer ${data.session?.access_token ?? ""}` };
        },
      }),
    [thread.id],
  );
  const { messages, sendMessage, status, error, stop } = useChat<UIMessage>({
    id: thread.id,
    messages: thread.messages,
    transport,
    onFinish: () => {
      void client.invalidateQueries({ queryKey: ["book-artwork", thread.work_id] });
      void client.invalidateQueries({ queryKey: ["editorial-thread", thread.id] });
      void client.invalidateQueries({ queryKey: ["writing-works"] });
    },
  });
  const busy = status === "submitted" || status === "streaming";
  useEffect(() => {
    if (
      !busy &&
      (document.activeElement === document.body ||
        document.activeElement === textarea.current ||
        document.activeElement?.closest(".editorial-chat"))
    )
      textarea.current?.focus();
  }, [busy, thread.id]);
  return (
    <section className="editorial-chat" aria-label="Chat editorial con IsaBot">
      <header>
        <img src={mascot.url} alt="IsaBot" />
        <div>
          <h2>IsaBot · Editora</h2>
          <span>{thread.title}</span>
        </div>
      </header>
      <Conversation className="editorial-transcript">
        <ConversationContent>
          {!messages.length && (
            <div className="editorial-empty">
              <h3>Hablemos de tu escrito</h3>
              <div className="editorial-suggestions">
                {[
                  "Explícame tu opinión y qué debería mejorar primero.",
                  "Crea una ilustración de la primera escena del libro.",
                  "Escribe un primer capítulo y añádelo directamente a mi documento.",
                ].map((s) => (
                  <Button
                    key={s}
                    variant="outline"
                    onClick={async () => {
                      try {
                        await beforeSend?.();
                        await sendMessage({ text: s });
                      } catch {
                        return;
                      }
                      textarea.current?.focus();
                    }}
                    disabled={busy}
                  >
                    {s}
                  </Button>
                ))}
              </div>
            </div>
          )}
          {messages.map((message) => (
            <Message from={message.role} key={message.id}>
              <MessageContent>
                {message.parts.map((part, index) => {
                  if (part.type === "text")
                    return <MessageResponse key={index}>{part.text}</MessageResponse>;
                  if (part.type === "reasoning")
                    return (
                      <details className="editorial-reasoning" key={index}>
                        <summary>Reflexión de IsaBot</summary>
                        <MessageResponse>{part.text}</MessageResponse>
                      </details>
                    );
                  if (isToolUIPart(part)) {
                    const output =
                      part.state === "output-available"
                        ? (part.output as { artworkId?: string; saved?: boolean; kind?: string })
                        : null;
                    const image = artwork.find((a) => a.id === output?.artworkId);
                    const name = part.type === "dynamic-tool" ? part.toolName : part.type.slice(5);
                    const label =
                      name === "editarDocumento"
                        ? "Actualizar documento"
                        : name === "generarPdf"
                          ? "Generar PDF final"
                          : "Crear imagen para el libro";
                    return (
                      <div key={index}>
                        <Tool defaultOpen={false}>
                          {part.type === "dynamic-tool" ? (
                            <ToolHeader
                              type={part.type}
                              toolName={part.toolName}
                              state={part.state}
                              title={label}
                            />
                          ) : (
                            <ToolHeader type={part.type} state={part.state} title={label} />
                          )}
                          <ToolContent>
                            <ToolInput input={part.input} />
                            <ToolOutput
                              output={
                                part.state === "output-available"
                                  ? name === "editarDocumento"
                                    ? "Texto guardado en tu documento."
                                    : name === "generarPdf"
                                      ? "Documento preparado para generar el PDF."
                                      : "Imagen guardada en las imágenes del libro."
                                  : undefined
                              }
                              errorText={part.state === "output-error" ? part.errorText : undefined}
                            />
                          </ToolContent>
                        </Tool>
                        {name === "editarDocumento" && output?.saved && (
                          <p className="chat-document-saved">✓ Texto guardado en tu documento</p>
                        )}
                        {output?.kind === "book-pdf" && (
                          <ChatBookPdf
                            snapshot={part.output as ChatPdfSnapshot}
                            artwork={artwork}
                            ready={artReady}
                          />
                        )}
                        {image && (
                          <img
                            className="editorial-chat-image"
                            src={image.url}
                            alt={image.prompt}
                          />
                        )}
                      </div>
                    );
                  }
                  return null;
                })}
              </MessageContent>
            </Message>
          ))}
          {busy && <Shimmer>IsaBot está trabajando…</Shimmer>}
        </ConversationContent>
        <ConversationScrollButton />
      </Conversation>
      {error && (
        <p className="editorial-error" role="alert">
          {error.message}
        </p>
      )}
      <PromptInput
        className="editorial-composer"
        onSubmit={async ({ text }) => {
          if (busy || !text.trim()) return;
          await beforeSend?.();
          setInput("");
          textarea.current?.focus();
          await sendMessage({ text });
        }}
      >
        <PromptInputTextarea
          ref={textarea}
          autoFocus
          value={input}
          onChange={(e) => setInput(e.target.value)}
          maxLength={12000}
          placeholder="Escribe, añade un capítulo al documento o pide el PDF final…"
          aria-label="Mensaje editorial"
        />
        <PromptInputFooter className="justify-end">
          <PromptInputSubmit
            status={status}
            disabled={!busy && !input.trim()}
            onStop={() => void stop()}
            aria-label="Enviar mensaje editorial"
          />
        </PromptInputFooter>
      </PromptInput>
    </section>
  );
}
