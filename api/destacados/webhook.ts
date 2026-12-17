import type { VercelRequest, VercelResponse } from "@vercel/node";
import { aplicarEventoStripe, eventoFirmado, servicio } from "./comun";

export const config = { api: { bodyParser: false } };

function cuerpo(req: VercelRequest): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const trozos: Buffer[] = [];
    req.on("data", (parte: Buffer) => trozos.push(Buffer.isBuffer(parte) ? parte : Buffer.from(parte)));
    req.on("end", () => resolve(Buffer.concat(trozos)));
    req.on("error", reject);
  });
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST") return res.status(405).json({ error: "Método no permitido" });
  if (!process.env.STRIPE_WEBHOOK_SECRET || !servicio()) return res.status(503).json({ error: "Webhook no configurado" });
  const raw = await cuerpo(req);
  const firmado = eventoFirmado(raw.toString("utf8"), req.headers["stripe-signature"] as string | undefined);
  if ("error" in firmado) return res.status(400).json({ error: "Firma no válida" });
  const db = servicio();
  if (!db) return res.status(503).json({ error: "Webhook no configurado" });
  try {
    const resultado = await aplicarEventoStripe(db, firmado.evento);
    return res.status(200).json(resultado);
  } catch {
    return res.status(500).json({ error: "Reintentar" });
  }
}
