import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowLeft, Plus, Printer, Trash2 } from "lucide-react";
import { pesosEnLetras } from "@/lib/numero-a-letras";
import "@/pro.css";

export const Route = createFileRoute("/cuenta-de-cobro")({
  head: () => ({
    meta: [
      { title: "Cuenta de cobro gratis en PDF: llena, revisa e imprime | IsaHaven" },
      { name: "description", content: "Haz tu cuenta de cobro en minutos: tus datos, los del cliente, el concepto y el valor en letras se escribe solo. Descárgala en PDF. Gratis y sin crear cuenta." },
      { property: "og:title", content: "Cuenta de cobro gratis · IsaHaven" },
      { property: "og:description", content: "Llena tus datos, el valor se escribe en letras solo y la guardas en PDF." },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://isarorostudio.com/cuenta-de-cobro" },
      { property: "og:image", content: "https://isarorostudio.com/og-image.jpg" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: "https://isarorostudio.com/cuenta-de-cobro" }],
  }),
  component: CuentaDeCobro,
});

type Item = { id: string; desc: string; qty: string; price: string };
type State = {
  number: string; city: string; date: string;
  clientName: string; clientId: string;
  myName: string; myIdType: string; myId: string; myPhone: string; myEmail: string; myAddress: string;
  items: Item[];
  payment: string; notes: string; noVat: boolean;
};
const KEY = "isahaven-cuenta-cobro";
const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
const uid = () => Math.random().toString(36).slice(2, 9);
const START: State = {
  number: "001", city: "Cali", date: today(),
  clientName: "", clientId: "",
  myName: "", myIdType: "C.C.", myId: "", myPhone: "", myEmail: "", myAddress: "",
  items: [{ id: uid(), desc: "", qty: "1", price: "" }],
  payment: "", notes: "", noVat: false,
};

const num = (v: string) => {
  const n = parseFloat(v.replace(/\./g, "").replace(",", "."));
  return Number.isFinite(n) && n >= 0 ? n : 0;
};
const money = (n: number) => `$${Math.round(n).toLocaleString("es-CO")}`;
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const longDate = (iso: string) => {
  const d = new Date(`${iso}T12:00:00`);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleDateString("es-CO", { day: "numeric", month: "long", year: "numeric" });
};

function F({ label, value, onChange, placeholder, wide, type = "text", inputMode }: { label: string; value: string; onChange: (v: string) => void; placeholder?: string; wide?: boolean; type?: string; inputMode?: "decimal" | "numeric" | "tel" | "email" }) {
  return (
    <label className={`calc-field${wide ? " cc-wide" : ""}`}>
      <span>{label}</span>
      <input type={type} inputMode={inputMode} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
    </label>
  );
}

