import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import temporales from "@/assets/portfolio/temporales.jpg";
import { storeBooks, KDP_AUTHOR_URL, type StoreBook } from "@/lib/library";
import "@/pro.css";
import "@/libros.css";

export const Route = createFileRoute("/libros")({
  head: () => ({
    meta: [
      { title: "Libros de Isabella Rodríguez Roque · Cuentos y libros para colorear" },
      { name: "description", content: "Cuentos infantiles, libros para colorear y actividades escritos e ilustrados por Isabella Rodríguez Roque. Disponibles en Amazon." },
      { property: "og:title", content: "Libros de Isabella Rodríguez Roque" },
      { property: "og:description", content: "Cuentos, libros para colorear y actividades para niños y jóvenes. Disponibles en Amazon." },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://isarorostudio.com/libros" },
      { property: "og:image", content: "https://isarorostudio.com/og-image.jpg" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: LibrosPage,
});

/** Grupos de la tienda. Un libro nuevo sin grupo aparece en "Más libros". */
const GROUPS: Array<{ id: string; title: string; sub: string; ids: string[] }> = [
  { id: "cuentos", title: "Cuentos", sub: "Historias ilustradas para leer en familia o antes de dormir.", ids: ["sofia-selva", "papa-noel"] },
  { id: "colorear", title: "Para colorear", sub: "Páginas para descansar de las pantallas y llenar de color.", ids: ["kawaii-dolls", "fairies", "valentine"] },
  { id: "actividades", title: "Actividades", sub: "Para aprender jugando, en casa o en el salón.", ids: ["actividades"] },
];

/** Libro destacado según la temporada: Navidad (nov–dic) y San Valentín (ene–feb). */
function seasonal(month: number): { id: string; eyebrow: string; line: string } | null {
  if (month === 10 || month === 11) return { id: "papa-noel", eyebrow: "Para esta Navidad", line: "Un cuento navideño que pasa en el año 2170: Papá Noel ya no usa trineo, reparte los regalos con un dron." };
  if (month === 0 || month === 1) return { id: "valentine", eyebrow: "Para San Valentín", line: "Corazones y animalitos tiernos para colorear. Un detalle para niños, amigos o compañeros del salón." };
  return null;
}

/** Próximo lanzamiento: 19 de enero de 2027, hora de Colombia. */
const NEXT_RELEASE = { title: "Aventuras Temporales", date: new Date("2027-01-19T00:00:00-05:00"), label: "martes 19 de enero de 2027" };

function NextRelease() {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(t);
  }, []);
  if (now === null) return null;
  const ms = NEXT_RELEASE.date.getTime() - now;
  const out = ms <= 0;
  // Pasados 60 días del lanzamiento, la sección se quita sola.
  if (ms < -60 * 86_400_000) return null;
  const days = Math.floor(ms / 86_400_000), hours = Math.floor((ms % 86_400_000) / 3_600_000);
  return (
    <section className="lb-feature-wrap" aria-label={out ? "Libro nuevo" : "Próximo libro"}>
      <div className="lb-feature lb-next">
        <a className="lb-feature-cover" href={KDP_AUTHOR_URL} target="_blank" rel="noopener noreferrer">
          <img src={temporales} alt={`Portada de ${NEXT_RELEASE.title}`} />
        </a>
        <div>
          <p className="pro-eyebrow">{out ? "¡Ya salió!" : "Próximo libro"}</p>
          <h2>{NEXT_RELEASE.title}</h2>
          {out
            ? <p className="lb-feature-line">Mi libro nuevo ya está en Amazon.</p>
            : <>
                <p className="lb-feature-line">Sale el {NEXT_RELEASE.label} en Amazon.</p>
                <p className="lb-count" aria-live="off"><strong>{days}</strong> {days === 1 ? "día" : "días"} <strong>{hours}</strong> {hours === 1 ? "hora" : "horas"}</p>
              </>}
          <a className="pro-btn" href={KDP_AUTHOR_URL} target="_blank" rel="noopener noreferrer">{out ? "Verlo en Amazon" : "Seguir mi página de autora"} <ArrowUpRight size={16} /></a>
        </div>
      </div>
    </section>
  );
}

function BookCard({ b }: { b: StoreBook }) {
  return (
    <li className="lb-book">
      <a className="lb-cover" href={b.amazonUrl} target="_blank" rel="noopener noreferrer" aria-label={`Ver ${b.title} en Amazon`}>
        <img src={b.cover} alt={`Portada de ${b.title}`} loading="lazy" />
      </a>
      <span className="lb-tag">{b.tagline}</span>
      <strong>{b.title}</strong>
      <p>{b.description}</p>
      <a className="pro-btn ghost lb-buy" href={b.amazonUrl} target="_blank" rel="noopener noreferrer">
        Ver en Amazon <ArrowUpRight size={16} />
      </a>
    </li>
  );
}

function LibrosPage() {
  const [feature, setFeature] = useState<ReturnType<typeof seasonal>>(null);
  useEffect(() => { setFeature(seasonal(new Date().getMonth())); }, []);

  const byId = new Map(storeBooks.map((b) => [b.id, b]));
  const grouped = new Set(GROUPS.flatMap((g) => g.ids));
  const others = storeBooks.filter((b) => !grouped.has(b.id));
  const featured = feature ? byId.get(feature.id) : undefined;

  return (
    <main className="pro lb">
      <nav className="pro-nav">
        <Link to="/" className="pro-back"><ArrowLeft size={16} /> IsaHaven</Link>
        <a className="pro-link" href={KDP_AUTHOR_URL} target="_blank" rel="noopener noreferrer">Mi página en Amazon <ArrowUpRight size={14} /></a>
      </nav>

      <header className="pro-hero">
        <p className="pro-eyebrow">Libros</p>
        <h1>Cuentos y páginas <em>para colorear</em>, hechos a mano.</h1>
        <p className="pro-lead">
          Soy Isabella Rodríguez Roque. Escribo e ilustro libros para niños y jóvenes: aventuras, hadas, muñequitas kawaii y actividades para aprender jugando. Todos están en Amazon.
        </p>
      </header>

      <NextRelease />

      {featured && feature && (
        <section className="lb-feature-wrap" aria-label={feature.eyebrow}>
          <div className="lb-feature">
            <a className="lb-feature-cover" href={featured.amazonUrl} target="_blank" rel="noopener noreferrer">
              <img src={featured.cover} alt={`Portada de ${featured.title}`} />
            </a>
            <div>
              <p className="pro-eyebrow">{feature.eyebrow}</p>
              <h2>{featured.title}</h2>
              <p className="lb-feature-line">{feature.line}</p>
              <a className="pro-btn" href={featured.amazonUrl} target="_blank" rel="noopener noreferrer">Comprar en Amazon <ArrowUpRight size={16} /></a>
            </div>
          </div>
        </section>
      )}

      {GROUPS.map((g) => {
        const books = g.ids.map((id) => byId.get(id)).filter((b): b is StoreBook => !!b);
        if (!books.length) return null;
        return (
          <section key={g.id} id={g.id} className="pro-section">
            <div className="pro-section-head">
              <h2>{g.title}</h2>
              <p className="lb-sub">{g.sub}</p>
            </div>
            <ul className="lb-grid">{books.map((b) => <BookCard key={b.id} b={b} />)}</ul>
          </section>
        );
      })}

      {others.length > 0 && (
        <section className="pro-section">
          <div className="pro-section-head"><h2>Más libros</h2></div>
          <ul className="lb-grid">{others.map((b) => <BookCard key={b.id} b={b} />)}</ul>
        </section>
      )}

      <section className="pro-section">
        <div className="lb-gift">
          <div>
            <h2>¿Buscas un regalo?</h2>
            <p>Los cuentos sirven para leer en familia y los libros de colorear son un detalle sin pantallas para niños, amigos o compañeros del salón.</p>
          </div>
          <a className="pro-btn" href={KDP_AUTHOR_URL} target="_blank" rel="noopener noreferrer">Ver todos en Amazon <ArrowUpRight size={16} /></a>
        </div>
      </section>

      <footer className="pro-foot">
        Las compras se hacen en Amazon. Hecho por Isabella Rodríguez Roque en <Link to="/">IsaHaven</Link>.
      </footer>
    </main>
  );
}
