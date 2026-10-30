import sofia from "@/assets/portfolio/sofia.jpg";
import papa from "@/assets/portfolio/papa-noel.jpg";
import kwai from "@/assets/portfolio/kwai.jpg";
import fairy from "@/assets/portfolio/fairy.jpg";
import oso from "@/assets/portfolio/oso.jpg";
import actividades from "@/assets/portfolio/actividades.jpg";

/**
 * Libros de la autora en Amazon KDP que se muestran en la tienda de la Biblioteca.
 * amazonUrl: enlace de compra en Amazon. rentUrl: enlace de cobro hosted para alquilarlo (opcional).
 * story: mini historia de muestra que se lee dentro de IsaHaven.
 */
export type StoreBook = { id: string; title: string; tagline: string; description: string; cover: string; amazonUrl: string; story?: string[]; rentUrl?: string; rentLabel?: string; wompiPrintUrl?: string; wompiDigitalUrl?: string };

/** Enlaces de pago Wompi por libro. Pega aquí cada enlace (impreso y digital); vacío = "Próximamente". */
export const WOMPI_BOOK_LINKS: Record<string, { print?: string; digital?: string }> = {
  "sofia-selva": {}, "papa-noel": {}, "kawaii-dolls": {}, "fairies": {}, "valentine": {}, "actividades": {},
};

export function bookCheckoutUrl(id: string, format: "print" | "digital"): string | null {
  const url = WOMPI_BOOK_LINKS[id]?.[format]?.trim();
  return url && /^https:\/\/(checkout\.wompi\.co|checkout\.co\.uat\.wompi\.dev)\//.test(url) ? url : null;
}

export const KDP_AUTHOR_URL = "https://www.amazon.com/stores/author/B0CZWX6YRB/allbooks";

export const KINDLE_UNLIMITED_URL = "https://www.amazon.com/kindle-dbs/hz/subscribe/ku";

export const storeBooks: StoreBook[] = [
  { id: "sofia-selva", title: "Las Aventuras de Sofía en la Selva", tagline: "Cuento infantil ilustrado", description: "Acompaña a Sofía en una aventura llena de animales y descubrimientos en la selva.", cover: sofia, amazonUrl: KDP_AUTHOR_URL, rentUrl: KINDLE_UNLIMITED_URL, rentLabel: "Alquilar (Kindle Unlimited)" },
  { id: "papa-noel", title: "La aventura del dron de Papá Noel", tagline: "Cuento navideño futurista (año 2170)", description: "Una Navidad del futuro donde Papá Noel reparte regalos con su dron.", cover: papa, amazonUrl: KDP_AUTHOR_URL, rentUrl: KINDLE_UNLIMITED_URL, rentLabel: "Alquilar (Kindle Unlimited)" },
  { id: "kawaii-dolls", title: "Kawaii Study Dolls", tagline: "Libro de colorear", description: "Muñequitas kawaii para colorear y relajarse.", cover: kwai, amazonUrl: KDP_AUTHOR_URL, rentUrl: KINDLE_UNLIMITED_URL, rentLabel: "Alquilar (Kindle Unlimited)" },
  { id: "fairies", title: "Fairies Fun & Fantasy", tagline: "Libro de colorear", description: "Hadas y mundos de fantasía para colorear.", cover: fairy, amazonUrl: KDP_AUTHOR_URL, rentUrl: KINDLE_UNLIMITED_URL, rentLabel: "Alquilar (Kindle Unlimited)" },
  { id: "valentine", title: "Valentine's Coloring Book", tagline: "Libro de colorear", description: "Dibujos tiernos de San Valentín para colorear.", cover: oso, amazonUrl: KDP_AUTHOR_URL, rentUrl: KINDLE_UNLIMITED_URL, rentLabel: "Alquilar (Kindle Unlimited)" },
  { id: "actividades", title: "Actividades Didácticas", tagline: "Actividades para niños", description: "Actividades para aprender jugando.", cover: actividades, amazonUrl: KDP_AUTHOR_URL, rentUrl: KINDLE_UNLIMITED_URL, rentLabel: "Alquilar (Kindle Unlimited)" },
];
