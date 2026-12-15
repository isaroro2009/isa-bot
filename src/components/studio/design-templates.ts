import type { DesignDoc, DesignItem, ShapeKind } from "./studio-model";

/* Constructores cortos para escribir plantillas legibles. */
let n = 0;
const id = () => `t${++n}`;

type TOpts = Partial<DesignItem>;
function T(text: string, x: number, y: number, w: number, size: number, o: TOpts = {}): DesignItem {
  const lines = text.split("\n").length;
  return { id: id(), type: "text", text, x, y, w, h: Math.ceil(size * (o.lh ?? 1.2) * lines), size, weight: 700, color: "#1f1b24", align: "left", font: "DM Sans", ...o };
}
function S(shape: ShapeKind, x: number, y: number, w: number, h: number, fill: string, o: TOpts = {}): DesignItem {
  return { id: id(), type: "shape", shape, x, y, w, h, fill, ...o };
}
function E(emoji: string, x: number, y: number, s: number, o: TOpts = {}): DesignItem {
  return { id: id(), type: "emoji", emoji, x, y, w: s, h: s, ...o };
}

export type Template = { key: string; label: string; cat: string; doc: DesignDoc };

export const TEMPLATE_CATS = ["Instagram", "Stories", "Libros", "Eventos", "YouTube", "Planners", "Negocios", "Presentaciones"];

export const SIZES: Array<{ key: string; label: string; w: number; h: number }> = [
  { key: "post", label: "Post de Instagram", w: 1080, h: 1080 },
  { key: "portrait", label: "Post vertical (4:5)", w: 1080, h: 1350 },
  { key: "story", label: "Story / Reel / TikTok", w: 1080, h: 1920 },
  { key: "yt", label: "Miniatura de YouTube", w: 1280, h: 720 },
  { key: "slide", label: "Presentación 16:9", w: 1920, h: 1080 },
  { key: "cover", label: "Portada de libro (KDP)", w: 1600, h: 2560 },
  { key: "a4", label: "Hoja A4 / Planner", w: 1240, h: 1754 },
  { key: "letter", label: "Flyer carta", w: 1275, h: 1650 },
  { key: "invite", label: "Invitación 5×7", w: 1500, h: 2100 },
  { key: "card", label: "Tarjeta de presentación", w: 1050, h: 600 },
  { key: "banner", label: "Banner web", w: 1500, h: 500 },
];

const PLUM = "#6B4E8C", INK = "#1F1B24", PAPER = "#FAF7F2", TERRA = "#C8664A", GOLD = "#E7BF6A";

const DAYS = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];

