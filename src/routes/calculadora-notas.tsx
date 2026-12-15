import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowLeft, Plus, Trash2 } from "lucide-react";
import "@/pro.css";

export const Route = createFileRoute("/calculadora-notas")({
  head: () => ({
    meta: [
      { title: "Calculadora de notas · Promedio y cuánto necesito para pasar | IsaHaven" },
      { name: "description", content: "Calcula tu promedio ponderado y la nota que necesitas en lo que falta para pasar la materia. Escala de 0 a 5 o la que uses." },
      { property: "og:title", content: "Calculadora de notas · IsaHaven" },
      { property: "og:description", content: "Tu promedio y cuánto necesitas para pasar, en segundos." },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://isarorostudio.com/calculadora-notas" },
      { property: "og:image", content: "https://isarorostudio.com/og-image.jpg" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: "https://isarorostudio.com/calculadora-notas" }],
  }),
  component: GradeCalculator,
});

type Row = { id: string; name: string; weight: string; grade: string };
type State = { max: string; pass: string; rows: Row[] };

const KEY = "isahaven-calc-notas";
const uid = () => Math.random().toString(36).slice(2, 9);
const START: State = {
  max: "5",
  pass: "3",
  rows: [
    { id: uid(), name: "Primer parcial", weight: "30", grade: "" },
    { id: uid(), name: "Talleres y tareas", weight: "30", grade: "" },
    { id: uid(), name: "Examen final", weight: "40", grade: "" },
  ],
};

const num = (v: string) => {
  const n = parseFloat(v.replace(",", "."));
  return Number.isFinite(n) ? n : NaN;
};
const fmt = (n: number) => (Math.round(n * 100) / 100).toLocaleString("es-CO", { maximumFractionDigits: 2 });

