/** Voces de Google Gemini que ofrece IsaVideo. */
export const VIDEO_VOICES = [
  { id: "Sulafat", label: "Cálida", hint: "Cercana y tranquila" },
  { id: "Achird", label: "Amigable", hint: "Natural y alegre" },
  { id: "Charon", label: "Informativa", hint: "Clara, tipo documental" },
  { id: "Puck", label: "Animada", hint: "Con energía, para redes" },
] as const;

export type VideoTone = "profesional" | "cercano" | "inspirador" | "divertido";
