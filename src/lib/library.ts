/**
 * Libros propios publicados en Amazon KDP que se muestran en la tienda de la Biblioteca.
 * amazonUrl: enlace de compra en Amazon. rentUrl: enlace de cobro hosted para alquilarlo (opcional).
 */
export type StoreBook = { id: string; title: string; description: string; cover: string; amazonUrl: string; rentUrl?: string; rentLabel?: string };

export const storeBooks: StoreBook[] = [];
