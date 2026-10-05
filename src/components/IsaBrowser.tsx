import { useState } from "react";
import { ArrowLeft, ArrowRight, ExternalLink, Globe, Home, RotateCw, Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import mascot from "@/assets/isabot-mascot-current.png.asset.json";

export function IsaBrowser({ onClose }: { onClose: () => void }) {
  const [address, setAddress] = useState("");
  const [history, setHistory] = useState<string[]>([""]);
  const [position, setPosition] = useState(0);
  const [reload, setReload] = useState(0);
  const [error, setError] = useState("");
  const url = history[position] ?? "";
  const googleSearch = (query: string) => window.open(`https://www.google.com/search?q=${encodeURIComponent(query)}`, "_blank", "noopener,noreferrer");
  function navigate(raw: string) {
    setError("");
    if (!raw.trim()) return;
    if (!/^(https?:\/\/|[\w-]+\.[\w.-]+(?:\/|$))/i.test(raw.trim())) {
      googleSearch(raw.trim());
      return;
    }
    try {
      const next = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`);
      const host = next.hostname;
      if (next.protocol !== "https:" || next.username || next.password || !host.includes(".") || /^(localhost|127\.|10\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.)/.test(host) || /\.(local|internal)$/.test(host)) {
        setError("Introduce una dirección pública con https."); return;
      }
      if (/(^|\.)google\.[a-z.]+$/.test(host)) {
        window.open(next.href, "_blank", "noopener,noreferrer");
        return;
      }
      setHistory([...history.slice(0, position + 1), next.href]);
      setPosition(position + 1);
      setAddress(next.href);
    } catch { setError("No pude abrir esa dirección."); }
  }
  function move(next: number) { setPosition(next); setAddress(history[next] ?? ""); }
  return (
    <aside className="isa-browser" aria-label="Navegador de IsaBot">
      <div className="isa-browser-tab"><Globe size={16} /><span>{url ? new URL(url).hostname : "Nueva pestaña"}</span><Button variant="ghost" size="icon" aria-label="Cerrar navegador" onClick={onClose}><X size={18} /></Button></div>
      <form className="isa-browser-toolbar" onSubmit={(event) => { event.preventDefault(); navigate(address); }}>
        <Button type="button" variant="ghost" size="icon" aria-label="Página anterior" disabled={position === 0} onClick={() => move(position - 1)}><ArrowLeft size={16} /></Button>
        <Button type="button" variant="ghost" size="icon" aria-label="Página siguiente" disabled={position === history.length - 1} onClick={() => move(position + 1)}><ArrowRight size={16} /></Button>
        <Button type="button" variant="ghost" size="icon" aria-label="Recargar página" onClick={() => setReload(reload + 1)}><RotateCw size={16} /></Button>
        <input aria-label="Buscar en Google o introducir URL" value={address} onChange={(event) => setAddress(event.target.value)} placeholder="Busca en Google o introduce una URL" />
        <Button variant="ghost" size="icon" aria-label="Abrir dirección"><Search size={16} /></Button>
        <Button type="button" variant="ghost" size="icon" aria-label="Nueva pestaña" onClick={() => move(0)}><Home size={16} /></Button>
      </form>
      {error && <p role="alert" className="isa-browser-notice">{error}</p>}
      {url ? <>
        <div className="isa-browser-notice">Algunos sitios bloquean esta vista. <a href={url} target="_blank" rel="noopener noreferrer">Abrir fuera <ExternalLink size={13} /></a></div>
        <iframe key={`${url}-${reload}`} src={url} title="Página web en IsaBot" sandbox="allow-scripts allow-forms allow-same-origin allow-popups" referrerPolicy="no-referrer" />
      </> : <div className="isa-browser-home">
        <img src={mascot.url} alt="IsaBot" />
        <h2>Google</h2>
        <form onSubmit={(event) => { event.preventDefault(); navigate(address); }} className="isa-browser-search"><Search size={20} /><input aria-label="Búsqueda en Google" placeholder="Buscar en Google" value={address} onChange={(event) => setAddress(event.target.value)} /><Button size="icon" variant="ghost" aria-label="Buscar con Google"><ArrowRight size={18} /></Button></form>
        <p className="isa-browser-notice">Google abre en otra pestaña porque no permite mostrarse dentro de IsaBot.</p>
        <div className="isa-browser-shortcuts"><Button variant="outline" onClick={() => window.open("https://www.google.com", "_blank", "noopener,noreferrer")}><Globe size={18} /> Google <ExternalLink size={14} /></Button><Button variant="outline" onClick={() => navigate("https://es.wikipedia.org")}><Globe size={18} /> Wikipedia</Button></div>
      </div>}
    </aside>
  );
}