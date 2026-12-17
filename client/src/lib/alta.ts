/**
 * Alta y reclamación de fichas.
 *
 * El enlace de Google Maps se lee en el navegador. No llama a la API de
 * Places: esa API es de pago y haría falta VITE_GOOGLE_MAPS_API_KEY.
 * Con el enlace bastan el nombre, las coordenadas y el place_id cuando
 * vienen escritos en la propia URL.
 */

export interface MapsExtraido {
  nombre?: string;
  lat?: number;
  lng?: number;
  placeId?: string;
}

export interface FichaIndice {
  n: string;
  s: string;
  c: string;
  i: string;
  b: string;
}

export interface NegocioPublicable {
  nombre: string;
  slug: string;
  categoria_slug: string;
  ciudad_slug: string;
  barrio_slug: string;
  direccion?: string | null;
}

export type VerificacionDominio = "coincide" | "no_coincide" | "sin_web";

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function barrioOrCentro(barrio: string | null | undefined): string {
  const limpio = (barrio || "").trim();
  return limpio ? slugify(limpio) || "centro" : "centro";
}

export function slugAlta(nombre: string, ciudad: string): string {
  const base = `${slugify(nombre)}-${slugify(ciudad)}`.replace(/^-+|-+$/g, "");
  const sufijo = Math.random().toString(36).slice(2, 8);
  return `${base || "negocio"}-${sufijo}`;
}

function dominioHost(web: string): string | null {
  const bruto = web.trim();
  if (!bruto) return null;
  try {
    const conProtocolo = /^https?:\/\//i.test(bruto) ? bruto : `https://${bruto}`;
    const host = new URL(conProtocolo).hostname.toLowerCase().replace(/^www\./, "");
    return host || null;
  } catch {
    return null;
  }
}

function dominioEmail(email: string): string | null {
  const parte = email.trim().toLowerCase().split("@")[1];
  if (!parte || !parte.includes(".")) return null;
  return parte.replace(/^www\./, "");
}

/** El email de la cuenta y la web dicen el mismo dominio, o no hay web. */
export function verificacionDominio(email: string, web: string): VerificacionDominio {
  const host = dominioHost(web);
  if (!host) return "sin_web";
  const correo = dominioEmail(email);
  if (!correo) return "no_coincide";
  if (correo === host || correo.endsWith(`.${host}`) || host.endsWith(`.${correo}`)) {
    return "coincide";
  }
  return "no_coincide";
}

function numero(valor: string | undefined): number | undefined {
  if (!valor) return undefined;
  const n = Number(valor);
  if (!Number.isFinite(n) || Math.abs(n) > 180) return undefined;
  return n;
}

/** Extrae lo que el propio enlace de Google Maps ya trae escrito. */
export function parseGoogleMapsUrl(url: string): MapsExtraido {
  const texto = url.trim();
  if (!texto) return {};

  let nombre: string | undefined;
  const place = texto.match(/\/maps\/place\/([^/@?#]+)/i);
  if (place?.[1]) {
    const decodificado = decodeURIComponent(place[1].replace(/\+/g, " "))
      .replace(/\/$/, "")
      .trim();
    if (decodificado && decodificado.toLowerCase() !== "place") nombre = decodificado;
  }

  const placeId =
    texto.match(/[?&]query_place_id=([^&#]+)/i)?.[1] ||
    texto.match(/place_id[:=]([A-Za-z0-9_-]+)/)?.[1] ||
    undefined;

  const pin = texto.match(/!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/);
  const vista = texto.match(/@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/);
  const qll = texto.match(/[?&]ll=(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/);
  const coords = pin || qll || vista;

  return {
    nombre,
    lat: numero(coords?.[1]),
    lng: numero(coords?.[2]),
    placeId: placeId ? decodeURIComponent(placeId) : undefined,
  };
}

function normaliza(valor: string | null | undefined): string {
  return (valor || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]/g, "");
}

/**
 * Une el JSON estático con fichas aprobadas de Supabase.
 * Una reclamación no llega aquí: no es una ficha nueva.
 * Si el slug o la dirección ya están en el JSON, no se duplica.
 */
export function fusionarNegocios<T extends NegocioPublicable>(
  estaticos: T[],
  aprobados: T[],
): T[] {
  const slugs = new Set(estaticos.map((n) => `${n.slug}__${n.categoria_slug}`));
  const dirs = new Set(
    estaticos
      .filter((n) => n.direccion)
      .map((n) => `${normaliza(n.direccion)}__${n.categoria_slug}`),
  );
  const nuevos = aprobados.filter((n) => {
    if (!n.slug || !n.categoria_slug) return false;
    if (slugs.has(`${n.slug}__${n.categoria_slug}`)) return false;
    if (n.direccion && dirs.has(`${normaliza(n.direccion)}__${n.categoria_slug}`)) return false;
    return true;
  });
  return [...estaticos, ...nuevos];
}

export function buscarEnIndice(
  indice: FichaIndice[],
  nombre: string,
  ciudad: string,
  limite = 12,
): FichaIndice[] {
  const palabras = nombre
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .split(/[^a-z0-9]+/)
    .filter((p) => p.length >= 2);
  const qCiudad = normaliza(ciudad);
  if (palabras.join("").length < 3) return [];

  const salida: FichaIndice[] = [];
  for (const ficha of indice) {
    const nombreNorm = normaliza(ficha.n);
    const slugNorm = normaliza(ficha.s);
    if (!palabras.every((p) => nombreNorm.includes(p) || slugNorm.includes(p))) continue;
    if (qCiudad) {
      const ciudadNorm = normaliza(ficha.i);
      if (!ciudadNorm.includes(qCiudad) && !qCiudad.includes(ciudadNorm)) continue;
    }
    salida.push(ficha);
  }
  const consulta = palabras.join("");
  salida.sort((a, b) => {
    const pa = normaliza(a.n).startsWith(consulta) ? 0 : 1;
    const pb = normaliza(b.n).startsWith(consulta) ? 0 : 1;
    if (pa !== pb) return pa - pb;
    return a.n.length - b.n.length;
  });
  return salida.slice(0, limite);
}

/** Ficha que llega preseleccionada desde «¿Es tu negocio?» (?reclamar=&categoria=). */
export function fichaReclamable(
  indice: FichaIndice[],
  slug: string | null | undefined,
  categoria: string | null | undefined,
): FichaIndice | null {
  const limpio = (slug || "").trim();
  if (!limpio) return null;
  const cat = (categoria || "").trim();
  return indice.find((ficha) => ficha.s === limpio && (!cat || ficha.c === cat)) || null;
}
