import test from "node:test";
import assert from "node:assert/strict";
import { esBot, eventoValido, ctr, agregar, resumenGlobal, rankingRutas } from "../shared/metricas.mjs";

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

test("calcula resumenGlobal y rankingRutas correctamente", () => {
  const filas = [
    { dia: "2026-12-18", ruta: "/alta", tipo: "alta_vista", total: 50 },
    { dia: "2026-12-18", ruta: "/cerrajeros/madrid/centro/uno", tipo: "visita_ficha", total: 5 },
    { dia: "2026-12-18", ruta: "/cerrajeros/madrid/centro/uno", tipo: "impresion_destacado", total: 10 },
    { dia: "2026-12-18", ruta: "/cerrajeros/madrid/centro/uno", tipo: "clic_web", total: 2 },
    { dia: "2026-12-19", ruta: "/pintores/bilbao/centro/dos", tipo: "visita_ficha", total: 8 },
  ];
  const res = resumenGlobal(filas);
  assert.equal(res.visitas, 13);
  assert.equal(res.impresiones, 10);
  assert.equal(res.clics, 2);
  assert.equal(res.ctr, 20);
  assert.equal(res.totalEventos, 75);
  assert.equal(res.rutasConActividad, 3);

  const rank = rankingRutas(filas);
  assert.equal(rank[0].ruta, "/pintores/bilbao/centro/dos");
  assert.equal(rank[1].ruta, "/cerrajeros/madrid/centro/uno");
  assert.equal(rank[1].ctr, 20);
  assert.equal(rank[2].ruta, "/alta");
});
