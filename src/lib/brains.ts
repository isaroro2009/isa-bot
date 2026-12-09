// Catálogo único de modelos de IA de IsaBot.
// Regla: cada opción es UN modelo real y se llama por su nombre real. Si ese
// modelo no puede responder, IsaBot lo dice y muestra qué modelo respondió.
// Las mascotas (src/assets/models/*.png) ayudan a reconocer cada modelo.

export type BrainProvider = "auto" | "google" | "groq" | "openrouter" | "local" | "lovable";

export type MascotKey = "isabot" | "lua" | "kibo" | "zep" | "rumbo" | "arcilla" | "don-orbita" | "eco";

export type BrainDef = {
  id: string;
  /** Nombre real del modelo, tal como lo llama su empresa. */
  name: string;
  /** Empresa que creó el modelo. */
  company: string;
  /** Dónde corre (servicio que lo sirve). */
  host: string;
  mascot: MascotKey;
  mascotName: string;
  emoji: string;
  hint: string;
  premium: boolean;
  provider: BrainProvider;
  engine: string;
  vendor: string;
  use: string;
  /** Costo aproximado para IsaHaven por mensaje. */
  cost: "gratis" | "muy bajo" | "medio";
  /** Mensajes por persona al día (solo modelos de pago). */
  dailyLimit?: { free: number; premium: number };
  /** Tope de palabras de salida para controlar el costo. */
  maxTokens?: number;
};

export const BRAINS: BrainDef[] = [
  {
    id: "auto",
    name: "Automático",
    company: "IsaBot",
    host: "Elige entre los modelos gratuitos",
    mascot: "isabot",
    mascotName: "IsaBot",
    emoji: "🤖",
    hint: "IsaBot elige el modelo gratuito que mejor encaja con tu mensaje",
    premium: false,
    provider: "auto",
    engine: "auto",
    vendor: "Gemini Flash, GPT-OSS o Groq Compound según el mensaje",
    use: "Uso diario: siempre te dice qué modelo respondió",
    cost: "gratis",
  },
  {
    id: "gemini-flash",
    name: "Gemini Flash",
    company: "Google",
    host: "Google AI Studio",
    mascot: "lua",
    mascotName: "Lúa",
    emoji: "✨",
    hint: "Rápido, creativo y bueno para explicar",
    premium: false,
    provider: "google",
    engine: "gemini-flash-latest",
    vendor: "Gemini Flash · Google",
    use: "Chat general, ideas, estudio y textos largos",
    cost: "gratis",
  },
  {
    id: "gpt-oss-120b",
    name: "GPT-OSS 120B",
    company: "OpenAI (modelo abierto)",
    host: "Groq",
    mascot: "kibo",
    mascotName: "Kibo",
    emoji: "🧠",
    hint: "Razonamiento y código",
    premium: false,
    provider: "groq",
    engine: "openai/gpt-oss-120b",
    vendor: "GPT-OSS 120B · OpenAI, servido por Groq",
    use: "Matemáticas, lógica y programación",
    cost: "gratis",
  },
  {
    id: "gpt-oss-20b",
    name: "GPT-OSS 20B",
    company: "OpenAI (modelo abierto)",
    host: "Groq",
    mascot: "zep",
    mascotName: "Zep",
    emoji: "⚡",
    hint: "El más rápido para respuestas cortas",
    premium: false,
    provider: "groq",
    engine: "openai/gpt-oss-20b",
    vendor: "GPT-OSS 20B · OpenAI, servido por Groq",
    use: "Preguntas cortas y respuestas al instante",
    cost: "gratis",
  },
  {
    id: "groq-compound",
    name: "Groq Compound",
    company: "Groq",
    host: "Groq (con búsqueda web)",
    mascot: "rumbo",
    mascotName: "Rumbo",
    emoji: "🌐",
    hint: "Busca en internet antes de responder",
    premium: true,
    provider: "groq",
    engine: "groq/compound",
    vendor: "Groq Compound · búsqueda web en vivo",
    use: "Noticias, precios y datos recientes",
    cost: "muy bajo",
  },
  {
    id: "claude-haiku",
    name: "Claude Haiku 5.5",
    company: "Anthropic",
    host: "OpenRouter",
    mascot: "arcilla",
    mascotName: "Arcilla",
    emoji: "🪶",
    hint: "Claude de verdad, rápido y económico",
    premium: false,
    provider: "openrouter",
    engine: "anthropic/claude-haiku-5.5",
    vendor: "Claude Haiku 5.5 · Anthropic, vía OpenRouter",
    use: "Escritura cuidada y respuestas precisas",
    cost: "muy bajo",
    dailyLimit: { free: 15, premium: 80 },
    maxTokens: 1200,
  },
  {
    id: "claude-sonnet",
    name: "Claude Sonnet 5.5",
    company: "Anthropic",
    host: "OpenRouter",
    mascot: "don-orbita",
    mascotName: "Don Órbita",
    emoji: "🦉",
    hint: "El Claude más capaz de IsaBot",
    premium: true,
    provider: "openrouter",
    engine: "anthropic/claude-sonnet-5.5",
    vendor: "Claude Sonnet 5.5 · Anthropic, vía OpenRouter",
    use: "Ensayos, análisis largos y código difícil",
    cost: "medio",
    dailyLimit: { free: 0, premium: 20 },
    maxTokens: 1500,
  },
  {
    id: "isa-local",
    name: "Qwen 2.5 0.5B",
    company: "Alibaba (modelo abierto)",
    host: "Tu dispositivo, sin internet",
    mascot: "eco",
    mascotName: "Eco",
    emoji: "📴",
    hint: "Funciona sin internet; respuestas cortas",
    premium: false,
    provider: "local",
    engine: "Qwen2.5-0.5B-Instruct (WebLLM)",
    vendor: "Qwen 2.5 0.5B · en tu dispositivo",
    use: "Chatear sin WiFi ni datos, 100% privado",
    cost: "gratis",
  },
];

