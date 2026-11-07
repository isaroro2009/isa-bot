import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { listMuseum, uploadCertificate, deleteCertificate } from "@/lib/haven.functions";
import { certificatePreview, makePreview } from "@/lib/document-files";
import { uploadUserFile, signedFileUrl, removeUserFile, formatBytes } from "@/lib/user-files";
import { DocumentViewer } from "@/components/DocumentViewer";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { CvEditor } from "@/components/CvEditor";

export const Route = createFileRoute("/_authenticated/museo")({
  head: () => ({
    meta: [
      { title: "IsaMuseum — Museo de Certificados | IsaHaven" },
      { name: "description", content: "Exhibe tus certificados de cursos en IsaMuseum, validados con IA, y gana IsaBot Coins." },
      { property: "og:title", content: "IsaMuseum — Museo de Certificados" },
      { property: "og:description", content: "La galería de logros de la comunidad IsaHaven." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Museum,
});

type Cert = Awaited<ReturnType<typeof listMuseum>>[number];

function CertificateThumbnail({ data, title }: { data: string; title: string }) {
  const [preview, setPreview] = useState("");
  useEffect(() => {
    let active = true;
    if (!data) return;
    void certificatePreview(data).then((p) => { if (active) setPreview(p); }).catch(() => undefined);
    return () => { active = false; };
  }, [data]);
  return preview ? <img src={preview} alt={title} loading="lazy" /> : <span className="certificate-placeholder">📎 {title}</span>;
}

function Museum() {
  const list = useServerFn(listMuseum);
  const upload = useServerFn(uploadCertificate);
  const del = useServerFn(deleteCertificate);
  const [certs, setCerts] = useState<Cert[]>([]);
  const [tab, setTab] = useState<"all" | "mine">("all");
  const [title, setTitle] = useState("");
  const [issuer, setIssuer] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [draft, setDraft] = useState<string | null>(null);
  const [reading, setReading] = useState(false);
  const chooseFile = async (selected: File | null) => {
    setFile(null); setDraft(null);
    if (!selected) return;
    setReading(true);
    try { setDraft(await makePreview(selected)); setFile(selected); }
    finally { setReading(false); }
  };
  const openOriginal = async (c: Cert) => {
    if (!c.file_path) return;
    try { window.open(await signedFileUrl(c.file_path), "_blank", "noopener,noreferrer"); }
    catch (err) { toast.error(err instanceof Error ? err.message : "No se pudo abrir"); }
  };
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState<Cert | null>(null);

  const refresh = () => list().then(setCerts).catch(() => undefined);
  useEffect(() => { void refresh(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, []);

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    if (!file) return toast.error("Elige el archivo del certificado");
    setBusy(true);
    try {
      const filePath = await uploadUserFile(file, "certificates");
      const r = await upload({ data: { title, issuer, image: draft, filePath, fileName: file.name, fileMime: file.type || "application/octet-stream", fileSize: file.size } });
      if (r.valid) toast.success(r.reward ? `🏆 ¡Certificado validado! +${r.reward} IsaBot Coins` : "🏆 Certificado validado (ya alcanzaste el bonus de hoy)");
      else toast.message(r.reason);
      setTitle(""); setIssuer(""); setFile(null); setDraft(null); form.reset();
      void refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al subir");
    } finally { setBusy(false); }
  };

  const shown = certs.filter((c) => (tab === "mine" ? c.mine : c.valid));

  return (
    <div className="parent-page">
      <div className="parent-wrap" style={{ maxWidth: 1080 }}>
        <div className="parent-card">
          <h1 style={{ margin: 0 }}>🏛️ IsaMuseum</h1>
          <p className="parent-note">El museo de logros de IsaHaven. Sube tus certificados: IsaBot los valida con IA y ganas <b>+50 IsaBot Coins</b> (hasta 3 por día).</p>
          <Link to="/" className="parent-note">← Volver a IsaHaven</Link>
        </div>

        <form className="parent-card" onSubmit={submit} style={{ display: "grid", gap: 10 }}>
          <h3 style={{ margin: 0 }}>Exhibir un certificado</h3>
          <input className="parent-input haven-input" required placeholder="Nombre del curso" value={title} onChange={(e) => setTitle(e.target.value)} />
          <input className="parent-input haven-input" placeholder="Emisor (Coursera, Platzi, universidad…)" value={issuer} onChange={(e) => setIssuer(e.target.value)} />
          <label>Certificado · cualquier formato (PDF, imagen, Word, ZIP…) · hasta 5 GB<input type="file" aria-label="Archivo del certificado" disabled={busy || reading} onChange={(e) => { void chooseFile(e.target.files?.[0] ?? null); }} /></label>
          {reading && <p role="status">Preparando vista previa…</p>}
          {file && <p className="parent-note">📎 {file.name} · {formatBytes(file.size)}{draft ? "" : " · sin vista previa (se guardará sin validación IA)"}</p>}
          {draft && <img src={draft} alt="Vista previa del certificado" style={{ maxHeight: 320, objectFit: "contain", borderRadius: 12 }} />}
          <Button className="guide-btn" disabled={busy || reading || !file} style={{ justifySelf: "start" }}>{busy ? "Subiendo y validando…" : "✨ Subir y exhibir"}</Button>
        </form>

        <div className="parent-modes" style={{ marginBottom: 14 }}>
          <button className={`guide-btn ${tab === "all" ? "" : "ghost"}`} onClick={() => setTab("all")}>Galería de la comunidad</button>
          <button className={`guide-btn ${tab === "mine" ? "" : "ghost"}`} onClick={() => setTab("mine")}>Mis certificados</button>
        </div>

        {shown.length === 0 && <div className="parent-card parent-note">Aún no hay certificados aquí. ¡Sé la primera persona en exhibir uno! 🏆</div>}
        {shown.length > 0 && (
          <div className="museum-arc" aria-label="Arco de certificados">
            {shown.slice(0, 9).map((c, i, arr) => {
              const n = arr.length; const step = n > 1 ? Math.min(16, 100 / (n - 1)) : 0;
              const ang = (i - (n - 1) / 2) * step;
              return (
                <button key={c.id} type="button" className="museum-arc-item" style={{ transform: `translateX(-50%) rotate(${ang}deg)`, background: "none", border: 0, padding: 0 }} onClick={() => setOpen(c)}>
                  <CertificateThumbnail data={c.image_data} title={c.title} />
                  <span>{c.title}</span>
                </button>
              );
            })}
          </div>
        )}
        <div className="museum-grid">
          {shown.map((c) => (
            <figure key={c.id} className="museum-frame">
              <Button variant="ghost" className="certificate-open" aria-label={`Abrir ${c.title}`} onClick={() => setOpen(c)}><CertificateThumbnail data={c.image_data} title={c.title} /></Button>
              <figcaption>
                <b>{c.title}</b>
                <span>{c.issuer || "—"}</span>
                <span className={c.valid ? "museum-ok" : "museum-no"}>{c.valid ? `✓ Validado${c.reward ? ` · +${c.reward} 🪙` : ""}` : `✗ ${c.ai_verdict}`}</span>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>

      <div className="parent-wrap" style={{ maxWidth: 1080 }}><CvEditor certs={certs.filter((c) => c.mine && c.valid)} /></div>
      {open && (
        <Dialog open onOpenChange={() => setOpen(null)}>
          <DialogContent className="document-dialog">
            <DialogTitle>{open.title}</DialogTitle>
            <DialogDescription>{open.ai_verdict}</DialogDescription>
            {open.image_data.startsWith("data:application/pdf") ? <DocumentViewer data={open.image_data} title={open.title} /> : open.image_data ? <img src={open.image_data} alt={open.title} style={{ maxHeight: "60vh", objectFit: "contain" }} /> : <p className="parent-note">📎 {open.file_name ?? open.title}</p>}
            {open.file_size != null && <p className="parent-note">{open.file_name} · {formatBytes(open.file_size)}</p>}
            <div className="parent-modes">
              <button className="guide-btn ghost" onClick={() => setOpen(null)}>Cerrar</button>
              {open.mine && open.file_path && <button className="guide-btn" onClick={() => void openOriginal(open)}>📂 Abrir original</button>}
              {open.mine && (
                <button className="guide-btn ghost" onClick={async () => { await del({ data: { id: open.id } }); if (open.file_path) await removeUserFile(open.file_path).catch(() => undefined); setOpen(null); void refresh(); }}>🗑️ Retirar</button>
              )}
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
