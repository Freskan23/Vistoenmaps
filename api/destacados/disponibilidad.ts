import type { VercelRequest, VercelResponse } from "@vercel/node";
import { consultarDisponibilidad, servicio } from "./comun";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "GET") return res.status(405).json({ error: "Método no permitido" });
  const db = servicio();
  if (!db || !process.env.STRIPE_SECRET_KEY) {
    return res.status(200).json({
      proximamente: true,
      precios: { regional: "100 €/año (sin IVA)", nacional: "1.100 €/año (sin IVA)" },
      libres: { regional: null, nacional: null },
    });
  }
  try {
    const categoria = String(req.query.categoria || "");
    const comunidad = String(req.query.comunidad || "");
    const datos = await consultarDisponibilidad(db, categoria || undefined, comunidad || undefined);
    return res.status(200).json(datos);
  } catch {
    return res.status(200).json({ proximamente: true, precios: { regional: "100 €/año (sin IVA)", nacional: "1.100 €/año (sin IVA)" } });
  }
}
