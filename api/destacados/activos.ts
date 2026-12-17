import type { VercelRequest, VercelResponse } from "@vercel/node";
import { limpiar, servicio } from "./comun";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader("Cache-Control", "public, max-age=60");
  if (req.method !== "GET") return res.status(405).json({ error: "Método no permitido" });
  const db = servicio();
  if (!db) return res.status(200).json({ activos: [] });
  try {
    await limpiar(db);
    const { data } = await db.from("destacados_contrataciones").select("tipo,categoria,comunidad,negocio_id").eq("estado", "activo");
    const ids = [...new Set((data || []).map((fila) => fila.negocio_id).filter(Boolean))];
    const { data: negocios } = ids.length
      ? await db.from("negocios").select("id,slug").in("id", ids)
      : { data: [] as { id: string; slug: string }[] };
    const slugs = new Map((negocios || []).map((negocio) => [negocio.id, negocio.slug]));
    const activos = (data || []).flatMap((fila) => {
      const slug = slugs.get(fila.negocio_id);
      if (!slug) return [];
      return [{ slug, categoria: fila.categoria, tipo: fila.tipo, comunidad: fila.comunidad }];
    });
    return res.status(200).json({ activos });
  } catch {
    return res.status(200).json({ activos: [] });
  }
}
