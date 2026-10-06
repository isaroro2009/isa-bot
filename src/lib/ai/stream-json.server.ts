import { streamResponsesHTTP } from "./responses-http.server.ts";

/** Streams a strict-JSON Responses call and returns the parsed object. */
export async function askJson<T>(
  input: Record<string, unknown>[],
  format: { name: string; schema: Record<string, unknown> },
): Promise<T> {
  const key = process.env["LOVABLE_API_KEY"];
  if (!key) throw new Error("La IA no está disponible ahora.");
  const res = await streamResponsesHTTP(new Request("http://localhost/ai"), {
    baseURL: "https://ai.gateway.lovable.dev/v1", apiKey: key, model: "openai/gpt-6-astra",
  }, input, format);
  if (!res.ok) {
    const body = await res.json().catch(() => null) as { message?: string; error?: { message?: string } } | null;
    throw new Error(body?.message ?? body?.error?.message ?? `La IA no está disponible (${res.status}).`);
  }
  if (!res.body) throw new Error("La IA no devolvió respuesta.");
  const reader = res.body.getReader(); const decoder = new TextDecoder();
  let buffer = ""; let text = ""; let completed = false;
  const line = (value: string) => {
    if (!value.startsWith("data:") || value.slice(5).trim() === "[DONE]") return;
    const event = JSON.parse(value.slice(5).trim());
    if (event.type === "response.output_text.delta") text += event.delta ?? "";
    if (event.type === "response.refusal.delta" || event.type === "response.refusal.done") throw new Error("IsaBot no puede responder a esto.");
    if (event.type === "error" || event.type === "response.failed") throw new Error(event.message ?? event.response?.error?.message ?? "La IA fue interrumpida.");
    if (event.type === "response.completed") completed = true;
  };
  try {
    while (true) {
      const chunk = await reader.read();
      buffer += decoder.decode(chunk.value, { stream: !chunk.done });
      const lines = buffer.split("\n"); buffer = lines.pop() ?? "";
      for (const v of lines) line(v.trim());
      if (chunk.done) break;
    }
    if (buffer.trim()) line(buffer.trim());
  } finally { await reader.cancel().catch(() => undefined); }
  if (!completed || !text.trim()) throw new Error("La IA no completó la respuesta.");
  return JSON.parse(text) as T;
}
