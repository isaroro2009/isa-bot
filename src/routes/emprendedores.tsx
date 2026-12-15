import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Clapperboard, LayoutTemplate, Mail, MessageSquareText } from "lucide-react";
import { PRO_PRICES } from "@/lib/ibc";
import "@/pro.css";

const CONTACT_EMAIL = "isaroro2021@gmail.com";

export const Route = createFileRoute("/emprendedores")({
  head: () => ({
    meta: [
      { title: "IsaHaven para emprendedores y agencias · Contenido para redes con IA" },
      { name: "description", content: "Diseños, videos cortos y textos para las redes de tu negocio, hechos con IA en IsaHaven. Gratis para empezar." },
      { property: "og:title", content: "IsaHaven para emprendedores y agencias" },
      { property: "og:description", content: "Diseños, videos cortos y textos para las redes de tu negocio. Gratis para empezar." },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://isarorostudio.com/emprendedores" },
      { property: "og:image", content: "https://isarorostudio.com/og-image.jpg" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: "https://isarorostudio.com/emprendedores" }],
  }),
  component: EmprendedoresPage,
});

const TOOLS = [
  {
    icon: LayoutTemplate,
    name: "IsaStudio",
    what: "Diseños para tus publicaciones",
    text: "Plantillas para publicaciones de Instagram, historias, portadas de YouTube y piezas de negocio. Cambias textos, colores y fotos, y descargas en PNG, JPG o PDF.",
  },
  {
    icon: Clapperboard,
    name: "IsaVideo",
    what: "Videos para mostrar tu producto",
    text: "Videos de 1 a 5 minutos con guion, voz y música, listos para publicar o mostrar a tus clientes.",
  },
  {
    icon: MessageSquareText,
    name: "IsaBot",
    what: "Textos e ideas",
    text: "Te ayuda con descripciones, ideas para publicar, respuestas a clientes y el plan de la semana. En cada respuesta ves qué modelo de IA la escribió.",
  },
];

const STEPS = [
  { n: "01", t: "Crea tu cuenta", d: "Es gratis y no pide tarjeta." },
  { n: "02", t: "Elige una plantilla", d: "En IsaStudio buscas por tipo de pieza: publicación, historia, portada o negocio." },
  { n: "03", t: "Pon lo de tu negocio", d: "Tu nombre, tus fotos, tus precios. IsaBot te ayuda con el texto." },
  { n: "04", t: "Descarga y publica", d: "Bajas la imagen o el video y lo subes a tus redes." },
];

const FAQ = [
  { q: "¿Cuánto cuesta?", a: `Empezar es gratis. El Plan Pro cuesta ${PRO_PRICES.monthly.label} ${PRO_PRICES.monthly.per} o ${PRO_PRICES.yearly.label} ${PRO_PRICES.yearly.per}, sin cobros automáticos.` },
  { q: "¿Necesito saber diseño?", a: "No. Partes de una plantilla y cambias lo que quieras. Si algo no te gusta, deshaces el cambio." },
  { q: "¿Sirve para una agencia?", a: "Sí. Puedes guardar un diseño por cliente y reutilizarlo cada semana. Si tienes una agencia, escríbeme y hablamos de un mes de prueba del Plan Pro." },
  { q: "¿De quién son los diseños?", a: "Tuyos. Lo que haces en IsaHaven queda guardado en tu cuenta y lo descargas cuando quieras." },
];

function EmprendedoresPage() {
  const agencyMail = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent("Mes de prueba de IsaHaven Pro para mi agencia")}&body=${encodeURIComponent("Hola, Isabella. Tengo una agencia y quiero probar IsaHaven Pro con un cliente.\n\nNombre de la agencia:\nCiudad:\nCorreo con el que me registré en IsaHaven:")}`;
  return (
    <main className="pro">
      <nav className="pro-nav">
        <Link to="/" className="pro-back"><ArrowLeft size={16} /> IsaHaven</Link>
        <Link to="/pro" className="pro-link">Planes</Link>
      </nav>

      <header className="pro-hero">
        <p className="pro-eyebrow">Para emprendedores y agencias</p>
        <h1>Las redes de tu negocio, <em>sin contratar a nadie</em>.</h1>
        <p className="pro-lead">En IsaHaven haces los diseños, los videos y los textos de tus publicaciones con ayuda de la IA. Empiezas gratis y en unos minutos tienes tu primera pieza lista.</p>
        <div className="emp-cta">
          <a href="/auth?crear=1" className="pro-btn">Crear cuenta gratis</a>
          <a href="#agencias" className="pro-btn ghost">Tengo una agencia</a>
        </div>
      </header>

      <section className="pro-section">
        <div className="pro-section-head">
          <p className="pro-eyebrow">Lo que usas</p>
          <h2>Tres herramientas para tu contenido</h2>
        </div>
        <ul className="emp-tools">
          {TOOLS.map(({ icon: Icon, name, what, text }) => (
            <li key={name}>
              <Icon size={26} className="emp-icon" aria-hidden="true" />
              <small>{name}</small>
              <strong>{what}</strong>
              <p>{text}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="pro-section">
        <div className="pro-section-head">
          <p className="pro-eyebrow">Gratis, sin crear cuenta</p>
          <h2>Herramientas para tu negocio</h2>
          <Link to="/gratis" className="pro-link">Ver todas las herramientas gratis →</Link>
        </div>
        <ul className="emp-free">
          <li><Link to="/calculadora-precios"><strong>Calculadora de precios</strong><span>Costos, tu tiempo, ganancia, IVA y comisiones: a cuánto vender.</span></Link></li>
          <li><Link to="/cuenta-de-cobro"><strong>Cuenta de cobro</strong><span>Tus datos, el concepto y el valor en letras, lista para guardar en PDF.</span></Link></li>
          <li><Link to="/codigo-qr"><strong>Código QR</strong><span>Para tu WhatsApp, tu menú o el wifi del local, listo para imprimir.</span></Link></li>
        </ul>
      </section>

      <section className="pro-section">
        <div className="pro-section-head">
          <p className="pro-eyebrow">Cómo empezar</p>
          <h2>De la idea a la publicación</h2>
        </div>
        <ol className="emp-steps">
          {STEPS.map((s) => (
            <li key={s.n}>
              <span>{s.n}</span>
              <strong>{s.t}</strong>
              <p>{s.d}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="pro-section" id="agencias">
        <div className="emp-agency">
          <div>
            <p className="pro-eyebrow">Agencias</p>
            <h2>Entrega más piezas a tus clientes, en menos tiempo</h2>
            <p>Si tienes una agencia pequeña, escríbeme. Te cuento cómo usarla con tus clientes y hablamos de un mes de prueba del Plan Pro.</p>
          </div>
          <a href={agencyMail} className="pro-btn"><Mail size={16} /> Escribirle a Isabella</a>
        </div>
      </section>

      <section className="pro-section">
        <div className="pro-section-head">
          <p className="pro-eyebrow">Preguntas</p>
          <h2>Antes de empezar</h2>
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
        <p>¿Dudas? Escribe a <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a> o revisa los <Link to="/terminos">términos</Link> y la <Link to="/privacidad">privacidad</Link>.</p>
        <small>Hecho por Isabella Rodríguez Roque en IsaroroStudio, en Cali.</small>
      </footer>
    </main>
  );
}
