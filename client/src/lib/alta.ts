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

function textoNoVacio(valor: unknown): valor is string {
  return typeof valor === "string" && valor.trim().length > 0;
}

function horarioNoVacio(valor: unknown): boolean {
  if (textoNoVacio(valor)) return true;
  if (valor && typeof valor === "object" && !Array.isArray(valor)) {
    return Object.values(valor as Record<string, unknown>).some((v) => textoNoVacio(v));
  }
  return false;
}

function coordsValidas(valor: unknown): valor is { lat: number; lng: number } {
  if (!valor || typeof valor !== "object") return false;
  const { lat, lng } = valor as { lat?: unknown; lng?: unknown };
  return (
    typeof lat === "number" &&
    typeof lng === "number" &&
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    (lat !== 0 || lng !== 0)
  );
}

/**
 * Mezcla los cambios editados en Supabase sobre una ficha que ya existe en el
 * JSON estático: nunca duplica, conserva las marcas editoriales (`destacado`,
 * `super_destacado`, etc.) y solo sustituye los campos con datos reales.
 */
function combinarFicha<T extends NegocioPublicable>(estatico: T, aprobado: T): T {
  const base = { ...estatico } as Record<string, any>;
  const nuevo = aprobado as Record<string, any>;

  const camposTexto = [
    "nombre",
    "direccion",
    "telefono",
    "email",
    "web",
    "descripcion",
    "url_google_maps",
  ];
  for (const campo of camposTexto) {
    if (textoNoVacio(nuevo[campo])) base[campo] = nuevo[campo].trim();
  }

  if (horarioNoVacio(nuevo.horario)) {
    base.horario = typeof nuevo.horario === "string" ? nuevo.horario.trim() : nuevo.horario;
  }

  if (coordsValidas(nuevo.coordenadas)) {
    base.coordenadas = nuevo.coordenadas;
  }

  if (typeof nuevo.valoracion_media === "number" && nuevo.valoracion_media > 0) {
    base.valoracion_media = nuevo.valoracion_media;
  }
  if (typeof nuevo.num_resenas === "number" && nuevo.num_resenas > 0) {
    base.num_resenas = nuevo.num_resenas;
  }
  if (typeof nuevo.anos_experiencia === "number" && nuevo.anos_experiencia > 0) {
    base.anos_experiencia = nuevo.anos_experiencia;
  }

  const camposLista = [
    "servicios_destacados",
    "fotos",
    "youtube_videos",
    "resenas_empleados",
    "resenas_clientes",
    "citaciones",
    "menciones_medios",
    "productos",
    "servicios_detallados",
    "valor_anadido",
    "certificaciones",
  ];
  for (const campo of camposLista) {
    if (Array.isArray(nuevo[campo]) && nuevo[campo].length > 0) {
      base[campo] = nuevo[campo];
    }
  }

  if (nuevo.redes_sociales && typeof nuevo.redes_sociales === "object") {
    const limpias: Record<string, string> = {};
    for (const [k, v] of Object.entries(nuevo.redes_sociales as Record<string, unknown>)) {
      if (textoNoVacio(v)) limpias[k] = v.trim();
    }
    if (Object.keys(limpias).length > 0) {
      base.redes_sociales = { ...(base.redes_sociales || {}), ...limpias };
    }
  }

  // Conservar siempre las marcas editoriales del catálogo estático
  if (estatico && (estatico as Record<string, any>).destacado) base.destacado = true;
  if (estatico && (estatico as Record<string, any>).super_destacado) base.super_destacado = true;
  if (estatico && (estatico as Record<string, any>).destacado_alcance) {
    base.destacado_alcance = (estatico as Record<string, any>).destacado_alcance;
  }

  return base as T;
}

/**
 * Une el JSON estático con fichas aprobadas de Supabase.
 * - Si un slug ya existe en el JSON (misma categoría), NO duplica: fusiona los
 *   cambios editados por el propietario en Supabase conservando `destacado` /
 *   `super_destacado` y cualquier metadato estático que Supabase no rellene.
 * - Si otra ficha comparte exactamente la misma dirección normalizada en la
 *   misma categoría con otro slug, evita duplicarla.
 */
export function fusionarNegocios<T extends NegocioPublicable>(
  estaticos: T[],
  aprobados: T[],
): T[] {
  const resultado = [...estaticos];
  const indicePorSlug = new Map<string, number>();
  const dirs = new Set<string>();

  for (let i = 0; i < resultado.length; i++) {
    const n = resultado[i];
    indicePorSlug.set(`${n.slug}__${n.categoria_slug}`, i);
    if (n.direccion) {
      dirs.add(`${normaliza(n.direccion)}__${n.categoria_slug}`);
    }
  }

  for (const n of aprobados) {
    if (!n.slug || !n.categoria_slug) continue;
    const claveSlug = `${n.slug}__${n.categoria_slug}`;
    const idx = indicePorSlug.get(claveSlug);
    if (idx !== undefined) {
      resultado[idx] = combinarFicha(resultado[idx], n);
      continue;
    }
    const claveDir = n.direccion ? `${normaliza(n.direccion)}__${n.categoria_slug}` : "";
    if (claveDir && dirs.has(claveDir)) continue;

    indicePorSlug.set(claveSlug, resultado.length);
    if (claveDir) dirs.add(claveDir);
    resultado.push(n);
  }

  return resultado;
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
