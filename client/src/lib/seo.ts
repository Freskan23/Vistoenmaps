/** Nota visible solo con puntuación entre 1 y 5 y al menos una opinión. */
export function valoracionVisible(
  valor: unknown,
  opiniones: unknown,
): { nota: number; opiniones: number } | null {
  if (typeof valor !== "number" || !Number.isFinite(valor) || valor < 1 || valor > 5) return null;
  if (typeof opiniones !== "number" || !Number.isSafeInteger(opiniones) || opiniones < 1) return null;
  return { nota: valor, opiniones };
}

const SUFIJO = " | Visto en Maps";
const MAX_CON_SUFIJO = 60;
const MAX_TITULO = 65;

/** El sufijo de marca solo se añade si el título queda en 60 caracteres. El nombre, si no cabe, se corta en 65. */
export function tituloPagina(base: string): string {
  const limpio = base.replace(/\s+/g, " ").trim();
  const conSufijo = limpio + SUFIJO;
  if (conSufijo.length <= MAX_CON_SUFIJO) return conSufijo;
  if (limpio.length <= MAX_TITULO) return limpio;
  const corte = limpio.lastIndexOf(" ", MAX_TITULO);
  return (corte >= 40 ? limpio.slice(0, corte) : limpio.slice(0, MAX_TITULO)).trim();
}

/** Meta description de como mucho 160 caracteres, hecha solo con las frases que se le pasan. */
export function metaDescripcion(frases: Array<string | null | undefined | false>): string {
  const texto = frases
    .filter((f): f is string => typeof f === "string" && f.trim().length > 0)
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();
  if (texto.length <= 160) return texto;
  const corte = texto.lastIndexOf(" ", 157);
  return (corte >= 120 ? texto.slice(0, corte) : texto.slice(0, 157)).trim();
}
