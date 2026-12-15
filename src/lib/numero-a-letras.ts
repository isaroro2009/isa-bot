/** Convierte un número entero de pesos a letras en español (Colombia): 1250000 → "un millón doscientos cincuenta mil". */
const UNIDADES = ["", "uno", "dos", "tres", "cuatro", "cinco", "seis", "siete", "ocho", "nueve", "diez", "once", "doce", "trece", "catorce", "quince", "dieciséis", "diecisiete", "dieciocho", "diecinueve", "veinte", "veintiuno", "veintidós", "veintitrés", "veinticuatro", "veinticinco", "veintiséis", "veintisiete", "veintiocho", "veintinueve"];
const DECENAS = ["", "", "", "treinta", "cuarenta", "cincuenta", "sesenta", "setenta", "ochenta", "noventa"];
const CENTENAS = ["", "ciento", "doscientos", "trescientos", "cuatrocientos", "quinientos", "seiscientos", "setecientos", "ochocientos", "novecientos"];

function menorQueMil(n: number): string {
  if (n === 0) return "";
  if (n === 100) return "cien";
  const c = Math.floor(n / 100), r = n % 100;
  const partes: string[] = [];
  if (c) partes.push(CENTENAS[c]);
  if (r) {
    if (r < 30) partes.push(UNIDADES[r]);
    else {
      const d = Math.floor(r / 10), u = r % 10;
      partes.push(u ? `${DECENAS[d]} y ${UNIDADES[u]}` : DECENAS[d]);
    }
  }
  return partes.join(" ");
}

/** "uno" pasa a "un" delante de mil, millón o pesos ("veintiuno" → "veintiún"). */
const apocope = (s: string) => s.replace(/veintiuno$/, "veintiún").replace(/uno$/, "un");

function menorQueMillon(n: number): string {
  const miles = Math.floor(n / 1000), resto = n % 1000;
  const partes: string[] = [];
  if (miles === 1) partes.push("mil");
  else if (miles > 1) partes.push(`${apocope(menorQueMil(miles))} mil`);
  if (resto) partes.push(menorQueMil(resto));
  return partes.join(" ");
}

export function numeroALetras(valor: number): string {
  const n = Math.floor(Math.abs(valor));
  if (n === 0) return "cero";
  if (n >= 1e15) return String(n);
  const millones = Math.floor(n / 1e6), resto = n % 1e6;
  const partes: string[] = [];
  if (millones === 1) partes.push("un millón");
  else if (millones > 1) partes.push(`${apocope(menorQueMillon(millones))} millones`);
  if (resto) partes.push(menorQueMillon(resto));
  return partes.join(" ");
}

/** "un millón de pesos", "dos mil quinientos pesos", "veintiún mil pesos". */
export function pesosEnLetras(valor: number): string {
  const n = Math.floor(Math.abs(valor));
  const texto = apocope(numeroALetras(n));
  const de = n >= 1e6 && n % 1e6 === 0 ? " de" : "";
  return `${texto}${de} ${n === 1 ? "peso" : "pesos"}`;
}
