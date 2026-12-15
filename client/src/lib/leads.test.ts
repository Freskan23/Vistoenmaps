import { describe, expect, it } from "vitest";
import { admitePresupuestoGestionado, telefonoPresupuestoValido } from "./leads";
describe("piloto presupuestos", () => {
  it("permite servicios del hogar y excluye categorías sensibles", () => {
    expect(admitePresupuestoGestionado("reformas")).toBe(true);
    expect(admitePresupuestoGestionado("dentistas")).toBe(false);
    expect(admitePresupuestoGestionado("psicologos")).toBe(false);
    expect(admitePresupuestoGestionado("desconocido")).toBe(false);
  });
  it("valida formatos de teléfono sin letras", () => {
    expect(telefonoPresupuestoValido("+34 612 345 678")).toBe(true);
    expect(telefonoPresupuestoValido("123")).toBe(false);
    expect(telefonoPresupuestoValido("hola 612345678")).toBe(false);
  });
});