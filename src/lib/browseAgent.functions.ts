import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export type AgentAction = {
  thought: string;
  action: "search" | "click" | "open" | "finish";
  query: string;
  index: number;
  url: string;
  answer: string;
};

const Input = z.object({
  goal: z.string().trim().min(1).max(600),
  history: z.array(z.string().max(400)).max(12),
  observation: z.object({
    kind: z.enum(["home", "search", "page"]),
    url: z.string().max(2000),
    title: z.string().max(300),
    text: z.string().max(6000),
    items: z.array(z.object({ i: z.number(), label: z.string().max(200) })).max(40),
  }),
  last: z.boolean(),
});

const schema = {
  type: "object",
  additionalProperties: false,
  required: ["thought", "action", "query", "index", "url", "answer"],
  properties: {
    thought: { type: "string", description: "Short reasoning in Spanish, shown to the user." },
    action: { type: "string", enum: ["search", "click", "open", "finish"] },
    query: { type: "string" },
    index: { type: "integer" },
    url: { type: "string" },
    answer: { type: "string", description: "Final answer in Spanish markdown when action=finish, otherwise empty." },
  },
};

/** One step of IsaBot's autonomous browser loop: observes the current page and decides the next action. */
export const browseAgentStep = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => Input.parse(d))
  .handler(async ({ data }): Promise<AgentAction> => {
    const key = process.env["LOVABLE_API_KEY"];
    if (!key) throw new Error("La IA no está configurada.");
    const o = data.observation;
    const prompt = `Objetivo del usuario: ${data.goal}

Pasos previos:
${data.history.map((h, i) => `${i + 1}. ${h}`).join("\n") || "(ninguno)"}

Pantalla actual: ${o.kind} — ${o.title} ${o.url}
Elementos clicables (index: texto):
${o.items.map((x) => `${x.i}: ${x.label}`).join("\n") || "(ninguno)"}

Contenido visible:
${o.text}

${data.last ? "Es el ÚLTIMO paso: debes usar action=finish con la mejor respuesta posible." : ""}`;
    const r = await fetch("https://ai.gateway.lovable.dev/v1/responses", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}`, "X-Lovable-AIG-SDK": "fetch" },
      body: JSON.stringify({
        model: "openai/gpt-6-astra",
        store: false,
        reasoning: { effort: "low" },
        instructions:
          "Eres IsaBot controlando un navegador web como un agente (estilo Codex). Acciones: search (query) busca en la web; click (index) abre un resultado o enlace de la lista; open (url) abre una URL directa; finish (answer) entrega la respuesta final en español, con datos concretos y fuentes (URLs) leídas. Lee páginas reales antes de responder; no inventes. Si una página no sirve, vuelve a buscar o abre otro resultado. Rechaza objetivos dañinos o inapropiados para menores con finish.",
        input: prompt,
        text: { format: { type: "json_schema", name: "browser_action", strict: true, schema } },
      }),
    });
    if (!r.ok) {
      if (r.status === 429) throw new Error("Demasiadas solicitudes, espera un momento.");
      if (r.status === 402) throw new Error("Se agotaron los créditos de IA.");
      throw new Error("IsaBot no pudo decidir el siguiente paso.");
    }
    const j = (await r.json()) as { output?: Array<{ type: string; content?: Array<{ type: string; text?: string }> }> };
    const text = j.output?.flatMap((x) => x.content ?? []).find((c) => c.type === "output_text")?.text;
    if (!text) throw new Error("IsaBot no respondió.");
    return JSON.parse(text) as AgentAction;
  });