export const TEMPLATES: Template[] = [
  {
    key: "quote", label: "Frase editorial", cat: "Instagram",
    doc: { w: 1080, h: 1080, bg: PAPER, items: [
      T("“", 90, 70, 200, 260, { font: "Fraunces", color: PLUM, weight: 600, lh: 1 }),
      T("Lo que hoy empiezas con calma, mañana es tu costumbre.", 110, 330, 860, 76, { font: "Fraunces", weight: 400, italic: true, lh: 1.18 }),
      S("rect", 110, 760, 120, 8, TERRA, { radius: 4 }),
      T("ISABELLA RODRÍGUEZ ROQUE", 110, 800, 860, 30, { ls: 0.12, color: "#5d5566" }),
    ] },
  },
  {
    key: "launch", label: "Lanzamiento", cat: "Instagram",
    doc: { w: 1080, h: 1080, bg: "#2a1f3d", bg2: PLUM, bgAngle: 160, items: [
      S("blob", 620, -120, 600, 560, GOLD, { opacity: 0.18 }),
      S("blob", -180, 720, 520, 480, "#ffffff", { opacity: 0.08 }),
      T("NUEVO LIBRO", 90, 130, 900, 54, { font: "Bebas Neue", weight: 400, color: GOLD, ls: 0.14 }),
      T("Título de tu\nlibro aquí", 90, 220, 900, 128, { font: "Playfair Display", weight: 800, color: "#ffffff", lh: 1.05 }),
      T("Una frase corta que invite a leerlo.", 90, 520, 760, 42, { weight: 400, color: "#e8def5" }),
      S("rect", 90, 820, 460, 104, GOLD, { radius: 52 }),
      T("Disponible en Amazon", 90, 852, 460, 38, { align: "center", color: INK }),
      E("✨", 900, 820, 110),
    ] },
  },
  {
    key: "tips", label: "3 consejos", cat: "Instagram",
    doc: { w: 1080, h: 1350, bg: "#F3EEE6", items: [
      T("3 consejos para\nestudiar mejor", 90, 110, 900, 92, { font: "Fraunces", weight: 600, lh: 1.08 }),
      S("ellipse", 90, 470, 120, 120, PLUM), T("1", 90, 497, 120, 64, { align: "center", color: "#fff", font: "Fraunces" }),
      T("Estudia en bloques de 25 minutos y descansa 5.", 250, 485, 740, 44, { weight: 400 }),
      S("ellipse", 90, 690, 120, 120, TERRA), T("2", 90, 717, 120, 64, { align: "center", color: "#fff", font: "Fraunces" }),
      T("Explícale el tema a alguien en voz alta.", 250, 705, 740, 44, { weight: 400 }),
      S("ellipse", 90, 910, 120, 120, INK), T("3", 90, 937, 120, 64, { align: "center", color: "#fff", font: "Fraunces" }),
      T("Repasa al día siguiente, no solo antes del examen.", 250, 925, 740, 44, { weight: 400 }),
      T("@tucuenta", 90, 1210, 900, 34, { color: "#7a7086", weight: 400 }),
    ] },
  },
  {
    key: "birthday", label: "Feliz cumpleaños", cat: "Instagram",
    doc: { w: 1080, h: 1350, bg: "#FFE3EC", bg2: "#FFF4D6", bgAngle: 180, items: [
      E("🎈", 80, 90, 200), E("🎉", 800, 120, 180), E("🎂", 390, 820, 300),
      T("¡Feliz\ncumpleaños!", 90, 360, 900, 140, { font: "Pacifico", weight: 400, color: "#C2447A", align: "center", lh: 1.15 }),
      T("Nombre", 90, 700, 900, 64, { font: "Baloo 2", weight: 800, align: "center", color: INK }),
    ] },
  },
  {
    key: "story-announce", label: "Anuncio en story", cat: "Stories",
    doc: { w: 1080, h: 1920, bg: "#101a33", bg2: "#2a2350", bgAngle: 180, items: [
      E("⭐", 120, 220, 90), E("✨", 860, 300, 110), E("🌙", 780, 1500, 130),
      T("ATENCIÓN", 90, 560, 900, 60, { font: "Bebas Neue", weight: 400, color: GOLD, ls: 0.2, align: "center" }),
      T("Algo nuevo\nllega muy\npronto", 90, 660, 900, 140, { font: "Fraunces", weight: 600, color: "#fff", align: "center", lh: 1.05 }),
      S("rect", 240, 1260, 600, 120, GOLD, { radius: 60 }),
      T("Link en mi perfil", 240, 1297, 600, 44, { align: "center", color: INK }),
    ] },
  },
  {
    key: "story-question", label: "Pregunta en story", cat: "Stories",
    doc: { w: 1080, h: 1920, bg: "#E4F2EF", items: [
      S("bubble", 110, 420, 860, 760, "#ffffff", { stroke: "#2f8a7e", strokeW: 6 }),
      T("¿Qué te gustaría\naprender esta\nsemana?", 170, 540, 740, 84, { font: "Baloo 2", weight: 800, color: "#173a3a", align: "center", lh: 1.12 }),
      T("Respóndeme aquí abajo 👇", 90, 1420, 900, 50, { align: "center", color: "#2f8a7e" }),
    ] },
  },
  {
    key: "book-cover", label: "Portada de libro", cat: "Libros",
    doc: { w: 1600, h: 2560, bg: "#0f1a2e", bg2: "#3a2a5c", bgAngle: 180, items: [
      S("ellipse", 300, 520, 1000, 1000, GOLD, { opacity: 0.16 }),
      S("ellipse", 470, 690, 660, 660, GOLD, { opacity: 0.28 }),
      E("🌙", 640, 860, 320),
      E("⭐", 220, 300, 110), E("✨", 1240, 420, 140), E("⭐", 1180, 1680, 90),
      T("TÍTULO DEL\nLIBRO", 120, 1700, 1360, 190, { font: "Playfair Display", weight: 800, color: "#fff4dc", align: "center", lh: 1.02, ls: 0.02 }),
      S("rect", 700, 2160, 200, 6, GOLD),
      T("NOMBRE DE LA AUTORA", 120, 2220, 1360, 56, { color: GOLD, align: "center", ls: 0.16 }),
    ] },
  },
  {
    key: "book-promo", label: "Promo de libro", cat: "Libros",
    doc: { w: 1080, h: 1350, bg: PAPER, items: [
      S("rect", 0, 0, 1080, 560, "#EFE6F6"),
      S("rect", 360, 120, 360, 520, PLUM, { radius: 12, name: "Sube aquí tu portada" }),
      T("Pon aquí\ntu portada", 360, 320, 360, 40, { align: "center", color: "#fff", weight: 400 }),
      T("Título del libro", 90, 720, 900, 84, { font: "Fraunces", weight: 600, align: "center" }),
      T("Una línea que cuente de qué trata.", 90, 840, 900, 42, { weight: 400, align: "center", color: "#5d5566" }),
      S("rect", 300, 1000, 480, 104, INK, { radius: 52 }),
      T("Cómpralo en Amazon", 300, 1032, 480, 38, { align: "center", color: "#fff" }),
    ] },
  },
  {
    key: "flyer", label: "Flyer de evento", cat: "Eventos",
    doc: { w: 1275, h: 1650, bg: "#ffffff", items: [
      S("rect", 0, 0, 1275, 700, TERRA),
      S("blob", 760, 260, 640, 600, "#F2B39F", { opacity: 0.6 }),
      T("TALLER", 90, 120, 1000, 90, { font: "Bebas Neue", weight: 400, color: "#fff", ls: 0.1 }),
      T("Nombre del\nevento", 90, 230, 1000, 150, { font: "Fraunces", weight: 800, color: "#fff", lh: 1.02 }),
      T("SÁBADO 24 DE ENERO", 90, 790, 1100, 64, { font: "Oswald", color: TERRA }),
      T("10:00 a. m. · Lugar del evento", 90, 880, 1100, 48, { weight: 400 }),
      T("Cuenta en dos líneas qué va a pasar, para quién es y qué se llevan las personas que vengan.", 90, 990, 1000, 40, { weight: 400, color: "#5d5566", lh: 1.4 }),
      S("rect", 90, 1380, 520, 110, INK, { radius: 16 }),
      T("Inscríbete gratis", 90, 1415, 520, 40, { align: "center", color: "#fff" }),
    ] },
  },
  {
    key: "invite", label: "Invitación", cat: "Eventos",
    doc: { w: 1500, h: 2100, bg: "#FFF8F1", items: [
      S("rect", 70, 70, 1360, 1960, "#FFF8F1", { stroke: "#D9B48F", strokeW: 6, radius: 24 }),
      E("🌸", 110, 110, 160), E("🌿", 1230, 110, 160), E("🌿", 110, 1830, 160), E("🌸", 1230, 1830, 160),
      T("Estás invitado", 150, 430, 1200, 150, { font: "Dancing Script", weight: 700, color: "#B5577A", align: "center" }),
      T("a celebrar con nosotros", 150, 650, 1200, 60, { font: "Playfair Display", weight: 400, italic: true, align: "center", color: "#5d4a52" }),
      T("SÁBADO 14 DE FEBRERO\n4:00 P. M.", 150, 960, 1200, 72, { font: "Oswald", weight: 400, align: "center", color: INK, ls: 0.08, lh: 1.4 }),
      T("Dirección del lugar · Ciudad", 150, 1260, 1200, 50, { weight: 400, align: "center", color: "#5d4a52" }),
      T("Confirma tu asistencia", 150, 1560, 1200, 44, { align: "center", color: "#B5577A" }),
    ] },
  },
  {
    key: "yt", label: "Miniatura llamativa", cat: "YouTube",
    doc: { w: 1280, h: 720, bg: "#FFD43B", items: [
      S("ellipse", 760, 60, 560, 560, "#ffffff", { opacity: 0.5 }),
      E("😱", 840, 150, 380),
      T("¡NO LO\nVAS A\nCREER!", 60, 70, 760, 170, { font: "Bebas Neue", weight: 400, color: "#ffffff", outline: "#111111", lh: 0.95 }),
      S("arrow", 600, 520, 260, 130, "#E5383B", { rot: -18 }),
    ] },
  },
  {
    key: "planner-week", label: "Planner semanal", cat: "Planners",
    doc: { w: 1240, h: 1754, bg: "#FBF8F3", items: [
      T("Mi semana", 80, 70, 700, 96, { font: "Fraunces", weight: 600, color: PLUM }),
      T("Semana del ____ al ____", 80, 190, 700, 34, { weight: 400, color: "#7a7086" }),
      E("🌷", 1040, 70, 120),
      ...DAYS.flatMap((d, i) => {
        const col = i < 4 ? 0 : 1, row = i < 4 ? i : i - 4;
        const x = 80 + col * 550, y = 290 + row * 330;
        return [
          S("rect", x, y, 520, 300, "#ffffff", { stroke: "#E3D8EE", strokeW: 3, radius: 18 }),
          T(d, x + 28, y + 24, 460, 38, { color: PLUM }),
        ];
      }),
      S("rect", 630, 1280, 520, 300, "#F1E9F8", { radius: 18 }),
      T("Notas", 658, 1304, 460, 38, { color: PLUM }),
    ] },
  },
  {
    key: "todo", label: "Lista de pendientes", cat: "Planners",
    doc: { w: 1240, h: 1754, bg: "#FFFDF8", items: [
      S("rect", 0, 0, 1240, 300, "#E4F2EF"),
      T("Pendientes", 90, 90, 900, 110, { font: "Fraunces", weight: 600, color: "#173a3a" }),
      E("✅", 1010, 90, 130),
      ...Array.from({ length: 12 }, (_, i) => {
        const y = 380 + i * 108;
        return [
          S("rect", 90, y, 54, 54, "#ffffff", { stroke: "#2f8a7e", strokeW: 4, radius: 10 }),
          S("rect", 180, y + 50, 970, 3, "#D6E7E3"),
        ];
      }).flat(),
    ] },
  },
  {
    key: "card", label: "Tarjeta de presentación", cat: "Negocios",
    doc: { w: 1050, h: 600, bg: INK, items: [
      S("rect", 0, 0, 14, 600, GOLD),
      T("Tu nombre", 90, 150, 860, 78, { font: "Fraunces", weight: 600, color: "#ffffff" }),
      T("ESCRITORA E ILUSTRADORA", 90, 260, 860, 28, { color: GOLD, ls: 0.16 }),
      T("correo@ejemplo.com\nisarorostudio.com", 90, 390, 860, 32, { weight: 400, color: "#d9d2e4", lh: 1.5 }),
    ] },
  },
  {
    key: "banner", label: "Banner web", cat: "Negocios",
    doc: { w: 1500, h: 500, bg: PLUM, bg2: "#2a1f3d", bgAngle: 90, items: [
      S("blob", 1080, -100, 520, 520, GOLD, { opacity: 0.2 }),
      T("Tu marca, en una línea", 90, 150, 1100, 96, { font: "Fraunces", weight: 600, color: "#fff" }),
      T("Lo que haces y para quién, en pocas palabras.", 90, 290, 1100, 40, { weight: 400, color: "#e8def5" }),
    ] },
  },
  {
    key: "class-schedule", label: "Horario de clases", cat: "Planners",
    doc: { w: 1754, h: 1240, bg: "#FBF8F3", items: [
      T("Mi horario de clases", 80, 60, 1200, 84, { font: "Fraunces", weight: 600, color: PLUM }),
      E("🎒", 1560, 50, 110),
      S("rect", 80, 200, 200, 80, PLUM, { radius: 12 }),
      T("Hora", 80, 222, 200, 34, { color: "#ffffff", align: "center" }),
      ...DAYS.slice(0, 5).flatMap((d, i) => [
        S("rect", 300 + i * 278, 200, 262, 80, i % 2 ? "#C8664A" : PLUM, { radius: 12 }),
        T(d, 300 + i * 278, 222, 262, 34, { color: "#ffffff", align: "center" }),
      ]),
      ...Array.from({ length: 7 }, (_, r) => [
        S("rect", 80, 300 + r * 126, 200, 110, "#F1E9F8", { radius: 12 }),
        T(r === 3 ? "Descanso" : "__:__", 80, 336 + r * 126, 200, 32, { weight: 600, color: PLUM, align: "center" }),
        ...Array.from({ length: 5 }, (_, c) => S("rect", 300 + c * 278, 300 + r * 126, 262, 110, r === 3 ? "#FFF3D6" : "#ffffff", { stroke: "#E3D8EE", strokeW: 3, radius: 12 })),
      ]).flat(),
    ] },
  },
  {
    key: "planner-day", label: "Planner diario", cat: "Planners",
    doc: { w: 1240, h: 1754, bg: "#FFFDF8", items: [
      T("Hoy", 80, 70, 600, 110, { font: "Fraunces", weight: 600, color: "#173a3a" }),
      T("Fecha: ______________", 80, 210, 700, 36, { weight: 400, color: "#5c706d" }),
      E("☀️", 1030, 70, 120),
      S("rect", 80, 300, 520, 640, "#E4F2EF", { radius: 20 }),
      T("Lo más importante", 112, 330, 460, 40, { color: "#173a3a" }),
      ...[0, 1, 2].map((i) => S("rect", 112, 420 + i * 150, 456, 110, "#ffffff", { radius: 14 })),
      S("rect", 640, 300, 520, 1340, "#ffffff", { stroke: "#D6E7E3", strokeW: 3, radius: 20 }),
      T("Horario", 672, 330, 460, 40, { color: "#173a3a" }),
      ...Array.from({ length: 13 }, (_, i) => [
        T(`${String(7 + i).padStart(2, "0")}:00`, 672, 420 + i * 92, 120, 28, { weight: 500, color: "#5c706d" }),
        S("rect", 800, 448 + i * 92, 330, 2, "#D6E7E3"),
      ]).flat(),
      S("rect", 80, 980, 520, 300, "#FFF3D6", { radius: 20 }),
      T("Agua y descansos", 112, 1010, 460, 40, { color: "#7a5a12" }),
      ...Array.from({ length: 8 }, (_, i) => S("ellipse", 112 + i * 58, 1100, 44, 44, "#ffffff", { stroke: "#E7BF6A", strokeW: 4 })),
      S("rect", 80, 1320, 520, 320, "#F1E9F8", { radius: 20 }),
      T("Notas", 112, 1350, 460, 40, { color: PLUM }),
    ] },
  },
  {
    key: "habit-tracker", label: "Hábitos del mes", cat: "Planners",
    doc: { w: 1754, h: 1240, bg: "#FBF8F3", items: [
      T("Mis hábitos del mes", 80, 60, 1200, 84, { font: "Fraunces", weight: 600, color: PLUM }),
      T("Mes: ______________", 80, 170, 700, 34, { weight: 400, color: "#7a7086" }),
      E("🌱", 1560, 50, 110),
      ...Array.from({ length: 31 }, (_, d) => T(String(d + 1), 420 + d * 40, 260, 40, 20, { weight: 600, color: "#7a7086", align: "center" })),
      ...Array.from({ length: 8 }, (_, r) => [
        S("rect", 80, 310 + r * 108, 320, 84, r % 2 ? "#F1E9F8" : "#E4F2EF", { radius: 12 }),
        T(`Hábito ${r + 1}`, 104, 334 + r * 108, 280, 32, { weight: 500, color: INK }),
        ...Array.from({ length: 31 }, (_, d) => S("rect", 424 + d * 40, 330 + r * 108, 32, 44, "#ffffff", { stroke: "#E3D8EE", strokeW: 2, radius: 8 })),
      ]).flat(),
    ] },
  },
  {
    key: "month-goals", label: "Metas del mes", cat: "Planners",
    doc: { w: 1080, h: 1350, bg: PLUM, bg2: "#2a1f3d", bgAngle: 160, items: [
      T("Metas del mes", 80, 100, 740, 92, { font: "Fraunces", weight: 600, color: "#ffffff" }),
      E("🎯", 870, 80, 120),
      ...[0, 1, 2, 3].flatMap((i) => [
        S("rect", 80, 300 + i * 240, 920, 200, "#ffffff", { opacity: 0.95, radius: 24 }),
        T(`${i + 1}.`, 120, 330 + i * 240, 80, 56, { font: "Fraunces", weight: 600, color: TERRA }),
        T("Escribe tu meta", 200, 340 + i * 240, 760, 40, { weight: 600, color: INK }),
        T("¿Cómo la voy a lograr?", 200, 400 + i * 240, 760, 28, { weight: 400, color: "#7a7086" }),
      ]),
    ] },
  },
  {
    key: "price-list", label: "Lista de precios", cat: "Negocios",
    doc: { w: 1080, h: 1350, bg: PAPER, items: [
      S("rect", 0, 0, 1080, 300, INK),
      T("Nombre de tu negocio", 80, 80, 920, 76, { font: "Fraunces", weight: 600, color: "#ffffff" }),
      T("LISTA DE PRECIOS", 80, 190, 920, 30, { color: GOLD, ls: 0.18 }),
      ...Array.from({ length: 7 }, (_, i) => [
        T(`Producto o servicio ${i + 1}`, 80, 380 + i * 120, 640, 40, { weight: 600 }),
        T("Descripción corta", 80, 430 + i * 120, 640, 26, { weight: 400, color: "#7a7086" }),
        T("$00.000", 760, 384 + i * 120, 240, 40, { weight: 700, color: TERRA, align: "right" }),
        S("rect", 80, 476 + i * 120, 920, 2, "#E6DFD6"),
      ]).flat(),
      T("WhatsApp: 300 000 0000 · @tunegocio", 80, 1250, 920, 30, { weight: 500, color: "#5b5262", align: "center" }),
    ] },
  },
  {
    key: "content-calendar", label: "Calendario de contenido", cat: "Negocios",
    doc: { w: 1754, h: 1240, bg: "#FFFDF8", items: [
      T("Calendario de contenido", 80, 60, 1200, 84, { font: "Fraunces", weight: 600, color: INK }),
      T("Semana del ____ al ____ · Redes: Instagram · TikTok · WhatsApp", 80, 170, 1400, 32, { weight: 400, color: "#7a7086" }),
      E("📅", 1560, 50, 110),
      ...DAYS.flatMap((d, i) => {
        const x = 80 + (i % 4) * 406, y = 260 + Math.floor(i / 4) * 470;
        return [
          S("rect", x, y, 380, 440, "#ffffff", { stroke: "#E6DFD6", strokeW: 3, radius: 18 }),
          S("rect", x, y, 380, 70, i % 2 ? TERRA : PLUM, { radius: 18 }),
          T(d, x + 24, y + 16, 330, 36, { color: "#ffffff" }),
          T("Tipo:  post · historia · reel", x + 24, y + 100, 330, 24, { weight: 500, color: "#7a7086" }),
          T("Idea:", x + 24, y + 150, 330, 28, { weight: 600 }),
          T("Texto:", x + 24, y + 260, 330, 28, { weight: 600 }),
          T("Hora:", x + 24, y + 380, 330, 28, { weight: 600 }),
        ];
      }),
      S("rect", 1298, 730, 376, 440, "#F1E9F8", { radius: 18 }),
      T("Ideas guardadas", 1322, 756, 330, 36, { color: PLUM }),
    ] },
  },
  {
    key: "promo-post", label: "Oferta del día", cat: "Negocios",
    doc: { w: 1080, h: 1080, bg: TERRA, bg2: "#8f3d27", bgAngle: 140, items: [
      S("blob", 640, -120, 560, 560, GOLD, { opacity: 0.35 }),
      T("OFERTA DE HOY", 90, 120, 900, 40, { color: "#FFE7C2", ls: 0.2 }),
      T("2x1 en tu\nproducto favorito", 90, 200, 900, 110, { font: "Fraunces", weight: 600, color: "#ffffff", lh: 1.05 }),
      S("rect", 90, 560, 420, 120, "#ffffff", { radius: 60 }),
      T("Solo hasta las 6 p. m.", 90, 598, 420, 40, { weight: 700, color: TERRA, align: "center" }),
      T("Escríbenos por WhatsApp · @tunegocio", 90, 900, 900, 40, { weight: 500, color: "#FFE7C2" }),
      E("🛍️", 820, 740, 170),
    ] },
  },
  {
    key: "slide-title", label: "Portada de presentación", cat: "Presentaciones",
    doc: { w: 1920, h: 1080, bg: PAPER, items: [
      S("rect", 1180, 0, 740, 1080, "#EFE6F6"),
      S("arch", 1340, 220, 420, 640, PLUM),
      E("📚", 1450, 560, 200),
      T("PROYECTO · 2027", 140, 260, 960, 36, { color: TERRA, ls: 0.16 }),
      T("Título de tu\npresentación", 140, 340, 960, 130, { font: "Fraunces", weight: 600, lh: 1.04 }),
      T("Tu nombre · Curso o empresa", 140, 720, 960, 44, { weight: 400, color: "#5d5566" }),
    ] },
  },
  {
    key: "slide-points", label: "Diapositiva de puntos", cat: "Presentaciones",
    doc: { w: 1920, h: 1080, bg: "#ffffff", items: [
      T("Ideas principales", 140, 120, 1600, 96, { font: "Fraunces", weight: 600 }),
      S("rect", 140, 260, 160, 8, PLUM, { radius: 4 }),
      ...["Primera idea, explicada en una línea.", "Segunda idea, con un dato concreto.", "Tercera idea, lo que el público debe recordar."].flatMap((t, i) => [
        S("ellipse", 140, 380 + i * 190, 64, 64, i === 0 ? PLUM : i === 1 ? TERRA : INK),
        T(t, 250, 385 + i * 190, 1500, 50, { weight: 400 }),
      ]),
    ] },
  },
];

