import { describe, expect, it } from "vitest";
import { lastmodDe } from "./lastmod";

describe("lastmodDe", () => {
  it("usa la fecha de la ficha cuando existe", () => {
    expect(lastmodDe({ fecha_actualizacion: "2026-03-02T10:00:00Z" }, "2026-12-15")).toBe("2026-03-02");
    expect(lastmodDe({ fecha_generado: "2026-09-13" }, "2026-12-15")).toBe("2026-09-13");
  });

  it("cae en la fecha del build si la ficha no trae actualización", () => {
    expect(lastmodDe({ nombre: "Julio" }, "2026-12-15")).toBe("2026-12-15");
    expect(lastmodDe(null, "2026-12-15")).toBe("2026-12-15");
  });
});
