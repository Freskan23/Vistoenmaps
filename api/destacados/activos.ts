export const config = { runtime: "nodejs" };

export default async function handler(req: any, res: any) {
  res.setHeader("Cache-Control", "public, max-age=60");
  if (req.method !== "GET") return res.status(405).json({ error: "Método no permitido" });
  try {
    const { limpiar, servicio } = await import("./comun");
    const db = servicio();
    if (!db) return res.status(200).json({ activos: [] });
    await limpiar(db);
    const { data } = await db.from("destacados_contrataciones").select("tipo,categoria,comunidad,negocio_id").eq("estado", "activo");
    const ids = [...new Set((data || []).map((fila: { negocio_id: string }) => fila.negocio_id).filter(Boolean))];
    const { data: negocios } = ids.length
      ? await db.from("negocios").select("id,slug").in("id", ids)
      : { data: [] as { id: string; slug: string }[] };
    const slugs = new Map((negocios || []).map((negocio: { id: string; slug: string }) => [negocio.id, negocio.slug]));
    const activos = (data || []).flatMap((fila: { negocio_id: string; categoria: string; tipo: string; comunidad: string | null }) => {
      const slug = slugs.get(fila.negocio_id);
      if (!slug) return [];
      return [{ slug, categoria: fila.categoria, tipo: fila.tipo, comunidad: fila.comunidad }];
    });
    return res.status(200).json({ activos });
  } catch {
    return res.status(200).json({ activos: [] });
  }
}
