import { useCallback, useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { ArrowLeft, ArrowRight, Bot, ExternalLink, Globe, Home, MousePointer2, RotateCw, Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import mascot from "@/assets/isabot-mascot-current.png.asset.json";
import { readWeb, searchWeb, type SearchHit, type WebPage } from "@/lib/browse.functions";

type View = { kind: "home" } | { kind: "search"; query: string } | { kind: "page"; url: string };
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Browser that searches and reads pages inside IsaBot. IsaBot can drive it with a visible cursor. */
export function IsaBrowser({ onClose }: { onClose: () => void }) {
  const search = useServerFn(searchWeb);
  const read = useServerFn(readWeb);
  const [address, setAddress] = useState("");
  const [history, setHistory] = useState<View[]>([{ kind: "home" }]);
  const [position, setPosition] = useState(0);
  const [hits, setHits] = useState<SearchHit[]>([]);
  const [page, setPage] = useState<WebPage | null>(null);
  const [original, setOriginal] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [task, setTask] = useState("");
  const [agent, setAgent] = useState<{ x: number; y: number; click: number; label: string } | null>(null);
  const root = useRef<HTMLElement>(null);
  const view = history[position] ?? { kind: "home" };

  const load = useCallback(async (v: View) => {
    setError(""); setOriginal(false);
    if (v.kind === "home") { setAddress(""); return; }
    setLoading(true);
    try {
      if (v.kind === "search") { setAddress(v.query); setHits(await search({ data: { query: v.query } })); }
      else { setAddress(v.url); setPage(await read({ data: { url: v.url } })); }
    } catch (err) { setError(err instanceof Error ? err.message : "No pude cargar esto."); if (v.kind === "page") setPage(null); }
    finally { setLoading(false); }
  }, [read, search]);

  const go = useCallback(async (v: View) => {
    setHistory((h) => [...h.slice(0, position + 1), v]);
    setPosition((p) => p + 1);
    await load(v);
  }, [load, position]);

  const submit = (raw: string) => {
    const q = raw.trim(); if (!q) return Promise.resolve();
    if (/^(https?:\/\/|[\w-]+\.[a-z]{2,}(?:[/?#]|$))/i.test(q)) {
      try { const u = new URL(/^https?:\/\//i.test(q) ? q : `https://${q}`); return go({ kind: "page", url: u.href }); }
      catch { setError("Dirección no válida."); return Promise.resolve(); }
    }
    return go({ kind: "search", query: q });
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
    await pointAt('[data-agent="address"]', "Escribiendo la búsqueda");
    setAddress("");
    for (const ch of goal) { setAddress((a) => a + ch); await sleep(35); }
    await pointAt('[data-agent="go"]', "Buscar");
    await go({ kind: "search", query: goal });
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

  const host = view.kind === "page" ? new URL(view.url).hostname : view.kind === "search" ? `Buscar: ${view.query}` : "Nueva pestaña";

  return (
    <aside ref={root} className="isa-browser" aria-label="Navegador de IsaBot" style={{ position: "relative" }}>
      <div className="isa-browser-tab"><Globe size={16} /><span>{host}</span><Button variant="ghost" size="icon" aria-label="Cerrar navegador" onClick={onClose}><X size={18} /></Button></div>
      <form className="isa-browser-toolbar" onSubmit={(e) => { e.preventDefault(); void submit(address); }}>
        <Button type="button" variant="ghost" size="icon" aria-label="Página anterior" disabled={position === 0} onClick={() => move(position - 1)}><ArrowLeft size={16} /></Button>
        <Button type="button" variant="ghost" size="icon" aria-label="Página siguiente" disabled={position === history.length - 1} onClick={() => move(position + 1)}><ArrowRight size={16} /></Button>
        <Button type="button" variant="ghost" size="icon" aria-label="Recargar" onClick={() => void load(view)}><RotateCw size={16} /></Button>
        <input data-agent="address" aria-label="Buscar o introducir URL" value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Busca en la web o escribe una dirección" />
        <Button data-agent="go" variant="ghost" size="icon" aria-label="Buscar"><Search size={16} /></Button>
        <Button type="button" variant="ghost" size="icon" aria-label="Inicio" onClick={() => void go({ kind: "home" })}><Home size={16} /></Button>
      </form>
      <form className="isa-browser-agent" onSubmit={(e) => { e.preventDefault(); void runAgent(task); }}>
        <Bot size={16} /><input aria-label="Pídele a IsaBot que busque" placeholder="Pídele a IsaBot: “busca recetas veganas fáciles”" value={task} onChange={(e) => setTask(e.target.value)} />
        <Button size="sm" disabled={!!agent || !task.trim()}>{agent ? "Navegando…" : "Que IsaBot lo haga"}</Button>
      </form>
      {error && <p role="alert" className="isa-browser-notice">{error}</p>}
      <div className="isa-browser-body" data-agent="content">
        {loading && <p className="isa-browser-notice" role="status">Cargando…</p>}
        {!loading && view.kind === "home" && <div className="isa-browser-home">
          <img src={mascot.url} alt="IsaBot" />
          <h2>Buscador IsaBot</h2>
          <form onSubmit={(e) => { e.preventDefault(); void submit(address); }} className="isa-browser-search"><Search size={20} /><input aria-label="Buscar en la web" placeholder="Buscar en la web" value={address} onChange={(e) => setAddress(e.target.value)} /><Button size="icon" variant="ghost" aria-label="Buscar"><ArrowRight size={18} /></Button></form>
          <div className="isa-browser-shortcuts"><Button variant="outline" onClick={() => void go({ kind: "page", url: "https://es.wikipedia.org/wiki/Wikipedia:Portada" })}><Globe size={18} /> Wikipedia</Button></div>
        </div>}
        {!loading && view.kind === "search" && <ol className="isa-browser-results">
          {hits.map((h, i) => <li key={h.url}><button type="button" data-agent={`hit-${i}`} onClick={() => void go({ kind: "page", url: h.url })}><small>{new URL(h.url).hostname}</small><strong>{h.title}</strong>{h.snippet && <span>{h.snippet}</span>}</button></li>)}
          {!hits.length && <p className="isa-browser-notice">Sin resultados.</p>}
        </ol>}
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
