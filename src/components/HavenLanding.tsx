import type { ReactNode } from "react";
import { CalendarCheck, ListChecks, Palette, Brain, FileText, Users, Lightbulb, Target, ShieldCheck, Heart, Bot, Wand2, Sparkles, ExternalLink, MessageCircle, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import logo from "@/assets/isahaven-logo.png";
import planet from "@/assets/landing-planet-banner.jpg";
import nebula from "@/assets/landing-nebula-strip.jpg";
import "@/haven-landing.css";

export type LandingTool = { key: string; title: string; description: string; icon: ReactNode; open: () => void; art?: string };

type Props = {
  mascotUrl: string;
  onTalk: () => void;
  onPlan: () => void;
  tools: { myday: () => void; tasks: () => void; studio: () => void; projects: () => void; pdf: () => void; isaspace: () => void };
  extra?: ReactNode;
};

const scrollTo = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });

export function HavenLanding({ mascotUrl, onTalk, onPlan, tools, extra }: Props) {
  const cards = [
    { title: "Mi Día con IsaBot", text: "Servicio de planificación diaria asistido por IA que ayuda a convertir metas en un plan claro.", icon: <CalendarCheck />, open: tools.myday },
    { title: "Gestor de Tareas", text: "Herramienta para organizar prioridades y gestionar tareas obteniendo recompensas al avanzar.", icon: <ListChecks />, open: tools.tasks, art: "star" },
    { title: "IsaStudio", text: "Plataforma de diseño y creación de documentos impulsada por IA para realizar posts, presentaciones y pósters.", icon: <Palette />, open: tools.studio, art: "bubble" },
    { title: "Proyectos con IsaBot", text: "Espacios de trabajo interactivos impulsados por IA con instrucciones y memoria personalizada.", icon: <Brain />, open: tools.projects },
    { title: "Agente Autónomo PDF", text: "Herramienta de IA que transforma una idea en un documento PDF completo.", icon: <FileText />, open: tools.pdf },
    { title: "IsaSpace", text: "Comunidad creativa para compartir proyectos, mostrar avances y colaborar con otros usuarios.", icon: <Users />, open: tools.isaspace },
  ];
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
        <nav>{nav.map(([l, id]) => <button key={id} type="button" onClick={() => scrollTo(id)}>{l}</button>)}</nav>
        <Button className="hl-cta" onClick={onTalk}><MessageCircle /> Hablar con IsaBot</Button>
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
        <span className="hl-eyebrow">Ecosistema digital</span>
        <h2>Herramientas creadas para inspirarte</h2>
        <p className="hl-sub">Explora todas las soluciones que IsaHaven tiene preparadas para impulsar tus estudios, proyectos y organización diaria.</p>
        <div className="hl-grid">
          {cards.map((c) => (
            <button type="button" key={c.title} className="hl-card" onClick={c.open}>
              <span className="hl-ic">{c.icon}</span>
              <strong>{c.title}</strong>
              <small>{c.text}</small>
              {c.art && <span className={`hl-art hl-art-${c.art}`} aria-hidden="true" />}
            </button>
          ))}
        </div>
      </section>

      {extra && <section className="hl-section hl-extra" data-htour="row-1"><span className="hl-eyebrow">Todo el universo</span><h2>Más herramientas de IsaHaven</h2>{extra}</section>}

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
            <Button className="hl-cta" onClick={tools.isaspace}>Entrar a IsaSpace <ArrowRight /></Button>
          </div>
          <div className="hl-duo"><img src={mascotUrl} alt="" /><img src={mascotUrl} alt="" /></div>
        </div>
        <div className="hl-strip"><img src={nebula} alt="" loading="lazy" width={1920} height={512} /></div>
      </section>

      <footer className="hl-foot">
        <div><img src={logo} alt="IsaHaven" className="hl-logo" width={900} height={310} /><p>Tu universo todo en uno para estudiar, crear, leer y organizarte con ayuda de la IA.</p></div>
        <nav>{nav.map(([l, id]) => <button key={id} type="button" onClick={() => scrollTo(id)}>{l}</button>)}</nav>
        <a href="https://isarorostudio.com" target="_blank" rel="noopener">Visita IsaroroStudio <ExternalLink /></a>
        <small className="hl-copy">IsaHaven — Todos los derechos reservados.</small>
      </footer>
    </div>
  );
}
