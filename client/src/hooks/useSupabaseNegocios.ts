import { useEffect, useState, useMemo } from 'react';
import { supabase } from '@/lib/supabase';
import { negocios as staticNegocios, barrios as staticBarrios, ciudades as staticCiudades } from '@/data';
import { cargarCategoria, cargarCategorias, esCategoriaValida, negociosEnMemoria } from '@/data/negociosPorCategoria';
import resumen from '@/data/resumen.json';
import type { Negocio, Barrio, Ciudad } from '@/data/types';
import { fusionarNegocios } from '@/lib/alta';
import { direccionPublica } from '@/lib/direccionPublica';
import { aplicarContratados, type ContratadoActivo } from '@/lib/destacadosContrato';

/**
 * Publicación de altas aprobadas.
 *
 * El prerender y el sitemap siguen saliendo solo de los JSON. Así no se
 * tocan las URLs que Google ya indexa ni hace falta Supabase en el build.
 * En el navegador, una ficha con estado `aprobado` y tipo `alta` se mezcla
 * con ese JSON (sin duplicar slug ni dirección). Si la ruta aún no tiene
 * HTML estático, Vercel cae a la app (`vercel.json`) y la ficha se pinta igual.
 * Una reclamación no entra en esta mezcla: no es una ficha nueva.
 */

/**
 * Hook que combina negocios estaticos (JSON) + aprobados de Supabase.
 * Las paginas publicas lo usan para mostrar TODOS los negocios visibles.
 * Tambien genera barrios/ciudades dinamicos a partir de negocios de Supabase
 * que no existan en los datos estaticos.
 */

