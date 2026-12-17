import type { VercelRequest, VercelResponse } from "@vercel/node";
import { pagosListos, reservarYCobrar, servicio, usuarioDe } from "./comun";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST") return res.status(405).json({ error: "Método no permitido" });
  if (!pagosListos()) return res.status(200).json({ proximamente: true });
  const db = servicio();
  if (!db) return res.status(200).json({ proximamente: true });
  const user = await usuarioDe(req.headers.authorization);
  if (!user) return res.status(401).json({ error: "Entra con tu cuenta para contratar." });
  const tipo = req.body?.tipo === "nacional" ? "nacional" : req.body?.tipo === "regional" ? "regional" : "";
  if (!tipo) return res.status(400).json({ error: "Elige regional o nacional." });
  try {
    const resultado = await reservarYCobrar(db, {
      negocioId: String(req.body?.negocioId || ""),
      tipo,
      userId: user.id,
      emailUsuario: user.email,
      admin: user.admin,
      host: req.headers.host,
    });
    return res.status(resultado.status).json(resultado.body);
  } catch {
    return res.status(200).json({ proximamente: true });
  }
}
