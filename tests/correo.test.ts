import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import {
  asuntoRespuesta,
  dirigidoAVisto,
  hiloPorAsunto,
  htmlDeTexto,
  normAsunto,
  parsearDireccion,
  variantesMessageId,
} from "../shared/correo.mjs";
import { verificarFirmaSvix } from "../shared/correo-firma.mjs";

assert.equal(normAsunto("Re: RV: Fwd: Factura de marzo"), "factura de marzo");
assert.equal(normAsunto("  Fw:   Hola   mundo "), "hola mundo");
assert.equal(asuntoRespuesta("Presupuesto"), "Re: Presupuesto");
assert.equal(asuntoRespuesta("Re: Presupuesto"), "Re: Presupuesto");

const dir = parsearDireccion('Ana Pérez <Ana@Ejemplo.com>');
assert.equal(dir.email, "ana@ejemplo.com");
assert.equal(dir.nombre, "Ana Pérez");
assert.equal(dirigidoAVisto(["ana@ejemplo.com", "Hola@Vistoenmaps.com"]), true);
assert.equal(dirigidoAVisto(["ana@ejemplo.com"]), false);

assert.equal(hiloPorAsunto([{ id: "1", asunto: "Re: Factura" }], "FW: factura"), "1");
assert.equal(hiloPorAsunto([{ id: "1", asunto: "Otra cosa" }], "Factura"), null);
assert.deepEqual(variantesMessageId("<abc@x.com>").sort(), ["<abc@x.com>", "abc@x.com"].sort());

const html = htmlDeTexto("Hola <script>alert(1)</script>");
assert.equal(html.includes("<script>"), false);
assert.equal(html.includes("&lt;script&gt;"), true);

const secretoPlano = "supersecret-key";
const secret = `whsec_${Buffer.from(secretoPlano).toString("base64")}`;
const id = "msg_test";
const timestamp = String(Math.floor(Date.now() / 1000));
const cuerpo = JSON.stringify({ type: "email.received" });
const firma = createHmac("sha256", Buffer.from(secretoPlano)).update(`${id}.${timestamp}.${cuerpo}`).digest("base64");
assert.equal(verificarFirmaSvix(cuerpo, { id, timestamp, signature: `v1,${firma}` }, secret), true);
assert.equal(verificarFirmaSvix(`${cuerpo}x`, { id, timestamp, signature: `v1,${firma}` }, secret), false);
assert.equal(verificarFirmaSvix(cuerpo, { id, timestamp, signature: `v1,${firma}` }, secret, Date.now() + 10 * 60 * 1000), false);
assert.equal(verificarFirmaSvix(cuerpo, { id, timestamp, signature: "v1,no-es-la-firma" }, secret), false);

console.log("correo cases PASS");
