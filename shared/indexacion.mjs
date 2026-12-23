/** Umbrales de indexación Tier 1 — usados por prerender, sitemaps y React. */
export const MIN_FICHAS_CATEGORIA_INDEXABLE = 10;
export const MIN_FICHAS_CIUDAD_INDEXABLE = 5;
export const MIN_FICHAS_BARRIO_INDEXABLE = 10;
/** Alias de compatibilidad (umbral mínimo de ciudad). */
export const MIN_FICHAS_INDEXABLES = MIN_FICHAS_CIUDAD_INDEXABLE;

function textoNoVacio(valor) {
  if (typeof valor === "string") return valor.trim().length > 0;
  if (valor && typeof valor === "object") {
    return Object.values(valor).some((v) => typeof v === "string" && v.trim().length > 0);
  }
  return false;
}

/**
 * Cuenta cuántos de los 5 campos reales útiles tiene rellenos la ficha:
 * teléfono, web, horario, url_google_maps y resumen_resenas.texto.
 */
export function contarCamposUtilesFicha(neg) {
  if (!neg) return 0;
  let campos = 0;
  if (textoNoVacio(neg.telefono)) campos++;
  if (textoNoVacio(neg.web)) campos++;
  if (textoNoVacio(neg.horario)) campos++;
  if (textoNoVacio(neg.url_google_maps)) campos++;
  if (textoNoVacio(neg.resumen_resenas?.texto)) campos++;
  return campos;
}

/**
 * Determina si una ficha pertenece a Tier 1 (indexable y presente en sitemap).
 * Fichas fuera de Tier 1 devuelven HTTP 200 con `noindex,follow` y no entran en sitemaps.
 */
export function esFichaTier1(neg) {
  if (!neg || neg.categoria_rechazada === true) return false;
  if (neg.destacado === true || neg.super_destacado === true || neg.verificado === true) return true;
  if (textoNoVacio(neg.resumen_resenas?.texto)) return true;
  if (textoNoVacio(neg.origen) || textoNoVacio(neg.email)) return true;
  return contarCamposUtilesFicha(neg) >= 3;
}

export function esCategoriaIndexable(totalFichasEnCategoria) {
  return Number(totalFichasEnCategoria || 0) >= MIN_FICHAS_CATEGORIA_INDEXABLE;
}

export function esCiudadIndexable(totalFichasEnCiudad) {
  return Number(totalFichasEnCiudad || 0) >= MIN_FICHAS_CIUDAD_INDEXABLE;
}

export function esBarrioIndexable(totalFichasEnBarrio, barrioIgualCiudad) {
  return !barrioIgualCiudad && Number(totalFichasEnBarrio || 0) >= MIN_FICHAS_BARRIO_INDEXABLE;
}

export function robotsDeFicha(neg) {
  return esFichaTier1(neg) ? undefined : "noindex,follow";
}

export function robotsDeCategoria(totalFichasEnCategoria) {
  return esCategoriaIndexable(totalFichasEnCategoria) ? undefined : "noindex,follow";
}

export function robotsDeCiudad(totalFichasEnCiudad) {
  return esCiudadIndexable(totalFichasEnCiudad) ? undefined : "noindex,follow";
}

export function robotsDeBarrio(totalFichasEnBarrio, barrioIgualCiudad) {
  return esBarrioIndexable(totalFichasEnBarrio, barrioIgualCiudad) ? undefined : "noindex,follow";
}
