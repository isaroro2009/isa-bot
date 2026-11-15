import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { buildApp, publishApp } from "@/lib/apps.functions";
import "@/apps.css";
import { shareAppLink } from "@/lib/share-app";

export const Route = createFileRoute("/_authenticated/constructor")({
  head: () => ({ meta: [
    { title: "IsaBot Constructor — crea apps con IA | IsaHaven" },
    { name: "description", content: "Describe tu idea y IsaBot construye una mini-app con vista previa en vivo, lista para publicar." },
    { property: "og:title", content: "IsaBot Constructor" },
    { property: "og:description", content: "Crea y publica mini-apps con IA en IsaHaven." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: Builder,
});

type Msg = { role: "user" | "bot"; text: string };
const CATS = ["Juegos", "Productividad", "Herramientas", "Diseño", "Educación"] as const;
const SIZES = { movil: 390, tableta: 768, escritorio: "100%" } as const;

function Builder() {
  const build = useServerFn(buildApp); const publish = useServerFn(publishApp);
  const [msgs, setMsgs] = useState<Msg[]>([{ role: "bot", text: "¡Hola! Cuéntame qué app quieres crear: un juego, una calculadora, una landing… y la construyo en vivo." }]);
  const [prompt, setPrompt] = useState(""); const [code, setCode] = useState(""); const [busy, setBusy] = useState(false);
  const [tab, setTab] = useState<"preview" | "code">("preview"); const [size, setSize] = useState<keyof typeof SIZES>("escritorio");
  const [appId, setAppId] = useState<string | null>(null); const [pub, setPub] = useState(false);
  const [title, setTitle] = useState(""); const [desc, setDesc] = useState(""); const [cat, setCat] = useState<(typeof CATS)[number]>("Herramientas");

  const [shareId, setShareId] = useState<string | null>(null);
  const [remixOf, setRemixOf] = useState<string | null>(null);
  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("remix");
    if (!id) return;
    void supabase.from("isa_apps").select("id,title,code,author_name").eq("id", id).eq("status", "public").maybeSingle().then(({ data }) => {
      if (!data) return;
      setRemixOf(data.id); setCode(data.code); setTitle(`${data.title} (remix)`.slice(0, 80));
      setMsgs((m) => [...m, { role: "bot", text: `🔀 Cargué «${data.title}» de ${data.author_name || "la comunidad"}. Dime qué quieres cambiar o mejorar.` }]);
    });
  }, []);

  async function send() {
    const p = prompt.trim(); if (!p || busy) return;
    setMsgs((m) => [...m, { role: "user", text: p }]); setPrompt(""); setBusy(true);
    try {
      const r = await build({ data: { prompt: p, code } });
      setCode(r.code); setTab("preview"); setMsgs((m) => [...m, { role: "bot", text: r.summary }]);
      if (!title) setTitle(p.slice(0, 60));
    } catch (e) { setMsgs((m) => [...m, { role: "bot", text: `No pude construirlo: ${(e as Error).message}` }]); }
    finally { setBusy(false); }
  }

  async function doPublish() {
    try {
      let id = appId;
      if (!id) {
        const { data: u } = await supabase.auth.getUser();
        const { data, error } = await supabase.from("isa_apps").insert({ user_id: u.user!.id, title, code, remix_of: remixOf }).select("id").single();
        if (error) throw error; id = data.id; setAppId(id);
      }
      await publish({ data: { id, title, description: desc, category: cat, code } });
      setPub(false); setShareId(id); toast.success("¡Tu app está publicada! Ya tiene su enlace para compartir.");
    } catch (e) { toast.error((e as Error).message); }
  }

  return (
    <div className="ab-shell">
      <section className="ab-chat">
        <header className="ab-head"><strong>🛠️ IsaBot Constructor</strong><Link to="/apps">Galería de apps →</Link></header>
        <div className="ab-msgs">{msgs.map((m, i) => <p key={i} className={`ab-msg ab-${m.role}`}>{m.text}</p>)}{busy && <p className="ab-msg ab-bot">Construyendo… ✨</p>}</div>
        <form className="ab-compose" onSubmit={(e) => { e.preventDefault(); void send(); }}>
          <textarea value={prompt} onChange={(e) => setPrompt(e.target.value)} placeholder={code ? "Pide un cambio: «pon los botones rosa»" : "Ej: un juego de memoria con planetas"} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); void send(); } }} />
          <button disabled={busy || !prompt.trim()}>Enviar</button>
        </form>
      </section>
      <section className="ab-view">
        <div className="ab-bar">
          <button className={tab === "preview" ? "on" : ""} onClick={() => setTab("preview")}>Vista previa</button>
          <button className={tab === "code" ? "on" : ""} onClick={() => setTab("code")}>Código</button>
          <span className="ab-sp" />
          {(Object.keys(SIZES) as (keyof typeof SIZES)[]).map((s) => <button key={s} className={size === s ? "on" : ""} onClick={() => setSize(s)}>{s}</button>)}
          <button disabled={!code} onClick={() => { const b = new Blob([code], { type: "text/html" }); const a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = "isa-app.html"; a.click(); }}>Descargar</button>
          <button className="ab-pub" disabled={!code} onClick={() => setPub(true)}>Publicar</button>
          {shareId && <button onClick={() => void shareAppLink(shareId, title)}>🔗 Compartir enlace</button>}
        </div>
        {!code ? <div className="ab-empty">Aquí verás tu app en vivo 🚀</div> : tab === "preview"
          ? <div className="ab-frame-wrap"><iframe title="Vista previa" sandbox="allow-scripts" srcDoc={code} style={{ width: SIZES[size] }} /></div>
          : <pre className="ab-code">{code}</pre>}
      </section>
      {pub && <div className="ab-modal" onClick={() => setPub(false)}><div onClick={(e) => e.stopPropagation()}>
        <h3>Publicar en la galería</h3>
        <input value={title} maxLength={80} onChange={(e) => setTitle(e.target.value)} placeholder="Título" />
        <textarea value={desc} maxLength={300} onChange={(e) => setDesc(e.target.value)} placeholder="Descripción breve" />
        <select value={cat} onChange={(e) => setCat(e.target.value as typeof cat)}>{CATS.map((c) => <option key={c}>{c}</option>)}</select>
        <div className="ab-row"><button onClick={() => setPub(false)}>Cancelar</button><button className="ab-pub" disabled={!title.trim()} onClick={() => void doPublish()}>Publicar</button></div>
      </div></div>}
    </div>
  );
}
