import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import "@/pro.css";

export const Route = createFileRoute("/gratis")({
  head: () => ({
    meta: [
      { title: "Herramientas gratis sin crear cuenta | IsaHaven" },
      { name: "description", content: "Calculadora de notas, calculadora de precios, cuenta de cobro en PDF, código QR y herramientas para el aula. Gratis, en español y sin registrarte." },
      { property: "og:title", content: "Herramientas gratis · IsaHaven" },
      { property: "og:description", content: "Notas, precios, cuentas de cobro, códigos QR y herramientas para profes. Sin crear cuenta." },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://isarorostudio.com/gratis" },
      { property: "og:image", content: "https://isarorostudio.com/og-image.jpg" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: "https://isarorostudio.com/gratis" }],
  }),
  component: FreeTools,
});

type Tool = { title: string; text: string; to?: "/calculadora-notas" | "/calculadora-precios" | "/cuenta-de-cobro" | "/codigo-qr"; href?: string };
const GROUPS: Array<{ eyebrow: string; title: string; tools: Tool[] }> = [
  {
    eyebrow: "Para estudiantes",
    title: "Estudiar",
    tools: [{ title: "Calculadora de notas", text: "Tu promedio ponderado y cuánto necesitas en lo que falta para pasar.", to: "/calculadora-notas" }],
  },
  {
    eyebrow: "Para emprendedores e independientes",
    title: "Vender y cobrar",
    tools: [
      { title: "Calculadora de precios", text: "Costos, tu tiempo, ganancia, IVA y comisiones: a cuánto vender.", to: "/calculadora-precios" },
      { title: "Cuenta de cobro", text: "Tus datos y el concepto; el valor en letras se escribe solo. Se guarda en PDF.", to: "/cuenta-de-cobro" },
      { title: "Código QR", text: "Para tu WhatsApp, tu menú, tu página o el wifi del local, listo para imprimir.", to: "/codigo-qr" },
    ],
  },
  {
    eyebrow: "Para profes",
    title: "En el aula",
    tools: [{ title: "Herramientas para el aula", text: "Sorteo sin repetir, grupos al azar, temporizador, semáforo de ruido y tabla de puntos a nota. En isaClass.", href: "https://isaclass.lovable.app/herramientas" }],
  },
];

function FreeTools() {
  return (
    <main className="pro">
      <nav className="pro-nav">
        <Link to="/" className="pro-back"><ArrowLeft size={16} /> IsaHaven</Link>
        <Link to="/emprendedores" className="pro-link">IsaHaven para negocios</Link>
      </nav>
      <header className="pro-hero calc-hero">
        <p className="pro-eyebrow">Gratis · sin crear cuenta</p>
        <h1>Herramientas <em>gratis</em> para el día a día</h1>
        <p className="pro-lead">Funcionan en tu navegador y lo que escribes se queda en tu equipo. Si te sirven, compártelas.</p>
      </header>
      {GROUPS.map((g) => (
        <section key={g.title} className="pro-section">
          <div className="pro-section-head">
            <p className="pro-eyebrow">{g.eyebrow}</p>
            <h2>{g.title}</h2>
          </div>
          <ul className="emp-free">
            {g.tools.map((t) => (
              <li key={t.title}>
                {t.to
                  ? <Link to={t.to}><strong>{t.title}</strong><span>{t.text}</span></Link>
                  : <a href={t.href} target="_blank" rel="noopener noreferrer"><strong>{t.title}</strong><span>{t.text}</span></a>}
              </li>
            ))}
          </ul>
        </section>
      ))}
      <footer className="pro-foot">
        <p>¿Quieres más? En <Link to="/">IsaHaven</Link> hay diseño con plantillas, videos cortos, chat con IA y mucho más.</p>
        <small>Hecho por Isabella Rodríguez Roque en IsaroroStudio, Cali.</small>
      </footer>
    </main>
  );
}
