import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  PRECIO_NACIONAL_CENTIMOS,
  tarifaFundadorTerminada,
  PRECIOS_SEMANALES,
  PRECIO_REGIONAL_CENTIMOS,
  TEXTO_IVA,
  TITULAR,
  aplicarContratados,
  cuentaCupo,
  etiquetaPrecio,
  motivoHueco,
  parametrosCheckout,
  transicionCaducidad,
  transicionPago,
  type FilaHueco,
} from "./destacadosContrato";
import { firmaStripeValida } from "../../../shared/destacados/firma";

const ahora = Date.parse("2026-06-01T12:00:00Z");

function fila(parcial: Partial<FilaHueco> & Pick<FilaHueco, "tipo" | "categoria" | "estado">): FilaHueco {
  return { comunidad: parcial.tipo === "nacional" ? null : "Andalucía", reservadoHasta: "2026-06-01T12:30:00Z", ...parcial };
}

describe("precios sin IVA", () => {
  it("etiqueta importes sin añadir impuestos ni periodo anual", () => {
    expect(etiquetaPrecio(PRECIO_REGIONAL_CENTIMOS)).toBe("100 € (sin IVA)");
    expect(etiquetaPrecio(PRECIO_NACIONAL_CENTIMOS)).toBe("1.100 € (sin IVA)");
    expect(TEXTO_IVA).toContain("no repercute el IVA español");
    expect(TEXTO_IVA).toContain("inversión del sujeto pasivo");
  });

  it("el checkout cobra euros, pide factura y no activa Stripe Tax ni fija los métodos", () => {
    const params = parametrosCheckout({
      importe: PRECIO_REGIONAL_CENTIMOS,
      expira: 1,
      email: "a@b.com",
      successUrl: "https://vistoenmaps.com/destacados?pago=ok",
      cancelUrl: "https://vistoenmaps.com/destacados?pago=cancelado",
      contratacionId: "c1",
      negocioId: "n1",
      tipo: "regional",
      categoria: "reformas",
      comunidad: "Andalucía",
      nombre: "Destacado regional",
    });
    const texto = JSON.stringify(params);
    expect(params.mode).toBe("payment");
    expect(texto).not.toContain("automatic_tax");
    expect(texto).not.toContain("payment_method_types");
    expect(texto).toContain('"currency":"eur"');
    expect(texto).toContain("100 € (sin IVA)");
    expect(texto).toContain(TITULAR.ein);
    expect(texto).toContain("invoice_creation");
    const linea = (params.line_items as { price_data: { unit_amount: number } }[])[0];
    expect(linea.price_data.unit_amount).toBe(10000);
  });
});

describe("exclusividad y cupo", () => {
  const base: FilaHueco[] = [
    fila({ tipo: "regional", categoria: "reformas", estado: "activo", comunidad: "Andalucía" }),
    fila({ tipo: "nacional", categoria: "cerrajeros", estado: "reservado", comunidad: null }),
    fila({ tipo: "regional", categoria: "pintores", estado: "expirado", comunidad: "Galicia" }),
    fila({ tipo: "regional", categoria: "pintores", estado: "cancelado", comunidad: "Galicia" }),
    fila({ tipo: "regional", categoria: "fontaneros", estado: "reservado", comunidad: "Aragón", reservadoHasta: "2026-06-01T11:00:00Z" }),
  ];

  it("un nacional bloquea regionales y un regional bloquea el nacional", () => {
    expect(motivoHueco(base, "regional", "cerrajeros", "Madrid", ahora, 10)).toMatch(/nacional/);
    expect(motivoHueco(base, "nacional", "reformas", null, ahora, 10)).toMatch(/regional/);
    expect(motivoHueco(base, "regional", "reformas", "Andalucía", ahora, 10)).toMatch(/comunidad/);
    expect(motivoHueco(base, "regional", "reformas", "Galicia", ahora, 10)).toBeNull();
    expect(motivoHueco(base, "nacional", "fontaneros", null, ahora, 10)).toBeNull();
  });

  it("el cupo cuenta lo vendido y la reserva viva, no lo cancelado ni la reserva caducada", () => {
    expect(cuentaCupo(base, "regional", ahora)).toBe(2);
    const lleno = Array.from({ length: 10 }, () => fila({ tipo: "nacional", categoria: "bares", estado: "expirado", comunidad: null }));
    expect(motivoHueco(lleno, "nacional", "tatuajes", null, ahora, 10)).toMatch(/agotado/);
  });
});

describe("webhook", () => {
  it("activa una sola vez cuando el pago está hecho y no cancela un activo", () => {
    expect(transicionPago("reservado", true)).toEqual({ estado: "activo", activar: true });
    expect(transicionPago("activo", true)).toEqual({ estado: "activo", activar: false });
    expect(transicionPago("reservado", false)).toEqual({ estado: "reservado", activar: false });
    expect(transicionPago("cancelado", true).activar).toBe(true);
    expect(transicionCaducidad("reservado")).toBe("cancelado");
    expect(transicionCaducidad("activo")).toBe("activo");
  });

  it("acepta la firma buena y rechaza una vieja o falsa", () => {
    const secreto = "whsec_test";
    const cuerpo = '{"type":"checkout.session.completed"}';
    const t = 1_700_000_000;
    const v1 = createHmac("sha256", secreto).update(`${t}.${cuerpo}`).digest("hex");
    expect(firmaStripeValida(cuerpo, `t=${t},v1=${v1}`, secreto, t + 10)).toBe(true);
    expect(firmaStripeValida(cuerpo, `t=${t},v1=${v1}`, secreto, t + 400)).toBe(false);
    expect(firmaStripeValida(cuerpo, `t=${t},v1=${"0".repeat(v1.length)}`, secreto, t)).toBe(false);
  });
});

describe("fichas de pago", () => {
  it("marca el contratado sin quitar un destacado manual", () => {
    const lista = aplicarContratados(
      [
        { slug: "arm", categoria_slug: "reformas", destacado: false },
        { slug: "manual", categoria_slug: "reformas", destacado: true, destacado_alcance: "comunidad" },
      ],
      [{ slug: "arm", categoria: "reformas", tipo: "nacional", comunidad: null }],
    );
    expect(lista[0].super_destacado).toBe(true);
    expect(lista[0].destacado_alcance).toBe("espana");
    expect(lista[1].super_destacado).toBeUndefined();
    expect(lista[1].destacado).toBe(true);
  });
});

describe("tarifas semanales desde 2027", () => {
  it("la Tarifa Fundador termina el 1 de enero de 2027 a las 00:00 hora de Madrid", () => {
    expect(tarifaFundadorTerminada(Date.parse("2026-12-31T23:59:59+01:00"))).toBe(false);
    expect(tarifaFundadorTerminada(Date.parse("2027-01-01T00:00:00+01:00"))).toBe(true);
  });
  it("publica los cuatro precios semanales", () => {
    expect(PRECIOS_SEMANALES.map((p) => p.precio)).toEqual(["8 €/semana", "15 €/semana", "25 €/semana", "80 €/semana"]);
  });
});
