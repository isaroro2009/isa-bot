import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight, ArrowUpRight, MessageCircle, Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useI18n, type Lang } from "@/lib/i18n";
import { BRAINS } from "@/lib/brains";
import { MODEL_MASCOTS } from "@/lib/model-mascots";
import { storeBooks } from "@/lib/library";
import "@/haven-landing.css";

export type LandingTool = { key: string; title: string; description: string; icon: ReactNode; open: () => void; art?: string };

type LandingItem = {
  title: string;
  description: string;
  /** Texto en inglés opcional; si falta se muestra el español. */
  en?: { title?: string; description?: string };
  img?: string;
  locked?: boolean;
  isNew?: boolean;
  /** Palabras extra para el buscador (sinónimos). */
  keywords?: string[];
  open: () => void;
};

export type LandingRow = {
  title: string;
  eyebrow: string;
  en?: { title?: string; eyebrow?: string };
  items: LandingItem[];
};

type Props = {
  mascotUrl: string;
  onTalk: () => void;
  onPlan: () => void;
  onSpace: () => void;
  rows: LandingRow[];
  extra?: ReactNode;
  actions?: ReactNode;
  signedIn?: boolean;
  isPremium?: boolean;
  onTour?: () => void;
};

const COPY = {
  es: {
    talk: "Hablar con IsaBot",
    plan: "Planear mi día",
    plans: "Planes",
    signup: "Crear cuenta gratis",
    talkFirst: "Primero quiero ver cómo funciona",
    freeNote: "Gratis para empezar. No necesitas tarjeta.",
    proEyebrow: "Plan Pro",
    proTitle: "Más IsaBot, sin contar monedas",
    proPrice: "Desde $3.33 USD al mes con el plan anual",
    proPerks: ["Claude Sonnet 5.5 y búsqueda web", "80 mensajes al día con Claude Haiku 5.5", "Mensajes básicos sin gastar monedas", "Todas las herramientas y personalidades"],
    proCta: "Ver planes",
    portfolio: "Portafolio",
    books: "Libros",
    booksEyebrow: "Mis libros",
    booksTitle: "Cuentos y libros para colorear, en Amazon",
    booksSub: "Además de IsaHaven, escribo e ilustro libros para niños y jóvenes.",
    booksCta: "Ver todos mis libros",
    byline: "Hecho por Isabella Rodríguez Roque",
    h1a: "Un lugar ",
    h1em: "tranquilo",
    h1b: " para estudiar, crear y organizar tu día.",
    lead: "Hice IsaHaven porque quería una sola herramienta para mis tareas, mis escritos y mis proyectos. Aquí está todo eso, y IsaBot te acompaña cuando lo necesitas.",
    facts: (spaces: number, tools: number) => [`${spaces} espacios`, `${tools} herramientas`, "Español e inglés"],
    caption: "IsaBot, el asistente de la casa.",
    ecoEyebrow: "Qué hay adentro",
    ecoTitle: "Herramientas para el día a día",
    ecoSub: "Empieza por la que necesites hoy. Todo queda guardado en tu cuenta, y puedes ir de una a otra sin perder el hilo.",
    open: "Abrir",
    pro: "PRO",
    newTag: "Nuevo",
    searchLabel: "Buscar herramientas",
    searchPlaceholder: "Busca una herramienta: video, tareas, notas, juegos…",
    searchCount: (n: number) => (n === 1 ? "1 herramienta" : `${n} herramientas`),
    searchEmpty: "No encontré herramientas con esa palabra. Prueba con otra, o pídeselo a IsaBot.",
    searchClear: "Borrar búsqueda",
    modelsEyebrow: "Modelos de IA",
    modelsTitle: "Con quién habla IsaBot",
    modelsSub: "IsaBot responde con modelos reales de Google, OpenAI y Anthropic. Cada uno tiene su mascota, para que siempre sepas cuál te está respondiendo.",
    free: "Gratis",
    premium: "Premium",
    valuesEyebrow: "Cómo lo pienso",
    valuesTitle: "Cuatro ideas detrás de cada herramienta",
    values: [
      { t: "Creatividad", d: "Las herramientas te ayudan a empezar. Las ideas siguen siendo tuyas." },
      { t: "Enfoque", d: "Menos ruido y menos pestañas: una cosa a la vez, con pausas de verdad." },
      { t: "IA responsable", d: "IsaBot te explica y te acompaña; las decisiones las tomas tú." },
      { t: "Comunidad", d: "Un espacio moderado y amable para mostrar lo que haces y aprender de otros." },
    ],
    spaceEyebrow: "Comunidad",
    spaceTitle: "IsaSpace",
    spaceBody: "Es donde la comunidad comparte lo que crea: dibujos, escritos, proyectos y metas cumplidas. Si haces algo en IsaHaven, ahí lo puedes mostrar.",
    spaceCta: "Entrar a IsaSpace",
    footLine: "Un lugar para estudiar, crear y organizar tu día.",
    footExplore: "Explora",
    footAbout: "Isabella",
    footLegal: "Legal",
    nav: [["Inicio", "hl-inicio"], ["Herramientas", "hl-ecosistema"], ["Ideas", "hl-valores"], ["Comunidad", "hl-comunidad"]] as Array<[string, string]>,
    portfolioLong: "Portafolio y libros",
    forBusiness: "Para emprendedores",
    freeTools: "Herramientas gratis",
    freeToolsNote: "¿Solo necesitas algo rápido? Prueba las herramientas gratis sin crear cuenta →",
    press: "Prensa",
    studio: "IsaroroStudio",
    privacy: "Privacidad",
    terms: "Términos",
    rights: "Hecho por Isabella Rodríguez Roque en IsaroroStudio.",
  },
  en: {
    talk: "Talk to IsaBot",
    plan: "Plan my day",
    plans: "Pricing",
    signup: "Create a free account",
    talkFirst: "Show me how it works first",
    freeNote: "Free to start. No card needed.",
    proEyebrow: "Pro plan",
    proTitle: "More IsaBot, no coin counting",
    proPrice: "From $3.33 USD a month on the yearly plan",
    proPerks: ["Claude Sonnet 5.5 and web search", "80 messages a day with Claude Haiku 5.5", "Basic messages without spending coins", "Every tool and personality"],
    proCta: "See plans",
    portfolio: "Portfolio",
    books: "Books",
    booksEyebrow: "My books",
    booksTitle: "Stories and coloring books, on Amazon",
    booksSub: "Besides IsaHaven, I write and illustrate books for kids and teens.",
    booksCta: "See all my books",
    byline: "Made by Isabella Rodríguez Roque",
    h1a: "A ",
    h1em: "quiet",
    h1b: " place to study, create and plan your day.",
    lead: "I built IsaHaven because I wanted one tool for my homework, my writing and my projects. It's all here, and IsaBot helps out whenever you need it.",
    facts: (spaces: number, tools: number) => [`${spaces} spaces`, `${tools} tools`, "Spanish and English"],
    caption: "IsaBot, the house assistant.",
    ecoEyebrow: "What's inside",
    ecoTitle: "Tools for everyday work",
    ecoSub: "Start with whatever you need today. Everything is saved to your account, so you can move between tools without losing your place.",
    open: "Open",
    pro: "PRO",
    newTag: "New",
    searchLabel: "Search tools",
    searchPlaceholder: "Search a tool: video, tasks, notes, games…",
    searchCount: (n: number) => (n === 1 ? "1 tool" : `${n} tools`),
    searchEmpty: "No tools match that word. Try another one, or ask IsaBot.",
    searchClear: "Clear search",
    modelsEyebrow: "AI models",
    modelsTitle: "Who IsaBot talks with",
    modelsSub: "IsaBot answers with real models from Google, OpenAI and Anthropic. Each one has its own mascot, so you always know which one is answering.",
    free: "Free",
    premium: "Premium",
    valuesEyebrow: "How I think about it",
    valuesTitle: "Four ideas behind every tool",
    values: [
      { t: "Creativity", d: "Tools help you get started. The ideas are still yours." },
      { t: "Focus", d: "Less noise, fewer tabs: one thing at a time, with real breaks." },
      { t: "Responsible AI", d: "IsaBot explains and helps; you make the decisions." },
      { t: "Community", d: "A moderated, friendly space to show your work and learn from others." },
    ],
    spaceEyebrow: "Community",
    spaceTitle: "IsaSpace",
    spaceBody: "This is where the community shares what it makes: drawings, stories, projects and goals reached. If you make something in IsaHaven, you can show it there.",
    spaceCta: "Go to IsaSpace",
    footLine: "A place to study, create and plan your day.",
    footExplore: "Explore",
    footAbout: "Isabella",
    footLegal: "Legal",
    nav: [["Home", "hl-inicio"], ["Tools", "hl-ecosistema"], ["Ideas", "hl-valores"], ["Community", "hl-comunidad"]] as Array<[string, string]>,
    portfolioLong: "Portfolio and books",
    forBusiness: "For small businesses",
    freeTools: "Free tools",
    freeToolsNote: "Just need something quick? Try the free tools, no account needed →",
    press: "Press",
    studio: "IsaroroStudio",
    privacy: "Privacy",
    terms: "Terms",
    rights: "Made by Isabella Rodríguez Roque at IsaroroStudio.",
  },
} satisfies Record<Lang, unknown>;

