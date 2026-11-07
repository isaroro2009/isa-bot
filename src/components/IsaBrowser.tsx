import { useCallback, useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { ArrowLeft, ArrowRight, ChevronDown, ExternalLink, Globe, MousePointer2, PenLine, Plus, RotateCw, Search, X } from "lucide-react";
import ReactMarkdown from "react-markdown";
import { Button } from "@/components/ui/button";
import mascot from "@/assets/isabot-mascot-current.png.asset.json";
import browserArt from "@/assets/tools/browser.jpg";
import { browseAgentStep } from "@/lib/browseAgent.functions";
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
  const [log, setLog] = useState<string[]>([]);
  const [answer, setAnswer] = useState("");
  const [agent, setAgent] = useState<{ x: number; y: number; click: number; label: string } | null>(null);
  const root = useRef<HTMLElement>(null);
  const view = history[position] ?? { kind: "home" };

  const load = useCallback(async (v: View): Promise<{ hits?: SearchHit[]; page?: WebPage | null }> => {
    setError(""); setOriginal(false); setOpenQ(null);
    if (v.kind === "home") { setAddress(""); setQuery(""); return {}; }
    setLoading(true);
    try {
      if (v.kind === "search") {
        setQuery(v.query);
        setAddress(`isasearch.app/search?q=${encodeURIComponent(v.query)}`);
        const [h, x] = await Promise.all([search({ data: { query: v.query } }), extras({ data: { query: v.query } }).catch(() => null)]);
        setHits(h); setExtra(x); return { hits: h };
      } else { setAddress(v.url); const pg = await read({ data: { url: v.url } }); setPage(pg); return { page: pg }; }
    } catch (err) { setError(err instanceof Error ? err.message : "No pude cargar esto."); if (v.kind === "page") setPage(null); return { page: null }; }
    finally { setLoading(false); }
  }, [read, search, extras]);

  const go = useCallback(async (v: View) => {
    setHistory((h) => [...h.slice(0, position + 1), v]);
    setPosition((p) => p + 1);
    return load(v);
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

  const step = useServerFn(browseAgentStep);
  const stopRef = useRef(false);
  const runAgent = useCallback(async (goal: string) => {
    if (!goal.trim()) return;
    stopRef.current = false; setLog([]); setAnswer("");
    const history: string[] = [];
    let obs: { kind: "home" | "search" | "page"; hits: SearchHit[]; page: WebPage | null } = { kind: "home", hits: [], page: null };
    setAgent({ x: 30, y: 30, click: 0, label: "Pensando…" });
    const MAX = 8;
    for (let n = 0; n < MAX && !stopRef.current; n++) {
      const items = obs.kind === "search" ? obs.hits.map((h, i) => ({ i, label: `${h.title} — ${hostOf(h.url)}`.slice(0, 200) }))
        : obs.kind === "page" ? (obs.page?.links ?? []).map((l, i) => ({ i, label: l.text.slice(0, 200) })) : [];
      const text = obs.kind === "search" ? obs.hits.map((h, i) => `[${i}] ${h.title}: ${h.snippet}`).join("\n")
        : obs.kind === "page" ? (obs.page?.blocks ?? []).map((b) => b.text).join("\n") : "Página de inicio vacía.";
      let act;
      try {
        act = await step({ data: { goal, history, last: n === MAX - 1, observation: {
          kind: obs.kind, url: obs.page?.url ?? "", title: obs.page?.title ?? "", text: text.slice(0, 6000), items: items.slice(0, 40) } } });
      } catch (e) { setLog((l) => [...l, `⚠️ ${e instanceof Error ? e.message : "Error"}`]); break; }
      setLog((l) => [...l, `${n + 1}. ${act.thought}`]);
      if (act.action === "finish") { setAnswer(act.answer); break; }
      if (act.action === "search" && act.query) {
        if (!root.current?.querySelector('[data-agent="search"]')) { await go({ kind: "home" }); await sleep(200); }
        await pointAt('[data-agent="search"]', "Escribiendo la búsqueda");
        setQuery(""); for (const ch of act.query) { setQuery((a) => a + ch); await sleep(25); }
        await pointAt('[data-agent="go"]', "Buscar");
        const r = await go({ kind: "search", query: act.query, tab: "all" });
        obs = { kind: "search", hits: r.hits ?? [], page: null };
        history.push(`Buscó "${act.query}" (${obs.hits.length} resultados)`);
      } else if (act.action === "click" || act.action === "open") {
        let url: string | undefined = act.url;
        if (act.action === "click") {
          url = obs.kind === "search" ? obs.hits[act.index]?.url : obs.page?.links[act.index]?.url;
          await pointAt(obs.kind === "search" ? `[data-agent="hit-${act.index}"]` : `[data-agent="link-${act.index}"]`, "Haciendo clic");
        }
        if (!url) { history.push("Intentó abrir un elemento inexistente"); continue; }
        const r = await go({ kind: "page", url });
        obs = { kind: "page", hits: [], page: r.page ?? null };
        await pointAt('[data-agent="content"]', "Leyendo la página");
        history.push(r.page ? `Abrió ${url} — "${r.page.title}"` : `No pudo abrir ${url}`);
      }
    }
    setAgent(null);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [go, step]);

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
        {agent ? <Button size="sm" type="button" variant="outline" onClick={() => { stopRef.current = true; }}>Detener</Button>
          : <Button size="sm" disabled={!task.trim()}>Que IsaBot lo haga</Button>}
      </form>
      {(log.length > 0 || answer) && <div className="cx-agent-log" aria-live="polite">
        <ol>{log.map((l, i) => <li key={i}>{l}</li>)}</ol>
        {answer && <div className="cx-agent-answer"><ReactMarkdown>{answer}</ReactMarkdown></div>}
        {!agent && <button type="button" className="cx-link" onClick={() => { setLog([]); setAnswer(""); }}>Cerrar</button>}
      </div>}
      {error && <p role="alert" className="cx-notice">{error}</p>}
      <div className="isa-browser-body cx-body" data-agent="content">
        {loading && <div className="cx-loading" role="status"><span /> Cargando…</div>}

        {!loading && view.kind === "home" && <div className="cx-home"><img src={browserArt} alt="IsaBot explorando la web" className="cx-home-art" /><h2 className="cx-home-title">IsaBrowser</h2>{searchBox(true)}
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
              {!!page.links.length && <><h2>Enlaces</h2><ul>{page.links.map((l, i) => <li key={l.url}><button type="button" data-agent={`link-${i}`} onClick={() => void go({ kind: "page", url: l.url })}>{l.text}</button></li>)}</ul></>}</article>}
        </div>}
      </div>
      {agent && <div className="isa-agent-cursor" style={{ transform: `translate(${agent.x}px, ${agent.y}px)` }} aria-live="polite">
        <MousePointer2 size={22} /><span key={agent.click} className="isa-agent-click" /><em>{agent.label}</em>
      </div>}
    </aside>
  );
}
