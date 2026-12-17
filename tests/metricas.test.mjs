import test from "node:test";
import assert from "node:assert/strict";
import { esBot, eventoValido, ctr, agregar } from "../shared/metricas.mjs";

test("rechaza bots y acepta un navegador", () => {
  assert.equal(esBot(""), true);
  assert.equal(esBot("Googlebot/2.1"), true);
  assert.equal(esBot("Mozilla/5.0 (Linux; Android 14) Chrome/120.0"), false);
});

test("valida la ruta y calcula el CTR", () => {
  assert.equal(eventoValido({ tipo: "visita_ficha", ruta: "/cerrajeros/madrid/centro/uno" }).tipo, "visita_ficha");
  assert.equal(eventoValido({ tipo: "visita_ficha", ruta: "https://evil.example" }), null);
  assert.equal(ctr(3, 12), 25);
  assert.equal(ctr(1, 0), null);
});

test("agrupa por día y por mes", () => {
  const filas = [
    { dia: "2026-12-01", tipo: "impresion_anuncio", total: 10 },
    { dia: "2026-12-01", tipo: "clic_anuncio", total: 2 },
    { dia: "2026-12-15", tipo: "impresion_destacado", total: 5 },
  ];
  const dias = agregar(filas, "dia");
  assert.equal(dias[0].ctr, 20);
  assert.equal(agregar(filas, "mes")[0].impresiones, 15);
});
