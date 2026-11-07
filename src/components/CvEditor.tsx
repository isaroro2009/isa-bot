import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Download, Sparkles, LoaderCircle, Check, FileText } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { improveCv } from "@/lib/cv.functions";
import { applyCvProposal, cvStorageKey, emptyCv, type CvData, type CvReview } from "@/lib/cv";
import { makePreview } from "@/lib/document-files";
import { uploadUserFile, signedFileUrl, removeUserFile, formatBytes } from "@/lib/user-files";

export function CvEditor({ certs }: { certs: { title: string; issuer: string | null }[] }) {
  const improve = useServerFn(improveCv);
  const [cv, setCv] = useState<CvData>(emptyCv);
  const [key, setKey] = useState<string | null>(null);
  const [legacy, setLegacy] = useState<CvData | null>(null);
  const [target, setTarget] = useState("");
  const [proposal, setProposal] = useState<CvReview | null>(null);
  const [busy, setBusy] = useState<"upload" | "review" | "pdf" | null>(null);
  const [error, setError] = useState("");
  const [pdf, setPdf] = useState<string | null>(null);
  useEffect(() => {
    let active = true;
    void supabase.auth.getUser().then(({ data }) => {
      if (!active || !data.user) return;
      const storageKey = cvStorageKey(data.user.id); setKey(storageKey);
      try {
        const saved = localStorage.getItem(storageKey);
        if (saved) setCv({ ...emptyCv, ...JSON.parse(saved) });
        else {
          const old = localStorage.getItem("isahaven_cv");
          if (old) {
            const draft = JSON.parse(old) as CvData;
            // Never transfer an attachment from another account.
            if (!draft.filePath || draft.filePath.startsWith(`${data.user.id}/`)) setLegacy({ ...emptyCv, ...draft });
          }
        }
      } catch { /* Preserve empty draft. */ }
    });
    return () => { active = false; };
  }, []);
  useEffect(() => () => { if (pdf) URL.revokeObjectURL(pdf); }, [pdf]);
  function save(next: CvData) {
    if (!key) return false;
    try { localStorage.setItem(key, JSON.stringify(next)); setCv(next); setPdf(null); return true; }
    catch { toast.error("No pude guardar los cambios en este dispositivo."); return false; }
  }
  const field = (name: keyof typeof emptyCv) => ({ value: cv[name], onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => { save({ ...cv, [name]: e.target.value.slice(0, 3000) }); setProposal(null); }, disabled: busy !== null || !key });
  async function attach(file: File | null) {
    if (!file) return;
    setBusy("upload"); setError("");
    try {
      const path = await uploadUserFile(file, "cv");
      let sourceText = "";
      if (/\.pdf$/i.test(file.name)) {
        const pdfjs = await import("pdfjs-dist"); const worker = await import("pdfjs-dist/build/pdf.worker.min.mjs?url"); pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
        const task = pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) });
        try { const doc = await task.promise; for (let n = 1; n <= doc.numPages && sourceText.length < 30000; n++) { const content = await (await doc.getPage(n)).getTextContent(); sourceText += content.items.map((item) => "str" in item ? item.str : "").join(" ") + "\n"; } }
        catch { /* Scanned PDF can use the JPEG preview. */ }
        finally { await task.destroy(); }
      } else if (/\.(txt|md)$/i.test(file.name)) sourceText = await file.text();
      const preview = await makePreview(file);
      const old = cv.filePath;
      if (save({ ...cv, filePath: path, fileName: file.name, fileSize: file.size, fileData: undefined, sourceText: sourceText.slice(0, 30000), preview: preview ?? undefined })) {
        if (old) await removeUserFile(old).catch(() => undefined);
        setProposal(null); toast.success("CV anexado");
        if (!sourceText.trim() && !preview) setError("El archivo está guardado; para revisarlo, pega su contenido en los campos del CV.");
      }
    } catch (e) { setError(e instanceof Error ? e.message : "No pude anexar el CV."); }
    finally { setBusy(null); }
  }
  async function review() {
    setBusy("review"); setError(""); setProposal(null);
    try { const { filePath: _path, fileName: _name, fileSize: _size, fileData: _data, ...fields } = cv; setProposal(await improve({ data: { cv: fields, target } })); }
    catch (e) { setError(e instanceof Error ? e.message : "No pude revisar el CV."); }
    finally { setBusy(null); }
  }
  async function download() {
    setBusy("pdf"); setError("");
    try {
      const { jsPDF } = await import("jspdf"); const doc = new jsPDF(); let y = 24;
      function write(text: string, size = 11) {
        doc.setFontSize(size);
        for (const line of doc.splitTextToSize(text, 168) as string[]) { if (y > 275) { doc.addPage(); y = 24; } doc.text(line, 21, y); y += size * .5 + 2; }
        y += 5;
      }
      write(cv.name || "Hoja de vida", 22); write(cv.headline, 13); write(cv.contact, 10);
      for (const [title, text] of [["Perfil profesional", cv.summary], ["Experiencia", cv.experience], ["Habilidades", cv.skills]]) { if (text.trim()) { write(title, 14); write(text); } }
      if (certs.length) { write("Certificados", 14); for (const c of certs) write(`${c.title}${c.issuer ? ` — ${c.issuer}` : ""}`); }
      const url = URL.createObjectURL(doc.output("blob")); setPdf(url);
      const a = document.createElement("a"); a.href = url; a.download = "mi-cv.pdf"; a.click();
    } catch { setError("No pude crear el PDF; tu CV sigue guardado."); }
    finally { setBusy(null); }
  }
  const hasContent = !!(cv.summary.trim() || cv.experience.trim() || cv.skills.trim() || cv.sourceText?.trim() || cv.preview);
  return <section className="cv-editor" aria-label="Mi Hoja de Vida">
    <header><FileText /><h2>Mi Hoja de Vida</h2></header>
    {legacy && <Button variant="outline" onClick={() => { if (save(legacy)) setLegacy(null); }}>Recuperar mi borrador anterior de este dispositivo</Button>}
    <div className="cv-fields">
      <input className="haven-input" placeholder="Nombre completo" aria-label="Nombre completo" {...field("name")} />
      <input className="haven-input" placeholder="Titular (ej. Diseñadora UX)" aria-label="Titular profesional" {...field("headline")} />
      <input className="haven-input" placeholder="Correo · teléfono · ciudad" aria-label="Datos de contacto" {...field("contact")} />
      <textarea className="haven-input" rows={3} placeholder="Perfil profesional" aria-label="Perfil profesional" {...field("summary")} />
      <textarea className="haven-input" rows={5} placeholder="Experiencia" aria-label="Experiencia" {...field("experience")} />
      <textarea className="haven-input" rows={3} placeholder="Habilidades" aria-label="Habilidades" {...field("skills")} />
      <input className="haven-input" placeholder="Puesto al que aspiras (opcional)" aria-label="Puesto al que aspiras" value={target} maxLength={500} disabled={!!busy} onChange={(e) => setTarget(e.target.value)} />
    </div>
    <div className="cv-actions">
      <Button onClick={() => void review()} disabled={!!busy || !key || !hasContent}>{busy === "review" ? <LoaderCircle className="animate-spin" /> : <Sparkles />}Mejorar con IsaBot</Button>
      <Button variant="outline" disabled={!!busy || !key} onClick={() => void download()}><Download />Descargar CV en PDF</Button>
      <label className="cv-attach">{busy === "upload" ? "Subiendo…" : "Anexar mi CV"}<input aria-label="Anexar mi CV" type="file" disabled={!!busy || !key} onChange={(e) => { void attach(e.target.files?.[0] ?? null); e.target.value = ""; }} /></label>
    </div>
    {cv.filePath && <Button variant="link" className="justify-start h-auto whitespace-normal break-all" onClick={async () => { try { window.open(await signedFileUrl(cv.filePath ?? "", cv.fileName), "_blank", "noopener,noreferrer"); } catch (e) { setError(e instanceof Error ? e.message : "No pude abrirlo."); } }}><FileText />{cv.fileName} · {formatBytes(cv.fileSize ?? 0)}</Button>}
    {error && <p role="alert" className="text-destructive">{error}</p>}
    {proposal && <div className="cv-proposal" aria-live="polite"><h3>Propuesta de IsaBot</h3><p>{proposal.feedback}</p><ul>{proposal.changes.map((change, i) => <li key={i}>{change}</li>)}</ul>{(["headline", "summary", "experience", "skills"] as const).map((name) => proposal.fields[name] && <p className="whitespace-pre-wrap" key={name}>{proposal.fields[name]}</p>)}<div className="cv-actions"><Button onClick={() => { if (save(applyCvProposal(cv, proposal.fields))) { setProposal(null); toast.success("Mejoras aplicadas"); } }}><Check />Aplicar mejoras</Button><Button variant="ghost" onClick={() => setProposal(null)}>Descartar</Button></div></div>}
    {pdf && <a href={pdf} download="mi-cv.pdf" className="underline">Descargar PDF</a>}
  </section>;
}