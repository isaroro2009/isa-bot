import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Bot, Code2, ExternalLink, Github, GraduationCap, Lightbulb, Search, Sparkles } from "lucide-react";
import ReactMarkdown from "react-markdown";
import { supabase } from "@/integrations/supabase/client";
import { SkillStore } from "@/components/SkillStore";

export const Route = createFileRoute("/_authenticated/skills")({
  head: () => ({
    meta: [
      { title: "IsaBot Skills — Complementos instalables | IsaHaven" },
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
  { icon: Search, name: "Navegador", desc: "Abre y procesa enlaces públicos.", prompt: "Lee https://es.wikipedia.org/wiki/Inteligencia_artificial y resúmela" },
  { icon: Sparkles, name: "Investigador", desc: "Encuentra fuentes públicas relevantes.", prompt: "Busca qué es la fotosíntesis" },
  { icon: Code2, name: "VS Code", desc: "Escribe y explica código.", prompt: "Explícame un bucle for en JavaScript" },
  { icon: Github, name: "GitHub", desc: "Guía repositorios y commits.", prompt: "¿Cómo creo un repositorio en GitHub y subo mi proyecto?" },
  { icon: GraduationCap, name: "Tutor", desc: "Prepara repasos claros.", prompt: "Hazme un repaso de las fracciones" },
  { icon: Lightbulb, name: "Creativo", desc: "Propone ideas y conceptos.", prompt: "Dame 5 ideas para dibujar en Procreate" },
];

type Result = {
  answer?: string;
  error?: string;
  steps?: string[];
  sources?: Array<{ title: string; url: string }>;
  decision?: { agent: string; confidence: number; complexity: number; needsWeb: number; safety: number; probabilities: Record<string, number> };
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
      <div className="mx-auto max-w-5xl space-y-7">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase text-[var(--haven-gold)]">JEV · Orquestador inteligente</p>
            <h1 className="mt-1 flex items-center gap-2 text-3xl font-bold"><Bot aria-hidden="true" /> IsaBot Skills</h1>
          </div>
          <Link to="/" className="text-sm text-[var(--haven-gold)] underline">← Volver</Link>
        </div>

        <SkillStore />
        <h2 className="text-xl font-bold">Pregúntale a JEV</h2>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            run();
          }}
          className="skills-search-shell"
        >
          <Search aria-hidden="true" />
          <input
            value={order}
            onChange={(e) => setOrder(e.target.value)}
            placeholder="Busca en la web o pega un enlace público"
            aria-label="Orden para IsaBot"
            className="min-w-0 flex-1 bg-transparent px-2 py-3 outline-none"
          />
          <button
            disabled={loading}
            className="skills-search-button"
          >
            {loading ? "Trabajando…" : "Enviar 🚀"}
          </button>
        </form>

        <nav className="skills-tabs" aria-label="Tipos de búsqueda">
          <span className="active">Todo</span><span>Fuentes</span><span>Enlaces</span><span>Respuestas</span>
        </nav>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {SKILLS.map((s) => {
            const Icon = s.icon;
            return (
              <button key={s.name} onClick={() => run(s.prompt)} className="skills-example-card">
                <Icon aria-hidden="true" />
                <span className="mt-2 font-semibold">{s.name}</span>
                <span className="text-xs text-[var(--haven-muted)]">{s.desc}</span>
              </button>
            );
          })}
        </div>

        {res && (
          <section className="skills-results space-y-5" aria-live="polite">
            {res.decision && (
              <div className="jev-decision">
                <div>
                  <span className="jev-agent-label">Asistente elegido</span>
                  <strong>{res.decision.agent}</strong>
                </div>
                {[{ label: "Confianza", value: res.decision.confidence }, { label: "Seguridad", value: res.decision.safety }, { label: "Necesita web", value: res.decision.needsWeb }].map((metric) => (
                  <div className="jev-meter" key={metric.label}>
                    <span>{metric.label}</span><strong>{Math.round(metric.value * 100)}%</strong>
                    <i><b style={{ width: `${Math.round(metric.value * 100)}%` }} /></i>
                  </div>
                ))}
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
              <div className="skills-sources">
                <h2>Fuentes encontradas</h2>
                {res.sources.map((s) => (
                  <a key={s.url} href={s.url} target="_blank" rel="noreferrer">
                    <span>{new URL(s.url).hostname}</span>
                    <strong>{s.title}</strong>
                    <ExternalLink aria-hidden="true" />
                  </a>
                ))}
              </div>
            )}
          </section>
        )}
      </div>
    </div>
  );
}
