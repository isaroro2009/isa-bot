import witch from "@/assets/isabot-chat-01.png";
import daisy from "@/assets/isabot-chat-02.png";
import cowboy from "@/assets/isabot-chat-03.png";
import crown from "@/assets/isabot-chat-04.png";
import painter from "@/assets/isabot-chat-05.png";
import graduate from "@/assets/isabot-chat-06.png";
import chef from "@/assets/isabot-chat-07.png";
import gardener from "@/assets/isabot-chat-08.png";
import astronaut from "@/assets/isabot-chat-09.png";
import cozy from "@/assets/isabot-chat-10.png";

const VARIANTS = [
  { src: witch, name: "Hechicera" },
  { src: daisy, name: "Flores" },
  { src: cowboy, name: "Vaquera" },
  { src: crown, name: "Princesa" },
  { src: painter, name: "Artista" },
  { src: graduate, name: "Estudiante" },
  { src: chef, name: "Repostera" },
  { src: gardener, name: "Jardinera" },
  { src: astronaut, name: "Astronauta" },
  { src: cozy, name: "Cacao" },
];

export function variantFor(id: string) {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
  return VARIANTS[h % VARIANTS.length];
}

export function MascotVariant({ id, size = 72, variantIndex }: { id: string; size?: number; variantIndex?: number }) {
  const v = variantIndex === undefined ? variantFor(id) : VARIANTS[((variantIndex % VARIANTS.length) + VARIANTS.length) % VARIANTS.length];
  return (
    <span className="mascot-variant" style={{ width: size, height: size * 4 / 3 }} aria-hidden>
      <img src={v.src} alt="" draggable={false} />
    </span>
  );
}