function GradeCalculator() {
  const [st, setSt] = useState<State>(START);
  useEffect(() => {
    try {
      const saved = localStorage.getItem(KEY);
      if (saved) setSt(JSON.parse(saved) as State);
    } catch { /* sin almacenamiento */ }
  }, []);
  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(st)); } catch { /* sin almacenamiento */ }
  }, [st]);

  const setRow = (id: string, p: Partial<Row>) => setSt((s) => ({ ...s, rows: s.rows.map((r) => (r.id === id ? { ...r, ...p } : r)) }));
  const max = num(st.max) > 0 ? num(st.max) : 5;
  const pass = Number.isFinite(num(st.pass)) ? num(st.pass) : 3;

  let totalW = 0, gradedW = 0, points = 0, bad = false;
  for (const r of st.rows) {
    const w = num(r.weight);
    if (!Number.isFinite(w) || w < 0) { if (r.weight.trim()) bad = true; continue; }
    totalW += w;
    const g = num(r.grade);
    if (r.grade.trim() === "") continue;
    if (!Number.isFinite(g) || g < 0 || g > max) { bad = true; continue; }
    gradedW += w;
    points += (g * w) / 100;
  }
  const remainingW = Math.max(0, 100 - gradedW);
  const average = gradedW > 0 ? (points * 100) / gradedW : null;
  const need = remainingW > 0 ? ((pass - points) * 100) / remainingW : null;

  let verdict: { tone: "ok" | "warn" | "bad"; text: string };
  if (gradedW === 0) verdict = { tone: "warn", text: "Escribe las notas que ya tienes y te digo cuánto te falta." };
  else if (remainingW === 0) verdict = points >= pass ? { tone: "ok", text: `Pasaste la materia con ${fmt(points)}.` } : { tone: "bad", text: `Tu nota final es ${fmt(points)}; para pasar necesitabas ${fmt(pass)}.` };
  else if (need !== null && need <= 0) verdict = { tone: "ok", text: `Ya tienes los puntos para pasar, aunque saques 0 en lo que falta.` };
  else if (need !== null && need > max) verdict = { tone: "bad", text: `Aunque saques ${fmt(max)} en todo lo que falta, llegarías a ${fmt(points + (max * remainingW) / 100)}. Habla con tu profesor sobre opciones de recuperación.` };
  else verdict = { tone: "warn", text: `Necesitas un promedio de ${fmt(need ?? 0)} en el ${fmt(remainingW)} % que falta para pasar con ${fmt(pass)}.` };

  return (
    <main className="pro">
      <nav className="pro-nav">
        <Link to="/" className="pro-back"><ArrowLeft size={16} /> IsaHaven</Link>
      </nav>
      <header className="pro-hero calc-hero">
        <p className="pro-eyebrow">Herramienta gratis</p>
        <h1>Calculadora de <em>notas</em>.</h1>
        <p className="pro-lead">Escribe cada nota con su porcentaje. Te digo tu promedio y cuánto necesitas en lo que falta para pasar. Se guarda solo en este navegador.</p>
      </header>

      <section className="pro-section calc-wrap">
        <div className="calc-settings">
          <label>Nota máxima<input inputMode="decimal" value={st.max} onChange={(e) => setSt({ ...st, max: e.target.value })} /></label>
          <label>Nota para pasar<input inputMode="decimal" value={st.pass} onChange={(e) => setSt({ ...st, pass: e.target.value })} /></label>
        </div>

        <div className="calc-table" role="table" aria-label="Notas">
          <div className="calc-tr calc-th" role="row"><span>Actividad</span><span>Porcentaje</span><span>Nota</span><span /></div>
          {st.rows.map((r) => (
            <div key={r.id} className="calc-tr" role="row">
              <input aria-label="Actividad" value={r.name} onChange={(e) => setRow(r.id, { name: e.target.value })} />
              <label className="calc-suffix"><input aria-label="Porcentaje" inputMode="decimal" value={r.weight} onChange={(e) => setRow(r.id, { weight: e.target.value })} /><span>%</span></label>
              <input aria-label="Nota" inputMode="decimal" placeholder="Falta" value={r.grade} onChange={(e) => setRow(r.id, { grade: e.target.value })} />
              <button type="button" className="calc-del" aria-label="Quitar fila" onClick={() => setSt({ ...st, rows: st.rows.filter((x) => x.id !== r.id) })}><Trash2 size={16} /></button>
            </div>
          ))}
        </div>
        <div className="calc-actions">
          <button type="button" className="pro-btn ghost" onClick={() => setSt({ ...st, rows: [...st.rows, { id: uid(), name: "Nueva actividad", weight: "", grade: "" }] })}><Plus size={16} /> Agregar actividad</button>
          <button type="button" className="pro-link" onClick={() => setSt({ ...START, rows: START.rows.map((r) => ({ ...r, id: uid() })) })}>Empezar de nuevo</button>
        </div>

        {Math.abs(totalW - 100) > 0.01 && <p className="calc-note warn">Los porcentajes suman {fmt(totalW)} %. Revísalos: deberían sumar 100 %.</p>}
        {bad && <p className="calc-note warn">Hay un número que no entiendo o una nota mayor que {fmt(max)}. Revisa las casillas.</p>}

        <div className="calc-results">
          <div><small>Promedio de lo calificado</small><strong>{average === null ? "—" : fmt(average)}</strong></div>
          <div><small>Puntos que ya llevas</small><strong>{fmt(points)}</strong><span>de {fmt(max)}</span></div>
          <div><small>Porcentaje que falta</small><strong>{fmt(remainingW)} %</strong></div>
        </div>
        <p className={`calc-verdict ${verdict.tone}`}>{verdict.text}</p>
      </section>

      <footer className="pro-foot">
        <p>¿Quieres repasar para lo que falta? <Link to="/">Pídele ayuda a IsaBot</Link>.</p>
        <small>Hecho por Isabella Rodríguez Roque en IsaroroStudio.</small>
      </footer>
    </main>
  );
}
