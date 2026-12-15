import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowLeft } from "lucide-react";
import "@/pro.css";

export const Route = createFileRoute("/calculadora-precios")({
  head: () => ({
    meta: [
      { title: "Calculadora de precios para emprendedores · ¿A cuánto vendo? | IsaHaven" },
      { name: "description", content: "Pon tus costos, tu tiempo y la ganancia que quieres, y calcula a cuánto vender tu producto, con IVA y comisión de la plataforma de pago." },
      { property: "og:title", content: "Calculadora de precios · IsaHaven" },
      { property: "og:description", content: "¿A cuánto vendo? Costos, ganancia, IVA y comisiones en un solo lugar." },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://isarorostudio.com/calculadora-precios" },
      { property: "og:image", content: "https://isarorostudio.com/og-image.jpg" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: "https://isarorostudio.com/calculadora-precios" }],
  }),
  component: PriceCalculator,
});

type State = { materials: string; extras: string; hours: string; hourRate: string; margin: string; fee: string; vat: boolean; round: string };
const KEY = "isahaven-calc-precios";
const START: State = { materials: "", extras: "", hours: "", hourRate: "", margin: "30", fee: "0", vat: false, round: "100" };

const num = (v: string) => {
  const n = parseFloat(v.replace(/\./g, "").replace(",", "."));
  return Number.isFinite(n) && n >= 0 ? n : 0;
};
const money = (n: number) => `$${Math.round(n).toLocaleString("es-CO")}`;

function Field({ label, hint, value, onChange, suffix }: { label: string; hint?: string; value: string; onChange: (v: string) => void; suffix?: string }) {
  return (
    <label className="calc-field">
      <span>{label}</span>
      <span className="calc-suffix"><input inputMode="decimal" value={value} onChange={(e) => onChange(e.target.value)} placeholder="0" />{suffix && <span>{suffix}</span>}</span>
      {hint && <small>{hint}</small>}
    </label>
  );
}

function PriceCalculator() {
  const [st, setSt] = useState<State>(START);
  useEffect(() => {
    try {
      const saved = localStorage.getItem(KEY);
      if (saved) setSt({ ...START, ...(JSON.parse(saved) as State) });
    } catch { /* sin almacenamiento */ }
  }, []);
  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(st)); } catch { /* sin almacenamiento */ }
  }, [st]);
  const set = (k: keyof State) => (v: string) => setSt((s) => ({ ...s, [k]: v }));

  const labor = num(st.hours) * num(st.hourRate);
  const cost = num(st.materials) + num(st.extras) + labor;
  const margin = Math.min(num(st.margin), 95) / 100;
  const fee = Math.min(num(st.fee), 60) / 100;
  // Precio antes de IVA tal que, después de la comisión, quede el costo más la ganancia deseada sobre el precio.
  const base = cost > 0 ? cost / Math.max(0.05, 1 - margin - fee) : 0;
  const step = num(st.round) || 1;
  const baseRounded = Math.ceil(base / step) * step;
  const withVat = st.vat ? baseRounded * 1.19 : baseRounded;
  const feeValue = baseRounded * fee;
  const profit = baseRounded - feeValue - cost;
  const marginTooHigh = num(st.margin) / 100 + fee >= 0.95;

  return (
    <main className="pro">
      <nav className="pro-nav">
        <Link to="/" className="pro-back"><ArrowLeft size={16} /> IsaHaven</Link>
        <Link to="/emprendedores" className="pro-link">IsaHaven para negocios</Link>
      </nav>
      <header className="pro-hero calc-hero">
        <p className="pro-eyebrow">Herramienta gratis para emprendedores</p>
        <h1>¿A cuánto <em>vendo</em>?</h1>
        <p className="pro-lead">Pon lo que te cuesta hacer una unidad, tu tiempo y la ganancia que quieres. Te digo el precio de venta. Los valores son en pesos y se guardan solo en este navegador.</p>
      </header>

      <section className="pro-section calc-wrap calc-grid">
        <div className="calc-form">
          <h2>Costos por unidad</h2>
          <Field label="Materiales o producto" hint="Lo que pagas por los materiales de una unidad." value={st.materials} onChange={set("materials")} />
          <Field label="Otros costos" hint="Empaque, envío, etiquetas, transporte." value={st.extras} onChange={set("extras")} />
          <div className="calc-two">
            <Field label="Horas de trabajo" value={st.hours} onChange={set("hours")} suffix="h" />
            <Field label="Valor de tu hora" value={st.hourRate} onChange={set("hourRate")} />
          </div>
          <h2>Ganancia y cobros</h2>
          <Field label="Ganancia que quieres" hint="Porcentaje del precio de venta que te queda libre." value={st.margin} onChange={set("margin")} suffix="%" />
          <Field label="Comisión de la plataforma de pago" hint="Lo que cobra el datáfono, la pasarela o el marketplace. Revisa la tarifa exacta de tu plataforma." value={st.fee} onChange={set("fee")} suffix="%" />
          <label className="calc-check"><input type="checkbox" checked={st.vat} onChange={(e) => setSt({ ...st, vat: e.target.checked })} /> Mostrar precio con IVA del 19 % (solo si eres responsable de IVA)</label>
          <label className="calc-field"><span>Redondear a</span>
            <select value={st.round} onChange={(e) => setSt({ ...st, round: e.target.value })}>
              <option value="1">Sin redondear</option><option value="100">$100</option><option value="500">$500</option><option value="1000">$1.000</option>
            </select>
          </label>
        </div>

        <aside className="calc-summary" aria-live="polite">
          <small>Precio de venta sugerido</small>
          <strong className="calc-price">{cost > 0 ? money(withVat) : "—"}</strong>
          {st.vat && cost > 0 && <span className="calc-sub">{money(baseRounded)} + IVA {money(withVat - baseRounded)}</span>}
          <dl>
            <div><dt>Costo total por unidad</dt><dd>{money(cost)}</dd></div>
            {labor > 0 && <div><dt>De eso, tu trabajo</dt><dd>{money(labor)}</dd></div>}
            {fee > 0 && <div><dt>Comisión de la plataforma</dt><dd>{money(feeValue)}</dd></div>}
            <div><dt>Ganancia por unidad</dt><dd>{cost > 0 ? money(profit) : "—"}</dd></div>
          </dl>
          {marginTooHigh && <p className="calc-note warn">La ganancia y la comisión juntas son demasiado altas. Bájalas para que el cálculo tenga sentido.</p>}
          <p className="calc-tip">Compara con lo que cobran otros negocios parecidos. Si tu precio queda muy arriba, revisa costos antes de bajar tu ganancia.</p>
        </aside>
      </section>

      <footer className="pro-foot">
        <p>¿Ya tienes precio? Haz tu lista de precios con la plantilla de <Link to="/emprendedores">IsaStudio</Link>.</p>
        <small>Hecho por Isabella Rodríguez Roque en IsaroroStudio. Esta calculadora es una guía; no reemplaza la asesoría de un contador.</small>
      </footer>
    </main>
  );
}
