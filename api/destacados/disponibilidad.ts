export const config = { runtime: "nodejs" };

export default async function handler(req: any, res: any) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "GET") return res.status(405).json({ error: "Método no permitido" });
  try {
    const { consultarDisponibilidad, servicio } = await import("./comun");
    const db = servicio();
    if (!db || !process.env.STRIPE_SECRET_KEY) {
      return res.status(200).json({
        proximamente: true,
        precios: { regional: "100 €/año (sin IVA)", nacional: "1.100 €/año (sin IVA)" },
        libres: { regional: null, nacional: null },
      });
    }
    const categoria = String(req.query.categoria || "");
    const comunidad = String(req.query.comunidad || "");
    const datos = await consultarDisponibilidad(db, categoria || undefined, comunidad || undefined);
    return res.status(200).json(datos);
  } catch (error) {
    const motivo = error instanceof Error ? error.message : "error";
    return res.status(200).json({
      proximamente: true,
      precios: { regional: "100 €/año (sin IVA)", nacional: "1.100 €/año (sin IVA)" },
      motivo: motivo.slice(0, 180),
    });
  }
}
