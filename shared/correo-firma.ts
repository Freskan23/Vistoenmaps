import { createHmac, timingSafeEqual } from "node:crypto";

const TOLERANCIA_MS = 5 * 60 * 1000;

function claveSvix(secret: string): Buffer | null {
  const limpio = secret.trim();
  if (!limpio) return null;
  const base64 = limpio.startsWith("whsec_") ? limpio.slice("whsec_".length) : limpio;
  const decodificada = Buffer.from(base64, "base64");
  if (decodificada.length < 8) return null;
  const ida = decodificada.toString("base64").replace(/=+$/, "");
  const vuelta = base64.replace(/=+$/, "");
  if (ida !== vuelta) return Buffer.from(limpio);
  return decodificada;
}

export function verificarFirmaSvix(
  cuerpo: string,
  cabeceras: { id?: string; timestamp?: string; signature?: string },
  secret: string,
  ahora = Date.now(),
): boolean {
  const id = cabeceras.id?.trim() || "";
  const timestamp = cabeceras.timestamp?.trim() || "";
  const signature = cabeceras.signature?.trim() || "";
  if (!id || !timestamp || !signature || !secret.trim()) return false;
  if (!/^[0-9]{1,20}$/.test(timestamp)) return false;
  const marca = Number(timestamp) * 1000;
  if (!Number.isFinite(marca) || Math.abs(ahora - marca) > TOLERANCIA_MS) return false;
  const clave = claveSvix(secret);
  if (!clave) return false;
  const esperada = createHmac("sha256", clave).update(`${id}.${timestamp}.${cuerpo}`).digest("base64");
  const esperadaBuf = Buffer.from(esperada);
  return signature.split(" ").some((parte) => {
    const coma = parte.indexOf(",");
    if (coma <= 0) return false;
    const version = parte.slice(0, coma);
    const valor = parte.slice(coma + 1);
    if (version !== "v1" || !valor) return false;
    const recibida = Buffer.from(valor);
    if (recibida.length !== esperadaBuf.length) return false;
    return timingSafeEqual(recibida, esperadaBuf);
  });
}
