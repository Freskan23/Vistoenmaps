import ciudadesData from "../data/ciudades.json";

/**
 * ciudad_slug que están en el directorio y no traen comunidad_autonoma
 * (ni provincia) en ciudades.json. Mismos nombres que el resto del fichero.
 */
const COMUNIDAD_POR_SLUG: Record<string, string> = {
  "altsasu-alsasua": "Navarra",
  "antas-de-ulla": "Galicia",
  arahal: "Andalucía",
  "arganda-del-rey": "Comunidad de Madrid",
  "bollullos-de-la-mitacion": "Andalucía",
  "cabezon-de-pisuerga": "Castilla y León",
  "caravaca-de-la-cruz": "Región de Murcia",
  castellgali: "Cataluña",
  castellon: "Comunidad Valenciana",
  crevillent: "Comunidad Valenciana",
  eivissa: "Islas Baleares",
  "el-rosario": "Canarias",
  "el-verger": "Comunidad Valenciana",
  "fuente-el-saz-de-jarama": "Comunidad de Madrid",
  "isla-mayor": "Andalucía",
  "l-atzubia": "Comunidad Valenciana",
  "la-llosa-de-ranes": "Comunidad Valenciana",
  "la-palma-de-cervello": "Cataluña",
  "la-puebla-de-alfinden": "Aragón",
  "la-vilavella": "Comunidad Valenciana",
  "labastida-bastida": "País Vasco",
  langreo: "Principado de Asturias",
  "muro-de-alcoy": "Comunidad Valenciana",
  "o-porrino": "Galicia",
  oiz: "País Vasco",
  "oyon-oion": "País Vasco",
  petrer: "Comunidad Valenciana",
  "riba-roja-de-turia": "Comunidad Valenciana",
  "rociana-del-condado": "Andalucía",
  "roda-de-bera": "Cataluña",
  "san-cristobal-de-la-laguna": "Canarias",
  "santa-lucia-de-tirajana": "Canarias",
  "valle-de-trapaga-trapagaran": "País Vasco",
  "vilanova-del-valles": "Cataluña",
  "villabuena-de-alava-eskuernaga": "País Vasco",
  "villaluenga-de-la-sagra": "Castilla-La Mancha",
  vitoria: "País Vasco",
  xalo: "Comunidad Valenciana",
};

function normaliza(valor: string): string {
  return valor
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
}

const porSlug = new Map<string, string>();
const porProvincia = new Map<string, string>();

for (const ciudad of ciudadesData) {
  if (!ciudad.comunidad_autonoma) continue;
  porSlug.set(ciudad.slug, ciudad.comunidad_autonoma);
  if (ciudad.provincia) {
    const clave = normaliza(ciudad.provincia);
    if (!porProvincia.has(clave)) porProvincia.set(clave, ciudad.comunidad_autonoma);
  }
}

for (const [slug, comunidad] of Object.entries(COMUNIDAD_POR_SLUG)) {
  if (!porSlug.has(slug)) porSlug.set(slug, comunidad);
}

const provinciaDe = new Map<string, string>();
for (const ciudad of ciudadesData) {
  if (ciudad.provincia) provinciaDe.set(ciudad.slug, ciudad.provincia);
}

/** Comunidad autónoma de un ciudad_slug. ciudades.json, y si falta, la provincia o la tabla de arriba. */
export function comunidadDeCiudad(ciudadSlug: string | undefined | null): string | undefined {
  if (!ciudadSlug) return undefined;
  const directa = porSlug.get(ciudadSlug);
  if (directa) return directa;
  const provincia = provinciaDe.get(ciudadSlug);
  if (!provincia) return undefined;
  return porProvincia.get(normaliza(provincia));
}

/**
 * Nombre de provincia tal como se muestra en las fichas. En ciudades.json la provincia
 * se guarda como "Guipúzcoa" (de ahí sale la URL /provincias/guipuzcoa); en público
 * mostramos la forma cooficial "Gipuzkoa".
 */
export function provinciaVisible(provincia: string | undefined | null): string {
  if (!provincia) return "";
  return provincia === "Guipúzcoa" ? "Gipuzkoa" : provincia;
}