export function cloneDoc(doc: DesignDoc): DesignDoc {
  const copy = JSON.parse(JSON.stringify(doc)) as DesignDoc;
  copy.items = copy.items.map((it) => ({ ...it, id: Math.random().toString(36).slice(2, 10) }));
  return copy;
}

/* Elementos sueltos del panel */

export const STICKERS: Array<{ cat: string; list: string[] }> = [
  { cat: "Favoritos", list: ["✨", "⭐", "🌟", "💖", "🌸", "🌈", "🔥", "🎉", "📚", "✏️", "💡", "✅"] },
  { cat: "Navidad", list: ["🎄", "🎅", "🤶", "🦌", "⛄", "❄️", "🎁", "🔔", "🕯️", "🍪", "🧦", "⭐"] },
  { cat: "Amor", list: ["❤️", "💕", "💌", "🌹", "💐", "🧸", "💝", "😍", "🥰", "💞", "🍫", "🎀"] },
  { cat: "Escuela", list: ["📚", "📖", "✏️", "🖍️", "📐", "🎒", "🧮", "🔬", "🌍", "🎨", "🏆", "🧠"] },
  { cat: "Naturaleza", list: ["🌿", "🌷", "🌻", "🍀", "🌙", "☀️", "🌊", "🦋", "🐝", "🍄", "🌵", "🌴"] },
  { cat: "Animales", list: ["🐶", "🐱", "🐰", "🐻", "🐼", "🦊", "🐵", "🦁", "🐸", "🐧", "🦄", "🐢"] },
  { cat: "Caritas", list: ["😀", "😂", "😎", "🤩", "😱", "🥳", "🤔", "😴", "🙌", "👏", "👍", "👇"] },
  { cat: "Comida", list: ["🍓", "🍉", "🍕", "🍔", "🍩", "🧁", "🍦", "☕", "🧋", "🥑", "🍿", "🎂"] },
];

