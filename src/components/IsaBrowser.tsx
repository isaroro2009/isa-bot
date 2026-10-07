import { useCallback, useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { ArrowLeft, ArrowRight, ChevronDown, ExternalLink, Globe, MousePointer2, PenLine, Plus, RotateCw, Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import mascot from "@/assets/isabot-mascot-current.png.asset.json";
import { readWeb, searchExtras, searchWeb, type SearchExtras, type SearchHit, type WebPage } from "@/lib/browse.functions";

type View = { kind: "home" } | { kind: "search"; query: string; tab: Tab } | { kind: "page"; url: string };
type Tab = "all" | "images";
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const hostOf = (u: string) => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return u; } };

function Logo({ small }: { small?: boolean }) {
  return <span className={`cx-logo ${small ? "cx-logo-sm" : ""}`} aria-label="IsaSearch">
    <b className="cx-l1">I</b><b className="cx-l2">s</b><b className="cx-l3">a</b><b className="cx-l4">S</b><b className="cx-l1">e</b><b className="cx-l2">a</b><b className="cx-l3">r</b><b className="cx-l4">c</b><b className="cx-l1">h</b>
  </span>;
}

/** Codex-style browser that searches and reads pages inside IsaBot. IsaBot drives it with a visible cursor. */
export function IsaBrowser({ onClose }: { onClose: () => void }) {
  const search = useServerFn(searchWeb);
  const extras = useServerFn(searchExtras);
  const read = useServerFn(readWeb);
  const [address, setAddress] = useState("");
  const [query, setQuery] = useState("");
  const [history, setHistory] = useState<View[]>([{ kind: "home" }]);
  const [position, setPosition] = useState(0);
  const [hits, setHits] = useState<SearchHit[]>([]);
  const [extra, setExtra] = useState<SearchExtras | null>(null);
  const [page, setPage] = useState<WebPage | null>(null);
  const [original, setOriginal] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [task, setTask] = useState("");
  const [openQ, setOpenQ] = useState<number | null>(null);
  const [agent, setAgent] = useState<{ x: number; y: number; click: number; label: string } | null>(null);
  const root = useRef<HTMLElement>(null);
  const view = history[position] ?? { kind: "home" };

  const load = useCallback(async (v: View) => {
    setError(""); setOriginal(false); setOpenQ(null);
    if (v.kind === "home") { setAddress(""); setQuery(""); return; }
    setLoading(true);
    try {
      if (v.kind === "search") {
        setQuery(v.query);
        setAddress(`isasearch.app/search?q=${encodeURIComponent(v.query)}`);
        const [h, x] = await Promise.all([search({ data: { query: v.query } }), extras({ data: { query: v.query } }).catch(() => null)]);
        setHits(h); setExtra(x);
      } else { setAddress(v.url); setPage(await read({ data: { url: v.url } })); }
    } catch (err) { setError(err instanceof Error ? err.message : "No pude cargar esto."); if (v.kind === "page") setPage(null); }
    finally { setLoading(false); }
  }, [read, search, extras]);

  const go = useCallback(async (v: View) => {
    setHistory((h) => [...h.slice(0, position + 1), v]);
    setPosition((p) => p + 1);
    await load(v);
  }, [load, position]);

  const submit = (raw: string) => {
    const q = raw.trim().replace(/^isasearch\.app\/search\?q=/, ""); if (!q) return Promise.resolve();
    if (/^(https?:\/\/|[\w-]+\.[a-z]{2,}(?:[/?#]|$))/i.test(q)) {
      try { const u = new URL(/^https?:\/\//i.test(q) ? q : `https://${q}`); return go({ kind: "page", url: u.href }); }
      catch { setError("Dirección no válida."); return Promise.resolve(); }
    }
    return go({ kind: "search", query: decodeURIComponent(q), tab: "all" });
  };
  const move = (next: number) => { setPosition(next); void load(history[next]); };

  /* ── Agente: IsaBot mueve un cursor visible y hace clic ── */
  const pointAt = async (selector: string, label: string) => {
    const box = root.current; const el = box?.querySelector<HTMLElement>(selector);
    if (!box || !el) return null;
    el.scrollIntoView({ block: "nearest", behavior: "smooth" });
    await sleep(250);
    const a = box.getBoundingClientRect(); const b = el.getBoundingClientRect();
    setAgent((s) => ({ x: b.left - a.left + Math.min(40, b.width / 2), y: b.top - a.top + b.height / 2, click: s?.click ?? 0, label }));
    await sleep(750);
    setAgent((s) => s && { ...s, click: s.click + 1 });
    await sleep(250);
    return el;
  };
  const waitFor = async (check: () => boolean, ms = 15000) => { const t = Date.now(); while (!check() && Date.now() - t < ms) await sleep(150); };
  const loadingRef = useRef(false); loadingRef.current = loading;

  const runAgent = useCallback(async (goal: string) => {
    if (!goal.trim()) return;
    setAgent({ x: 30, y: 30, click: 0, label: "Voy a buscar…" });
    if (!root.current?.querySelector('[data-agent="search"]')) { await go({ kind: "home" }); await sleep(200); }
    await pointAt('[data-agent="search"]', "Escribiendo la búsqueda");
    setQuery("");
    for (const ch of goal) { setQuery((a) => a + ch); await sleep(35); }
    await pointAt('[data-agent="go"]', "Buscar");
    await go({ kind: "search", query: goal, tab: "all" });
    await sleep(200); await waitFor(() => !loadingRef.current);
    const first = await pointAt('[data-agent="hit-0"]', "Abriendo el mejor resultado");
    if (first) { first.click(); await sleep(200); await waitFor(() => !loadingRef.current); }
    await pointAt('[data-agent="content"]', "Leyendo la página");
    setAgent((s) => s && { ...s, label: "¡Listo! Aquí tienes la página." });
    await sleep(1600); setAgent(null);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [go]);

  useEffect(() => {
    const onTask = (e: Event) => { const q = (e as CustomEvent<string>).detail; if (typeof q === "string") void runAgent(q); };
    window.addEventListener("isabrowser:task", onTask);
    return () => window.removeEventListener("isabrowser:task", onTask);
  }, [runAgent]);

  const tabTitle = view.kind === "page" ? (page?.title || hostOf(view.url)) : view.kind === "search" ? `${view.query} - Buscar con IsaSearch` : "Nueva pestaña";
  const searchBox = (big: boolean) => (
    <form className={`cx-search ${big ? "cx-search-big" : ""}`} onSubmit={(e) => { e.preventDefault(); void submit(query); }}>
      {big && <Search size={18} />}
      <input data-agent="search" aria-label="Buscar" placeholder="Busca en la web o escribe una dirección" value={query} onChange={(e) => setQuery(e.target.value)} />
      {query && <button type="button" className="cx-icon" aria-label="Borrar" onClick={() => setQuery("")}><X size={18} /></button>}
      <button data-agent="go" className="cx-icon" aria-label="Buscar"><Search size={18} /></button>
    </form>
  );

  return (
    <aside ref={root} className="isa-browser cx-browser" aria-label="Navegador de IsaBot" style={{ position: "relative" }}>
      <div className="cx-tabs">
        <div className="cx-tab cx-tab-active"><Globe size={14} /><span>{tabTitle}</span><button className="cx-icon" aria-label="Cerrar navegador" onClick={onClose}><X size={14} /></button></div>
        <button className="cx-icon" aria-label="Nueva pestaña" onClick={() => void go({ kind: "home" })}><Plus size={16} /></button>
      </div>
      <form className="cx-toolbar" onSubmit={(e) => { e.preventDefault(); void submit(address); }}>
        <button type="button" className="cx-icon" aria-label="Página anterior" disabled={position === 0} onClick={() => move(position - 1)}><ArrowLeft size={16} /></button>
        <button type="button" className="cx-icon" aria-label="Página siguiente" disabled={position === history.length - 1} onClick={() => move(position + 1)}><ArrowRight size={16} /></button>
        <button type="button" className="cx-icon" aria-label="Recargar" onClick={() => void load(view)}><RotateCw size={15} /></button>
        <button type="button" className="cx-annotate" onClick={() => setTask((t) => t || (query ? `Resume ${query}` : ""))}><PenLine size={14} /> Anotar</button>
        <input className="cx-url" data-agent="address" aria-label="Dirección" value={address} onChange={(e) => setAddress(e.target.value)} placeholder="isasearch.app" />
      </form>
      <form className="cx-agent" onSubmit={(e) => { e.preventDefault(); void runAgent(task); setTask(""); }}>
        <img src={mascot.url} alt="" /><input aria-label="Pídele a IsaBot que navegue" placeholder="Pídele a IsaBot: “busca recetas veganas fáciles”" value={task} onChange={(e) => setTask(e.target.value)} />
        <Button size="sm" disabled={!!agent || !task.trim()}>{agent ? "Navegando…" : "Que IsaBot lo haga"}</Button>
      </form>
      {error && <p role="alert" className="cx-notice">{error}</p>}
      <div className="isa-browser-body cx-body" data-agent="content">
        {loading && <div className="cx-loading" role="status"><span /> Cargando…</div>}

        {!loading && view.kind === "home" && <div className="cx-home"><Logo />{searchBox(true)}
          <div className="cx-shortcuts">{["Noticias de hoy", "Clima", "Recetas fáciles", "Wikipedia"].map((s) => <button key={s} onClick={() => void submit(s === "Wikipedia" ? "es.wikipedia.org" : s)}>{s}</button>)}</div>
        </div>}

        {!loading && view.kind === "search" && <div className="cx-serp">
          <div className="cx-serp-head"><Logo small />{searchBox(false)}</div>
          <nav className="cx-serp-tabs">{([["all", "Todo"], ["images", "Imágenes"]] as const).map(([k, l]) =>
            <button key={k} className={view.tab === k ? "on" : ""} onClick={() => setHistory((h) => h.map((x, i) => i === position && x.kind === "search" ? { ...x, tab: k } : x))}>{l}</button>)}
            <span>Noticias</span><span>Videos</span><span>Más ▾</span></nav>
          {view.tab === "images" ? <div className="cx-image-grid">{extra?.images.map((im) => <a key={im.src} href={im.url} target="_blank" rel="noopener noreferrer"><img src={im.src} alt={im.title} loading="lazy" /><small>{im.title}</small></a>)}{!extra?.images.length && <p className="cx-notice">Sin imágenes.</p>}</div>
          : <div className="cx-serp-grid">
            <div className="cx-main">
              {extra?.about && <h2 className="cx-entity">{extra.about.title}</h2>}
              {!!extra?.images.length && <div className="cx-strip">{extra.images.slice(0, 4).map((im) => <img key={im.src} src={im.src} alt={im.title} loading="lazy" />)}</div>}
              {!!extra?.related.length && <section className="cx-paa"><h3>Más preguntas</h3>{extra.related.map((q, i) => <div key={q}>
                <button onClick={() => setOpenQ(openQ === i ? null : i)}>{q}<ChevronDown size={18} /></button>
                {openQ === i && <p><button className="cx-link" onClick={() => void submit(q.replace(/^¿Qué es |\?$/g, ""))}>Buscar “{q.replace(/^¿Qué es |\?$/g, "")}”</button></p>}
              </div>)}</section>}
              <ol className="cx-results">{hits.map((h, i) => <li key={h.url}>
                <div className="cx-site"><span className="cx-fav">{hostOf(h.url)[0]?.toUpperCase()}</span><div><b>{hostOf(h.url)}</b><small>{h.url.slice(0, 70)}</small></div></div>
                <button type="button" data-agent={`hit-${i}`} className="cx-title" onClick={() => void go({ kind: "page", url: h.url })}>{h.title}</button>
                {h.snippet && <p>{h.snippet}</p>}
              </li>)}</ol>
              {!hits.length && <p className="cx-notice">Sin resultados.</p>}
            </div>
            {extra?.about && <aside className="cx-about"><h3>Acerca de</h3>{extra.about.image && <img src={extra.about.image} alt={extra.about.title} />}<p>{extra.about.extract} <button className="cx-link" onClick={() => void go({ kind: "page", url: extra.about!.url })}>Wikipedia</button></p></aside>}
          </div>}
        </div>}

        {!loading && view.kind === "page" && page && <div className="isa-browser-page">
          <div className="isa-browser-page-bar"><Button size="sm" variant={original ? "outline" : "secondary"} onClick={() => setOriginal(false)}>Vista lectura</Button><Button size="sm" variant={original ? "secondary" : "outline"} onClick={() => setOriginal(true)}>Vista original</Button><a href={page.url} target="_blank" rel="noopener noreferrer" aria-label="Abrir en otra pestaña"><ExternalLink size={14} /></a></div>
          {original ? <iframe src={page.url} title={page.title} sandbox="allow-scripts allow-forms allow-same-origin allow-popups" referrerPolicy="no-referrer" />
            : <article><h1>{page.title}</h1>{page.blocks.map((b, i) => b.type === "h" ? <h2 key={i}>{b.text}</h2> : <p key={i}>{b.text}</p>)}
              {!!page.links.length && <><h2>Enlaces</h2><ul>{page.links.map((l) => <li key={l.url}><button type="button" onClick={() => void go({ kind: "page", url: l.url })}>{l.text}</button></li>)}</ul></>}</article>}
        </div>}
      </div>
      {agent && <div className="isa-agent-cursor" style={{ transform: `translate(${agent.x}px, ${agent.y}px)` }} aria-live="polite">
        <MousePointer2 size={22} /><span key={agent.click} className="isa-agent-click" /><em>{agent.label}</em>
      </div>}
    </aside>
  );
}
