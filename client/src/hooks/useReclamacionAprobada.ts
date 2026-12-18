import { useEffect, useState } from "react";

/**
 * Fichas con reclamación aprobada (sello «Verificado»).
 * Pide una sola vez por carga de página la lista pública mínima de
 * /api/reclamaciones-aprobadas (solo rutas de ficha, sin datos del reclamante).
 */

export type FichaReclamada = {
  slug: string;
  categoria: string;
  ciudad: string;
  barrio: string;
};

export type RutaFicha = {
  slug?: string;
  categoria_slug?: string;
  ciudad_slug?: string;
  barrio_slug?: string;
};

let _reclamadas: Promise<FichaReclamada[]> | null = null;

export function fichasReclamadasAprobadas(): Promise<FichaReclamada[]> {
  if (!_reclamadas) {
    _reclamadas = fetch("/api/reclamaciones-aprobadas")
      .then((r) => (r.ok ? r.json() : { reclamadas: [] }))
      .then((json) => (Array.isArray(json?.reclamadas) ? (json.reclamadas as FichaReclamada[]) : []))
      .catch(() => [] as FichaReclamada[]);
  }
  return _reclamadas;
}

/** Coincide la ruta completa de la ficha (categoría, ciudad, barrio y slug). */
export function esFichaReclamada(lista: FichaReclamada[], ficha: RutaFicha): boolean {
  if (!ficha.slug) return false;
  const barrio = ficha.barrio_slug || "centro";
  return lista.some(
    (r) =>
      r.slug === ficha.slug &&
      (!r.categoria || r.categoria === ficha.categoria_slug) &&
      (!r.ciudad || r.ciudad === ficha.ciudad_slug) &&
      (r.barrio || "centro") === barrio,
  );
}

export function useReclamacionAprobada(ficha: RutaFicha): boolean {
  const [reclamada, setReclamada] = useState(false);
  const { slug, categoria_slug, ciudad_slug, barrio_slug } = ficha;
  useEffect(() => {
    let vivo = true;
    if (!slug) {
      setReclamada(false);
      return;
    }
    fichasReclamadasAprobadas().then((lista) => {
      if (vivo) setReclamada(esFichaReclamada(lista, { slug, categoria_slug, ciudad_slug, barrio_slug }));
    });
    return () => {
      vivo = false;
    };
  }, [slug, categoria_slug, ciudad_slug, barrio_slug]);
  return reclamada;
}
