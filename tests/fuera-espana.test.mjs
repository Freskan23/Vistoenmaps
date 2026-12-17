import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { enEspana, negocioFueraDeEspana } from "../shared/fuera-espana.mjs";
import { urlCanonica, destinoDeEntrada } from "../shared/redirects.mjs";

test("coordenadas de España y de fuera", () => {
  assert.equal(enEspana(40.4168, -3.7038), true);
  assert.equal(enEspana(28.4636, -16.2518), true);
  assert.equal(enEspana(35.889, -5.321), true);
  assert.equal(enEspana(20.69, -88.2), false);
  assert.equal(enEspana(34.26, -118.5), false);
  assert.equal(enEspana(0, 0), false);
  assert.equal(enEspana(undefined, undefined), null);
});

test("no marca una calle México en Alicante", () => {
  const r = negocioFueraDeEspana({
    direccion: "C. México, 27, 03008 Alicante, España",
    telefono: "+34 680 65 60 93",
    coordenadas: { lat: 38.34, lng: -0.51 },
  });
  assert.equal(r.fuera, false);
});

test("www y barra final salen en un salto", () => {
  assert.equal(urlCanonica("www.vistoenmaps.com", "/cerrajeros/", ""), "https://vistoenmaps.com/cerrajeros");
  assert.equal(urlCanonica("vistoenmaps.com", "/cerrajeros/", ""), "https://vistoenmaps.com/cerrajeros");
  assert.equal(urlCanonica("www.vistoenmaps.com", "/", ""), "https://vistoenmaps.com/");
  assert.equal(urlCanonica("vistoenmaps.com", "/cerrajeros", ""), null);
});

test("el mapa manda la ficha antigua a su ruta actual", () => {
  const texto = fs.readFileSync("client/public/datos/redir/s/ap.txt", "utf8");
  const linea = texto.split("\n").find((l) => l.startsWith("apeced-alcobendas\t"));
  const dest = destinoDeEntrada(linea.split("\t")[1]);
  assert.equal(dest.path, "/academias-formacion/alcobendas/centro/apeced-alcobendas");
  assert.equal(dest.noindex, false);
});

test("un barrio antiguo está en el mapa y un destino externo no cuela", () => {
  const texto = fs.readFileSync("client/public/datos/redir/b/academias-formacion.txt", "utf8");
  assert.ok(texto.includes("alcobendas/madrid\n"));
  assert.equal(destinoDeEntrada("!/cerrajeros/valladolid").noindex, true);
  assert.equal(destinoDeEntrada("https://evil.example/x"), null);
  assert.equal(destinoDeEntrada("//evil.example"), null);
});
