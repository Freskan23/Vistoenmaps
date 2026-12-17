/**
 * Un negocio está fuera de España si sus coordenadas caen fuera de la
 * península, Baleares, Canarias, Ceuta y Melilla, o si no hay coordenadas
 * fiables y la dirección o el teléfono indican otro país.
 *
 * Una calle española que se llama México, Portugal o Alemania no cuenta:
 * con coordenadas dentro de España se queda.
 */

export function enEspana(lat, lng) {
  if (typeof lat !== "number" || typeof lng !== "number" || !Number.isFinite(lat) || !Number.isFinite(lng)) {
    return null;
  }
  if (Math.abs(lat) < 0.5 && Math.abs(lng) < 0.5) return false;
  if (lat >= 35.95 && lat <= 43.95 && lng >= -9.55 && lng <= 4.45) return true;
  if (lat >= 27.4 && lat <= 29.55 && lng >= -18.3 && lng <= -13.2) return true;
  if (lat >= 35.8 && lat <= 36.05 && lng >= -5.45 && lng <= -5.15) return true;
  if (lat >= 35.2 && lat <= 35.4 && lng >= -3.05 && lng <= -2.85) return true;
  return false;
}

const PAIS_AL_FINAL =
  /,\s*(méxico|mexico|méjico|mejico|colombia|united states|estados unidos|usa|u\.s\.a\.?|portugal|france|francia|italia|italy|argentina|chile|perú|peru|brasil|brazil|morocco|marruecos|andorra|reino unido|united kingdom|germany|alemania)\s*$/i;
const REGION_EXTRANJERA = /yucatán|yucatan|\byuc\.|valle del cauca|granada hills|santa clarita/i;

export function telefonoExtranjero(tel) {
  if (!tel) return false;
  const texto = String(tel).trim();
  const digitos = texto.replace(/[^\d+]/g, "");
  if (digitos.startsWith("+")) return !digitos.startsWith("+34");
  if (digitos.startsWith("00")) return !digitos.startsWith("0034");
  if (/^\(\d{3}\)/.test(texto)) return true;
  return false;
}

export function negocioFueraDeEspana(negocio) {
  const motivos = [];
  const geo = enEspana(negocio?.coordenadas?.lat, negocio?.coordenadas?.lng);
  if (geo === false) motivos.push("coordenadas");
  const direccion = String(negocio?.direccion || "");
  if (PAIS_AL_FINAL.test(direccion) || REGION_EXTRANJERA.test(direccion)) motivos.push("direccion");
  if (telefonoExtranjero(negocio?.telefono)) motivos.push("telefono");
  const fuera =
    motivos.includes("coordenadas") ||
    (motivos.includes("direccion") && geo !== true) ||
    (motivos.includes("telefono") && geo !== true) ||
    (motivos.includes("direccion") && motivos.includes("telefono"));
  return { fuera, motivos: fuera ? motivos : [] };
}
