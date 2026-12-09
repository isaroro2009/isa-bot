import { streamResponsesHTTP } from "./responses-http.server.ts";

const GEMINI_JSON_MODEL = "gemini-flash-latest";

/** JSON estricto con Gemini usando la clave propia de Google (sin créditos de Lovable). */
async function askGeminiJson<T>(
  apiKey: string,
  input: Record<string, unknown>[],
  format: { name: string; schema: Record<string, unknown> },
): Promise<T> {
  const system = input.filter((m) => m.role === "system").map((m) => String(m.content ?? "")).join("\n\n");
  const contents = input
    .filter((m) => m.role !== "system")
    .map((m) => ({ role: m.role === "assistant" ? "model" : "user", parts: [{ text: String(m.content ?? "") }] }));
  const call = async (withSchema: boolean) =>
    fetch(`https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_JSON_MODEL}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
      body: JSON.stringify({
        ...(system || !withSchema
          ? { systemInstruction: { parts: [{ text: withSchema ? system : `${system}\n\nResponde SOLO con un objeto JSON válido que cumpla este JSON Schema:\n${JSON.stringify(format.schema)}` }] } }
          : {}),
        contents,
        generationConfig: {
          responseMimeType: "application/json",
          ...(withSchema ? { responseJsonSchema: format.schema } : {}),
          maxOutputTokens: 65536,
          temperature: 0.7,
        },
      }),
    });
  let res = await call(true);
  if (res.status === 400) res = await call(false);
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as { error?: { message?: string } } | null;
    throw new Error(body?.error?.message ?? `La IA de Google no está disponible (${res.status}).`);
  }
  const data = (await res.json()) as {
    candidates?: Array<{ finishReason?: string; content?: { parts?: Array<{ text?: string; thought?: boolean }> } }>;
  };
  const cand = data.candidates?.[0];
  const text = (cand?.content?.parts ?? []).filter((p) => !p.thought).map((p) => p.text ?? "").join("").trim();
  if (!text) throw new Error("La IA no devolvió respuesta.");
  if (cand?.finishReason === "MAX_TOKENS") throw new Error("La respuesta salió demasiado larga. Intenta con algo más corto.");
  const clean = text.replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/, "");
  return JSON.parse(clean) as T;
}

/** Devuelve un objeto JSON. Usa Gemini con la clave propia si existe; si no, Lovable AI. */
export async function askJson<T>(
  input: Record<string, unknown>[],
  format: { name: string; schema: Record<string, unknown> },
): Promise<T> {
  const google = process.env["GOOGLE_AI_API_KEY"];
  if (google) return askGeminiJson<T>(google, input, format);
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