function CuentaDeCobro() {
  const [st, setSt] = useState<State>(START);
  useEffect(() => {
    try {
      const saved = localStorage.getItem(KEY);
      if (saved) {
        const s = JSON.parse(saved) as Partial<State>;
        // Se recuerdan tus datos y el último número; la fecha es la de hoy.
        setSt({ ...START, ...s, date: today(), items: s.items?.length ? s.items : START.items });
      }
    } catch { /* sin almacenamiento */ }
  }, []);
  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(st)); } catch { /* sin almacenamiento */ }
  }, [st]);
  const set = <K extends keyof State>(k: K) => (v: State[K]) => setSt((s) => ({ ...s, [k]: v }));
  const setItem = (id: string, p: Partial<Item>) => setSt((s) => ({ ...s, items: s.items.map((it) => (it.id === id ? { ...it, ...p } : it)) }));

  const lines = st.items.map((it) => ({ ...it, total: num(it.qty || "1") * num(it.price) }));
  const total = lines.reduce((a, b) => a + b.total, 0);
  const ready = !!(st.myName.trim() && st.myId.trim() && st.clientName.trim() && total > 0);
  const missing = [!st.myName.trim() && "tu nombre", !st.myId.trim() && "tu documento", !st.clientName.trim() && "a quién le cobras", !(total > 0) && "el valor"].filter(Boolean) as string[];

  const newOne = () => {
    const next = String((parseInt(st.number, 10) || 0) + 1).padStart(st.number.length || 3, "0");
    setSt((s) => ({ ...s, number: next, date: today(), items: [{ id: uid(), desc: "", qty: "1", price: "" }], notes: "" }));
  };

  return (
    <main className="pro cc-page">
      <nav className="pro-nav cc-noprint">
        <Link to="/" className="pro-back"><ArrowLeft size={16} /> IsaHaven</Link>
        <Link to="/emprendedores" className="pro-link">IsaHaven para negocios</Link>
      </nav>
      <header className="pro-hero calc-hero cc-noprint">
        <p className="pro-eyebrow">Herramienta gratis para independientes</p>
        <h1>Tu cuenta de <em>cobro</em>, lista en minutos</h1>
        <p className="pro-lead">Llena tus datos y los del cliente. El valor en letras se escribe solo. Al final la guardas en PDF desde la ventana de imprimir. Todo queda en este navegador.</p>
      </header>

      <section className="pro-section calc-wrap cc-grid">
        <div className="calc-form cc-noprint">
          <h2>Cuenta</h2>
          <div className="cc-row">
            <F label="Número" value={st.number} onChange={set("number")} inputMode="numeric" />
            <F label="Ciudad" value={st.city} onChange={set("city")} />
            <F label="Fecha" type="date" value={st.date} onChange={set("date")} />
          </div>

          <h2>Cliente (quien te paga)</h2>
          <div className="cc-row">
            <F label="Nombre o empresa" value={st.clientName} onChange={set("clientName")} wide />
            <F label="NIT o cédula" value={st.clientId} onChange={set("clientId")} />
          </div>

          <h2>Tus datos</h2>
          <div className="cc-row">
            <F label="Nombre completo" value={st.myName} onChange={set("myName")} wide />
            <label className="calc-field"><span>Documento</span>
              <select value={st.myIdType} onChange={(e) => set("myIdType")(e.target.value)}>
                <option>C.C.</option><option>C.E.</option><option>NIT</option><option>P.P.T.</option><option>Pasaporte</option>
              </select>
            </label>
            <F label="Número" value={st.myId} onChange={set("myId")} inputMode="numeric" />
          </div>
          <div className="cc-row">
            <F label="Celular" value={st.myPhone} onChange={set("myPhone")} inputMode="tel" />
            <F label="Correo" value={st.myEmail} onChange={set("myEmail")} inputMode="email" />
            <F label="Dirección (opcional)" value={st.myAddress} onChange={set("myAddress")} />
          </div>

          <h2>Qué cobras</h2>
          <div className="cc-items">
            {st.items.map((it, i) => (
              <div key={it.id} className="cc-item">
                <label className="calc-field cc-desc"><span>Concepto {st.items.length > 1 ? i + 1 : ""}</span>
                  <input value={it.desc} onChange={(e) => setItem(it.id, { desc: e.target.value })} placeholder="Diseño de 10 publicaciones para Instagram" />
                </label>
                <label className="calc-field cc-qty"><span>Cant.</span>
                  <input inputMode="decimal" value={it.qty} onChange={(e) => setItem(it.id, { qty: e.target.value })} />
                </label>
                <label className="calc-field cc-price"><span>Valor unitario</span>
                  <input inputMode="decimal" value={it.price} onChange={(e) => setItem(it.id, { price: e.target.value })} placeholder="0" />
                </label>
                <button type="button" className="calc-del" aria-label="Quitar concepto" disabled={st.items.length === 1}
                  onClick={() => setSt((s) => ({ ...s, items: s.items.filter((x) => x.id !== it.id) }))}><Trash2 size={16} /></button>
              </div>
            ))}
            <button type="button" className="pro-link cc-add" onClick={() => setSt((s) => ({ ...s, items: [...s.items, { id: uid(), desc: "", qty: "1", price: "" }] }))}><Plus size={15} /> Agregar otro concepto</button>
          </div>

          <h2>Pago y notas</h2>
          <label className="calc-field"><span>Cómo te pagan (opcional)</span>
            <textarea rows={2} value={st.payment} onChange={(e) => set("payment")(e.target.value)} placeholder="Nequi 300 000 0000 · Cuenta de ahorros Banco …" />
            <small>Escribe solo lo que quieras que vea el cliente.</small>
          </label>
          <label className="calc-field"><span>Notas (opcional)</span>
            <textarea rows={2} value={st.notes} onChange={(e) => set("notes")(e.target.value)} placeholder="Corresponde al mes de diciembre." />
          </label>
          <label className="calc-check"><input type="checkbox" checked={st.noVat} onChange={(e) => set("noVat")(e.target.checked)} /> Incluir “No soy responsable de IVA” (márcalo solo si es tu caso)</label>
        </div>

        <aside className="cc-side">
          <article className="cc-doc" aria-label="Vista previa de la cuenta de cobro">
            <p className="cc-place">{st.city || "Ciudad"}, {longDate(st.date)}</p>
            <h2 className="cc-title">Cuenta de cobro N.º {st.number || "—"}</h2>
            <div className="cc-block">
              <p className="cc-big">{st.clientName || "Nombre del cliente"}</p>
              {st.clientId && <p>NIT / C.C. {st.clientId}</p>}
            </div>
            <p className="cc-debe">Debe a:</p>
            <div className="cc-block">
              <p className="cc-big">{st.myName || "Tu nombre"}</p>
              <p>{st.myIdType} {st.myId || "—"}</p>
            </div>
            <p className="cc-debe">La suma de:</p>
            <p className="cc-sum"><strong>{money(total)}</strong> <span>({cap(total > 0 ? pesosEnLetras(total) : "cero pesos")} m/cte.)</span></p>
            <p className="cc-debe">Por concepto de:</p>
            <table className="cc-table">
              <thead><tr><th>Concepto</th><th>Cant.</th><th>Valor unitario</th><th>Total</th></tr></thead>
              <tbody>
                {lines.map((l) => (
                  <tr key={l.id}><td>{l.desc || "—"}</td><td>{l.qty || "1"}</td><td>{money(num(l.price))}</td><td>{money(l.total)}</td></tr>
                ))}
              </tbody>
              <tfoot><tr><td colSpan={3}>Total</td><td>{money(total)}</td></tr></tfoot>
            </table>
            {st.notes.trim() && <p className="cc-notes">{st.notes}</p>}
            {st.noVat && <p className="cc-notes">No soy responsable de IVA.</p>}
            {st.payment.trim() && <p className="cc-notes"><strong>Forma de pago:</strong> {st.payment}</p>}
            <div className="cc-sign">
              <span />
              <p>{st.myName || "Firma"}</p>
              <p>{st.myIdType} {st.myId}</p>
              {(st.myPhone || st.myEmail) && <p>{[st.myPhone, st.myEmail].filter(Boolean).join(" · ")}</p>}
              {st.myAddress && <p>{st.myAddress}</p>}
            </div>
          </article>
          <div className="calc-actions cc-noprint">
            <button type="button" className="pro-btn" onClick={() => window.print()} disabled={!ready}><Printer size={16} /> Guardar en PDF o imprimir</button>
            <button type="button" className="pro-link" onClick={newOne}>Hacer la siguiente (N.º {String((parseInt(st.number, 10) || 0) + 1).padStart(st.number.length || 3, "0")})</button>
          </div>
          {!ready && <p className="calc-tip cc-noprint">Falta: {missing.join(", ")}.</p>}
          <p className="calc-tip cc-noprint">En la ventana de imprimir elige “Guardar como PDF”. Revisa con tu contador si tu caso necesita factura electrónica en vez de cuenta de cobro.</p>
        </aside>
      </section>

      <footer className="pro-foot cc-noprint">
        <p>¿Sabes cuánto cobrar? Calcúlalo con la <Link to="/calculadora-precios">calculadora de precios</Link>.</p>
        <small>Hecho por Isabella Rodríguez Roque en IsaroroStudio. Es una plantilla; no reemplaza la asesoría de un contador.</small>
      </footer>
    </main>
  );
}
