import cover1 from "@/assets/kdp-cover-1.jpg.asset.json";
import cover2 from "@/assets/kdp-cover-2.jpg.asset.json";
import cover3 from "@/assets/kdp-cover-3.jpg.asset.json";

/**
 * Libros de la autora en Amazon KDP que se muestran en la tienda de la Biblioteca.
 * amazonUrl: enlace de compra en Amazon. rentUrl: enlace de cobro hosted para alquilarlo (opcional).
 * story: mini historia de muestra que se lee dentro de IsaHaven.
 */
export type StoreBook = { id: string; title: string; tagline: string; description: string; cover: string; amazonUrl: string; story: string[]; rentUrl?: string; rentLabel?: string };

export const KDP_AUTHOR_URL = "https://www.amazon.com/stores/author/B0CZWX6YRB/allbooks";

export const storeBooks: StoreBook[] = [
  {
    id: "jardin-memorias",
    title: "El Jardín de las Memorias",
    tagline: "Cada flor guarda un recuerdo. Una se está marchitando.",
    description: "Una pequeña robot jardinera descubre que el libro gigante de su invernadero hace florecer los recuerdos de toda la ciudad.",
    cover: cover1.url,
    amazonUrl: KDP_AUTHOR_URL,
    story: [
      "En lo alto de la ciudad flotante, donde los puentes de cristal se pierden entre las nubes, vivía Lumi, una robot con un corazón rosado en la cabeza y las manos siempre manchadas de tierra.",
      "Su trabajo era sencillo: regar el invernadero más antiguo del mundo. Pero aquella mañana encontró algo que no estaba ahí el día anterior: un libro enorme, abierto, del que brotaban lirios blancos como si las páginas fueran tierra fértil.",
      "Al tocar el primer lirio, Lumi escuchó una risa. Era la risa de una niña que, cien años atrás, había jugado bajo esos mismos árboles. Cada flor era un recuerdo de alguien de la ciudad.",
      "Entonces lo vio: en una esquina, un lirio se estaba volviendo gris. «Si se marchita», susurró el libro, «alguien olvidará lo que más ama». Lumi apretó la regadera. Tenía hasta el amanecer para descubrir de quién era aquel recuerdo… y cómo salvarlo.",
    ],
  },
  {
    id: "brujula-estelar",
    title: "La Brújula Estelar",
    tagline: "No señala el norte. Señala lo que tu corazón todavía no sabe.",
    description: "Perdida entre galaxias, una robot recibe una brújula dorada que apunta hacia aquello que más necesita, aunque no sea lo que quiere.",
    cover: cover2.url,
    amazonUrl: KDP_AUTHOR_URL,
    story: [
      "La nave de Nova se apagó a mitad de camino entre dos galaxias. Sin motor, sin mapa y sin nadie a quien llamar, solo le quedaba una cosa en el bolsillo: la brújula dorada que le regaló su abuela antes de partir.",
      "«No sirve para encontrar el norte», le había dicho. «Sirve para encontrar lo que de verdad necesitas». Nova siempre pensó que era un cuento. Hasta que la aguja empezó a girar sola.",
      "No apuntaba a la Tierra, ni a la estación espacial más cercana. Apuntaba al centro de una espiral de estrellas violetas donde, según los libros, no había nada.",
      "Nova respiró hondo, sostuvo la brújula con sus dos manos rosadas y empujó la nave con el último aliento de batería. Si la brújula tenía razón, lo que la esperaba allí cambiaría su vida. Si estaba equivocada… nadie volvería a saber de ella.",
    ],
  },
  {
    id: "constelaciones-imaginacion",
    title: "Constelaciones de Papel",
    tagline: "Lo que ella dobla de noche, aparece en el cielo al amanecer.",
    description: "Una robot soñadora descubre que cada figura de origami que crea se convierte en una nueva constelación… y alguien allá arriba le responde.",
    cover: cover3.url,
    amazonUrl: KDP_AUTHOR_URL,
    story: [
      "A Pip no le gustaba dormir. Prefería quedarse en su escritorio, con la barbilla entre las manos, doblando papeles dorados hasta que se convertían en grullas, estrellas y pequeños planetas.",
      "Una noche dobló una estrella de ocho puntas, la más difícil que había intentado. Al terminarla, la dejó junto a la ventana… y por la mañana ya no estaba. En su lugar, en el cielo, brillaba una constelación nueva con su misma forma.",
      "Probó con una grulla. Al día siguiente, una grulla de luz cruzaba el firmamento. Los astrónomos del mundo entero estaban desconcertados. Pip no podía dejar de sonreír.",
      "Pero la quinta noche ocurrió algo distinto: sobre su escritorio apareció un papel que ella no había doblado. Era un barquito, y en su vela, con letras diminutas, alguien había escrito: «¿Quién eres? Nosotros también doblamos estrellas».",
    ],
  },
];
