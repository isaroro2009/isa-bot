import type { ReactNode } from "react";
import { Link } from '@tanstack/react-router';
import { Lightbulb, Target, ShieldCheck, Heart, Bot, Wand2, Sparkles, ExternalLink, MessageCircle, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import logo from "@/assets/isahaven-logo.png";
import planet from "@/assets/landing-planet-banner.jpg";
import nebula from "@/assets/landing-nebula-strip.jpg";
import "@/haven-landing.css";

export type LandingTool = { key: string; title: string; description: string; icon: ReactNode; open: () => void; art?: string };

export type LandingRow = { title: string; eyebrow: string; items: Array<{ title: string; description: string; img?: string; locked?: boolean; open: () => void }> };

type Props = {
  mascotUrl: string;
  onTalk: () => void;
  onPlan: () => void;
  onSpace: () => void;
  rows: LandingRow[];
  extra?: ReactNode;
  actions?: ReactNode;
};

const scrollTo = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });

export function HavenLanding({ mascotUrl, onTalk, onPlan, onSpace, rows = [], extra, actions }: Props) {
  const values = [
    { t: "Creatividad", d: "Fomentamos la expresión libre y audaz a través de herramientas expresivas e intuitivas.", i: <Lightbulb /> },
    { t: "Enfoque", d: "Te ayudamos a estructurar tus rutinas para mantener la claridad y alcanzar tus objetivos.", i: <Target /> },
    { t: "IA Responsable", d: "Inteligencia artificial ética pensada para potenciar tus capacidades naturales y proteger tu proceso.", i: <ShieldCheck /> },
    { t: "Comunidad", d: "Un entorno seguro e inclusivo donde colaborar, aprender y celebrar logros colectivos.", i: <Heart /> },
  ];
  const nav = [["Inicio", "hl-inicio"], ["Ecosistema", "hl-ecosistema"], ["Valores", "hl-valores"], ["Comunidad", "hl-comunidad"]] as const;

  return (
    <div className="hl">
      <header className="hl-nav">
        <img src={logo} alt="IsaHaven" className="hl-logo" width={900} height={310} />
        <div className="hl-nav-right">
          {actions}
          <Button asChild variant="ghost" className="hl-ghost"><Link to="/portafolio">Portafolio</Link></Button>
          <Button asChild variant="ghost" className="hl-ghost"><Link to="/descargar">Descargar</Link></Button>
          <Button className="hl-cta" onClick={onTalk}><MessageCircle /> <span className="hl-cta-label">Hablar con IsaBot</span></Button>
        </div>
      </header>

      <section id="hl-inicio" className="hl-hero" data-htour="hero">
        <div className="hl-hero-copy">
          <span className="hl-pill"><Wand2 /> Ecosistema Digital con IA</span>
          <h1>Isa<span>Haven</span></h1>
          <p className="hl-lead">Tu universo todo en uno para estudiar, crear, leer y organizarte con ayuda de la IA.</p>
          <p className="hl-body">Diseñado para estudiantes, creadores y mentes curiosas. Transforma tu rutina diaria, gestiona tus proyectos con memoria personalizada y desata tu creatividad en un espacio mágico y colaborativo.</p>
          <div className="hl-actions">
            <Button data-htour="chat" className="hl-cta" onClick={onTalk}><MessageCircle /> Hablar con IsaBot</Button>
            <Button variant="outline" className="hl-ghost" onClick={onPlan}>Planear mi día <ArrowRight /></Button>
          </div>
        </div>
        <div className="hl-hero-card">
          <span className="hl-tag hl-tag-top"><Bot /> IsaBot Asistente</span>
          <img src={mascotUrl} alt="IsaBot saludando" />
          <span className="hl-tag hl-tag-bottom">Kawaii Astro-Pop</span>
        </div>
      </section>

      <div className="hl-banner"><img src={planet} alt="" width={1920} height={640} /><Sparkles className="hl-spark" /></div>

      <section id="hl-ecosistema" className="hl-section hl-glow" data-htour="row-0">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-border pb-6"><div><h2>Halloween con IsaBot</h2><p className="hl-sub">Inventa su disfraz o solicita un saludo para tu peque.</p></div><Button asChild className="hl-cta"><Link to="/halloween">Ver Halloween <ArrowRight /></Link></Button></div>
        <span className="hl-eyebrow">Ecosistema digital</span>
        <h2>Herramientas creadas para inspirarte</h2>
        <p className="hl-sub">Explora todas las soluciones que IsaHaven tiene preparadas para impulsar tus estudios, proyectos y organización diaria.</p>
        {rows.map((row) => (
          <div key={row.title} className="hl-group">
            <h3 className="hl-group-title"><span>{row.eyebrow}</span>{row.title}</h3>
            <div className="hl-grid">
              {row.items.map((c) => (
                <button type="button" key={c.title} className="hl-card hl-card-img" onClick={c.open}>
                  {c.img && <img src={c.img} alt="" loading="lazy" width={992} height={672} className="hl-card-art" />}
                  {c.locked && <span className="hl-lock">PRO</span>}
                  <strong>{c.title}</strong>
                  <small>{c.description}</small>
                  <i className="hl-open">Abrir <ArrowRight /></i>
                </button>
              ))}
            </div>
          </div>
        ))}
        {extra}
      </section>

      <section id="hl-valores" className="hl-section hl-bordered">
        <span className="hl-eyebrow">Nuestra filosofía</span>
        <h2>Valores que impulsan a IsaHaven</h2>
        <p className="hl-sub">Principios fundamentales diseñados para guiar cada una de nuestras herramientas y espacios.</p>
        <div className="hl-values">
          {values.map((v) => <div key={v.t} className="hl-value"><span>{v.i}</span><strong>{v.t}</strong><small>{v.d}</small></div>)}
        </div>
      </section>

      <section id="hl-comunidad" className="hl-section">
        <div className="hl-join">
          <div>
            <h2>Forma parte de <span>IsaSpace</span></h2>
            <p>Únete a nuestra comunidad creativa. Comparte tus publicaciones creadas en IsaStudio, celebra tus metas diarias y conecta con otros estudiantes y creadores de todo el mundo.</p>
            <Button className="hl-cta" onClick={onSpace}>Entrar a IsaSpace <ArrowRight /></Button>
          </div>
          <div className="hl-duo"><img src={mascotUrl} alt="" /><img src={mascotUrl} alt="" /></div>
        </div>
        <div className="hl-strip"><img src={nebula} alt="" loading="lazy" width={1920} height={512} /></div>
      </section>

      <footer className="hl-foot">
        <div><img src={logo} alt="IsaHaven" className="hl-logo" width={900} height={310} /><p>Tu universo todo en uno para estudiar, crear, leer y organizarte con ayuda de la IA.</p></div>
        <nav>{nav.map(([l, id]) => <button key={id} type="button" onClick={() => scrollTo(id)}>{l}</button>)}</nav>
        <Link to="/descargar">Descargar la app (PC y celular)</Link>
        <Link to="/portafolio">Portafolio y libros de Isabella</Link>
        <Link to="/privacidad">Privacidad</Link><Link to="/terminos">Términos</Link>
        <a href="https://isarorostudio.com" target="_blank" rel="noopener">Visita IsaroroStudio <ExternalLink /></a>
        <small className="hl-copy">IsaHaven — Todos los derechos reservados.</small>
      </footer>
    </div>
  );
}
