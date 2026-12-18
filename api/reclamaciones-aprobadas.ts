import { createClient } from "@supabase/supabase-js";

/**
 * GET /api/reclamaciones-aprobadas
 *
 * Lista pública y mínima de fichas con una reclamación APROBADA, para mostrar
 * el sello «Verificado». Solo devuelve la ruta de la ficha (slug, categoría,
 * ciudad y barrio): ningún dato del reclamante (nombre, email, teléfono, user_id).
 *
 * La tabla `reclamaciones` no es legible por visitantes (RLS: solo el propio
 * usuario o un admin), por eso se lee aquí en servidor con la clave de servicio,
 * igual que hace /api/destacados/activos.
 */

const URL = process.env.VITE_SUPABASE_URL || "https://efywsccaxaxntmkeuqec.supabase.co";

export type FichaReclamada = {
  slug: string;
  categoria: string;
  ciudad: string;
  barrio: string;
};

export default async function handler(req: any, res: any) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ reclamadas: [] });
  }
  res.setHeader("Cache-Control", "public, max-age=60, s-maxage=300, stale-while-revalidate=600");
  const clave = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!clave) return res.status(200).json({ reclamadas: [] });
  try {
    const db = createClient(URL, clave, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data, error } = await db
      .from("reclamaciones")
      .select("ficha_slug,ficha_categoria_slug,ficha_ciudad_slug,ficha_barrio_slug")
      .eq("estado", "aprobada")
      .limit(5000);
    if (error || !data) return res.status(200).json({ reclamadas: [] });
    const vistas = new Set<string>();
    const reclamadas: FichaReclamada[] = [];
    for (const fila of data as Record<string, string | null>[]) {
      if (!fila.ficha_slug) continue;
      const ficha: FichaReclamada = {
        slug: fila.ficha_slug,
        categoria: fila.ficha_categoria_slug || "",
        ciudad: fila.ficha_ciudad_slug || "",
        barrio: fila.ficha_barrio_slug || "centro",
      };
      const clave = [ficha.categoria, ficha.ciudad, ficha.barrio, ficha.slug].join("/");
      if (vistas.has(clave)) continue;
      vistas.add(clave);
      reclamadas.push(ficha);
    }
    return res.status(200).json({ reclamadas });
  } catch {
    return res.status(200).json({ reclamadas: [] });
  }
}
