import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Check, ChevronDown, Lock } from "lucide-react";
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
export function ModelBadge({ id, notice }: { id?: string; notice?: string }) {
  if (!id || !BRAIN_BY_ID[id]) return notice ? <p className="mp-notice">{notice}</p> : null;
  const b = BRAIN_BY_ID[id]!;
  return (
    <div className="mp-badge-wrap">
      <span className="mp-badge" title={`${b.mascotName} representa a ${b.name}`}>
        {b.name} · {b.company}
      </span>
      {notice && <p className="mp-notice">{notice}</p>}
    </div>
  );
}

export function ModelAvatar({ id }: { id: string }) {
  const b = BRAIN_BY_ID[normalizeBrainId(id)]!;
  return <img className="mp-avatar" src={MODEL_MASCOTS[b.mascot]} alt={`${b.mascotName}, mascota de ${b.name}`} width={32} height={32} />;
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
        <img src={MODEL_MASCOTS[current.mascot]} alt="" width={22} height={22} />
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
                <img src={MODEL_MASCOTS[b.mascot]} alt="" width={44} height={44} />
                <span className="mp-opt-main">
                  <strong>{b.name}</strong>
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
          <p className="mp-pop-foot">Cada respuesta muestra qué modelo la escribió.</p>
        </div>
      )}
    </div>
  );
}
