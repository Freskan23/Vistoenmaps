import categoriasData from "./categorias.json";
import ciudadesData from "./ciudades.json";
import barriosData from "./barrios.json";
import {incorporarBarriosEditoriales} from "./fichasEditoriales";
import type { Categoria, Ciudad, Barrio, Negocio } from "./types";
import { distanceKm, type Coordinates } from "@/lib/location";
import { centroSab, cubreCiudad, esNegocioSab, radioSabKm } from "@/lib/sab";
export { superCategorias, getSuperCategoria, getSuperCategoriaForCategoria } from "./superCategorias";

export const categorias: Categoria[] = categoriasData;
export const ciudades: Ciudad[] = ciudadesData;
export const barrios: Barrio[] = incorporarBarriosEditoriales(barriosData);
/**
 * ⚠️ VACIO A PROPOSITO. NO importar aqui negocios.json: son 20 MB y acaban
 * dentro del codigo de TODAS las paginas (ha pasado dos veces; la web tardaba
 * una eternidad y se quedaba en blanco al entrar).
 *
 * Para leer negocios en el navegador:
 *   - useNegociosCategoria(slug) -> solo esa categoria (~120 KB)
 *   - useNegociosPrincipales()   -> las 12 categorias con mas fichas
 *   - resumen.json               -> totales y rankings ya calculados (88 KB)
 */
export const negocios: Negocio[] = [];

// Helper functions
export function getCategoria(slug: string): Categoria | undefined {
  return categorias.find((c) => c.slug === slug);
}

export function getCiudad(slug: string): Ciudad | undefined {
  return ciudades.find((c) => c.slug === slug);
}

export function getBarrio(slug: string, ciudadSlug: string): Barrio | undefined {
  return barrios.find((b) => b.slug === slug && b.ciudad_slug === ciudadSlug);
}

export function getBarriosByCiudad(ciudadSlug: string): Barrio[] {
  return barrios.filter((b) => b.ciudad_slug === ciudadSlug);
}

export function getNegocio(
  categoriaSlug: string,
  ciudadSlug: string,
  barrioSlug: string,
  negocioSlug: string
): Negocio | undefined {
  return negocios.find(
    (n) =>
      n.categoria_slug === categoriaSlug &&
      n.ciudad_slug === ciudadSlug &&
      n.barrio_slug === barrioSlug &&
      n.slug === negocioSlug
  );
}

/**
 * Orden de listado.
 *
 * PRIMERO LA PERTINENCIA: una ficha cuyo tipo de Google NO corresponde a la
 * categoria (una inmobiliaria colada en "parques") nunca puede salir arriba.
 *
 * DESPUES LA CALIDAD con el campo `peso`, que combina la nota CON el numero de
 * opiniones (promedio bayesiano). Ordenar por nota pura ponia un 5,0 con 4
 * resenas por encima de El Retiro con 208.099, que es justo lo que no sirve a
 * quien busca un sitio al que ir.
 */
export function ordenarNegocios(lista: Negocio[]): Negocio[] {
  return [...lista].sort((a, b) => {
    // 1. fichas descartadas por no pertenecer a la categoria, al final
    const ra = a.categoria_rechazada === true ? 1 : 0;
    const rb = b.categoria_rechazada === true ? 1 : 0;
    if (ra !== rb) return ra - rb;
    // 2. cliente de pago
    const sa = a.super_destacado === true ? 1 : 0;
    const sb = b.super_destacado === true ? 1 : 0;
    if (sa !== sb) return sb - sa;
    const da = a.destacado === true ? 1 : 0;
    const db = b.destacado === true ? 1 : 0;
    if (da !== db) return db - da;
    // 3. categoria confirmada por Google antes que categoria sin confirmar
    const ca = a.categoria_ok === true ? 1 : 0;
    const cb = b.categoria_ok === true ? 1 : 0;
    if (ca !== cb) return cb - ca;
    // 4. calidad real (nota + volumen de opiniones)
    const pa = a.peso ?? 0;
    const pb = b.peso ?? 0;
    if (pb !== pa) return pb - pa;
    return (b.num_resenas ?? 0) - (a.num_resenas ?? 0);
  });
}

