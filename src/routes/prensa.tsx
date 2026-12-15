import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Mail } from "lucide-react";
import { KDP_AUTHOR_URL, storeBooks } from "@/lib/library";
import "@/pro.css";

const CONTACT_EMAIL = "isaroro2021@gmail.com";

export const Route = createFileRoute("/prensa")({
  head: () => ({
    meta: [
      { title: "Prensa · IsaroroStudio, IsaHaven e IsaClass" },
      { name: "description", content: "Información para periodistas sobre Isabella Rodríguez Roque y sus proyectos: IsaHaven, IsaClass y sus libros en Amazon." },
      { property: "og:title", content: "Prensa · IsaroroStudio" },
      { property: "og:description", content: "Datos, descripciones y contacto para periodistas." },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://isarorostudio.com/prensa" },
      { property: "og:image", content: "https://isarorostudio.com/og-image.jpg" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: "https://isarorostudio.com/prensa" }],
  }),
  component: PrensaPage,
});

const PRODUCTS = [
  {
    name: "IsaHaven",
    url: "https://isarorostudio.com",
    short: "Un lugar para estudiar, crear y organizar el día, con IsaBot como asistente.",
    long: "Reúne herramientas para escribir, diseñar (IsaStudio), hacer videos (IsaVideo), crear juegos (la Máquina de videojuegos) y organizar el día. IsaBot responde con modelos reales de Google, OpenAI y Anthropic, y cada modelo tiene su propia mascota para que la persona sepa siempre cuál le está respondiendo.",
  },
  {
    name: "IsaClass",
    url: "https://isaclass.lovable.app",
    short: "Plataforma para colegios, fundaciones y universidades.",
    long: "Cursos, tareas, asistencia, notas, resúmenes de clase y apuntes con IA en un solo lugar. Los datos de cada institución están separados, las notas no se pueden cambiar desde la cuenta de un estudiante y la asistente de IA tiene reglas de seguridad para menores.",
  },
  {
    name: "Libros en Amazon",
    url: KDP_AUTHOR_URL,
    short: "Cuentos ilustrados y libros para colorear para niños y jóvenes.",
    long: "Isabella escribe e ilustra sus libros y los publica en Amazon. Su próximo libro, «Aventuras Temporales», sale el martes 19 de enero de 2027.",
  },
];

const FACTS = [
  ["Creadora", "Isabella Rodríguez Roque"],
  ["Ciudad", "Cali, Colombia"],
  ["Estudio", "IsaroroStudio"],
  ["Productos", "IsaHaven, IsaClass y libros en Amazon"],
  ["Contacto", CONTACT_EMAIL],
] as const;

function PrensaPage() {
  const mail = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent("Solicitud de prensa · IsaroroStudio")}`;
  return (
    <main className="pro">
      <nav className="pro-nav">
        <Link to="/" className="pro-back"><ArrowLeft size={16} /> IsaHaven</Link>
        <a href={mail} className="pro-link">Escribir</a>
      </nav>

      <header className="pro-hero">
        <p className="pro-eyebrow">Prensa</p>
        <h1>Una creadora caleña que hace <em>tecnología y libros</em>.</h1>
        <p className="pro-lead">Isabella Rodríguez Roque crea herramientas con inteligencia artificial para estudiar, enseñar y crear, y escribe libros para niños y jóvenes. Aquí están los datos para escribir sobre su trabajo.</p>
        <div className="emp-cta">
          <a href={mail} className="pro-btn"><Mail size={16} />&nbsp;Pedir una entrevista</a>
        </div>
      </header>

      <section className="pro-section">
        <div className="pro-section-head">
          <p className="pro-eyebrow">En pocas palabras</p>
          <h2>Datos básicos</h2>
        </div>
        <dl className="press-facts">
          {FACTS.map(([k, v]) => (
            <div key={k}><dt>{k}</dt><dd>{v}</dd></div>
          ))}
        </dl>
      </section>

      <section className="pro-section">
        <div className="pro-section-head">
          <p className="pro-eyebrow">Proyectos</p>
          <h2>Qué ha creado</h2>
        </div>
        <ul className="emp-tools">
          {PRODUCTS.map((p) => (
            <li key={p.name}>
              <small>{p.name}</small>
              <strong>{p.short}</strong>
              <p>{p.long}</p>
              <a className="press-link" href={p.url} target="_blank" rel="noopener noreferrer">{p.url.replace(/^https:\/\//, "").replace(/\/.*$/, "")}</a>
            </li>
          ))}
        </ul>
      </section>

      <section className="pro-section">
        <div className="pro-section-head">
          <p className="pro-eyebrow">En sus palabras</p>
          <h2>Por qué hizo IsaHaven</h2>
        </div>
        <blockquote className="press-quote">
          «Hice IsaHaven porque quería una sola herramienta para mis tareas, mis escritos y mis proyectos.»
          <cite>Isabella Rodríguez Roque, en la portada de IsaHaven</cite>
        </blockquote>
      </section>

      <section className="pro-section">
        <div className="pro-section-head">
          <p className="pro-eyebrow">Libros</p>
          <h2>Portadas para usar en notas</h2>
        </div>
        <ul className="press-books">
          {storeBooks.map((b) => (
            <li key={b.id}>
              <a href={b.cover} download><img src={b.cover} alt={`Portada de ${b.title}`} loading="lazy" /></a>
              <span>{b.title}</span>
            </li>
          ))}
        </ul>
        <p className="pro-tip" style={{ padding: 0 }}>Haz clic en una portada para descargarla. Para fotos de Isabella o capturas de pantalla, escribe al correo.</p>
      </section>

      <footer className="pro-foot">
        <p>Contacto de prensa: <a href={mail}>{CONTACT_EMAIL}</a></p>
        <small>IsaroroStudio · Cali, Colombia.</small>
      </footer>
    </main>
  );
}