export const TEXT_PRESETS: Array<{ label: string; item: Partial<DesignItem> }> = [
  { label: "Añadir un título", item: { text: "Título", size: 110, weight: 800, font: "Fraunces" } },
  { label: "Añadir un subtítulo", item: { text: "Subtítulo", size: 64, weight: 700, font: "DM Sans" } },
  { label: "Añadir texto", item: { text: "Escribe tu texto aquí", size: 40, weight: 400, font: "DM Sans" } },
];

export const TEXT_STYLES: Array<{ label: string; item: Partial<DesignItem> }> = [
  { label: "Elegante", item: { text: "Elegante", font: "Playfair Display", weight: 800, italic: true, size: 96, color: "#1F1B24" } },
  { label: "IMPACTO", item: { text: "IMPACTO", font: "Bebas Neue", weight: 400, size: 140, color: "#ffffff", outline: "#1F1B24", ls: 0.04 } },
  { label: "Manuscrita", item: { text: "Con cariño", font: "Dancing Script", weight: 700, size: 96, color: "#B5577A" } },
  { label: "Divertida", item: { text: "¡Qué divertido!", font: "Baloo 2", weight: 800, size: 90, color: "#6B4E8C", shadow: true } },
  { label: "Retro", item: { text: "Retro", font: "Pacifico", weight: 400, size: 100, color: "#C8664A", outline: "#FFF4D6" } },
  { label: "Gamer", item: { text: "LEVEL UP", font: "Press Start 2P", weight: 400, size: 56, color: "#22c55e", shadow: true } },
  { label: "Minimal", item: { text: "MINIMAL", font: "Montserrat", weight: 400, size: 64, ls: 0.3, color: "#1F1B24" } },
  { label: "Notas", item: { text: "una nota rápida", font: "Caveat", weight: 700, size: 80, color: "#1F1B24" } },
];

export const BG_COLORS = ["#ffffff", "#FAF7F2", "#F3EEE6", "#FFE3EC", "#EFE6F6", "#E4F2EF", "#FFF4D6", "#E8F1FB", "#1F1B24", "#101a33", "#2a1f3d", "#6B4E8C", "#C8664A", "#2f8a7e", "#FFD43B", "#E5383B"];

export const GRADIENTS: Array<[string, string, number]> = [
  ["#FFE3EC", "#FFF4D6", 180], ["#EFE6F6", "#E4F2EF", 135], ["#6B4E8C", "#2a1f3d", 160], ["#101a33", "#2a2350", 180],
  ["#FFD43B", "#FF8A5B", 135], ["#8ED7FF", "#C9A0E8", 135], ["#A8F0D0", "#8ED7FF", 160], ["#1F1B24", "#6B4E8C", 135],
];

export const PALETTE = ["#1F1B24", "#ffffff", "#6B4E8C", "#C8664A", "#E7BF6A", "#2f8a7e", "#B5577A", "#E5383B", "#FFD43B", "#22c55e", "#3b82f6", "#8ED7FF", "#FFE3EC", "#EFE6F6", "#5d5566", "#000000"];
