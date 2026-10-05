import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import ReactMarkdown from "react-markdown";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated/skills")({
  head: () => ({
    meta: [
      { title: "IsaBot Skills y Navegador — IsaHaven" },
      { name: "description", content: "Habilidades de IsaBot, navegador interno y equipo de agentes guiado por JEV." },
      { property: "og:title", content: "IsaBot Skills y Navegador — IsaHaven" },
      { property: "og:description", content: "Habilidades de IsaBot, navegador interno y equipo de agentes guiado por JEV." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: SkillsPage,
});

const SKILLS = [
  { icon: "🌐", name: "Navegador interno", desc: "Abre páginas y las resume por ti.", prompt: "Lee https://es.wikipedia.org/wiki/Inteligencia_artificial y resúmela" },
  { icon: "🔎", name: "Investigador", desc: "Busca información en la web.", prompt: "Busca qué es la fotosíntesis" },
  { icon: "💻", name: "VS Code", desc: "Escribe y explica código.", prompt: "Explícame un bucle for en JavaScript" },
  { icon: "🐙", name: "GitHub", desc: "Ayuda con repositorios y commits.", prompt: "¿Cómo creo un repositorio en GitHub y subo mi proyecto?" },
  { icon: "📚", name: "Tutor", desc: "Repasos y tareas de estudio.", prompt: "Hazme un repaso de las fracciones" },
  { icon: "🎨", name: "Creativo", desc: "Ideas, colores e historias.", prompt: "Dame 5 ideas para dibujar en Procreate" },
];

type Result = {
  answer?: string;
  error?: string;
  steps?: string[];
  sources?: Array<{ title: string; url: string }>;
  decision?: { agent: string; confidence: number; complexity: number; needsWeb: number; probabilities: Record<string, number> };
};

function SkillsPage() {
  const [order, setOrder] = useState("");
  const [loading, setLoading] = useState(false);
  const [res, setRes] = useState<Result | null>(null);

  async function run(text = order) {
    if (!text.trim() || loading) return;
    setOrder(text);
    setLoading(true);
    setRes(null);
    try {
      const { data } = await supabase.auth.getSession();
      const r = await fetch("/api/orchestrator", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${data.session?.access_token ?? ""}` },
        body: JSON.stringify({ order: text }),
      });
      setRes((await r.json()) as Result);
    } catch {
      setRes({ error: "No pude conectar, intenta de nuevo." });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="parent-page min-h-screen bg-[var(--haven-night)] px-4 py-8 text-[var(--haven-text)]">
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-bold">🧠 IsaBot Skills</h1>
          <Link to="/" className="text-sm text-[var(--haven-gold)] underline">← Volver</Link>
        </div>
        <p className="text-[var(--haven-muted)]">
          Escribe una orden. JEV decide qué agente del equipo la atiende, el navegador interno busca o abre páginas, y IsaBot te responde.
        </p>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {SKILLS.map((s) => (
            <button
              key={s.name}
              onClick={() => run(s.prompt)}
              className="rounded-2xl border border-[var(--haven-line)] bg-[var(--haven-surface)] p-4 text-left transition hover:border-[var(--haven-purple)]"
            >
              <div className="text-2xl">{s.icon}</div>
              <div className="mt-1 font-semibold">{s.name}</div>
              <div className="text-xs text-[var(--haven-muted)]">{s.desc}</div>
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            run();
          }}
          className="flex flex-col gap-2 sm:flex-row"
        >
          <input
            value={order}
            onChange={(e) => setOrder(e.target.value)}
            placeholder="Ej: Abre https://... y dime de qué trata"
            aria-label="Orden para IsaBot"
            className="flex-1 rounded-full border border-[var(--haven-line)] bg-[var(--haven-night-soft)] px-4 py-3 outline-none focus:border-[var(--haven-purple)]"
          />
          <button
            disabled={loading}
            className="rounded-full bg-[var(--haven-purple)] px-6 py-3 font-semibold disabled:opacity-60"
          >
            {loading ? "Trabajando…" : "Enviar 🚀"}
          </button>
        </form>

        {res && (
          <div className="space-y-4 rounded-2xl border border-[var(--haven-line)] bg-[var(--haven-surface)] p-5">
            {res.decision && (
              <div className="text-sm">
                <div className="font-semibold text-[var(--haven-gold)]">
                  Decisión de JEV: agente {res.decision.agent} · {Math.round(res.decision.confidence * 100)}% confianza
                </div>
                <div className="text-[var(--haven-muted)]">
                  Complejidad {Math.round(res.decision.complexity * 100)}% · Necesita web {Math.round(res.decision.needsWeb * 100)}%
                </div>
              </div>
            )}
            {res.steps && res.steps.length > 0 && (
              <ol className="list-decimal space-y-1 pl-5 text-sm text-[var(--haven-muted)]">
                {res.steps.map((s, i) => <li key={i}>{s}</li>)}
              </ol>
            )}
            {res.error && <p className="text-[var(--destructive)]">{res.error}</p>}
            {res.answer && (
              <div className="prose prose-invert max-w-none">
                <ReactMarkdown>{res.answer}</ReactMarkdown>
              </div>
            )}
            {res.sources && res.sources.length > 0 && (
              <ul className="text-sm">
                {res.sources.map((s) => (
                  <li key={s.url}>
                    <a href={s.url} target="_blank" rel="noreferrer" className="text-[var(--haven-gold)] underline">{s.title}</a>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
