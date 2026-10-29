import { createFileRoute, Link } from "@tanstack/react-router";
import { KDP_AUTHOR_URL } from "@/lib/library";
import sofia from "@/assets/portfolio/sofia.jpg";
import sofiaIn from "@/assets/portfolio/interior-mono.jpg";
import papa from "@/assets/portfolio/papa-noel.jpg";
import kwai from "@/assets/portfolio/kwai.jpg";
import fairy from "@/assets/portfolio/fairy.jpg";
import oso from "@/assets/portfolio/oso.jpg";
import actividades from "@/assets/portfolio/actividades.jpg";
import temporales from "@/assets/portfolio/temporales.jpg";
import planner from "@/assets/portfolio/planner.jpg";
import snoopy from "@/assets/portfolio/snoopy.jpg";
import cinnamon from "@/assets/portfolio/cinnamonroll.jpg";
import kuromi from "@/assets/portfolio/kuromi.jpg";
import gato from "@/assets/portfolio/gato3d.jpg";
import melody from "@/assets/portfolio/melody.jpg";
import avatar from "@/assets/portfolio/avatar.jpg";

export const Route = createFileRoute("/portafolio")({
  head: () => ({
    meta: [
      { title: "Portafolio de Isabella Rodríguez — IsaRoro Studio | IsaHaven" },
      { name: "description", content: "Proyectos tecnológicos, libros publicados en Amazon KDP, ilustración y modelado 3D de Isabella Rodríguez, fundadora de IsaHaven." },
      { property: "og:title", content: "Portafolio y proyectos — IsaRoro Studio" },
      { property: "og:description", content: "IsaHaven, IsaBot, libros infantiles y de colorear en Amazon, ilustración y 3D." },
      { property: "og:type", content: "profile" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Portfolio,
});

const TECH = [
  { e: "🌌", t: "IsaHaven", d: "Ecosistema de IA para aprender, crear y organizarse: chat, biblioteca, comunidad, academia y economía IBC.", to: "/" as const },
  { e: "🤖", t: "IsaBot + Junta de IAs", d: "Asistente con agentes que navegan la web, crean PDFs, envían correos, recordatorios y deliberan en junta.", to: "/" as const },
  { e: "🎬", t: "IsaVideo", d: "Analiza una página web y genera un video promocional con IA en Full HD.", to: "/videos" as const },
  { e: "💻", t: "Apps de escritorio", d: "IsaHaven para Windows, Mac (DMG) y Linux, conectadas siempre a la versión en vivo.", to: "/descargar" as const },
  { e: "📊", t: "Pitch para inversores", d: "Métricas, arquitectura y visión del producto.", to: "/pitch" as const },
];

const BOOKS = [
  { img: sofia, t: "Las Aventuras de Sofía en la Selva", k: "Cuento infantil ilustrado" },
  { img: papa, t: "La aventura del dron de Papá Noel", k: "Cuento navideño futurista (año 2170)" },
  { img: kwai, t: "Kawaii Study Dolls", k: "Libro de colorear" },
  { img: fairy, t: "Fairies Fun & Fantasy", k: "Libro de colorear" },
  { img: oso, t: "Valentine's Coloring Book", k: "Libro de colorear" },
  { img: actividades, t: "Actividades Didácticas", k: "Actividades para niños" },
];

const ART = [
  { img: temporales, t: "Aventuras Temporales (próximamente)" },
  { img: sofiaIn, t: "Interior de Sofía" },
  { img: planner, t: "Planner mensual" },
  { img: snoopy, t: "Calendario ilustrado" },
  { img: cinnamon, t: "Ilustración Procreate" },
  { img: kuromi, t: "Modelado 3D en Blender" },
  { img: gato, t: "Personaje 3D" },
  { img: melody, t: "Render 3D" },
  { img: avatar, t: "Avatar con IA generativa" },
];

function Portfolio() {
  return (
    <main className="min-h-screen bg-background text-foreground">
      <header className="mx-auto max-w-6xl px-5 pb-10 pt-12">
        <Link to="/" className="text-sm text-muted-foreground hover:text-primary">← IsaHaven</Link>
        <p className="mt-8 text-xs font-bold uppercase tracking-[0.3em] text-primary">IsaRoro Studio · Portafolio</p>
        <h1 className="mt-3 text-4xl font-black leading-tight md:text-6xl">Isabella Rodríguez</h1>
        <p className="mt-4 max-w-2xl text-lg text-muted-foreground">
          Fundadora y desarrolladora de IsaHaven. Uno tecnología, inteligencia artificial e ilustración para crear productos digitales, libros y experiencias de aprendizaje.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <a href={KDP_AUTHOR_URL} target="_blank" rel="noopener noreferrer" className="rounded-full bg-primary px-5 py-2.5 font-semibold text-primary-foreground">Mis libros en Amazon</a>
          <Link to="/pitch" className="rounded-full border border-border px-5 py-2.5 font-semibold">Ver pitch</Link>
          <a href="https://www.instagram.com/rodriguezroqueisabella/" target="_blank" rel="noopener noreferrer" className="rounded-full border border-border px-5 py-2.5 font-semibold">Instagram</a>
        </div>
      </header>

      <section className="mx-auto max-w-6xl px-5 py-10">
        <h2 className="text-2xl font-black md:text-3xl">Proyectos tecnológicos</h2>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {TECH.map((p) => (
            <Link key={p.t} to={p.to} className="rounded-2xl border border-border bg-card p-6 transition hover:-translate-y-1 hover:border-primary">
              <span className="text-3xl">{p.e}</span>
              <h3 className="mt-3 text-lg font-bold">{p.t}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{p.d}</p>
            </Link>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-10">
        <h2 className="text-2xl font-black md:text-3xl">Libros publicados en Amazon KDP</h2>
        <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-3">
          {BOOKS.map((b) => (
            <a key={b.t} href={KDP_AUTHOR_URL} target="_blank" rel="noopener noreferrer" className="overflow-hidden rounded-2xl border border-border bg-card transition hover:-translate-y-1">
              <img src={b.img} alt={`Portada de ${b.t}`} loading="lazy" className="aspect-square w-full object-cover" />
              <div className="p-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-primary">{b.k}</p>
                <h3 className="mt-1 font-bold">{b.t}</h3>
                <p className="mt-2 text-sm text-muted-foreground">Ver en Amazon →</p>
              </div>
            </a>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-10 pb-20">
        <h2 className="text-2xl font-black md:text-3xl">Ilustración, diseño y 3D</h2>
        <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-3">
          {ART.map((a) => (
            <figure key={a.t} className="overflow-hidden rounded-2xl border border-border bg-card">
              <img src={a.img} alt={a.t} loading="lazy" className="aspect-square w-full object-cover" />
              <figcaption className="p-3 text-sm text-muted-foreground">{a.t}</figcaption>
            </figure>
          ))}
        </div>
      </section>
    </main>
  );
}
