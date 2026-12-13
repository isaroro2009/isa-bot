import { memo, type CSSProperties, type ReactNode } from "react";
import type { DesignDoc, DesignItem } from "./studio-model";
import { fontStack, gradPoints, itemShape, layoutText, shapePath, textOf } from "./design-render";

export function bgCss(doc: Pick<DesignDoc, "bg" | "bg2" | "bgAngle">) {
  return doc.bg2 ? `linear-gradient(${doc.bgAngle ?? 135}deg, ${doc.bg}, ${doc.bg2})` : doc.bg || "#ffffff";
}

/** Dibuja un elemento en coordenadas del diseño (el contenedor aplica la escala). */
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export const ItemView = memo(function ItemView({ it, editingText }: { it: DesignItem; editingText?: boolean; tick?: number }) {
  const kind = itemShape(it);
  let body: ReactNode = null;
  if (kind) {
    const gid = `g-${it.id}`;
    const g = gradPoints(it.gradAngle ?? 135, it.w, it.h);
    body = (
      <svg width="100%" height="100%" viewBox={`0 0 ${Math.max(1, it.w)} ${Math.max(1, it.h)}`} preserveAspectRatio="none" style={{ display: "block", overflow: "visible" }}>
        {it.fill2 && (
          <defs>
            <linearGradient id={gid} gradientUnits="userSpaceOnUse" x1={g.x1} y1={g.y1} x2={g.x2} y2={g.y2}>
              <stop offset="0" stopColor={it.fill || "#e9dcf5"} />
              <stop offset="1" stopColor={it.fill2} />
            </linearGradient>
          </defs>
        )}
        <path
          d={shapePath(kind, it.w, it.h, it.radius ?? 0)}
          fill={it.fill2 ? `url(#${gid})` : it.fill || "#e9dcf5"}
          stroke={it.stroke && (it.strokeW ?? 0) > 0 ? it.stroke : "none"}
          strokeWidth={it.strokeW ?? 0}
          strokeLinejoin="round"
        />
      </svg>
    );
  } else if (it.type === "text") {
    const size = it.size ?? 48, lh = size * (it.lh ?? 1.2);
    const lines = editingText ? [] : layoutText(it);
    const style: CSSProperties = {
      fontFamily: fontStack(it.font),
      fontSize: size,
      fontWeight: it.weight ?? 700,
      fontStyle: it.italic ? "italic" : "normal",
      letterSpacing: `${it.ls ?? 0}em`,
      color: it.color || "#1f1b24",
      textAlign: it.align ?? "left",
      lineHeight: `${lh}px`,
      whiteSpace: "pre",
      textDecoration: it.underline ? "underline" : "none",
      textShadow: it.shadow ? `0 ${size * 0.06}px ${size * 0.18}px rgba(20,12,30,.35)` : undefined,
      WebkitTextStroke: it.outline ? `${Math.max(2, size * 0.12)}px ${it.outline}` : undefined,
      paintOrder: it.outline ? "stroke fill" : undefined,
    };
    body = (
      <div style={style}>
        {lines.map((l, i) => (
          <div key={i} style={{ height: lh }}>{l || " "}</div>
        ))}
      </div>
    );
  } else if (it.type === "emoji") {
    const s = Math.min(it.w, it.h);
    body = (
      <div style={{ width: "100%", height: "100%", display: "grid", placeItems: "center", fontSize: s * 0.86, lineHeight: 1, fontFamily: '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif' }}>
        {it.emoji ?? "✨"}
      </div>
    );
  } else if (it.type === "image") {
    body = it.src ? (
      <img
        src={it.src}
        alt=""
        draggable={false}
        style={{
          width: "100%",
          height: "100%",
          objectFit: "cover",
          display: "block",
          borderRadius: it.clip === "circle" ? "50%" : it.clip === "rounded" ? Math.min(it.w, it.h) * 0.08 : 0,
          transform: `scale(${it.flipX ? -1 : 1}, ${it.flipY ? -1 : 1})`,
        }}
      />
    ) : (
      <div className="ds-img-empty">Imagen</div>
    );
  }
  return (
    <div
      style={{
        position: "absolute",
        left: it.x,
        top: it.y,
        width: it.w,
        height: it.h,
        transform: it.rot ? `rotate(${it.rot}deg)` : undefined,
        opacity: it.opacity ?? 1,
        visibility: it.hidden ? "hidden" : undefined,
        pointerEvents: "none",
      }}
    >
      {body}
    </div>
  );
});

/** Vista estática a escala (miniaturas de plantillas y capas). */
export function DesignView({ doc, width }: { doc: DesignDoc; width: number }) {
  const s = width / doc.w;
  return (
    <div style={{ width, height: doc.h * s, position: "relative", overflow: "hidden", background: bgCss(doc) }}>
      <div style={{ position: "absolute", left: 0, top: 0, width: doc.w, height: doc.h, transform: `scale(${s})`, transformOrigin: "0 0" }}>
        {doc.items.map((it) => <ItemView key={it.id} it={it} />)}
      </div>
    </div>
  );
}

export function itemLabel(it: DesignItem) {
  if (it.name) return it.name;
  if (it.type === "text") return textOf(it).split("\n")[0].slice(0, 28) || "Texto";
  if (it.type === "image") return "Imagen";
  if (it.type === "emoji") return `Sticker ${it.emoji ?? ""}`;
  return "Forma";
}
