import avatarAsset from "@/assets/isabot-mascot-current.png.asset.json";

const VARIANTS = [
  { hat: "👒", item: "☕", hue: 0 },
  { hat: "🤠", item: "⭐", hue: 20 },
  { hat: "🎩", item: "📚", hue: -25 },
  { hat: "🎀", item: "🌸", hue: 35 },
  { hat: "👑", item: "💎", hue: -45 },
  { hat: "🧢", item: "🎨", hue: 60 },
  { hat: "🎓", item: "✏️", hue: -60 },
  { hat: "🌼", item: "🍰", hue: 90 },
];

export function variantFor(id: string) {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
  return VARIANTS[h % VARIANTS.length];
}

export function MascotVariant({ id, size = 40 }: { id: string; size?: number }) {
  const v = variantFor(id);
  return (
    <span className="mascot-variant" style={{ width: size, height: size }} aria-hidden>
      <img src={avatarAsset.url} alt="" style={{ filter: `hue-rotate(${v.hue}deg)` }} draggable={false} />
      <span className="mv-hat" style={{ fontSize: size * 0.45 }}>{v.hat}</span>
      <span className="mv-item" style={{ fontSize: size * 0.32 }}>{v.item}</span>
    </span>
  );
}
