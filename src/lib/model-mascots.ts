import type { MascotKey } from "@/lib/brains";
import isabot from "@/assets/models/isabot.png";
import lua from "@/assets/models/lua.png";
import kibo from "@/assets/models/kibo.png";
import zep from "@/assets/models/zep.png";
import rumbo from "@/assets/models/rumbo.png";
import arcilla from "@/assets/models/arcilla.png";
import donOrbita from "@/assets/models/don-orbita.png";
import eco from "@/assets/models/eco.png";

export const MODEL_MASCOTS: Record<MascotKey, string> = {
  isabot,
  lua,
  kibo,
  zep,
  rumbo,
  arcilla,
  "don-orbita": donOrbita,
  eco,
};