function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function titleCase(text: string): string {
  return text
    .split(' ')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

// ---------- Cache global ----------
interface CachedData {
  negocios: Negocio[];
  dynamicBarrios: Barrio[];
  dynamicCiudades: Ciudad[];
}

let _cached: CachedData | null = null;
let _loadingPromise: Promise<CachedData> | null = null;

const EMPTY: CachedData = {
  negocios: staticNegocios,
  dynamicBarrios: [],
  dynamicCiudades: [],
};

let _filasAprobadas: Promise<Record<string, any>[]> | null = null;

/** Fichas aprobadas y publicables. Una sola petición por carga de página. */
export function filasAprobadas(): Promise<Record<string, any>[]> {
  if (!_filasAprobadas) {
    _filasAprobadas = (async () => {
      try {
        const { data, error } = await supabase
          .from('negocios')
          .select('*')
          .eq('estado', 'aprobado');
        if (error || !data) return [];
        return data.filter((sn) => !sn.tipo || sn.tipo === 'alta');
      } catch {
        return [];
      }
    })();
  }
  return _filasAprobadas;
}

function mapFila(sn: Record<string, any>): Negocio {
  const esSab = sn.es_sab === true;
  const centroValido =
    esSab && sn.area_centro_lat != null && sn.area_centro_lng != null
      ? { lat: Number(sn.area_centro_lat), lng: Number(sn.area_centro_lng) }
      : undefined;
  return {
    nombre: sn.nombre,
    slug: sn.slug || slugify(sn.nombre),
    categoria_slug: sn.categoria_slug || '',
    ciudad_slug: sn.ciudad_slug || '',
    barrio_slug: sn.barrio_slug || 'centro',
    direccion: esSab ? '' : (direccionPublica(sn.direccion) || ''),
    telefono: sn.telefono || '',
    horario: sn.horario || '',
    coordenadas: esSab ? { lat: 0, lng: 0 } : { lat: Number(sn.lat) || 0, lng: Number(sn.lng) || 0 },
    ...(esSab
      ? {
          es_sab: true,
          area_centro: centroValido,
          area_radio_km: sn.area_radio_km != null ? Math.min(40, Math.max(1, Number(sn.area_radio_km))) : 20,
          area_municipios: Array.isArray(sn.area_municipios) ? sn.area_municipios : [],
          area_codigo_postal: sn.area_codigo_postal || undefined,
        }
      : {}),
    valoracion_media: sn.valoracion_media || 0,
    num_resenas: sn.num_resenas || 0,
    servicios_destacados: Array.isArray(sn.servicios_destacados) && sn.servicios_destacados.length > 0 ? sn.servicios_destacados : [],
    url_google_maps: sn.url_google_maps || '',
    descripcion: sn.descripcion || undefined,
    email: sn.email || undefined,
    web: sn.web || undefined,
    fotos: sn.fotos || undefined,
    redes_sociales: sn.redes_sociales || undefined,
    youtube_videos: sn.youtube_videos || undefined,
    resenas_empleados: sn.resenas_empleados || undefined,
    resenas_clientes: sn.resenas_clientes || undefined,
    citaciones: sn.citaciones || undefined,
    menciones_medios: sn.menciones_medios || undefined,
    productos: sn.productos || undefined,
    servicios_detallados: sn.servicios_detallados || undefined,
    valor_anadido: sn.valor_anadido || undefined,
    anos_experiencia: sn.anos_experiencia || undefined,
    certificaciones: sn.certificaciones || undefined,
  };
}

let _contratados: Promise<ContratadoActivo[]> | null = null;
function destacadosDePago(): Promise<ContratadoActivo[]> {
  if (!_contratados) {
    _contratados = fetch("/api/destacados/activos")
      .then((r) => (r.ok ? r.json() : { activos: [] }))
      .then((json) => (Array.isArray(json?.activos) ? json.activos : []))
      .catch(() => [] as ContratadoActivo[]);
  }
  return _contratados;
}

async function fetchAndMerge(): Promise<CachedData> {
  try {
    const data = await filasAprobadas();
    const dbNegocios: Negocio[] = data.map(mapFila);
    const allNegocios = fusionarNegocios(staticNegocios, dbNegocios);

    // ---- Barrios dinamicos ----
    // Crear barrios que existen en Supabase pero no en barrios.json
    const staticBarrioKeys = new Set(
      staticBarrios.map((b) => `${b.slug}__${b.ciudad_slug}`)
    );
    const dynamicBarrioMap = new Map<string, Barrio>();

    for (const sn of data) {
      const barrioSlug = sn.barrio_slug || 'centro';
      const ciudadSlug = sn.ciudad_slug || '';
      if (!barrioSlug || !ciudadSlug) continue;

      const key = `${barrioSlug}__${ciudadSlug}`;
      if (staticBarrioKeys.has(key) || dynamicBarrioMap.has(key)) continue;

      dynamicBarrioMap.set(key, {
        slug: barrioSlug,
        nombre: sn.barrio_nombre || titleCase(barrioSlug.replace(/-/g, ' ')),
        ciudad_slug: ciudadSlug,
        coordenadas: { lat: sn.lat || 0, lng: sn.lng || 0 },
      });
    }

    // ---- Ciudades dinamicas ----
    const staticCiudadSlugs = new Set(staticCiudades.map((c) => c.slug));
    const dynamicCiudadMap = new Map<string, Ciudad>();

    for (const sn of data) {
      const ciudadSlug = sn.ciudad_slug || '';
      if (!ciudadSlug || staticCiudadSlugs.has(ciudadSlug) || dynamicCiudadMap.has(ciudadSlug)) continue;

      dynamicCiudadMap.set(ciudadSlug, {
        slug: ciudadSlug,
        nombre: sn.ciudad_nombre || titleCase(ciudadSlug.replace(/-/g, ' ')),
        provincia: sn.provincia || '',
        comunidad_autonoma: sn.comunidad || '',
        coordenadas: { lat: sn.lat || 0, lng: sn.lng || 0 },
        imagen: '',
      });
    }

    return {
      negocios: allNegocios,
      dynamicBarrios: Array.from(dynamicBarrioMap.values()),
      dynamicCiudades: Array.from(dynamicCiudadMap.values()),
    };
  } catch {
    return EMPTY;
  }
}

function loadAll(): Promise<CachedData> {
  if (_cached) return Promise.resolve(_cached);
  if (!_loadingPromise) {
    _loadingPromise = fetchAndMerge().then((result) => {
      _cached = result;
      _loadingPromise = null;
      return result;
    });
  }
  return _loadingPromise;
}

// ---------- Hooks ----------

/**
 * Hook principal: devuelve todos los negocios (estaticos + Supabase)
 */
/**
 * Negocios de UNA categoria. Es el hook que deben usar las paginas publicas:
 * descarga solo /datos/<categoria>.json (~120 KB de mediana) en vez de los
 * 20 MB de todo el directorio.
 */
export function useNegociosCategoria(categoriaSlug: string | undefined) {
  const [lista, setLista] = useState<Negocio[]>(() =>
    categoriaSlug ? negociosEnMemoria().filter((n) => n.categoria_slug === categoriaSlug) : []
  );
  const [loaded, setLoaded] = useState(lista.length > 0);

  useEffect(() => {
    let vivo = true;
    if (!esCategoriaValida(categoriaSlug)) {
      setLista([]);
      setLoaded(true);
      return;
    }
    cargarCategoria(categoriaSlug).then(async (datos) => {
      if (!vivo) return;
      let base = datos;
      try {
        const filas = await filasAprobadas();
        if (!vivo) return;
        const extra = filas.filter((sn) => sn.categoria_slug === categoriaSlug).map(mapFila);
        base = fusionarNegocios(datos, extra);
      } catch { /* el JSON sigue valiendo */ }
      try {
        base = aplicarContratados(base, await destacadosDePago());
      } catch { /* sin destacados de pago */ }
      if (vivo) {
        setLista(base);
        setLoaded(true);
      }
    });
    return () => {
      vivo = false;
    };
  }, [categoriaSlug]);

  return { negocios: lista, loaded };
}

/**
 * Negocios de las categorias con MAS fichas. Lo usan el buscador y el blog,
 * que necesitan variedad pero no el directorio entero: con las 12 categorias
 * mas cargadas se cubre la mayor parte de las busquedas por ~2 MB en vez de 20.
 */
export function useNegociosPrincipales(cuantasCategorias = 12, activo = true) {
  const slugs = useMemo(
    () => resumen.topCategorias.slice(0, cuantasCategorias).map((c) => c.slug),
    [cuantasCategorias]
  );
  const [lista, setLista] = useState<Negocio[]>(() => negociosEnMemoria());
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (!activo) return;
    let vivo = true;
    cargarCategorias(slugs).then(() => {
      if (!vivo) return;
      const base = negociosEnMemoria();
      setLista(base);
      setLoaded(true);
      filasAprobadas().then((filas) => {
        if (!vivo) return;
        setLista(fusionarNegocios(base, filas.map(mapFila)));
      });
    });
    return () => {
      vivo = false;
    };
  }, [slugs, activo]);

  return { negocios: lista, loaded };
}