export function getNegociosByBarrio(
  categoriaSlug: string,
  ciudadSlug: string,
  barrioSlug: string
): Negocio[] {
  return ordenarNegocios(
    negocios.filter(
      (n) =>
        n.categoria_slug === categoriaSlug &&
        n.ciudad_slug === ciudadSlug &&
        n.barrio_slug === barrioSlug
    )
  );
}

export function getNegociosByCiudad(
  categoriaSlug: string,
  ciudadSlug: string
): Negocio[] {
  return ordenarNegocios(
    negocios.filter(
      (n) => n.categoria_slug === categoriaSlug && n.ciudad_slug === ciudadSlug
    )
  );
}

export function countNegociosByBarrio(
  categoriaSlug: string,
  ciudadSlug: string,
  barrioSlug: string
): number {
  return getNegociosByBarrio(categoriaSlug, ciudadSlug, barrioSlug).length;
}

export function getCiudadesConNegocios(categoriaSlug: string): Ciudad[] {
  const ciudadSlugs = new Set(
    negocios
      .filter((n) => n.categoria_slug === categoriaSlug)
      .map((n) => n.ciudad_slug)
  );
  return ciudades.filter((c) => ciudadSlugs.has(c.slug));
}

export function getBarriosConNegocios(
  categoriaSlug: string,
  ciudadSlug: string
): Barrio[] {
  const barrioSlugs = new Set(
    negocios
      .filter(
        (n) => n.categoria_slug === categoriaSlug && n.ciudad_slug === ciudadSlug
      )
      .map((n) => n.barrio_slug)
  );
  return barrios.filter(
    (b) => b.ciudad_slug === ciudadSlug && barrioSlugs.has(b.slug)
  );
}

export interface SearchResult {
  type: "negocio" | "categoria" | "ciudad" | "barrio";
  label: string;
  sublabel: string;
  href: string;
  coordinates?: Coordinates;
  distanceKm?: number;
  areaRadioKm?: number;
}

