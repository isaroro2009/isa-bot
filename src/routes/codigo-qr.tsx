import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Download } from "lucide-react";
import QRCode from "qrcode";
import "@/pro.css";

export const Route = createFileRoute("/codigo-qr")({
  head: () => ({
    meta: [
      { title: "Generador de código QR gratis: WhatsApp, enlace y wifi | IsaHaven" },
      { name: "description", content: "Crea un código QR para tu WhatsApp, tu página, tu menú o el wifi de tu negocio, con tus colores, y descárgalo listo para imprimir. Gratis y sin crear cuenta." },
      { property: "og:title", content: "Generador de código QR · IsaHaven" },
      { property: "og:description", content: "QR para WhatsApp, enlaces y wifi, con tus colores y listo para imprimir." },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://isarorostudio.com/codigo-qr" },
      { property: "og:image", content: "https://isarorostudio.com/og-image.jpg" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: "https://isarorostudio.com/codigo-qr" }],
  }),
  component: QrGenerator,
});

type Kind = "link" | "whatsapp" | "wifi" | "text";
type State = {
  kind: Kind; link: string; phone: string; country: string; message: string;
  ssid: string; pass: string; security: "WPA" | "WEP" | "nopass"; text: string;
  dark: string; light: string; title: string; subtitle: string;
};
const KEY = "isahaven-codigo-qr";
const START: State = {
  kind: "whatsapp", link: "", phone: "", country: "57", message: "Hola, vi tu código QR y quiero información.",
  ssid: "", pass: "", security: "WPA", text: "", dark: "#1f1b24", light: "#ffffff", title: "Escríbenos por WhatsApp", subtitle: "",
};
const KINDS: Array<[Kind, string]> = [["whatsapp", "WhatsApp"], ["link", "Enlace o página"], ["wifi", "Wifi"], ["text", "Texto"]];

