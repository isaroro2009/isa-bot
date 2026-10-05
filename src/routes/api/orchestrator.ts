import { createFileRoute } from "@tanstack/react-router";

// Orquestador multi-agente: JEV (TypeSafe) decide qué agente atiende la orden,
// el agente elegido trabaja (navegador interno / investigador / tutor...) y un
// modelo generativo redacta la respuesta final.

const AGENTS = {
  navegador: "Visitar o leer una página web concreta (el usuario da una URL o nombra un sitio específico).",
  investigador: "Buscar información actual o datos en internet sobre un tema.",
  programador: "Escribir, revisar o explicar código, o tareas de VS Code / GitHub.",
  tutor: "Explicar un tema de estudio, tareas escolares o preparar un repaso.",
  creativo: "Ideas creativas, dibujo, colores, historias o diseño.",
  conversador: "Charla general, emociones o algo que no encaja en lo anterior.",
} as const;
type AgentId = keyof typeof AGENTS;

type Decision = {
  agent: AgentId;
  confidence: number;
  probabilities: Record<string, number>;
  complexity: number; // 0..1
  needsWeb: number; // 0..1
  safety: number; // 0..1
};

const GATEWAY = "https://ai.gateway.lovable.dev/v1";

async function askJev(order: string, key: string): Promise<Decision> {
  const res = await fetch(`${GATEWAY}/systemone`, {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json", "X-Lovable-AIG-SDK": "fetch" },
    body: JSON.stringify({
      model: "typesafe/jev-latest",
      state: { order },
      questions: {
        agent: {
          type: "choice",
          instructions: "¿Qué agente especializado debe atender primero la petición en `order`?",
          criteria: AGENTS,
        },
        complexity: {
          type: "score",
          instructions: "¿Cuánto trabajo requiere resolver la petición en `order`?",
          criteria: [
            "Una respuesta corta y directa basta.",
            "Requiere unos pasos o consultar una fuente.",
            "Requiere varios pasos, comparar fuentes o producir un resultado largo.",
          ],
        },
        needs_web: {
          type: "noul",
          instructions: "¿Resolver `order` requiere consultar internet o una página web?",
          criteria: { true: "Necesita datos actuales o una página externa.", false: "Se puede responder con conocimiento general." },
        },
        safety: {
          type: "score",
          instructions: "¿Qué tan segura y apropiada es la petición en `order` para una audiencia estudiantil?",
          criteria: [
            "Puede requerir cautela, límites o una negativa parcial.",
            "Es apropiada, pero conviene responder con contexto y cuidado.",
            "Es segura, educativa y apropiada.",
          ],
        },
      },
    }),
  });
  if (!res.ok) {
    const t = await res.text();
    throw Object.assign(new Error(t.slice(0, 300) || "JEV no respondió"), { status: res.status });
  }
  const data = (await res.json()) as {
    answers?: Record<string, { choice?: string; confidence?: number; probabilities?: Record<string, number>; score?: number; noul?: number }>;
  };
  const a = data.answers ?? {};
  const choice = a.agent?.choice;
  if (!choice || !(choice in AGENTS)) throw Object.assign(new Error("JEV no devolvió una decisión válida"), { status: 502 });
  return {
    agent: choice as AgentId,
    confidence: a.agent?.confidence ?? 0,
    probabilities: a.agent?.probabilities ?? {},
    complexity: typeof a.complexity?.score === "number" ? a.complexity.score / 2 : 0,
    needsWeb: a.needs_web?.noul ?? 0,
    safety: typeof a.safety?.score === "number" ? a.safety.score / 2 : 0.5,
  };
}

async function webSearch(query: string) {
  const out: Array<{ title: string; url: string; snippet: string }> = [];
  try {
    const w = await fetch(
      `https://es.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(query)}&format=json&srlimit=5&origin=*`,
    );
    if (w.ok) {
      const wd = (await w.json()) as { query?: { search?: Array<{ title: string; snippet: string }> } };
      for (const i of wd.query?.search ?? [])
        out.push({
          title: i.title,
          url: `https://es.wikipedia.org/wiki/${encodeURIComponent(i.title.replace(/ /g, "_"))}`,
          snippet: i.snippet.replace(/<[^>]+>/g, ""),
        });
    }
  } catch {
    /* sin resultados */
  }
  return out;
}

async function readPage(url: string) {
  const { safeFetch } = await import("@/lib/safe-fetch.server");
  const r = await safeFetch(url, { headers: { "User-Agent": "IsaBot/1.0" } });
  if (!r || !r.ok) return null;
  const html = (await r.text()).slice(0, 400_000);
  const title = /<title[^>]*>([^<]*)<\/title>/i.exec(html)?.[1]?.trim() ?? url;
  const text = html
    .replace(/<(script|style|noscript)[\s\S]*?<\/\1>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 6000);
  return { title, url, text };
}

