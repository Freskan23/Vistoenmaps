import type { VercelRequest, VercelResponse } from "@vercel/node";
import { avisosDeVencimiento, servicio } from "./comun";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const secreto = process.env.CRON_SECRET;
  const auth = String(req.headers.authorization || "");
  if (!secreto || auth !== `Bearer ${secreto}`) return res.status(401).json({ error: "No autorizado" });
  const db = servicio();
  if (!db) return res.status(503).json({ error: "Falta la clave de servicio" });
  try {
    const resultado = await avisosDeVencimiento(db);
    return res.status(200).json({ ok: true, ...resultado, emails: process.env.DESTACADOS_EMAIL_ACTIVO === "true" });
  } catch {
    return res.status(500).json({ error: "No se pudo revisar los vencimientos" });
  }
}
