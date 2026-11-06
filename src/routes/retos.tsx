import { createFileRoute, Link } from "@tanstack/react-router";
import "@/apps.css";

export const Route = createFileRoute("/retos")({
  head: () => ({
    meta: [
      { title: "Retos IsaHaven — Hackathon de noviembre y Reto Navideño" },
      { name: "description", content: "Participa en el Hackathon IsaHaven de 5 días y en el Reto Navideño de diciembre: apps, historias y videos con IA." },
      { property: "og:title", content: "Retos IsaHaven" },
      { property: "og:description", content: "Hackathon de 5 días en noviembre y Reto Navideño de un mes en diciembre." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Retos,
});

const TRACKS = [
  { emoji: "🕹️", title: "Mini-Apps", text: "Crea un juego o herramienta en el Constructor.", to: "/constructor" as const },
  { emoji: "📖", title: "Historias y libros", text: "Escribe un cuento o guía en el Cuaderno Inteligente.", to: "/biblioteca" as const },
  { emoji: "🎬", title: "Video con IA", text: "Produce un video creativo en IsaVideo.", to: "/videos" as const },
];
const WEEKS = [
  { n: 1, title: "Cuentos de Navidad", text: "Una historia navideña en el Cuaderno Inteligente." },
  { n: 2, title: "Mini-apps festivas", text: "Tarjeta interactiva, juego de nieve o generador de deseos." },
  { n: 3, title: "Videos navideños", text: "Un saludo o comercial festivo en IsaVideo." },
  { n: 4, title: "Gala de Nochebuena", text: "Votación de la comunidad con las mejores obras del mes." },
];

function Retos() {
  return (
    <main className="ev-page">
      <h1 className="text-3xl font-bold">🏆 Retos IsaHaven</h1>
      <p className="mt-2 text-muted-foreground">Crea con IsaBot, forma equipo con el botón 🤝 Colaborar y publica en la galería. La comunidad vota con ❤️.</p>

      <section className="ev-card">
        <span className="ev-badge">Noviembre · 5 días</span>
        <h2 className="mt-2">⚡ Hackathon IsaHaven</h2>
        <p className="mt-1">Del 18 al 22 de noviembre. Elige una o varias pistas:</p>
        <div className="ev-tracks">{TRACKS.map((t) => <div key={t.title}><strong>{t.emoji} {t.title}</strong><p className="mt-1 text-sm">{t.text}</p><Link to={t.to} className="mt-2 inline-block text-sm underline">Empezar →</Link></div>)}</div>
        <ol className="mt-4 list-decimal space-y-1 pl-5 text-sm">
          <li>Día 1: consignas y formación de equipos.</li>
          <li>Días 2 a 4: crea con IsaBot (puedes hacer Remix de otras creaciones).</li>
          <li>Día 5: publica en la galería y vota tus favoritas.</li>
        </ol>
      </section>

      <section className="ev-card">
        <span className="ev-badge">Diciembre · 1 mes</span>
        <h2 className="mt-2">🎄 Reto Navideño Galáctico</h2>
        <p className="mt-1">Del 1 al 31 de diciembre, un tema nuevo cada semana:</p>
        <div className="ev-tracks">{WEEKS.map((w) => <div key={w.n}><strong>Semana {w.n}: {w.title}</strong><p className="mt-1 text-sm">{w.text}</p></div>)}</div>
      </section>

      <p className="mt-6 text-sm text-muted-foreground">Los premios se anunciarán pronto. ¿Quieres sumarte a un equipo? Revisa tus <Link to="/colaboraciones" className="underline">colaboraciones</Link>.</p>
    </main>
  );
}
