import type { VercelRequest, VercelResponse } from "@vercel/node";
import { servicio, usuarioDe } from "./comun";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "GET") return res.status(405).json({ error: "Método no permitido" });
  const user = await usuarioDe(req.headers.authorization);
  if (!user?.admin) return res.status(403).json({ error: "No autorizado" });
  const db = servicio();
  if (!db) return res.status(200).json({ proximamente: true, filas: [] });
  let consulta = db
    .from("destacados_contrataciones")
    .select("id,negocio_id,tipo,categoria,comunidad,estado,importe,email,reservado_hasta,inicio,fin,created_at,error,stripe_session_id,negocios(nombre,slug)")
    .order("created_at", { ascending: false })
    .limit(200);
  const estado = String(req.query.estado || "");
  const tipo = String(req.query.tipo || "");
  if (estado) consulta = consulta.eq("estado", estado);
  if (tipo) consulta = consulta.eq("tipo", tipo);
  const { data, error } = await consulta;
  if (error) return res.status(500).json({ error: "No se pudo leer el historial" });
  return res.status(200).json({ filas: data || [] });
}
