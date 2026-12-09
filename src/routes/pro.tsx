import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowLeft, Check, Minus } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { BRAIN_BY_ID } from "@/lib/brains";
import { MODEL_MASCOTS } from "@/lib/model-mascots";
import { PRO_CHECKOUT_LINKS, PRO_PRICES } from "@/lib/ibc";
import "@/pro.css";

export const Route = createFileRoute("/pro")({
  head: () => ({
    meta: [
      { title: "Plan Pro de IsaHaven · Planes y precios" },
      { name: "description", content: "Compara el plan gratis y el Plan Pro de IsaHaven: Claude Sonnet 5.5, búsqueda web, más mensajes con Claude, herramientas PRO y todas las personalidades de IsaBot." },
      { property: "og:title", content: "Plan Pro de IsaHaven" },
      { property: "og:description", content: "Más modelos de IA, más herramientas y mensajes básicos sin costo de monedas. Desde $3.33 USD al mes." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ProPage,
});

type Row = { label: string; free: string | boolean; pro: string | boolean; note?: string };

const ROWS: Row[] = [
  { label: "Chat con IsaBot", free: "1 moneda IBC por mensaje básico", pro: "Mensajes básicos sin gastar monedas" },
  { label: "Gemini Flash y GPT-OSS", free: true, pro: true },
  { label: "Claude Haiku 5.5", free: "15 mensajes al día", pro: "80 mensajes al día" },
  { label: "Claude Sonnet 5.5", free: false, pro: "20 mensajes al día", note: "El Claude más capaz" },
  { label: "Groq Compound (busca en internet)", free: false, pro: true },
  { label: "Personalidades de IsaBot", free: "7", pro: "Las 15, incluida la personalizada" },
  { label: "Pomodoro 25/5 y Outlines para Procreate", free: false, pro: true },
  { label: "Herramientas PRO con monedas", free: "Cuestan el doble", pro: "Precio normal" },
  { label: "IsaVideo, Máquina de videojuegos, Studio, Biblioteca, IsaSpace", free: true, pro: true },
];

const FAQ = [
  { q: "¿Cómo pago?", a: "Con un enlace de pago seguro de Wompi, la pasarela de pagos de Bancolombia. IsaHaven nunca ve ni guarda los datos de tu tarjeta." },
  { q: "¿Cuándo se activa mi Plan Pro?", a: "Cuando se confirma el pago, lo activamos en tu cuenta. Paga con el mismo correo con el que entras a IsaHaven para que podamos encontrarte." },
  { q: "¿Se cobra solo cada mes?", a: "No. Cada pago cubre un mes o un año. Cuando termine, decides si renuevas; no hay cobros automáticos." },
  { q: "¿Puedo seguir usando IsaHaven gratis?", a: "Sí. Casi todas las herramientas son gratis. Pro es para quien quiere los modelos más potentes y usar IsaBot sin pensar en monedas." },
  { q: "¿Qué modelos de IA son?", a: "Modelos reales de Google, OpenAI y Anthropic. En cada respuesta IsaBot te muestra qué modelo la escribió." },
];

function Cell({ v }: { v: string | boolean }) {
  if (v === true) return <span className="pro-yes"><Check size={18} aria-label="Incluido" /></span>;
  if (v === false) return <span className="pro-no"><Minus size={18} aria-label="No incluido" /></span>;
  return <span>{v}</span>;
}

function ProPage() {
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => setSignedIn(!!data.session));
  }, []);

  const pay = (plan: "monthly" | "yearly") => {
    const link = PRO_CHECKOUT_LINKS[plan];
    const w = window.open(link, "_blank", "noopener,noreferrer");
    if (!w) window.location.assign(link);
  };

  const sonnet = BRAIN_BY_ID["claude-sonnet"]!;
  const haiku = BRAIN_BY_ID["claude-haiku"]!;
  const web = BRAIN_BY_ID["groq-compound"]!;

  return (
    <main className="pro">
      <nav className="pro-nav">
        <Link to="/" className="pro-back"><ArrowLeft size={16} /> IsaHaven</Link>
        {signedIn === false && <Link to="/auth" className="pro-link">Iniciar sesión</Link>}
      </nav>

      <header className="pro-hero">
        <p className="pro-eyebrow">Plan Pro</p>
        <h1>Más IsaBot, <em>sin contar monedas</em>.</h1>
        <p className="pro-lead">Con Pro usas los modelos de IA más potentes, conversas con IsaBot sin gastar monedas en mensajes básicos y desbloqueas todas las herramientas y personalidades.</p>
      </header>

      <section className="pro-plans" aria-label="Planes">
        <article className="pro-plan">
          <h2>Gratis</h2>
          <p className="pro-price">$0</p>
          <p className="pro-per">Para siempre</p>
          <ul>
            <li>Todas las herramientas básicas de IsaHaven</li>
            <li>Gemini Flash, GPT-OSS y 15 mensajes diarios con Claude Haiku</li>
            <li>IsaVideo y la Máquina de videojuegos</li>
          </ul>
          {signedIn ? <span className="pro-current">Tu plan actual si no eres Pro</span> : <a href="/auth?crear=1" className="pro-btn ghost">Crear cuenta gratis</a>}
        </article>

        <article className="pro-plan">
          <h2>Pro mensual</h2>
          <p className="pro-price">{PRO_PRICES.monthly.label}</p>
          <p className="pro-per">{PRO_PRICES.monthly.per} · {PRO_PRICES.monthly.note}</p>
          <ul>
            <li>Todo lo del plan gratis</li>
            <li>Claude Sonnet 5.5 y búsqueda web</li>
            <li>Mensajes básicos sin gastar monedas</li>
          </ul>
          <button type="button" className="pro-btn" onClick={() => pay("monthly")}>Pagar un mes</button>
        </article>

        <article className="pro-plan featured">
          <span className="pro-badge">Ahorras 33%</span>
          <h2>Pro anual</h2>
          <p className="pro-price">{PRO_PRICES.yearly.label}</p>
          <p className="pro-per">{PRO_PRICES.yearly.per} · {PRO_PRICES.yearly.note}</p>
          <ul>
            <li>Todo lo del Pro mensual</li>
            <li>Un solo pago por 12 meses</li>
            <li>El precio más bajo por mes</li>
          </ul>
          <button type="button" className="pro-btn" onClick={() => pay("yearly")}>Pagar un año</button>
        </article>
      </section>
      {signedIn === false && (
        <p className="pro-tip">¿Aún no tienes cuenta? <a href="/auth?crear=1">Créala gratis</a> antes de pagar y usa el mismo correo en el pago.</p>
      )}

      <section className="pro-section">
        <div className="pro-section-head">
          <p className="pro-eyebrow">Modelos incluidos en Pro</p>
          <h2>Los modelos más capaces, con su mascota</h2>
        </div>
        <ul className="pro-models">
          {[sonnet, web, haiku].map((b) => (
            <li key={b.id}>
              <img src={MODEL_MASCOTS[b.mascot]} alt={`${b.mascotName}, mascota de ${b.name}`} width={160} height={160} loading="lazy" />
              <span className="pro-mascot">{b.mascotName}</span>
              <strong>{b.name}</strong>
              <small>{b.company} · {b.use}</small>
            </li>
          ))}
        </ul>
      </section>

      <section className="pro-section">
        <div className="pro-section-head">
          <p className="pro-eyebrow">Comparación</p>
          <h2>Gratis y Pro, punto por punto</h2>
        </div>
        <div className="pro-table" role="table" aria-label="Comparación de planes">
          <div className="pro-tr pro-th" role="row">
            <span role="columnheader">Qué incluye</span>
            <span role="columnheader">Gratis</span>
            <span role="columnheader">Pro</span>
          </div>
          {ROWS.map((r) => (
            <div key={r.label} className="pro-tr" role="row">
              <span role="cell" className="pro-row-label">{r.label}{r.note && <small>{r.note}</small>}</span>
              <span role="cell"><Cell v={r.free} /></span>
              <span role="cell" className="pro-col-pro"><Cell v={r.pro} /></span>
            </div>
          ))}
        </div>
      </section>

      <section className="pro-section">
        <div className="pro-section-head">
          <p className="pro-eyebrow">Preguntas</p>
          <h2>Antes de pagar</h2>
        </div>
        <div className="pro-faq">
          {FAQ.map((f) => (
            <details key={f.q}>
              <summary>{f.q}</summary>
              <p>{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      <footer className="pro-foot">
        <p>¿Tienes dudas? Escríbele a IsaBot dentro de IsaHaven o revisa los <Link to="/terminos">términos</Link> y la <Link to="/privacidad">privacidad</Link>.</p>
        <small>Hecho por Isabella Rodríguez Roque en IsaroroStudio.</small>
      </footer>
    </main>
  );
}
