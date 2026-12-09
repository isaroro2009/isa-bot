import { streamResponsesHTTP } from "./responses-http.server.ts";

const GEMINI_JSON_MODEL = "gemini-flash-latest";

type GeminiPart = { text?: string; thought?: boolean };
type GeminiChunk = { candidates?: Array<{ finishReason?: string; content?: { parts?: GeminiPart[] } }>; error?: { message?: string } };

/**
 * JSON estricto con Gemini usando la clave propia de Google (sin créditos de Lovable).
 * Se pide en streaming para que la conexión no se corte en respuestas largas
 * (los cortes por espera producen el error 524), y con poco "pensamiento" para que sea rápido.
 */
async function askGeminiJson<T>(
  apiKey: string,
  input: Record<string, unknown>[],
  format: { name: string; schema: Record<string, unknown> },
): Promise<T> {
  const system = input.filter((m) => m.role === "system").map((m) => String(m.content ?? "")).join("\n\n");
  const contents = input
    .filter((m) => m.role !== "system")
    .map((m) => ({ role: m.role === "assistant" ? "model" : "user", parts: [{ text: String(m.content ?? "") }] }));

  type Variant = { schema: boolean; thinking: Record<string, unknown> | null };
  const variants: Variant[] = [
    { schema: true, thinking: { thinkingLevel: "low" } },
    { schema: true, thinking: { thinkingBudget: 0 } },
    { schema: true, thinking: null },
    { schema: false, thinking: null },
  ];

  const call = (v: Variant) =>
    fetch(`https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_JSON_MODEL}:streamGenerateContent?alt=sse`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: v.schema ? system || "Responde en JSON." : `${system}\n\nResponde SOLO con un objeto JSON válido que cumpla este JSON Schema:\n${JSON.stringify(format.schema)}` }],
        },
        contents,
        generationConfig: {
          responseMimeType: "application/json",
          ...(v.schema ? { responseJsonSchema: format.schema } : {}),
          ...(v.thinking ? { thinkingConfig: v.thinking } : {}),
          maxOutputTokens: 65536,
          temperature: 0.7,
        },
      }),
    });

  let res: Response | null = null;
  let lastErr = "";
  for (const v of variants) {
    for (let attempt = 0; attempt < 2; attempt++) {
      res = await call(v);
      // Cortes temporales: se reintenta una vez.
      if ([500, 502, 503, 504, 524].includes(res.status) && attempt === 0) {
        await res.body?.cancel().catch(() => undefined);
        await new Promise((r) => setTimeout(r, 1200));
        continue;
      }
      break;
    }
    if (res && res.status === 400) {
      const body = (await res.json().catch(() => null)) as { error?: { message?: string } } | null;
      lastErr = body?.error?.message ?? "Solicitud no válida";
      continue;
    }
    break;
  }
  if (!res || !res.ok) {
    if (res?.status === 400) throw new Error(`La IA de Google rechazó la solicitud: ${lastErr}`);
    if (res?.status === 429) throw new Error("Se alcanzó el límite de uso de la IA de Google. Espera un minuto e inténtalo de nuevo.");
    const body = res ? ((await res.json().catch(() => null)) as { error?: { message?: string } } | null) : null;
    throw new Error(body?.error?.message ?? `La IA de Google tardó demasiado o no respondió (${res?.status ?? "sin conexión"}). Inténtalo de nuevo.`);
  }
  if (!res.body) throw new Error("La IA no devolvió respuesta.");

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let text = "";
  let finish = "";
  const handle = (line: string) => {
    if (!line.startsWith("data:")) return;
    const raw = line.slice(5).trim();
    if (!raw || raw === "[DONE]") return;
    const chunk = JSON.parse(raw) as GeminiChunk;
    if (chunk.error?.message) throw new Error(chunk.error.message);
    const cand = chunk.candidates?.[0];
    if (cand?.finishReason) finish = cand.finishReason;
    for (const p of cand?.content?.parts ?? []) if (!p.thought && p.text) text += p.text;
  };
  try {
    while (true) {
      const { done, value } = await reader.read();
      buffer += decoder.decode(value, { stream: !done });
      const lines = buffer.split("\n");
      buffer = lines.pop() ?? "";
      for (const l of lines) handle(l.trim());
      if (done) break;
    }
    if (buffer.trim()) handle(buffer.trim());
  } finally {
    await reader.cancel().catch(() => undefined);
  }
  text = text.trim();
  if (!text) throw new Error("La IA no devolvió respuesta.");
  if (finish === "MAX_TOKENS") throw new Error("La respuesta salió demasiado larga. Intenta con algo más corto.");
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
