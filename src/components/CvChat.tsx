import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { ArrowUp, Download, FileText, LoaderCircle, Paperclip, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { chatCvBuilder } from "@/lib/cv.functions";
import { cvChatStorageKey, type GeneratedCv } from "@/lib/cv-generated";
import { uploadUserFile } from "@/lib/user-files";
import isabotFace from "@/assets/isabot-chat-01.png";

type Msg = { role: "user" | "assistant"; text: string };
type Saved = { messages: Msg[]; cv: GeneratedCv | null; sourceText: string; fileName?: string };

const SUGGESTIONS = [
  "Soy estudiante de grado 11, me gusta la robótica y la programación. Hazme mi primera hoja de vida.",
  "Crea mi CV para un puesto de diseñadora gráfica junior usando mis certificados.",
  "Mejora el CV que anexé y adáptalo a un trabajo de atención al cliente.",
];

async function readPdfText(file: File) {
  const pdfjs = await import("pdfjs-dist");
  const worker = await import("pdfjs-dist/build/pdf.worker.min.mjs?url");
  pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
  const task = pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) });
  let text = "";
  try {
    const doc = await task.promise;
    for (let n = 1; n <= doc.numPages && text.length < 30000; n++) {
      const content = await (await doc.getPage(n)).getTextContent();
      text += content.items.map((i) => ("str" in i ? i.str : "")).join(" ") + "\n";
    }
  } finally { await task.destroy(); }
  return text;
}

export async function buildCvPdf(cv: GeneratedCv) {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const accent: [number, number, number] = [112, 58, 104];
  const ink: [number, number, number] = [35, 32, 38];
  const muted: [number, number, number] = [110, 104, 112];
  const L = 18, W = 174, BOTTOM = 282;
  let y = 0;
  const ensure = (h: number) => { if (y + h > BOTTOM) { doc.addPage(); y = 18; } };
  const write = (text: string, size: number, style: "normal" | "bold" | "italic", color: [number, number, number], x = L, width = W, lh = size * 0.45) => {
    doc.setFont("helvetica", style); doc.setFontSize(size); doc.setTextColor(...color);
    for (const line of doc.splitTextToSize(text, width) as string[]) { ensure(lh); doc.text(line, x, y); y += lh; }
  };
  doc.setFillColor(...accent); doc.rect(0, 0, 210, 42, "F");
  doc.setTextColor(255, 255, 255); doc.setFont("helvetica", "bold"); doc.setFontSize(24);
  doc.text((cv.name || "Hoja de vida").slice(0, 50), L, 18);
  doc.setFont("helvetica", "normal"); doc.setFontSize(12.5);
  if (cv.headline) doc.text((doc.splitTextToSize(cv.headline, W) as string[])[0], L, 27);
  doc.setFontSize(9.5);
  if (cv.contact) doc.text((doc.splitTextToSize(cv.contact, W) as string[])[0], L, 35);
  y = 54;
  const section = (title: string) => {
    ensure(16); y += 2;
    doc.setFont("helvetica", "bold"); doc.setFontSize(11.5); doc.setTextColor(...accent);
    doc.text(title.toUpperCase(), L, y); y += 2;
    doc.setDrawColor(...accent); doc.setLineWidth(0.5); doc.line(L, y, L + W, y); y += 6;
  };
  const bullet = (text: string) => {
    doc.setFont("helvetica", "normal"); doc.setFontSize(10); doc.setTextColor(...ink);
    const lines = doc.splitTextToSize(text, W - 6) as string[];
    lines.forEach((line, i) => { ensure(4.8); if (i === 0) doc.text("•", L + 1.5, y); doc.text(line, L + 6, y); y += 4.8; });
  };
  if (cv.summary) { section("Perfil profesional"); write(cv.summary, 10.5, "normal", ink, L, W, 5); y += 2; }
  if (cv.experience.length) {
    section("Experiencia");
    for (const e of cv.experience) {
      ensure(14);
      doc.setFont("helvetica", "bold"); doc.setFontSize(11); doc.setTextColor(...ink); doc.text(e.role || e.organization, L, y);
      if (e.period) { doc.setFont("helvetica", "normal"); doc.setFontSize(9.5); doc.setTextColor(...muted); doc.text(e.period, L + W, y, { align: "right" }); }
      y += 5;
      if (e.role && e.organization) write(e.organization, 10, "italic", muted, L, W, 4.8);
      y += 1; e.highlights.forEach(bullet); y += 3;
    }
  }
  if (cv.education.length) {
    section("Educación");
    for (const e of cv.education) {
      ensure(10);
      doc.setFont("helvetica", "bold"); doc.setFontSize(10.5); doc.setTextColor(...ink); doc.text(e.degree, L, y);
      if (e.period) { doc.setFont("helvetica", "normal"); doc.setFontSize(9.5); doc.setTextColor(...muted); doc.text(e.period, L + W, y, { align: "right" }); }
      y += 4.8; if (e.institution) write(e.institution, 10, "italic", muted, L, W, 4.8); y += 2;
    }
  }
  if (cv.projects.length) { section("Proyectos"); cv.projects.forEach((p) => bullet(p.description ? `${p.name}: ${p.description}` : p.name)); y += 2; }
  if (cv.skills.length) { section("Habilidades"); write(cv.skills.join("  ·  "), 10, "normal", ink, L, W, 5); y += 2; }
  if (cv.languages.length) { section("Idiomas"); write(cv.languages.join("  ·  "), 10, "normal", ink, L, W, 5); y += 2; }
  if (cv.certificates.length) { section("Certificaciones"); cv.certificates.forEach((c) => bullet(c.issuer ? `${c.title} — ${c.issuer}` : c.title)); }
  const pages = doc.getNumberOfPages();
  for (let p = 1; p <= pages; p++) { doc.setPage(p); doc.setFont("helvetica", "normal"); doc.setFontSize(8); doc.setTextColor(...muted); doc.text(`${cv.name || "CV"} · ${p}/${pages}`, 105, 291, { align: "center" }); }
  return doc;
}

