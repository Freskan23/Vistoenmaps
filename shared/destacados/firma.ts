import { createHmac, timingSafeEqual } from "node:crypto";

/** Firma de Stripe: t=timestamp,v1=hmac. Rechaza firmas de más de cinco minutos. */
export function firmaStripeValida(payload: string, header: string | undefined, secret: string, ahoraSeg: number): boolean {
  if (!header || !secret) return false;
  let marca = "";
  const firmas: string[] = [];
  for (const parte of header.split(",")) {
    const corte = parte.indexOf("=");
    if (corte < 0) continue;
    const clave = parte.slice(0, corte);
    const valor = parte.slice(corte + 1);
    if (clave === "t") marca = valor;
    if (clave === "v1") firmas.push(valor);
  }
  const tiempo = Number(marca);
  if (!marca || !firmas.length || !Number.isFinite(tiempo) || Math.abs(ahoraSeg - tiempo) > 300) return false;
  const esperado = createHmac("sha256", secret).update(`${marca}.${payload}`).digest("hex");
  const bufEsperado = Buffer.from(esperado);
  return firmas.some((firma) => {
    if (firma.length !== esperado.length) return false;
    return timingSafeEqual(Buffer.from(firma), bufEsperado);
  });
}
