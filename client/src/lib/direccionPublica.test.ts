import { describe, expect, it } from "vitest";
import { direccionPublica } from "./direccionPublica";

describe("direccionPublica", () => {
  it("deja una calle de negocio y quita casa, piso y un pueblo suelto", () => {
    expect(direccionPublica("C. Arévalo, 33, 14900 Lucena")).toBe("C. Arévalo, 33, 14900 Lucena");
    expect(direccionPublica("Passeig Valldaura 166 A, Local B 08042")).toContain("Local B");
    expect(direccionPublica("C/ Alquimia, 2, Planta 1, Of. 7")).toContain("Of.");
    expect(direccionPublica("Calle Mayor 4, 2º piso")).toBeUndefined();
    expect(direccionPublica("Cerceda")).toBeUndefined();
    expect(direccionPublica("")).toBeUndefined();
  });
});
