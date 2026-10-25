// Filtro de contenido apto para menores en IsaSpace (publicaciones y comentarios).
const BLOCKED = [
  // contenido sexual
  "porno", "porn", "xxx", "sexo", "sexual", "desnud", "nude", "nudes", "onlyfans", "pack", "erotic", "erótic",
  "masturb", "pene", "vagina", "tetas", "culo", "orgasm", "hentai", "puta", "puto", "prostitu", "escort",
  // violencia y autolesión
  "matar", "asesin", "suicid", "cortarme", "degoll", "violar", "violación", "kill yourself", "kys",
  // drogas, alcohol, armas
  "cocaína", "cocaina", "marihuana", "heroína", "heroina", "metanfeta", "perico", "drogas", "pistola", "arma de fuego",
  // insultos fuertes
  "hijueputa", "malparid", "gonorrea", "pendejo", "marica", "fuck", "shit", "bitch", "mierda", "idiota", "estúpid", "estupid",
];

function normalize(text: string) {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[0@]/g, "o").replace(/[1!]/g, "i").replace(/3/g, "e").replace(/4/g, "a").replace(/\$/g, "s")
    .replace(/[^a-zñ\s]/g, " ")
    .replace(/\s+/g, " ");
}

const NORMALIZED = BLOCKED.map((w) => normalize(w).trim());

export function findInappropriate(text: string): string | null {
  const t = ` ${normalize(text)} `;
  for (const w of NORMALIZED) {
    if (w.length <= 4 ? t.includes(` ${w} `) : t.includes(w)) return w;
  }
  return null;
}

export const KID_SAFE_MESSAGE =
  "IsaSpace es un espacio seguro para niñas, niños y familias 💕. Tu texto tiene palabras no permitidas; cámbialo e inténtalo de nuevo.";