export function useAllNegocios() {
  const [data, setData] = useState<CachedData>(_cached || EMPTY);
  const [loaded, setLoaded] = useState(!!_cached);

  useEffect(() => {
    if (_cached) {
      setData(_cached);
      setLoaded(true);
      return;
    }
    loadAll().then((result) => {
      setData(result);
      setLoaded(true);
    });
  }, []);

  return { allNegocios: data.negocios, loaded };
}

/**
 * Hook que devuelve todos los barrios (estaticos + dinamicos de Supabase)
 */
export function useAllBarrios() {
  const [data, setData] = useState<CachedData>(_cached || EMPTY);
  const [loaded, setLoaded] = useState(!!_cached);

  useEffect(() => {
    if (_cached) {
      setData(_cached);
      setLoaded(true);
      return;
    }
    loadAll().then((result) => {
      setData(result);
      setLoaded(true);
    });
  }, []);

  const allBarrios = useMemo(
    () => [...staticBarrios, ...data.dynamicBarrios],
    [data.dynamicBarrios]
  );

  return { allBarrios, loaded };
}

/**
 * Hook que devuelve todas las ciudades (estaticas + dinamicas de Supabase)
 */
export function useAllCiudades() {
  const [data, setData] = useState<CachedData>(_cached || EMPTY);
  const [loaded, setLoaded] = useState(!!_cached);

  useEffect(() => {
    if (_cached) {
      setData(_cached);
      setLoaded(true);
      return;
    }
    loadAll().then((result) => {
      setData(result);
      setLoaded(true);
    });
  }, []);

  const allCiudades = useMemo(
    () => [...staticCiudades, ...data.dynamicCiudades],
    [data.dynamicCiudades]
  );

  return { allCiudades, loaded };
}

/**
 * Buscar un negocio individual en los datos combinados (estaticos + Supabase)
 */
export function useFindNegocio(
  categoriaSlug: string,
  ciudadSlug: string,
  barrioSlug: string,
  negocioSlug: string
) {
  // OJO: tiene que cargar la CATEGORIA de la ficha. Si se usa useAllNegocios()
  // la lista viene vacia (los datos ya no van en el bundle) y la pagina pintaba
  // un 404 aunque el negocio existiera.
  const { negocios, loaded } = useNegociosCategoria(categoriaSlug);

  const negocio = useMemo(
    () =>
      negocios.find(
        (n) =>
          n.categoria_slug === categoriaSlug &&
          n.ciudad_slug === ciudadSlug &&
          n.barrio_slug === barrioSlug &&
          n.slug === negocioSlug
      ) || null,
    [negocios, categoriaSlug, ciudadSlug, barrioSlug, negocioSlug]
  );

  return { negocio, loaded };
}

/**
 * Buscar negocios en datos combinados (para SearchBar)
 */
export function useSearchNegocios(activo = true) {
  // Los datos se piden SOLO cuando el usuario empieza a escribir: si no, la
  // portada descargaba 10 ficheros (~10 MB) sin que nadie hubiera buscado nada.
  const { negocios } = useNegociosPrincipales(12, activo);
  return negocios;
}

// ---------- Helpers (trabajan sobre el array combinado) ----------

export function filterByCiudad(
  all: Negocio[],
  categoriaSlug: string,
  ciudadSlug: string
): Negocio[] {
  return all.filter(
    (n) => n.categoria_slug === categoriaSlug && n.ciudad_slug === ciudadSlug
  );
}

export function filterByBarrio(
  all: Negocio[],
  categoriaSlug: string,
  ciudadSlug: string,
  barrioSlug: string
): Negocio[] {
  return all.filter(
    (n) =>
      n.categoria_slug === categoriaSlug &&
      n.ciudad_slug === ciudadSlug &&
      n.barrio_slug === barrioSlug
  );
}

export function countByBarrio(
  all: Negocio[],
  categoriaSlug: string,
  ciudadSlug: string,
  barrioSlug: string
): number {
  return filterByBarrio(all, categoriaSlug, ciudadSlug, barrioSlug).length;
}
