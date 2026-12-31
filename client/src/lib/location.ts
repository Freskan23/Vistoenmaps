export interface Coordinates {
  lat: number;
  lng: number;
}

export interface Locatable {
  coordenadas?: Coordinates | null;
  es_sab?: boolean;
  area_centro?: Coordinates | null;
  area_radio_km?: number | null;
}

const EARTH_RADIUS_KM = 6371;

function toRadians(value: number): number {
  return (value * Math.PI) / 180;
}

/** Distancia geográfica entre dos puntos mediante Haversine. */
export function distanceKm(a: Coordinates, b: Coordinates): number {
  const dLat = toRadians(b.lat - a.lat);
  const dLng = toRadians(b.lng - a.lng);
  const lat1 = toRadians(a.lat);
  const lat2 = toRadians(b.lat);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(h));
}

function validCoords(c?: Coordinates | null): c is Coordinates {
  return Boolean(c && Number.isFinite(c.lat) && Number.isFinite(c.lng) && (c.lat !== 0 || c.lng !== 0));
}

/** Distancia efectiva para ordenar: un negocio a domicilio resta su radio (mínimo 0). */
export function effectiveDistanceKm(point: Coordinates, item: Locatable): number {
  if (item.es_sab) {
    const center = validCoords(item.area_centro)
      ? item.area_centro
      : validCoords(item.coordenadas)
        ? item.coordenadas
        : null;
    if (!center) return Number.POSITIVE_INFINITY;
    const radio = Math.min(40, Math.max(1, Number(item.area_radio_km) || 20));
    return Math.max(0, distanceKm(point, center) - radio);
  }
  return validCoords(item.coordenadas) ? distanceKm(point, item.coordenadas) : Number.POSITIVE_INFINITY;
}

/** Devuelve la ciudad más cercana a la ubicación del visitante. */
export function findNearestCity<T extends Locatable>(
  point: Coordinates,
  cities: T[],
): T | undefined {
  let nearest: T | undefined;
  let nearestDistance = Number.POSITIVE_INFINITY;

  for (const city of cities) {
    const coordinates = city.coordenadas;
    if (!coordinates || (!coordinates.lat && !coordinates.lng)) continue;
    const distance = distanceKm(point, coordinates);
    if (distance < nearestDistance) {
      nearest = city;
      nearestDistance = distance;
    }
  }

  return nearest;
}

/** Ordena de cerca a lejos; conserva al final los elementos sin coordenadas. */
export function sortByDistance<T extends Locatable>(
  items: T[],
  point: Coordinates,
): T[] {
  return [...items].sort((a, b) => {
    const da = effectiveDistanceKm(point, a);
    const db = effectiveDistanceKm(point, b);
    return da - db;
  });
}
