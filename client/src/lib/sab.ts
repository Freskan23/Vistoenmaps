import { distanceKm, type Coordinates } from "./location";
import type { Ciudad, Negocio } from "@/data/types";

export const MAX_RADIO_SAB_KM = 40;
export const MIN_RADIO_SAB_KM = 1;
export const DEFAULT_RADIO_SAB_KM = 20;

export interface SabLike {
  es_sab?: boolean;
  ciudad_slug?: string;
  coordenadas?: Coordinates | null;
  area_centro?: Coordinates | null;
  area_radio_km?: number | null;
  area_municipios?: string[] | null;
  area_codigo_postal?: string | null;
}

export function coordenadasValidas(coords?: Coordinates | null): coords is Coordinates {
  return Boolean(
    coords &&
      Number.isFinite(coords.lat) &&
      Number.isFinite(coords.lng) &&
      (coords.lat !== 0 || coords.lng !== 0),
  );
}

export function esNegocioSab(neg?: SabLike | null): boolean {
  return neg?.es_sab === true;
}

export function normalizarNombreLugar(texto: string): string {
  return (texto || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

export function radioSabKm(neg?: SabLike | null): number {
  const raw = Number(neg?.area_radio_km);
  if (!Number.isFinite(raw) || raw < MIN_RADIO_SAB_KM) return DEFAULT_RADIO_SAB_KM;
  return Math.min(MAX_RADIO_SAB_KM, Math.round(raw));
}

export function centroSab(
  neg?: SabLike | null,
  ciudadesBySlug?: Map<string, Pick<Ciudad, "slug" | "coordenadas">>,
): Coordinates | undefined {
  if (!neg) return undefined;
  if (coordenadasValidas(neg.area_centro)) return neg.area_centro;
  if (neg.ciudad_slug && ciudadesBySlug) {
    const ciu = ciudadesBySlug.get(neg.ciudad_slug);
    if (coordenadasValidas(ciu?.coordenadas)) return ciu.coordenadas;
  }
  if (coordenadasValidas(neg.coordenadas)) return neg.coordenadas;
  return undefined;
}

/**
 * Distancia efectiva en km desde un punto (usuario o cabecera de ciudad/barrio)
 * hasta un negocio:
 * - Negocio con local: distancia directa Haversine.
 * - Negocio a domicilio (SAB): max(0, distancia al centro - radio), así compite
 *   por proximidad en toda su zona de servicio sin necesitar una dirección falsa.
 */
export function distanciaEfectivaKm(
  point: Coordinates,
  neg: SabLike,
  ciudadesBySlug?: Map<string, Pick<Ciudad, "slug" | "coordenadas">>,
): number {
  if (!coordenadasValidas(point)) return Number.POSITIVE_INFINITY;
  if (esNegocioSab(neg)) {
    const centro = centroSab(neg, ciudadesBySlug);
    if (!centro) return Number.POSITIVE_INFINITY;
    return Math.max(0, distanceKm(point, centro) - radioSabKm(neg));
  }
  if (!coordenadasValidas(neg.coordenadas)) return Number.POSITIVE_INFINITY;
  return distanceKm(point, neg.coordenadas);
}

export function cubrePunto(
  neg: SabLike,
  point: Coordinates,
  ciudadesBySlug?: Map<string, Pick<Ciudad, "slug" | "coordenadas">>,
): boolean {
  if (!esNegocioSab(neg) || !coordenadasValidas(point)) return false;
  const centro = centroSab(neg, ciudadesBySlug);
  if (!centro) return false;
  return distanceKm(point, centro) <= radioSabKm(neg);
}

export function cubreCiudad(
  neg: SabLike,
  ciudad: Pick<Ciudad, "slug" | "nombre" | "coordenadas">,
  ciudadesBySlug?: Map<string, Pick<Ciudad, "slug" | "coordenadas">>,
): boolean {
  if (!neg) return false;
  if (neg.ciudad_slug === ciudad.slug) return true;
  if (!esNegocioSab(neg)) return false;

  const nombreNorm = normalizarNombreLugar(ciudad.nombre);
  const slugNorm = normalizarNombreLugar(ciudad.slug);
  if (Array.isArray(neg.area_municipios) && neg.area_municipios.length > 0) {
    for (const muni of neg.area_municipios) {
      const mNorm = normalizarNombreLugar(muni);
      if (mNorm && (mNorm === nombreNorm || mNorm === slugNorm)) {
        return true;
      }
    }
  }

  const centro = centroSab(neg, ciudadesBySlug);
  if (centro && coordenadasValidas(ciudad.coordenadas)) {
    return distanceKm(ciudad.coordenadas, centro) <= radioSabKm(neg);
  }
  return false;
}

export interface MunicipioFueraDeRango {
  nombre: string;
  distanciaKm: number;
}

/**
 * Valida que ningún municipio declarado quede más lejos que maxRadioKm (por defecto 40 km)
 * respecto al punto central.
 */
export function validarMunicipiosSab(
  centro: Coordinates | undefined,
  municipiosNombres: string[],
  ciudadesCatalogo: Array<Pick<Ciudad, "slug" | "nombre" | "coordenadas">>,
  maxRadioKm = MAX_RADIO_SAB_KM,
): { validos: string[]; fueraDeRango: MunicipioFueraDeRango[] } {
  const porNombre = new Map<string, Pick<Ciudad, "slug" | "nombre" | "coordenadas">>();
  for (const c of ciudadesCatalogo) {
    porNombre.set(normalizarNombreLugar(c.nombre), c);
    porNombre.set(normalizarNombreLugar(c.slug), c);
  }

  const validos: string[] = [];
  const fueraDeRango: MunicipioFueraDeRango[] = [];
  const vistos = new Set<string>();

  for (const raw of municipiosNombres) {
    const limpio = raw.trim();
    if (!limpio) continue;
    const norm = normalizarNombreLugar(limpio);
    if (!norm || vistos.has(norm)) continue;
    vistos.add(norm);

    const encontrado = porNombre.get(norm);
    if (centro && coordenadasValidas(centro) && encontrado && coordenadasValidas(encontrado.coordenadas)) {
      const km = distanceKm(centro, encontrado.coordenadas);
      if (km > maxRadioKm + 0.01) {
        fueraDeRango.push({ nombre: limpio, distanciaKm: Math.round(km * 10) / 10 });
        continue;
      }
    }
    validos.push(limpio);
  }

  return { validos, fueraDeRango };
}

/** Devuelve municipios del catálogo dentro del radio indicado desde un centro. */
export function municipiosEnRadio(
  centro: Coordinates | undefined,
  radioKm: number,
  ciudadesCatalogo: Array<Pick<Ciudad, "slug" | "nombre" | "coordenadas">>,
  limite = 24,
): Array<{ slug: string; nombre: string; distanciaKm: number }> {
  if (!coordenadasValidas(centro)) return [];
  const maxKm = Math.min(MAX_RADIO_SAB_KM, Math.max(MIN_RADIO_SAB_KM, radioKm));
  const res: Array<{ slug: string; nombre: string; distanciaKm: number }> = [];
  for (const c of ciudadesCatalogo) {
    if (!coordenadasValidas(c.coordenadas)) continue;
    const km = distanceKm(centro, c.coordenadas);
    if (km <= maxKm) {
      res.push({ slug: c.slug, nombre: c.nombre, distanciaKm: Math.round(km * 10) / 10 });
    }
  }
  return res.sort((a, b) => a.distanciaKm - b.distanciaKm).slice(0, limite);
}

/** Texto público limpio para mostrar el área de servicio en la ficha y tarjetas. */
export function textoAreaServicio(neg: Pick<Negocio, "es_sab" | "area_municipios" | "area_radio_km">, nombreBase: string): string {
  const radio = radioSabKm(neg);
  const munis = Array.isArray(neg.area_municipios)
    ? neg.area_municipios.map((m) => m.trim()).filter(Boolean)
    : [];
  if (munis.length > 0) {
    return `Da servicio en: ${munis.join(", ")} (hasta ${radio} km desde ${nombreBase})`;
  }
  return `Da servicio hasta ${radio} km desde ${nombreBase}`;
}

/** Construye la propiedad Schema.org areaServed para JSON-LD LocalBusiness. */
export function areaServedJsonLd(
  neg: SabLike,
  nombreBase: string,
  ciudadesBySlug?: Map<string, Pick<Ciudad, "slug" | "coordenadas">>,
): Array<Record<string, unknown>> {
  const items: Array<Record<string, unknown>> = [];
  const centro = centroSab(neg, ciudadesBySlug);
  const radio = radioSabKm(neg);
  if (centro) {
    items.push({
      "@type": "GeoCircle",
      geoMidpoint: {
        "@type": "GeoCoordinates",
        latitude: centro.lat,
        longitude: centro.lng,
      },
      geoRadius: String(radio * 1000),
    });
  }
  const munis = Array.isArray(neg.area_municipios)
    ? neg.area_municipios.map((m) => m.trim()).filter(Boolean)
    : [];
  const lista = munis.length > 0 ? munis : [nombreBase].filter(Boolean);
  for (const m of lista) {
    items.push({ "@type": "City", name: m });
  }
  return items;
}