/** Minúsculas, sin tildes ni signos, para que "MÁLAGA" y "malaga" sean lo mismo. */
export function foldBusqueda(value: unknown): string {
  return String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const PARADAS_BUSQUEDA = new Set([
  "en", "de", "del", "la", "el", "los", "las", "y", "o", "un", "una", "cerca", "para", "con", "por", "al",
]);

function fraseEnConsulta(consulta: string, frase: string): boolean {
  if (frase.length < 3 || PARADAS_BUSQUEDA.has(frase)) return false;
  return consulta === frase || consulta.startsWith(frase + " ") || consulta.endsWith(" " + frase) || consulta.includes(" " + frase + " ");
}

function quitarFrase(consulta: string, frase: string): string {
  if (!frase || !fraseEnConsulta(consulta, frase)) return consulta;
  // Solo la frase entera: "sal" no puede comerse el principio de "salamanca".
  const re = new RegExp(`(^|\\s)${frase.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?=\\s|$)`);
  return consulta.replace(re, " ").replace(/\s+/g, " ").trim();
}

function incluyeBusqueda(texto: unknown, q: string): boolean {
  const folded = foldBusqueda(texto);
  return folded.length > 0 && folded.includes(q);
}

function serviciosDe(neg: Negocio): string[] {
  const valor = neg?.servicios_destacados as unknown;
  if (Array.isArray(valor)) return valor.filter((s): s is string => typeof s === "string");
  if (typeof valor === "string" && valor.trim()) return [valor];
  return [];
}

function textoNegocio(neg: Negocio): string {
  const munis = Array.isArray(neg?.area_municipios) ? neg.area_municipios : [];
  const partes = [neg?.nombre, neg?.descripcion, ...serviciosDe(neg), ...munis];
  return foldBusqueda(partes.filter((p): p is string => typeof p === "string").join(" "));
}

function textoContiene(texto: string, q: string): boolean {
  if (!q || !texto) return false;
  if (texto.includes(q)) return true;
  const tokens = q.split(" ").filter((t) => t.length >= 2 && !PARADAS_BUSQUEDA.has(t));
  return tokens.length > 0 && tokens.every((t) => texto.includes(t));
}

function coordenadasDe(value: unknown): Coordinates | undefined {
  const c = value as Partial<Coordinates> | null | undefined;
  if (!c || !Number.isFinite(c.lat) || !Number.isFinite(c.lng)) return undefined;
  return { lat: c.lat as number, lng: c.lng as number };
}

function resultadoNegocio(neg: Negocio): SearchResult {
  const cat = getCategoria(neg.categoria_slug);
  const ciu = getCiudad(neg.ciudad_slug);
  const bar = neg.barrio_slug ? getBarrio(neg.barrio_slug, neg.ciudad_slug) : undefined;
  if (esNegocioSab(neg)) {
    const centro = centroSab(neg) || coordenadasDe(ciu?.coordenadas);
    const radio = radioSabKm(neg);
    return {
      type: "negocio",
      label: typeof neg.nombre === "string" && neg.nombre.trim() ? neg.nombre : "Negocio",
      sublabel: `${cat?.nombre || ""} · Servicio a domicilio (${ciu?.nombre || ""}, hasta ${radio} km)`,
      href: `/${neg.categoria_slug || ""}/${neg.ciudad_slug || ""}/${neg.barrio_slug || "centro"}/${neg.slug || ""}`,
      coordinates: centro,
      areaRadioKm: radio,
    };
  }
  return {
    type: "negocio",
    label: typeof neg.nombre === "string" && neg.nombre.trim() ? neg.nombre : "Negocio",
    sublabel: `${cat?.nombre || ""} · ${bar?.nombre || ""}, ${ciu?.nombre || ""}`,
    href: `/${neg.categoria_slug || ""}/${neg.ciudad_slug || ""}/${neg.barrio_slug || "centro"}/${neg.slug || ""}`,
    coordinates: coordenadasDe(neg.coordenadas),
  };
}

function mejorCiudad(q: string): Ciudad | undefined {
  let best: Ciudad | undefined;
  let score = 0;
  for (const ciu of ciudades) {
    for (const frase of [foldBusqueda(ciu.nombre), foldBusqueda(ciu.slug)]) {
      if (!fraseEnConsulta(q, frase) && q !== frase) continue;
      const s = (q === frase ? 1000 : 500) + frase.length;
      if (s > score) {
        score = s;
        best = ciu;
      }
    }
  }
  return score >= 500 ? best : undefined;
}

function restoLibre(q: string, ciudad?: Ciudad): string {
  if (!ciudad) return q;
  const libre = quitarFrase(quitarFrase(q, foldBusqueda(ciudad.nombre)), foldBusqueda(ciudad.slug));
  return libre.split(" ").filter((t) => t && !PARADAS_BUSQUEDA.has(t)).join(" ");
}

function mejorCategoria(q: string, ciudad?: Ciudad): Categoria | undefined {
  const libre = restoLibre(q, ciudad);
  if (libre.length < 2) return undefined;
  let best: Categoria | undefined;
  let score = 0;
  for (const cat of categorias) {
    const nombre = foldBusqueda(cat.nombre);
    const slug = foldBusqueda(cat.slug);
    let s = 0;
    if (libre === nombre || libre === slug) s = 1000 + nombre.length;
    else if (fraseEnConsulta(libre, nombre) || fraseEnConsulta(libre, slug) || fraseEnConsulta(q, nombre) || fraseEnConsulta(q, slug)) s = 700 + nombre.length;
    else if (nombre.includes(libre) || slug.includes(libre)) s = 400 + libre.length;
    if (s > score) {
      score = s;
      best = cat;
    }
  }
  return score >= 300 ? best : undefined;
}

/**
 * Ruta directa al enviar el formulario. Una categoría y una ciudad van a su
 * listado; el nombre exacto de una categoría, a su página. El resto se queda
 * en el buscador (`/?q=`).
 */
export function rutaDeBusqueda(query: string): string | null {
  const q = foldBusqueda(query);
  if (q.length < 2) return null;
  const ciudad = mejorCiudad(q);
  const categoria = mejorCategoria(q, ciudad);
  if (categoria && ciudad) return `/${categoria.slug}/${ciudad.slug}`;
  if (categoria && !ciudad && (q === foldBusqueda(categoria.nombre) || q === foldBusqueda(categoria.slug))) {
    return `/${categoria.slug}`;
  }
  return null;
}

export function searchDirectory(
  query: string,
  limit = 10,
  allNegocios?: Negocio[],
  userLocation?: Coordinates | null,
): SearchResult[] {
  const q = foldBusqueda(query);
  if (q.length < 2) return [];

  // Si no llega lista, no se buscan negocios: `negocios` esta vacio a proposito.
  const negociosList = Array.isArray(allNegocios) ? allNegocios : [];
  const ciudad = mejorCiudad(q);
  const categoria = mejorCategoria(q, ciudad);
  const libre = restoLibre(q, ciudad);
  const results: SearchResult[] = [];
  const visto = new Set<string>();
  const push = (result: SearchResult) => {
    const key = `${result.type}:${result.href}`;
    if (visto.has(key)) return;
    visto.add(key);
    results.push(result);
  };

  if (categoria && ciudad) {
    push({
      type: "categoria",
      label: `${categoria.nombre} en ${ciudad.nombre}`,
      sublabel: "Ver negocios en esta ciudad",
      href: `/${categoria.slug}/${ciudad.slug}`,
    });
    const enPar = negociosList.filter(
      (n) => n && n.categoria_slug === categoria.slug && (n.ciudad_slug === ciudad.slug || cubreCiudad(n, ciudad)),
    );
    for (const neg of ordenarNegocios(enPar).slice(0, 8)) push(resultadoNegocio(neg));
  } else if (ciudad && libre.length >= 2) {
    for (const neg of negociosList) {
      if (!neg || (neg.ciudad_slug !== ciudad.slug && !cubreCiudad(neg, ciudad))) continue;
      if (!textoContiene(textoNegocio(neg), libre)) continue;
      push(resultadoNegocio(neg));
    }
    push({
      type: "ciudad",
      label: ciudad.nombre,
      sublabel: ciudad.comunidad_autonoma || "Ciudad",
      href: `/${categorias[0]?.slug}/${ciudad.slug}`,
      coordinates: coordenadasDe(ciudad.coordenadas),
    });
  } else if (ciudad) {
    const grupos = new Map<string, number>();
    for (const neg of negociosList) {
      if (!neg || (neg.ciudad_slug !== ciudad.slug && !cubreCiudad(neg, ciudad)) || !neg.categoria_slug) continue;
      grupos.set(neg.categoria_slug, (grupos.get(neg.categoria_slug) || 0) + 1);
    }
    const orden = [...grupos.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "es"));
    for (const [slug, n] of orden) {
      const cat = getCategoria(slug);
      if (!cat) continue;
      push({
        type: "categoria",
        label: `${cat.nombre} en ${ciudad.nombre}`,
        sublabel: n === 1 ? "1 negocio" : `${n} negocios`,
        href: `/${cat.slug}/${ciudad.slug}`,
      });
    }
    if (orden.length === 0) {
      push({
        type: "ciudad",
        label: ciudad.nombre,
        sublabel: ciudad.comunidad_autonoma || "Ciudad",
        href: `/${categorias[0]?.slug}/${ciudad.slug}`,
        coordinates: coordenadasDe(ciudad.coordenadas),
      });
    }
  }

  if (!ciudad) {
    for (const cat of categorias) {
      if (incluyeBusqueda(cat.nombre, q) || incluyeBusqueda(cat.slug, q)) {
        push({ type: "categoria", label: cat.nombre, sublabel: "Categoría", href: `/${cat.slug}` });
      }
    }

    const ciudadesMatch = ciudades
      .filter((ciu) => incluyeBusqueda(ciu.nombre, q) || incluyeBusqueda(ciu.slug, q))
      .sort((a, b) => {
        const ra = Math.max(foldBusqueda(a.nombre) === q ? 2 : 0, foldBusqueda(a.slug) === q ? 2 : 0, foldBusqueda(a.nombre).startsWith(q) ? 1 : 0);
        const rb = Math.max(foldBusqueda(b.nombre) === q ? 2 : 0, foldBusqueda(b.slug) === q ? 2 : 0, foldBusqueda(b.nombre).startsWith(q) ? 1 : 0);
        return rb - ra;
      });
    for (const ciu of ciudadesMatch) {
      push({
        type: "ciudad",
        label: ciu.nombre,
        sublabel: ciu.comunidad_autonoma || "Ciudad",
        href: `/${categorias[0]?.slug}/${ciu.slug}`,
        coordinates: coordenadasDe(ciu.coordenadas),
      });
    }

    for (const bar of barrios) {
      if (!incluyeBusqueda(bar.nombre, q) && !incluyeBusqueda(bar.slug, q)) continue;
      const ciu = getCiudad(bar.ciudad_slug);
      push({
        type: "barrio",
        label: bar.nombre || bar.slug,
        sublabel: ciu?.nombre || bar.ciudad_slug,
        href: `/${categorias[0]?.slug}/${bar.ciudad_slug}/${bar.slug}`,
        coordinates: coordenadasDe(bar.coordenadas),
      });
    }

    for (const neg of negociosList) {
      if (!neg || !textoContiene(textoNegocio(neg), q)) continue;
      push(resultadoNegocio(neg));
    }
  } else {
    // Otras localidades que contienen el texto (Madrid también encuentra
    // Humanes de Madrid) sin tapar el resultado principal.
    for (const ciu of ciudades) {
      if (ciu.slug === ciudad.slug) continue;
      if (!incluyeBusqueda(ciu.nombre, q) && !incluyeBusqueda(ciu.slug, q)) continue;
      push({
        type: "ciudad",
        label: ciu.nombre,
        sublabel: ciu.comunidad_autonoma || "Ciudad",
        href: `/${categorias[0]?.slug}/${ciu.slug}`,
        coordinates: coordenadasDe(ciu.coordenadas),
      });
    }
  }

  const ubicacionUtil = userLocation && Number.isFinite(userLocation.lat) && Number.isFinite(userLocation.lng);
  if (!ubicacionUtil || ciudad) return results.slice(0, limit);

  // Mantener primero las categorías exactas; dentro del resto, lo más cercano
  // sale antes. Así buscar "fontanero" conserva la categoría y debajo enseña
  // negocios cercanos, no resultados de la otra punta de España.
  const categories = results.filter((result) => result.type === "categoria");
  const locatable = results
    .filter((result) => result.type !== "categoria" && result.coordinates)
    .map((result) => ({
      ...result,
      distanceKm: Math.max(0, distanceKm(userLocation, result.coordinates!) - (result.areaRadioKm || 0)),
    }))
    .sort((a, b) => a.distanceKm - b.distanceKm);
  const withoutCoordinates = results.filter(
    (result) => result.type !== "categoria" && !result.coordinates,
  );

  return [...categories, ...locatable, ...withoutCoordinates].slice(0, limit);
}