const escWifi = (s: string) => s.replace(/([\\;,:"])/g, "\\$1");

function payload(st: State): string {
  if (st.kind === "link") {
    const v = st.link.trim();
    if (!v) return "";
    return /^[a-z][a-z0-9+.-]*:/i.test(v) ? v : `https://${v}`;
  }
  if (st.kind === "whatsapp") {
    const digits = st.phone.replace(/\D/g, "");
    if (digits.length < 7) return "";
    const full = digits.startsWith(st.country) && digits.length > 10 ? digits : `${st.country.replace(/\D/g, "")}${digits}`;
    return `https://wa.me/${full}${st.message.trim() ? `?text=${encodeURIComponent(st.message.trim())}` : ""}`;
  }
  if (st.kind === "wifi") {
    if (!st.ssid.trim()) return "";
    return `WIFI:T:${st.security};S:${escWifi(st.ssid.trim())};${st.security === "nopass" ? "" : `P:${escWifi(st.pass)};`};`;
  }
  return st.text.trim();
}

function contrast(a: string, b: string) {
  const lum = (hex: string) => {
    const n = parseInt(hex.slice(1), 16);
    const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => { const s = v / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; });
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  };
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

/** Tarjeta para imprimir: el QR con título y texto debajo, en un PNG de 1200 px de ancho. */
async function renderCard(text: string, st: State): Promise<string> {
  const W = 1200, pad = 110, qrSize = W - pad * 2;
  const hasTitle = !!st.title.trim(), hasSub = !!st.subtitle.trim();
  const H = pad + qrSize + (hasTitle || hasSub ? 60 : 0) + (hasTitle ? 92 : 0) + (hasSub ? 64 : 0) + pad - 20;
  const c = document.createElement("canvas");
  c.width = W; c.height = H;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = st.light; ctx.fillRect(0, 0, W, H);
  const q = document.createElement("canvas");
  await QRCode.toCanvas(q, text, { width: qrSize, margin: 0, errorCorrectionLevel: "M", color: { dark: st.dark, light: st.light } });
  ctx.drawImage(q, pad, pad, qrSize, qrSize);
  ctx.fillStyle = st.dark; ctx.textAlign = "center";
  let y = pad + qrSize + 60;
  const fit = (s: string, size: number, weight: number) => {
    let f = size;
    do { ctx.font = `${weight} ${f}px "DM Sans", system-ui, sans-serif`; f -= 2; } while (ctx.measureText(s).width > W - pad && f > 20);
  };
  if (hasTitle) { y += 70; fit(st.title.trim(), 76, 700); ctx.fillText(st.title.trim(), W / 2, y); y += 22; }
  if (hasSub) { y += 50; fit(st.subtitle.trim(), 44, 400); ctx.globalAlpha = 0.75; ctx.fillText(st.subtitle.trim(), W / 2, y); ctx.globalAlpha = 1; }
  return c.toDataURL("image/png");
}

async function download(dataUrl: string, name: string) {
  const blob = await (await fetch(dataUrl)).blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

function QrGenerator() {
  const [st, setSt] = useState<State>(START);
  const [err, setErr] = useState<string | null>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    try {
      const saved = localStorage.getItem(KEY);
      if (saved) setSt({ ...START, ...(JSON.parse(saved) as Partial<State>), pass: "" });
    } catch { /* sin almacenamiento */ }
  }, []);
  useEffect(() => {
    // La clave del wifi no se guarda.
    try { localStorage.setItem(KEY, JSON.stringify({ ...st, pass: "" })); } catch { /* sin almacenamiento */ }
  }, [st]);
  const set = <K extends keyof State>(k: K) => (v: State[K]) => setSt((s) => ({ ...s, [k]: v }));
  const text = payload(st);
  const lowContrast = contrast(st.dark, st.light) < 4;

  useEffect(() => {
    const c = canvas.current;
    if (!c) return;
    setErr(null);
    if (!text) { c.getContext("2d")?.clearRect(0, 0, c.width, c.height); return; }
    QRCode.toCanvas(c, text, { width: 320, margin: 2, errorCorrectionLevel: "M", color: { dark: st.dark, light: st.light } })
      .catch(() => setErr("El texto es demasiado largo para un código QR. Acórtalo."));
  }, [text, st.dark, st.light]);

  const name = (st.title.trim() || "codigo-qr").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^A-Za-z0-9\s_-]+/g, "").trim().replace(/\s+/g, "-").toLowerCase() || "codigo-qr";
  const downloadPlain = async () => {
    if (!text) return;
    await download(await QRCode.toDataURL(text, { width: 1200, margin: 4, errorCorrectionLevel: "M", color: { dark: st.dark, light: st.light } }), `${name}.png`);
  };
  const downloadCard = async () => {
    if (!text) return;
    await document.fonts?.ready;
    await download(await renderCard(text, st), `${name}-tarjeta.png`);
  };

  return (
    <main className="pro">
      <nav className="pro-nav">
        <Link to="/" className="pro-back"><ArrowLeft size={16} /> IsaHaven</Link>
        <Link to="/emprendedores" className="pro-link">IsaHaven para negocios</Link>
      </nav>
      <header className="pro-hero calc-hero">
        <p className="pro-eyebrow">Herramienta gratis para emprendedores</p>
        <h1>Tu código <em>QR</em>, listo para imprimir</h1>
        <p className="pro-lead">Para que te escriban al WhatsApp, vean tu menú o tu página, o se conecten al wifi del local. Se crea en tu navegador; nada se envía a ningún servidor.</p>
      </header>

      <section className="pro-section calc-wrap calc-grid">
        <div className="calc-form">
          <div className="qr-tabs" role="tablist" aria-label="Tipo de código">
            {KINDS.map(([k, label]) => (
              <button key={k} type="button" role="tab" aria-selected={st.kind === k} className={st.kind === k ? "on" : ""} onClick={() => set("kind")(k)}>{label}</button>
            ))}
          </div>

          {st.kind === "whatsapp" && (
            <>
              <div className="qr-phone">
                <label className="calc-field"><span>País</span>
                  <span className="calc-suffix"><input inputMode="numeric" value={st.country} onChange={(e) => set("country")(e.target.value.replace(/\D/g, ""))} aria-label="Código de país" /></span>
                  <small>57 es Colombia.</small>
                </label>
                <label className="calc-field"><span>Número de WhatsApp</span>
                  <input inputMode="tel" value={st.phone} onChange={(e) => set("phone")(e.target.value)} placeholder="300 123 4567" />
                </label>
              </div>
              <label className="calc-field"><span>Mensaje que aparece escrito</span>
                <textarea rows={3} value={st.message} onChange={(e) => set("message")(e.target.value)} />
                <small>La persona lo puede cambiar antes de enviarlo.</small>
              </label>
            </>
          )}
          {st.kind === "link" && (
            <label className="calc-field"><span>Dirección de la página</span>
              <input inputMode="url" value={st.link} onChange={(e) => set("link")(e.target.value)} placeholder="isarorostudio.com" />
              <small>Tu tienda, tu menú, tu Instagram o un formulario.</small>
            </label>
          )}
          {st.kind === "wifi" && (
            <>
              <label className="calc-field"><span>Nombre de la red</span><input value={st.ssid} onChange={(e) => set("ssid")(e.target.value)} /></label>
              <div className="calc-two">
                <label className="calc-field"><span>Seguridad</span>
                  <select value={st.security} onChange={(e) => set("security")(e.target.value as State["security"])}>
                    <option value="WPA">WPA / WPA2</option><option value="WEP">WEP</option><option value="nopass">Sin clave</option>
                  </select>
                </label>
                {st.security !== "nopass" && <label className="calc-field"><span>Clave</span><input value={st.pass} onChange={(e) => set("pass")(e.target.value)} autoComplete="off" /></label>}
              </div>
              <small className="qr-small">La clave no se guarda en este navegador. Quien escanee el código podrá conectarse a la red.</small>
            </>
          )}
          {st.kind === "text" && (
            <label className="calc-field"><span>Texto</span><textarea rows={4} value={st.text} onChange={(e) => set("text")(e.target.value)} /></label>
          )}

          <h2>Diseño</h2>
          <div className="calc-two">
            <label className="calc-field"><span>Color del código</span><input type="color" value={st.dark} onChange={(e) => set("dark")(e.target.value)} /></label>
            <label className="calc-field"><span>Fondo</span><input type="color" value={st.light} onChange={(e) => set("light")(e.target.value)} /></label>
          </div>
          {lowContrast && <p className="calc-note warn">Los colores se parecen mucho y algunos celulares no lo leerán. Usa un código oscuro sobre fondo claro.</p>}
          <label className="calc-field"><span>Título de la tarjeta</span><input value={st.title} onChange={(e) => set("title")(e.target.value)} maxLength={60} /></label>
          <label className="calc-field"><span>Texto debajo (opcional)</span><input value={st.subtitle} onChange={(e) => set("subtitle")(e.target.value)} maxLength={80} placeholder="@tunegocio · Cali" /></label>
        </div>

        <aside className="calc-summary qr-preview" aria-live="polite">
          <div className="qr-card" style={{ background: st.light, color: st.dark }}>
            <canvas ref={canvas} width={320} height={320} aria-label="Vista previa del código QR" hidden={!text || !!err} />
            {!text && <p className="qr-empty">Llena los datos y aquí aparece tu código.</p>}
            {err && <p className="qr-empty">{err}</p>}
            {text && !err && st.title.trim() && <strong>{st.title}</strong>}
            {text && !err && st.subtitle.trim() && <span>{st.subtitle}</span>}
          </div>
          <div className="calc-actions">
            <button type="button" className="pro-btn" onClick={() => void downloadCard()} disabled={!text || !!err}><Download size={16} /> Tarjeta para imprimir</button>
            <button type="button" className="pro-link" onClick={() => void downloadPlain()} disabled={!text || !!err}>Solo el código (PNG)</button>
          </div>
          <p className="calc-tip">Antes de imprimir muchas copias, escanéalo con tu celular para comprobar que abre lo que esperas. Impreso, que mida al menos 3 cm de lado.</p>
        </aside>
      </section>

      <footer className="pro-foot">
        <p>¿Quieres ponerlo en un afiche o en tu lista de precios? Hazlo con las plantillas de <Link to="/emprendedores">IsaStudio</Link>.</p>
        <small>Hecho por Isabella Rodríguez Roque en IsaroroStudio.</small>
      </footer>
    </main>
  );
}
