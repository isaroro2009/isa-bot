import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { submitB2BLead } from "@/lib/b2bLeads.functions";
import "@/pro.css";

export const Route = createFileRoute("/empresas")({
  head: () => ({
    meta: [
      { title: "IsaBot para Empresas — IA con tu marca" },
      { name: "description", content: "Da a tu equipo una asistente IA con tu marca, tu logo y tu color. Multi-usuario, panel de administración y datos aislados." },
      { property: "og:title", content: "IsaBot para Empresas — IA con tu marca" },
      { property: "og:description", content: "IA multimodal white-label para tu empresa. Prueba 14 días gratis." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "IsaBot para Empresas" },
      { name: "twitter:description", content: "IA white-label para equipos." },
    ],
  }),
  component: EmpresasPage,
});

const PLANS = [
  {
    name: "Trial",
    price: "Gratis",
    detail: "14 días · hasta 5 usuarios",
    features: ["IA multimodal completa", "Sin tarjeta requerida", "Migra a plan pago cuando quieras"],
    highlight: false,
  },
  {
    name: "Starter",
    price: "$19",
    detail: "USD / mes · hasta 10 asientos",
    features: ["Branding básico (logo + colores)", "Panel de admin", "Chats aislados por empresa"],
    highlight: true,
  },
  {
    name: "Business",
    price: "$49",
    detail: "USD / mes · hasta 30 asientos",
    features: ["Branding completo + nombre bot", "Soporte prioritario", "Analíticas del equipo"],
    highlight: false,
  },
  {
    name: "Enterprise",
    price: "Hablemos",
    detail: "Asientos ilimitados",
    features: ["SSO / SAML", "Contrato y facturación anual", "Onboarding dedicado"],
    highlight: false,
  },
];

function EmpresasPage() {
  const submit = useServerFn(submitB2BLead);
  const [form, setForm] = useState({
    company_name: "",
    contact_name: "",
    email: "",
    phone: "",
    employees_range: "1-10",
    use_case: "",
  });
  const [status, setStatus] = useState<"idle" | "sending" | "ok" | "error">("idle");
  const [errorMsg, setErrorMsg] = useState("");

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatus("sending");
    setErrorMsg("");
    try {
      await submit({ data: form });
      setStatus("ok");
      setForm({ company_name: "", contact_name: "", email: "", phone: "", employees_range: "1-10", use_case: "" });
    } catch (err: any) {
      setStatus("error");
      setErrorMsg(err?.message ?? "Error al enviar");
    }
  }

  return (
    <main className="pro biz">
      <nav className="pro-nav">
        <Link to="/" className="pro-back">IsaBot para empresas</Link>
        <div className="biz-nav">
          <Link to="/" className="pro-link">App personal</Link>
          <a href="#pricing" className="pro-link">Precios</a>
          <a href="#contact" className="pro-btn biz-nav-cta">Agendar demo</a>
        </div>
      </nav>

      <header className="pro-hero">
        <p className="pro-eyebrow">IsaBot con tu marca</p>
        <h1>Una asistente de IA <em>para tu equipo</em>, con tu marca.</h1>
        <p className="pro-lead">IsaBot ayuda a tu equipo a estudiar mejor, emprender con foco y crear sin bloqueo, con tu logo, tus colores y tu nombre. Incluye datos aislados, panel de administración y Modo Crack para validar ideas.</p>
        <div className="biz-ctas">
          <a href="#contact" className="pro-btn">Empezar prueba gratis</a>
          <a href="#pricing" className="pro-btn ghost">Ver planes</a>
        </div>
      </header>

      <section className="pro-section biz-first">
        <ul className="biz-benefits">
          {[
            { title: "Tu marca, no la nuestra", text: "Logo, colores y nombre de la asistente personalizados por empresa." },
            { title: "Datos aislados", text: "Cada empresa tiene su espacio de trabajo. Los chats no se mezclan." },
            { title: "Panel de administración", text: "Invita a tu equipo por correo y gestiona roles y accesos." },
            { title: "IA multimodal", text: "Chat, análisis de imágenes, voz en tiempo real y generación de imágenes." },
          ].map((b, i) => (
            <li key={b.title}>
              <span className="biz-num">{String(i + 1).padStart(2, "0")}</span>
              <strong>{b.title}</strong>
              <p>{b.text}</p>
            </li>
          ))}
        </ul>
      </section>

      <section id="pricing" className="pro-section">
        <div className="pro-section-head">
          <p className="pro-eyebrow">Precios</p>
          <h2>Empieza gratis, sin tarjeta</h2>
        </div>
        <div className="biz-plans">
          {PLANS.map((p) => (
            <article key={p.name} className={`pro-plan ${p.highlight ? "featured" : ""}`}>
              {p.highlight && <span className="pro-badge">Más elegido</span>}
              <h2>{p.name}</h2>
              <p className="pro-price">{p.price}</p>
              <p className="pro-per">{p.detail}</p>
              <ul>{p.features.map((f) => <li key={f}>{f}</li>)}</ul>
              <a href="#contact" className={`pro-btn ${p.highlight ? "" : "ghost"}`}>{p.name === "Enterprise" ? "Hablemos" : "Solicitar acceso"}</a>
            </article>
          ))}
        </div>
      </section>

      <section id="contact" className="pro-section">
        <div className="biz-contact">
          <div>
            <p className="pro-eyebrow">Demo</p>
            <h2>Agenda una demo</h2>
            <p className="biz-contact-text">Te contactamos en menos de 24 horas con acceso a tu espacio de prueba.</p>
          </div>
          {status === "ok" ? (
            <div className="biz-ok">
              <strong>Recibimos tu solicitud.</strong>
              <p>Isabella te escribirá muy pronto.</p>
            </div>
          ) : (
            <form onSubmit={onSubmit} className="biz-form">
              <input required placeholder="Nombre de la empresa *" value={form.company_name} onChange={(e) => setForm({ ...form, company_name: e.target.value })} />
              <input required placeholder="Tu nombre *" value={form.contact_name} onChange={(e) => setForm({ ...form, contact_name: e.target.value })} />
              <input required type="email" placeholder="Correo de trabajo *" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
              <input placeholder="Teléfono (opcional)" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
              <select value={form.employees_range} onChange={(e) => setForm({ ...form, employees_range: e.target.value })}>
                <option value="1-10">1-10 personas</option>
                <option value="11-50">11-50 personas</option>
                <option value="51-200">51-200 personas</option>
                <option value="200+">Más de 200 personas</option>
              </select>
              <textarea placeholder="Cuéntanos para qué la usarían (opcional)" value={form.use_case} onChange={(e) => setForm({ ...form, use_case: e.target.value })} rows={3} />
              {status === "error" && <p className="biz-error">{errorMsg}</p>}
              <button type="submit" className="pro-btn" disabled={status === "sending"}>{status === "sending" ? "Enviando…" : "Solicitar demo"}</button>
            </form>
          )}
        </div>
      </section>

      <footer className="pro-foot">
        <small>© {new Date().getFullYear()} IsaBot · Creado por Isabella Rodríguez Roque en IsaroroStudio.</small>
      </footer>
    </main>
  );
}