export const BRAIN_BY_ID: Record<string, BrainDef> = Object.fromEntries(BRAINS.map((b) => [b.id, b]));

export const DEFAULT_BRAIN = BRAINS[0]!;

/** IDs de la versión anterior del catálogo → modelo real equivalente. */
const LEGACY_IDS: Record<string, string> = {
  "isa-v1": "auto",
  "isa-flash": "gpt-oss-20b",
  "isa-pro": "gpt-oss-120b",
  "isa-creativa": "groq-compound",
  "isa-spark": "gemini-flash",
  "isa-genius": "gemini-flash",
  "isa-maximo": "gpt-oss-120b",
  "isa-claude": "claude-sonnet",
  "isa-claude-flash": "claude-haiku",
};

export function normalizeBrainId(id: unknown): string {
  if (typeof id !== "string") return DEFAULT_BRAIN.id;
  if (BRAIN_BY_ID[id]) return id;
  return LEGACY_IDS[id] ?? DEFAULT_BRAIN.id;
}

export function brainLabel(id: unknown): string {
  const b = BRAIN_BY_ID[normalizeBrainId(id)]!;
  return b.provider === "auto" ? "IsaBot automático" : `${b.name} · ${b.company}`;
}

/** Devuelve el modelo efectivo respetando el plan de la persona. */
export function resolveBrainDef(id: unknown, isPremium: boolean): BrainDef {
  const b = BRAIN_BY_ID[normalizeBrainId(id)]!;
  if (b.premium && !isPremium) return DEFAULT_BRAIN;
  return b;
}

export type Need = "code" | "live" | "deep" | "fast" | "general";

/** Detecta qué necesita la persona a partir de su mensaje. */
export function detectNeed(text: string): Need {
  const t = (text || "").toLowerCase();
  if (
    /\b(c[óo]digo|codigo|programa|programar|script|funci[óo]n|component|react|python|javascript|typescript|sql|css|html|api|bug|error de c[óo]digo|debug|regex|algoritmo|clase|compil)/.test(t)
  )
    return "code";
  if (
    /\b(noticia|noticias|hoy|ahora mismo|actualidad|precio|cotizaci[óo]n|d[óo]lar|clima|tiempo en|resultado|[úu]ltimas|reciente|202[6-9])/.test(t)
  )
    return "live";
  if (
    /\b(analiza|an[áa]lisis|ensayo|estrategia|plan de negocio|informe|investiga|compara a fondo|resumen largo|tesis|propuesta detallada)/.test(t) ||
    t.length > 700
  )
    return "deep";
  if (t.length <= 25) return "fast";
  return "general";
}

/**
 * Modo automático: elige SOLO entre modelos gratuitos, para que no cueste.
 * Si la persona eligió un modelo concreto, se respeta su elección.
 */
export function autoBrainFor(text: string, chosenId: unknown, isPremium: boolean): BrainDef {
  const chosen = resolveBrainDef(chosenId, isPremium);
  if (chosen.provider !== "auto") return chosen;
  const need = detectNeed(text);
  const pick =
    need === "code" ? "gpt-oss-120b"
      : need === "live" && isPremium ? "groq-compound"
        : need === "fast" ? "gpt-oss-20b"
          : "gemini-flash";
  return BRAIN_BY_ID[pick]!;
}
