import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import mascot from "@/assets/isabot-mascot-current.png.asset.json";
import winZip from "@/assets/isabot-desktop-windows.zip.asset.json";
import macZip from "@/assets/isabot-desktop-macos.zip.asset.json";
import linuxZip from "@/assets/isabot-desktop-linux.zip.asset.json";
import "@/download.css";

export const Route = createFileRoute("/descargar")({
  head: () => ({
    meta: [
      { title: "Descargar IsaBot — Windows, Mac, Linux, iPhone y Android" },
      { name: "description", content: "Instala IsaBot e IsaHaven en tu computador o teléfono: Windows, macOS, Linux, iPhone y Android." },
      { property: "og:title", content: "Descargar IsaBot para PC y celular" },
      { property: "og:description", content: "Lleva a IsaBot a tu escritorio y a tu bolsillo." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: DescargarPage,
});

type OS = "windows" | "mac" | "linux" | "ios" | "android";
const DESKTOP: Record<"windows" | "mac" | "linux", { label: string; url: string }> = {
  windows: { label: "Windows", url: winZip.url },
  mac: { label: "macOS", url: macZip.url },
  linux: { label: "Linux", url: linuxZip.url },
};

function detectOS(): OS {
  const ua = navigator.userAgent;
  if (/iPhone|iPad|iPod/i.test(ua)) return "ios";
  if (/Android/i.test(ua)) return "android";
  if (/Mac/i.test(ua)) return "mac";
  if (/Linux/i.test(ua)) return "linux";
  return "windows";
}

type BIPEvent = Event & { prompt: () => Promise<void> };

function DescargarPage() {
  const [os, setOs] = useState<OS>("windows");
  const [origin, setOrigin] = useState("https://isarorostudio.com");
  const [installEvt, setInstallEvt] = useState<BIPEvent | null>(null);
  const [mobileHelp, setMobileHelp] = useState<"ios" | "android" | null>(null);

  useEffect(() => {
    const d = detectOS();
    setOs(d);
    if (d === "ios" || d === "android") setMobileHelp(d);
    setOrigin(window.location.origin);
    const h = (e: Event) => { e.preventDefault(); setInstallEvt(e as BIPEvent); };
    window.addEventListener("beforeinstallprompt", h);
    return () => window.removeEventListener("beforeinstallprompt", h);
  }, []);

  const primary = os === "ios" || os === "android" ? "windows" : os;
  const others = (Object.keys(DESKTOP) as Array<keyof typeof DESKTOP>).filter((k) => k !== primary);
  const qr = `https://api.qrserver.com/v1/create-qr-code/?size=240x240&margin=0&data=${encodeURIComponent(origin + "/")}`;

  const installMobile = async (which: "ios" | "android") => {
    if (which === "android" && installEvt) { await installEvt.prompt(); return; }
    setMobileHelp(which);
  };

  return (
    <main className="dl">
      <header className="dl-top">
        <Link to="/" className="dl-brand"><img src={mascot.url} alt="" /> IsaHaven</Link>
        <Link to="/" className="dl-back">Volver a IsaHaven</Link>
      </header>

      <section className="dl-row">
        <div className="dl-copy">
          <h1>IsaBot en tu computador</h1>
          <p>Desde organizar tu día hasta crear documentos y estudiar, IsaBot está disponible en tu escritorio con solo un acceso directo.</p>
          <div className="dl-btns">
            <a className="dl-btn dl-btn-main" href={DESKTOP[primary].url} download>Descargar versión para {DESKTOP[primary].label}</a>
          </div>
          <div className="dl-alt">
            También para: {others.map((k, i) => (
              <span key={k}>{i > 0 && " · "}<a href={DESKTOP[k].url} download>{DESKTOP[k].label}</a></span>
            ))}
            {installEvt && <> · <button type="button" onClick={() => void installEvt.prompt()}>Instalar desde el navegador</button></>}
          </div>
        </div>
        <div className="dl-art">
          <div className="dl-window">
            <div className="dl-dots"><i /><i /><i /></div>
            <img src={mascot.url} alt="IsaBot" className="dl-win-mascot" />
            <p className="dl-win-q">¿En qué nos enfocamos hoy?</p>
            <div className="dl-prompt"><span>+</span> Arma mi plan de estudio de la semana <b>↑</b></div>
          </div>
        </div>
      </section>

      <section className="dl-row">
        <div className="dl-copy">
          <h2>IsaBot en tu teléfono</h2>
          <p>Lleva a IsaBot contigo donde vayas. Háblale por voz, resuelve dudas de clase, mantén tu racha y crea desde cualquier lugar.</p>
          <div className="dl-qrcard">
            <img src={qr} alt="Código QR para abrir IsaHaven en el teléfono" width={120} height={120} />
            <span>Escanea para descargar en tu celular</span>
          </div>
          <div className="dl-btns">
            <button type="button" className="dl-btn" onClick={() => void installMobile("ios")}> iPhone</button>
            <button type="button" className="dl-btn" onClick={() => void installMobile("android")}>Android</button>
          </div>
          {mobileHelp === "ios" && (
            <p className="dl-help">En iPhone: abre IsaHaven en <b>Safari</b>, toca <b>Compartir</b> y luego <b>Agregar a pantalla de inicio</b>.</p>
          )}
          {mobileHelp === "android" && (
            <p className="dl-help">En Android: abre IsaHaven en <b>Chrome</b>, toca <b>⋮</b> y luego <b>Instalar aplicación</b>.</p>
          )}
        </div>
        <div className="dl-art">
          <div className="dl-phone">
            <div className="dl-status"><span>9:41</span><span>●●●</span></div>
            <p className="dl-phone-title">IsaBot</p>
            <div className="dl-bubble">Hazme un resumen de mi clase de biología 🌱</div>
            <img src={mascot.url} alt="" className="dl-phone-mascot" />
          </div>
        </div>
      </section>
    </main>
  );
}