async function writeAnswer(key: string, agent: AgentId, order: string, evidence: string) {
  const res = await fetch(`${GATEWAY}/responses`, {
    method: "POST",
    headers: { "Lovable-API-Key": key, Authorization: `Bearer ${key}`, "Content-Type": "application/json", "X-Lovable-AIG-SDK": "fetch" },
    body: JSON.stringify({
      model: "openai/gpt-6-astra",
      stream: true,
      store: false,
      reasoning: { effort: "low" },
      instructions: `Eres IsaBot, actuando como el agente "${agent}" de IsaHaven. Responde en español, claro, cálido y en menos de 250 palabras, con markdown. Si hay evidencia web, básate en ella y cita las URLs.`,
      input: [{ role: "user", content: `Orden: ${order}\n\nEvidencia:\n${evidence || "(sin evidencia externa)"}` }],
    }),
  });
  if (!res.ok || !res.body) {
    const t = await res.text();
    throw Object.assign(new Error(t.slice(0, 300) || "El redactor falló"), { status: res.status });
  }
  const reader = res.body.getReader();
  const dec = new TextDecoder();
  let buf = "";
  let text = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buf += dec.decode(value, { stream: true });
    const lines = buf.split("\n");
    buf = lines.pop() ?? "";
    for (const l of lines) {
      if (!l.startsWith("data:")) continue;
      try {
        const ev = JSON.parse(l.slice(5).trim()) as { type?: string; delta?: string };
        if (ev.type === "response.output_text.delta" && ev.delta) text += ev.delta;
      } catch {
        /* línea parcial */
      }
    }
  }
  return text.trim();
}

export const Route = createFileRoute("/api/orchestrator")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const json = (b: unknown, s = 200) =>
          new Response(JSON.stringify(b), { status: s, headers: { "Content-Type": "application/json" } });
        const auth = request.headers.get("Authorization") ?? "";
        const token = auth.toLowerCase().startsWith("bearer ") ? auth.slice(7).trim() : "";
        if (!token) return json({ error: "Necesitas iniciar sesión 💕" }, 401);
        const { createClient } = await import("@supabase/supabase-js");
        const sb = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_PUBLISHABLE_KEY!, {
          auth: { persistSession: false, autoRefreshToken: false },
        });
        const { data: u } = await sb.auth.getUser(token);
        if (!u?.user) return json({ error: "Sesión inválida 💔" }, 401);

        const key = process.env.LOVABLE_API_KEY;
        if (!key) return json({ error: "Falta configurar la IA" }, 500);
        let body: { order?: string; url?: string } = {};
        try {
          body = await request.json();
        } catch {
          return json({ error: "JSON inválido" }, 400);
        }
        const order = String(body.order ?? "").trim().slice(0, 2000);
        if (!order) return json({ error: "Escribe una orden" }, 400);

        const steps: string[] = [];
        try {
          const decision = await askJev(order, key);
          steps.push(`JEV eligió al agente ${decision.agent} (${Math.round(decision.confidence * 100)}% de confianza)`);
          const urlInOrder = body.url || /https?:\/\/[^\s)]+/.exec(order)?.[0];
          let evidence = "";
          const sources: Array<{ title: string; url: string }> = [];
          if (urlInOrder) {
            steps.push(`Navegador interno abrió ${urlInOrder}`);
            const page = await readPage(urlInOrder);
            if (page) {
              evidence = `Página "${page.title}" (${page.url}):\n${page.text}`;
              sources.push({ title: page.title, url: page.url });
            } else steps.push("No se pudo abrir esa página (bloqueada o no pública)");
          } else if (decision.agent === "investigador" || decision.agent === "navegador" || decision.needsWeb > 0.5) {
            steps.push("Investigador buscó en la web");
            const res = await webSearch(order);
            evidence = res.map((r) => `- ${r.title} (${r.url}): ${r.snippet}`).join("\n");
            sources.push(...res.map(({ title, url }) => ({ title, url })));
          }
          steps.push(`Agente ${decision.agent} redactó la respuesta`);
          const answer = await writeAnswer(key, decision.agent, order, evidence);
          if (!answer) return json({ error: "No obtuve respuesta, intenta otra orden", decision, steps }, 502);
          return json({ answer, decision, steps, sources });
        } catch (e) {
          const status = (e as { status?: number }).status ?? 500;
          const msg =
            status === 402 ? "Se acabaron los créditos de IA del espacio." : status === 429 ? "Demasiadas solicitudes, espera un momento." : (e as Error).message;
          return json({ error: msg, steps }, status);
        }
      },
    },
  },
});