export function CvChat() {
  const send = useServerFn(chatCvBuilder);
  const [key, setKey] = useState<string | null>(null);
  const [state, setState] = useState<Saved>({ messages: [], cv: null, sourceText: "" });
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState<"chat" | "upload" | "pdf" | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    void supabase.auth.getUser().then(({ data }) => {
      if (!data.user) return;
      const k = cvChatStorageKey(data.user.id); setKey(k);
      try { const s = localStorage.getItem(k); if (s) setState(JSON.parse(s)); } catch { /* empty */ }
    });
  }, []);
  useEffect(() => { endRef.current?.scrollIntoView({ block: "nearest" }); }, [state.messages.length, busy]);

  const persist = (next: Saved) => { setState(next); if (key) try { localStorage.setItem(key, JSON.stringify(next)); } catch { /* quota */ } };

  async function submit(text = input) {
    const prompt = text.trim(); if (!prompt || busy) return;
    const messages: Msg[] = [...state.messages, { role: "user", text: prompt }];
    persist({ ...state, messages }); setInput(""); setBusy("chat");
    try {
      const r = await send({ data: { prompt, history: state.messages.map((m) => ({ ...m, text: m.text.slice(0, 4000) })), current: state.cv, sourceText: state.sourceText } });
      persist({ ...state, messages: [...messages, { role: "assistant", text: r.reply }], cv: r.cv });
    } catch (e) {
      persist({ ...state, messages: [...messages, { role: "assistant", text: `⚠️ ${e instanceof Error ? e.message : "No pude crear el CV."}` }] });
    } finally { setBusy(null); }
  }

  async function attach(file: File | null) {
    if (!file) return; setBusy("upload");
    try {
      await uploadUserFile(file, "cv");
      const text = /\.pdf$/i.test(file.name) ? await readPdfText(file) : /\.(txt|md)$/i.test(file.name) ? await file.text() : "";
      if (!text.trim()) toast.message("Guardé tu archivo, pero no pude leer su texto. Escríbele a IsaBot tus datos.");
      else toast.success("CV anexado: IsaBot lo usará");
      persist({ ...state, sourceText: text.slice(0, 30000), fileName: file.name });
    } catch (e) { toast.error(e instanceof Error ? e.message : "No pude anexar el archivo."); }
    finally { setBusy(null); }
  }

  async function download() {
    if (!state.cv) return; setBusy("pdf");
    try { const doc = await buildCvPdf(state.cv); doc.save(`${(state.cv.name || "mi-cv").replace(/\s+/g, "-").toLowerCase()}.pdf`); }
    catch { toast.error("No pude crear el PDF."); }
    finally { setBusy(null); }
  }

  const cv = state.cv;
  return (
    <section className="cv-chat" aria-label="Crear hoja de vida con IsaBot">
      <div className="cv-chat-panel">
        <header className="cv-chat-head">
          <img src={isabotFace} alt="" />
          <div><h2>Crea tu hoja de vida con IsaBot</h2><p>Cuéntale quién eres en un mensaje y ella arma tu CV completo.</p></div>
          {state.messages.length > 0 && <Button variant="ghost" size="icon" aria-label="Empezar de nuevo" onClick={() => persist({ messages: [], cv: null, sourceText: "" })}><RotateCcw /></Button>}
        </header>
        <div className="cv-chat-log">
          {state.messages.length === 0 && (
            <div className="cv-chat-empty">
              {SUGGESTIONS.map((s) => <button key={s} type="button" onClick={() => void submit(s)} disabled={!key}>{s}</button>)}
            </div>
          )}
          {state.messages.map((m, i) => <div key={i} className={`cv-msg ${m.role}`}>{m.text}</div>)}
          {busy === "chat" && <div className="cv-msg assistant"><LoaderCircle className="animate-spin inline size-4" /> IsaBot está escribiendo tu CV…</div>}
          <div ref={endRef} />
        </div>
        <form className="cv-chat-composer" onSubmit={(e) => { e.preventDefault(); void submit(); }}>
          <textarea rows={2} value={input} placeholder="Ej: Me llamo Ana, tengo 17 años, sé Python y diseño…" aria-label="Mensaje para IsaBot"
            onChange={(e) => setInput(e.target.value.slice(0, 4000))}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); void submit(); } }} disabled={!key} />
          <div className="cv-chat-tools">
            <label className="cv-chat-attach" title="Anexar mi CV (PDF o texto)"><Paperclip className="size-4" />{busy === "upload" ? "Subiendo…" : state.fileName ?? "Anexar CV"}
              <input type="file" accept=".pdf,.txt,.md" hidden disabled={!!busy} onChange={(e) => { void attach(e.target.files?.[0] ?? null); e.target.value = ""; }} /></label>
            <Button type="submit" size="icon" aria-label="Enviar" disabled={!input.trim() || !!busy}><ArrowUp /></Button>
          </div>
        </form>
      </div>
      <div className="cv-sheet-wrap">
        {!cv ? <div className="cv-sheet-empty"><FileText /> Tu hoja de vida aparecerá aquí.</div> : (
          <>
            <article className="cv-sheet">
              <header><h3>{cv.name || "Tu nombre"}</h3>{cv.headline && <p>{cv.headline}</p>}{cv.contact && <small>{cv.contact}</small>}</header>
              {cv.summary && <section><h4>Perfil profesional</h4><p>{cv.summary}</p></section>}
              {cv.experience.length > 0 && <section><h4>Experiencia</h4>{cv.experience.map((e, i) => <div key={i} className="cv-item"><div><b>{e.role}</b><span>{e.period}</span></div><i>{e.organization}</i><ul>{e.highlights.map((h, j) => <li key={j}>{h}</li>)}</ul></div>)}</section>}
              {cv.education.length > 0 && <section><h4>Educación</h4>{cv.education.map((e, i) => <div key={i} className="cv-item"><div><b>{e.degree}</b><span>{e.period}</span></div><i>{e.institution}</i></div>)}</section>}
              {cv.projects.length > 0 && <section><h4>Proyectos</h4><ul>{cv.projects.map((p, i) => <li key={i}><b>{p.name}</b>{p.description && `: ${p.description}`}</li>)}</ul></section>}
              {cv.skills.length > 0 && <section><h4>Habilidades</h4><p>{cv.skills.join(" · ")}</p></section>}
              {cv.languages.length > 0 && <section><h4>Idiomas</h4><p>{cv.languages.join(" · ")}</p></section>}
              {cv.certificates.length > 0 && <section><h4>Certificaciones</h4><ul>{cv.certificates.map((c, i) => <li key={i}>{c.title}{c.issuer && ` — ${c.issuer}`}</li>)}</ul></section>}
            </article>
            <Button onClick={() => void download()} disabled={!!busy}>{busy === "pdf" ? <LoaderCircle className="animate-spin" /> : <Download />}Descargar CV en PDF</Button>
          </>
        )}
      </div>
    </section>
  );
}
