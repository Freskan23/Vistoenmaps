// Tokens HMAC-SHA256 para el enlace de confirmación en 1 clic (solo servidor)
import crypto from "node:crypto";
import { DIAS_CADUCIDAD_ENLACE } from "./frescura.mjs";

const b64 = (buf) => Buffer.from(buf).toString("base64url");
const firma = (datos, secreto) => crypto.createHmac("sha256", secreto).update("vem-frescura-v1|" + datos).digest("base64url");

export function firmarTokenFrescura(negocioId, secreto, opciones = {}) {
  if (!secreto) throw new Error("Falta secreto");
  const ahora = opciones.ahora ? new Date(opciones.ahora).getTime() : Date.now();
  const dias = opciones.dias ?? DIAS_CADUCIDAD_ENLACE;
  const datos = b64(JSON.stringify({ n: String(negocioId), e: Math.floor(ahora / 1000) + Math.round(dias * 86400) }));
  return datos + "." + firma(datos, secreto);
}

export function verificarTokenFrescura(token, secreto, ahora = new Date()) {
  if (!secreto || typeof token !== "string" || token.length > 600) return { ok: false, error: "formato" };
  const partes = token.split(".");
  if (partes.length !== 2 || !partes[0] || !partes[1]) return { ok: false, error: "formato" };
  const esperada = Buffer.from(firma(partes[0], secreto));
  const recibida = Buffer.from(partes[1]);
  if (esperada.length !== recibida.length || !crypto.timingSafeEqual(esperada, recibida)) return { ok: false, error: "firma" };
  let datos;
  try { datos = JSON.parse(Buffer.from(partes[0], "base64url").toString("utf8")); } catch { return { ok: false, error: "formato" }; }
  if (!datos || typeof datos.n !== "string" || typeof datos.e !== "number") return { ok: false, error: "formato" };
  if (new Date(ahora).getTime() / 1000 > datos.e) return { ok: false, error: "caducado" };
  return { ok: true, negocioId: datos.n, expira: new Date(datos.e * 1000).toISOString() };
}
