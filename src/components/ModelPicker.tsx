import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Check, ChevronDown, LayoutGrid, Lock, X } from "lucide-react";
import { createPortal } from "react-dom";
import { BRAINS, BRAIN_BY_ID, normalizeBrainId, type BrainDef } from "@/lib/brains";
import { MODEL_MASCOTS } from "@/lib/model-mascots";
import { getModelStatus } from "@/lib/models.functions";
import "./model-picker.css";

type Status = { google: boolean; groq: boolean; openrouter: boolean };

function available(b: BrainDef, st: Status | null): boolean {
  if (!st) return true;
  if (b.provider === "google") return st.google;
  if (b.provider === "groq") return st.groq;
  if (b.provider === "openrouter") return st.openrouter;
  return true;
}

function costLabel(b: BrainDef, isPremium: boolean): string {
  if (b.dailyLimit) {
    const n = isPremium ? b.dailyLimit.premium : b.dailyLimit.free;
    return `${n} al día`;
  }
  return b.premium ? "Premium" : "Gratis";
}

/** Mascota + nombre del modelo, para mostrar junto a una respuesta. */
function Notice({ text }: { text: string }) {
  return (
    <p className="mp-notice">
      {text}
      {text.includes("Plan Pro") && <> <a className="mp-notice-link" href="/pro">Ver el Plan Pro</a></>}
    </p>
  );
}

export function ModelBadge({ id, notice }: { id?: string; notice?: string }) {
  if (!id || !BRAIN_BY_ID[id]) return notice ? <Notice text={notice} /> : null;
  const b = BRAIN_BY_ID[id]!;
  return (
    <div className="mp-badge-wrap">
      <span className="mp-badge" title={`${b.mascotName} representa a ${b.name}`}>
        <img src={MODEL_MASCOTS[b.mascot]} alt="" width={28} height={28} />
        <span><b>{b.mascotName}</b> · {b.name} de {b.company}</span>
      </span>
      {notice && <Notice text={notice} />}
    </div>
  );
}

export function ModelAvatar({ id }: { id: string }) {
  const b = BRAIN_BY_ID[normalizeBrainId(id)]!;
  return <img className="mp-avatar" src={MODEL_MASCOTS[b.mascot]} alt={`${b.mascotName}, mascota de ${b.name}`} width={48} height={48} />;
}

export function ModelPicker({
  value,
  onChange,
  isPremium,
}: {
  value: string;
  onChange: (id: string) => void;
  isPremium: boolean;
}) {
  const fetchStatus = useServerFn(getModelStatus);
  const [status, setStatus] = useState<Status | null>(null);
  const [open, setOpen] = useState(false);
  const [gallery, setGallery] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const current = BRAIN_BY_ID[normalizeBrainId(value)]!;

  useEffect(() => {
    let alive = true;
    fetchStatus().then((s) => { if (alive) setStatus(s); }).catch(() => undefined);
    return () => { alive = false; };
  }, [fetchStatus]);

  useEffect(() => {
    if (!open) return undefined;
    const close = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", close); document.removeEventListener("keydown", esc); };
  }, [open]);

  return (
    <div className="mp" ref={ref}>
      <button type="button" className="mp-trigger" aria-haspopup="listbox" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <img src={MODEL_MASCOTS[current.mascot]} alt="" width={30} height={30} />
        <span>{current.provider === "auto" ? "Automático" : current.name}</span>
        <ChevronDown size={14} />
      </button>
      {open && (
        <div className="mp-pop" role="listbox" aria-label="Modelo de IA">
          <p className="mp-pop-head">Elige con qué modelo responde IsaBot. Cada uno tiene su mascota.</p>
          {BRAINS.map((b) => {
            const locked = b.premium && !isPremium;
            const off = !available(b, status);
            const active = b.id === current.id;
            return (
              <button
                key={b.id}
                type="button"
                role="option"
                aria-selected={active}
                className={`mp-opt ${active ? "on" : ""} ${off ? "off" : ""}`}
                disabled={off}
                onClick={() => { onChange(b.id); setOpen(false); }}
              >
                <img src={MODEL_MASCOTS[b.mascot]} alt="" width={72} height={72} />
                <span className="mp-opt-main">
                  <strong>{b.name}</strong>
                  <small className="mp-opt-mascot">{b.mascotName}</small>
                  <small className="mp-opt-meta">{b.company} · {b.host}</small>
                  <small>{b.hint}</small>
                </span>
                <span className="mp-opt-side">
                  {active ? <Check size={16} /> : locked ? <Lock size={14} /> : null}
                  <span className="mp-tag">{off ? "No disponible" : costLabel(b, isPremium)}</span>
                </span>
              </button>
            );
          })}
          <div className="mp-pop-foot">
            <span>Cada respuesta muestra qué modelo la escribió.</span>
            <button type="button" className="mp-all" onClick={() => { setOpen(false); setGallery(true); }}><LayoutGrid size={14} /> Ver en grande</button>
          </div>
        </div>
      )}
      {gallery && typeof document !== "undefined" && createPortal(
        <ModelGallery
          value={current.id}
          isPremium={isPremium}
          status={status}
          onPick={(id) => { onChange(id); setGallery(false); }}
          onClose={() => setGallery(false)}
        />,
        document.body,
      )}
    </div>
  );
}

/** Todos los modelos en grande, con su mascota. */
export function ModelGallery({
  value,
  isPremium,
  status,
  onPick,
  onClose,
}: {
  value: string;
  isPremium: boolean;
  status: Status | null;
  onPick: (id: string) => void;
  onClose: () => void;
}) {
  useEffect(() => {
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", esc);
    return () => document.removeEventListener("keydown", esc);
  }, [onClose]);
  return (
    <div className="mg-overlay" role="dialog" aria-modal="true" aria-label="Modelos de IA de IsaBot" onClick={onClose}>
      <div className="mg" onClick={(e) => e.stopPropagation()}>
        <header className="mg-head">
          <div>
            <p className="mg-eyebrow">Modelos de IA</p>
            <h2>Cada modelo tiene su mascota</h2>
            <p className="mg-sub">Elige con cuál quieres que responda IsaBot. En cada respuesta verás la mascota del modelo que la escribió.</p>
          </div>
          <button type="button" className="mg-close" aria-label="Cerrar" onClick={onClose}><X size={20} /></button>
        </header>
        <div className="mg-grid">
          {BRAINS.map((b) => {
            const off = !available(b, status);
            const locked = b.premium && !isPremium;
            const active = b.id === value;
            return (
              <button key={b.id} type="button" className={`mg-card ${active ? "on" : ""}`} disabled={off} onClick={() => onPick(b.id)}>
                <span className="mg-art"><img src={MODEL_MASCOTS[b.mascot]} alt={`${b.mascotName}, mascota de ${b.name}`} width={180} height={180} /></span>
                <span className="mg-mascot">{b.mascotName}</span>
                <strong>{b.name}</strong>
                <small className="mg-meta">{b.company} · {b.host}</small>
                <small>{b.use}</small>
                <span className="mg-tags">
                  <span className="mp-tag">{off ? "No disponible" : costLabel(b, isPremium)}</span>
                  {locked && <span className="mp-tag"><Lock size={11} /> Premium</span>}
                  {active && <span className="mp-tag mp-tag-on"><Check size={11} /> En uso</span>}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