const scrollTo = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
const pad = (n: number) => String(n).padStart(2, "0");
const normalize = (t: string) => t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();

export function HavenLanding({ mascotUrl, onTalk, onPlan, onSpace, rows = [], extra, actions, signedIn = false, isPremium = false, onTour }: Props) {
  const { lang } = useI18n();
  const c = COPY[lang];
  const en = lang === "en";
  const toolCount = rows.reduce((n, r) => n + r.items.length, 0);
  const [query, setQuery] = useState("");
  const searchRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (e.key !== "/" || e.metaKey || e.ctrlKey || el?.closest("input, textarea, [contenteditable='true']")) return;
      e.preventDefault();
      searchRef.current?.focus();
      searchRef.current?.scrollIntoView({ block: "center", behavior: "smooth" });
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  const q = normalize(query);
  const shownRows = useMemo(() => {
    if (!q) return rows;
    const words = q.split(/\s+/).filter(Boolean);
    return rows
      .map((row) => ({
        ...row,
        items: row.items.filter((item) => {
          const hay = normalize([item.title, item.description, item.en?.title, item.en?.description, row.title, row.en?.title, ...(item.keywords ?? [])].filter(Boolean).join(" "));
          return words.every((w) => hay.includes(w));
        }),
      }))
      .filter((row) => row.items.length > 0);
  }, [rows, q]);
  const shownCount = shownRows.reduce((n, r) => n + r.items.length, 0);

  return (
    <div className="hl">
      <header className="hl-nav">
        <button type="button" className="hl-brand" onClick={() => scrollTo("hl-inicio")} aria-label="IsaHaven">
          <span className="hl-wordmark">IsaHaven</span>
          <span className="hl-wordmark-by">IsaroroStudio</span>
        </button>
        <div className="hl-nav-right">
          {actions}
          {!isPremium && <Button asChild variant="ghost" className="hl-ghost hl-nav-link"><Link to="/pro">{c.plans}</Link></Button>}
          <Button asChild variant="ghost" className="hl-ghost hl-nav-link"><Link to="/libros">{c.books}</Link></Button>
          <Button asChild variant="ghost" className="hl-ghost hl-nav-link"><Link to="/portafolio">{c.portfolio}</Link></Button>
          <Button className="hl-cta" onClick={onTalk}><MessageCircle /> <span className="hl-cta-label">{c.talk}</span></Button>
        </div>
      </header>

      <section id="hl-inicio" className="hl-hero" data-htour="hero">
        <div className="hl-hero-copy">
          <p className="hl-byline">{c.byline}</p>
          <h1>{c.h1a}<em>{c.h1em}</em>{c.h1b}</h1>
          <p className="hl-lead">{c.lead}</p>
          <div className="hl-actions">
            {signedIn ? (
              <>
                <Button data-htour="chat" className="hl-cta" onClick={onTalk}><MessageCircle /> {c.talk}</Button>
                <Button variant="ghost" className="hl-text-btn" onClick={onPlan}>{c.plan} <ArrowRight /></Button>
              </>
            ) : (
              <>
                <Button asChild className="hl-cta hl-cta-lg"><a href="/auth?crear=1">{c.signup} <ArrowRight /></a></Button>
                <Button data-htour="chat" variant="ghost" className="hl-text-btn" onClick={onTour ?? onTalk}>{c.talkFirst}</Button>
              </>
            )}
          </div>
          {!signedIn && <p className="hl-free-note">{c.freeNote} <Link to="/gratis" className="hl-free-link">{c.freeToolsNote}</Link></p>}
          <ul className="hl-facts" aria-label="IsaHaven">
            {c.facts(rows.length, toolCount).map((f) => <li key={f}>{f}</li>)}
          </ul>
        </div>
        <figure className="hl-figure">
          <img src={mascotUrl} alt={en ? "IsaBot waving" : "IsaBot saludando"} width={360} height={430} />
          <figcaption>{c.caption}</figcaption>
        </figure>
      </section>

      <section id="hl-ecosistema" className="hl-section">
        <div className="hl-section-head">
          <p className="hl-eyebrow">{c.ecoEyebrow}</p>
          <h2>{c.ecoTitle}</h2>
          <p className="hl-sub">{c.ecoSub}</p>
        </div>
        <div className="hl-search" role="search">
          <Search aria-hidden="true" />
          <input
            ref={searchRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={c.searchPlaceholder}
            aria-label={c.searchLabel}
          />
          {query && <button type="button" className="hl-search-clear" onClick={() => { setQuery(""); searchRef.current?.focus(); }} aria-label={c.searchClear}><X /></button>}
          <kbd aria-hidden="true">/</kbd>
        </div>
        {q && <p className="hl-search-count" aria-live="polite">{shownCount ? c.searchCount(shownCount) : c.searchEmpty}</p>}
        {shownRows.map((row) => {
          const i = rows.findIndex((r) => r.title === row.title);
          const title = (en && row.en?.title) || row.title;
          const eyebrow = (en && row.en?.eyebrow) || row.eyebrow;
          return (
            <div key={row.title} className="hl-group" data-htour={`row-${i}`}>
              <div className="hl-group-head">
                <span className="hl-num">{pad(i + 1)}</span>
                <h3>{title}</h3>
                <p>{eyebrow}</p>
              </div>
              <ul className="hl-cards">
                {row.items.map((item) => {
                  const it = (en && item.en?.title) || item.title;
                  const id = (en && item.en?.description) || item.description;
                  return (
                    <li key={item.title}>
                      <button type="button" className="hl-tool" onClick={item.open}>
                        <span className="hl-tool-art">
                          {item.img
                            ? <img src={item.img} alt="" loading="lazy" width={640} height={400} />
                            : <span className="hl-tool-art-empty" aria-hidden="true">{it.charAt(0)}</span>}
                          {(item.isNew || item.locked) && (
                            <span className="hl-tool-tags">
                              {item.isNew && <span className="hl-badge hl-badge-new">{c.newTag}</span>}
                              {item.locked && <span className="hl-badge">{c.pro}</span>}
                            </span>
                          )}
                        </span>
                        <span className="hl-tool-body">
                          <strong>{it}</strong>
                          <small>{id}</small>
                          <span className="hl-tool-open">{c.open} <ArrowUpRight /></span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
        {extra && <div className="hl-extra">{extra}</div>}
      </section>

      <section id="hl-modelos" className="hl-section hl-models-wrap">
        <div className="hl-section-head">
          <p className="hl-eyebrow">{c.modelsEyebrow}</p>
          <h2>{c.modelsTitle}</h2>
          <p className="hl-sub">{c.modelsSub}</p>
        </div>
        <ul className="hl-models">
          {BRAINS.map((b) => (
            <li key={b.id} className="hl-model">
              <span className="hl-model-art"><img src={MODEL_MASCOTS[b.mascot]} alt={`${b.mascotName}`} width={220} height={220} loading="lazy" /></span>
              <span className="hl-model-mascot">{b.mascotName}</span>
              <strong>{b.provider === "auto" ? (en ? "Automatic" : "Automático") : b.name}</strong>
              <small>{b.company}</small>
              <span className="hl-badge">{b.premium ? c.premium : c.free}</span>
            </li>
          ))}
        </ul>
      </section>

      {storeBooks.length > 0 && (
        <section id="hl-libros" className="hl-section hl-books-wrap">
          <div className="hl-section-head">
            <p className="hl-eyebrow">{c.booksEyebrow}</p>
            <h2>{c.booksTitle}</h2>
            <p className="hl-sub">{c.booksSub}</p>
          </div>
          <ul className="hl-books">
            {storeBooks.slice(0, 6).map((b) => (
              <li key={b.id}>
                <Link to="/libros" className="hl-book" aria-label={b.title}>
                  <img src={b.cover} alt={`${b.title}`} width={240} height={320} loading="lazy" />
                  <span>{b.title}</span>
                </Link>
              </li>
            ))}
          </ul>
          <Button asChild variant="outline" className="hl-books-cta"><Link to="/libros">{c.booksCta} <ArrowRight /></Link></Button>
        </section>
      )}

      {!isPremium && (
        <section id="hl-pro" className="hl-section">
          <div className="hl-pro">
            <div>
              <p className="hl-eyebrow">{c.proEyebrow}</p>
              <h2>{c.proTitle}</h2>
              <p className="hl-pro-price">{c.proPrice}</p>
            </div>
            <div>
              <ul className="hl-pro-list">{c.proPerks.map((x) => <li key={x}>{x}</li>)}</ul>
              <Button asChild className="hl-cta"><Link to="/pro">{c.proCta} <ArrowRight /></Link></Button>
            </div>
          </div>
        </section>
      )}

      <section id="hl-valores" className="hl-section hl-values-wrap">
        <div className="hl-section-head">
          <p className="hl-eyebrow">{c.valuesEyebrow}</p>
          <h2>{c.valuesTitle}</h2>
        </div>
        <ol className="hl-values">
          {c.values.map((v, i) => (
            <li key={v.t} className="hl-value">
              <span className="hl-num">{pad(i + 1)}</span>
              <strong>{v.t}</strong>
              <p>{v.d}</p>
            </li>
          ))}
        </ol>
      </section>

      <section id="hl-comunidad" className="hl-section">
        <div className="hl-join">
          <div>
            <p className="hl-eyebrow">{c.spaceEyebrow}</p>
            <h2>{c.spaceTitle}</h2>
          </div>
          <div>
            <p>{c.spaceBody}</p>
            <Button className="hl-cta" onClick={onSpace}>{c.spaceCta} <ArrowRight /></Button>
          </div>
        </div>
      </section>

      <footer className="hl-foot">
        <div className="hl-foot-brand">
          <span className="hl-wordmark">IsaHaven</span>
          <p>{c.footLine}</p>
        </div>
        <div className="hl-foot-col">
          <h4>{c.footExplore}</h4>
          {c.nav.map(([l, id]) => <button key={id} type="button" onClick={() => scrollTo(id)}>{l}</button>)}
        </div>
        <div className="hl-foot-col">
          <h4>{c.footAbout}</h4>
          <Link to="/portafolio">{c.portfolioLong}</Link>
          <Link to="/gratis">{c.freeTools}</Link>
          <Link to="/emprendedores">{c.forBusiness}</Link>
          <Link to="/prensa">{c.press}</Link>
          <a href="https://isarorostudio.com" target="_blank" rel="noopener">{c.studio}</a>
        </div>
        <div className="hl-foot-col">
          <h4>{c.footLegal}</h4>
          <Link to="/privacidad">{c.privacy}</Link>
          <Link to="/terminos">{c.terms}</Link>
        </div>
        <small className="hl-copy">© {new Date().getFullYear()} IsaHaven · {c.rights}</small>
      </footer>
    </div>
  );
}
