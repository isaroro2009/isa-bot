import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { Button } from "@/components/ui/button";
import mascot from "@/assets/isabot-mascot-current.png.asset.json";
import windows from '@/assets/isahaven-v2-windows.zip.asset.json';
import linux from '@/assets/isahaven-v2-linux.zip.asset.json';
import macIntel from '@/assets/isahaven-v2-macos-x64.dmg.asset.json';
import macApple from '@/assets/isahaven-v2-macos-arm64.dmg.asset.json';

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
  windows: { label: "Windows · v2", url: windows.url },
  mac: { label: "Mac (Apple Silicon) · DMG · v2", url: macApple.url },
  linux: { label: "Linux · v2", url: linux.url },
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
  const [qr, setQr] = useState("");
  const [installEvt, setInstallEvt] = useState<BIPEvent | null>(null);
  const [mobileHelp, setMobileHelp] = useState<"ios" | "android" | null>(null);

  useEffect(() => {
    const d = detectOS();
    setOs(d);
    if (d === "ios" || d === "android") setMobileHelp(d);
    void QRCode.toDataURL("https://isarorostudio.com/", { width:240, margin:1 }).then(setQr);
    const h = (e: Event) => { e.preventDefault(); setInstallEvt(e as BIPEvent); };
    window.addEventListener("beforeinstallprompt", h);
    return () => window.removeEventListener("beforeinstallprompt", h);
  }, []);

  const primary = os === "ios" || os === "android" ? "windows" : os;
  const others = (Object.keys(DESKTOP) as Array<keyof typeof DESKTOP>).filter((k) => k !== primary);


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
            <Button asChild className="dl-btn dl-btn-main"><a href={DESKTOP[primary].url} download>Descargar versión para {DESKTOP[primary].label}</a></Button>
          </div>
          <div className="dl-alt">
            También para: {others.map((k, i) => (
              <span key={k}>{i > 0 && " · "}<a href={DESKTOP[k].url} download>{DESKTOP[k].label}</a></span>
            ))}
            {installEvt && <> · <Button variant="link" type="button" onClick={() => void installEvt.prompt()}>Instalar desde el navegador</Button></>}
            {' · '}<a href={macIntel.url} download>Mac (Intel) · DMG · v2</a>
          </div>
          <p className="dl-help">En Mac, abre el DMG y arrastra IsaHaven a Aplicaciones. En Windows y Linux, extrae el ZIP antes de abrir IsaHaven. Necesita internet. Las versiones aún no tienen firma digital ni pruebas de instalación en cada sistema: tu equipo puede mostrar una advertencia; no desactives sus protecciones.</p>
          <p className="dl-help">Versión 2 para Mac y Windows: IsaBot puede vincular carpetas, editar archivos y controlar ratón y teclado, siempre pidiendo tu permiso. En Mac, al primer uso activa IsaHaven en Ajustes › Privacidad › Grabación de pantalla y Accesibilidad.</p>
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
            {qr && <img src={qr} alt="Código QR para abrir IsaHaven en el teléfono" width={120} height={120} />}
            <span>Escanea para abrir IsaHaven</span>
          </div>
          <div className="dl-btns">
            <Button type="button" className="dl-btn" onClick={() => void installMobile("ios")}>iPhone</Button>
            <Button type="button" className="dl-btn" onClick={() => void installMobile("android")}>Android</Button>
          </div>
          <p className="dl-help">La versión móvil se agrega desde el navegador; no es una descarga de App Store ni Google Play.</p>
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
