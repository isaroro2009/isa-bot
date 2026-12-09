import { createFileRoute, Link } from "@tanstack/react-router";

export const Route = createFileRoute("/pitch")({
  head: () => ({
    meta: [
      { title: "IsaBot — Pitch: IA creativa gamificada para LATAM" },
      {
        name: "description",
        content:
          "IsaBot: co-piloto de IA creativa con economía gamificada (IsaBot Coins), agentes autónomos, academia y red social de creadores. Métricas, arquitectura y demo en vivo.",
      },
      { property: "og:title", content: "IsaBot — Pitch para ecosistemas tech" },
      {
        property: "og:description",
        content: "Economía IBC, agentes de IA, IsaStudio, IsaSpace e IsaAcademy en una sola plataforma. Demo en vivo.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: PitchPage,
});

const METRICS = [
  { k: "Agentes de IA", v: "6+", d: "Chat, PDF, email, ventas, planner y noticias" },
  { k: "Módulos vivos", v: "4", d: "IsaStudio, IsaSpace, IsaAcademy, IsaAgent" },
  { k: "Economía", v: "IBC", d: "Moneda gamificada con rachas y tienda" },
  { k: "Disponibilidad", v: "24/7", d: "PWA instalable + modo sin conexión" },
];

const PILLARS = [
  {
    e: "🪙",
    t: "IsaBot Coins (IBC)",
    d: "Economía gamificada estilo Duolingo: rachas diarias, recompensas por crear y publicar, tienda de skins y suscripción PRO. Monetización híbrida: freemium + micro-compras.",
  },
  {
    e: "🤖",
    t: "Agentes autónomos",
    d: "Agentes que redactan, generan PDFs, envían correos, planifican el día y hacen prospección. Enrutamiento multi-modelo (Groq, Gemini, modelos locales en el dispositivo).",
  },
  {
    e: "🎨",
    t: "IsaStudio",
    d: "Suite creativa tipo Canva: plantillas, lienzo editable, pixel art, documentos, slides y hojas de cálculo con exportación instantánea a PDF/PNG/CSV.",
  },
  {
    e: "🪐",
    t: "IsaSpace + IsaAcademy",
    d: "Red social de \"proof of creation\" para creadores y una academia de IA, 3D y desarrollo con retos que devuelven IBC. Retención por comunidad y aprendizaje.",
  },
];

const STACK = [
  "TanStack Start + React 19",
  "Backend serverless en el edge",
  "Postgres con RLS estricta",
  "Multi-modelo: Groq · Gemini · WebLLM local",
  "PWA instalable (Android / iOS)",
  "API de WhatsApp Business / Evolution",
];

function PitchPage() {
  return (
    <main className="pitch">
      <style>{`
        .pitch{min-height:100vh;background:var(--haven-night);color:var(--haven-text);font-family:var(--font-sans);padding:0 0 64px;}
        .pitch-wrap{max-width:1080px;margin:0 auto;padding:0 clamp(16px,4vw,40px);}
        .pitch-hero{padding:clamp(40px,8vw,96px) 0 40px;text-align:left;border-bottom:1px solid var(--haven-line);}
        .pitch-badge{display:inline-block;font-size:13px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:var(--haven-gold);}
        .pitch h1{font-family:var(--font-display);font-weight:400;font-size:clamp(34px,5.6vw,64px);line-height:1.04;letter-spacing:-.02em;margin:16px 0 18px;color:var(--haven-text);max-width:18ch;}
        .pitch-sub{font-size:clamp(16px,1.8vw,19px);max-width:62ch;margin:0;color:var(--haven-muted);line-height:1.6;}
        .pitch-ctas{display:flex;gap:10px;flex-wrap:wrap;justify-content:flex-start;margin-top:28px;}
        .pitch-btn{border:none;cursor:pointer;border-radius:9px;padding:13px 20px;font-weight:600;font-size:15px;text-decoration:none;display:inline-flex;align-items:center;gap:6px;background:var(--haven-purple);color:var(--haven-surface);}
        .pitch-btn:hover{background:var(--haven-purple-deep);}
        .pitch-btn.ghost{background:transparent;color:var(--haven-text);border:1px solid var(--haven-line);}
        .pitch-btn.ghost:hover{background:var(--haven-night-soft);}
        .pitch-grid{display:grid;gap:0;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));margin:40px 0;border-top:1px solid var(--haven-line);border-bottom:1px solid var(--haven-line);}
        .pitch-metric{padding:24px 20px;text-align:left;border-left:1px solid var(--haven-line);}
        .pitch-metric:first-child{border-left:0;padding-left:0;}
        .pitch-metric b{display:block;font-family:var(--font-display);font-weight:400;font-size:44px;line-height:1;color:var(--haven-purple);margin-bottom:8px;}
        .pitch-metric span{font-weight:600;font-size:15px;}
        .pitch-metric small{display:block;margin-top:6px;font-size:13px;color:var(--haven-muted);line-height:1.45;}
        .pitch-section{margin:64px 0;}
        .pitch-section h2{font-family:var(--font-display);font-weight:400;font-size:clamp(26px,3.6vw,40px);letter-spacing:-.02em;color:var(--haven-text);margin-bottom:10px;}
        .pitch-section p.lead{color:var(--haven-muted);max-width:66ch;line-height:1.6;}
        .pitch-cards{display:grid;gap:14px;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));margin-top:24px;}
        .pitch-card{background:var(--haven-surface);border:1px solid var(--haven-line);border-radius:12px;padding:22px;}
        .pitch-card em{font-style:normal;font-size:24px;}
        .pitch-card h3{margin:10px 0 6px;font-size:18px;font-weight:600;color:var(--haven-text);}
        .pitch-card p{font-size:15px;line-height:1.55;color:var(--haven-muted);margin:0;}
        .pitch-chips{display:flex;flex-wrap:wrap;gap:8px;margin-top:18px;}
        .pitch-chip{background:var(--haven-surface);border:1px solid var(--haven-line);border-radius:6px;padding:7px 12px;font-size:13px;font-weight:500;color:var(--haven-text);}
        .pitch-flow{display:grid;gap:10px;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));margin-top:20px;counter-reset:step;}
        .pitch-step{background:var(--haven-surface);border:1px solid var(--haven-line);border-radius:10px;padding:16px;font-size:14px;color:var(--haven-text);text-align:left;font-weight:500;}
        .pitch-foot{text-align:left;margin-top:56px;padding-top:24px;border-top:1px solid var(--haven-line);color:var(--haven-muted);font-size:14px;}
        @media(max-width:640px){.pitch-metric{border-left:0;padding-left:0;border-top:1px solid var(--haven-line);}.pitch-metric:first-child{border-top:0;}}
      `}</style>

      <div className="pitch-wrap">
        <header className="pitch-hero">
          <span className="pitch-badge">IsaRoRo Studio · Pitch deck en vivo</span>
          <h1>IsaBot: el co-piloto de IA creativa que se juega, no solo se usa</h1>
          <p className="pitch-sub">
            Una plataforma que une agentes de IA, una suite creativa tipo Canva, una academia y una red social de
            creadores — todo movido por una economía gamificada propia: los IsaBot Coins (IBC).
          </p>
          <div className="pitch-ctas">
            <Link to="/" className="pitch-btn">🚀 Probar la demo en vivo</Link>
            <Link to="/empresas" className="pitch-btn ghost">🏢 IsaBot para empresas</Link>
          </div>
        </header>

        <section className="pitch-grid" aria-label="Métricas clave">
          {METRICS.map((m) => (
            <div key={m.k} className="pitch-metric">
              <b>{m.v}</b>
              <span>{m.k}</span>
              <small>{m.d}</small>
            </div>
          ))}
        </section>

        <section className="pitch-section">
          <h2>Arquitectura del producto</h2>
          <p className="lead">
            Cuatro pilares conectados por la misma moneda y el mismo motor de IA, con retención diseñada desde el
            primer día.
          </p>
          <div className="pitch-cards">
            {PILLARS.map((p) => (
              <article key={p.t} className="pitch-card">
                <em>{p.e}</em>
                <h3>{p.t}</h3>
                <p>{p.d}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="pitch-section">
          <h2>Cómo circula el valor (IBC)</h2>
          <div className="pitch-flow">
            <div className="pitch-step">1 · Entra y mantiene su racha diaria</div>
            <div className="pitch-step">2 · Gana IBC creando y publicando</div>
            <div className="pitch-step">3 · Gasta IBC en agentes y skins</div>
            <div className="pitch-step">4 · Sube a PRO o compra IBC extra</div>
          </div>
        </section>

        <section className="pitch-section">
          <h2>Stack e integraciones</h2>
          <p className="lead">Infraestructura serverless en el edge, multi-modelo y lista para escalar sin bloqueos de proveedor.</p>
          <div className="pitch-chips">
            {STACK.map((s) => (
              <span key={s} className="pitch-chip">{s}</span>
            ))}
          </div>
        </section>

        <section className="pitch-section">
          <h2>Demos que puedes abrir ahora</h2>
          <div className="pitch-ctas" style={{ justifyContent: "flex-start" }}>
            <Link to="/" className="pitch-btn ghost">💬 Chat con agentes</Link>
            <Link to="/studio" className="pitch-btn ghost">🎨 IsaStudio</Link>
            <Link to="/isaspace" className="pitch-btn ghost">🪐 IsaSpace</Link>
          </div>
        </section>

        <p className="pitch-foot">
          IsaBot — creado por Isabella Rodríguez Roque · IsaRoRo Studio. Instalable como app en Android e iOS y
          disponible también por WhatsApp.
        </p>
      </div>
    </main>
  );
}
