import { describe, expect, it, vi, afterEach } from "vitest";
import { cargarCategoria, esCategoriaValida } from "./negociosPorCategoria";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("negociosPorCategoria", () => {
  it("reconoce categorías válidas del directorio y rechaza rutas desconocidas", () => {
    expect(esCategoriaValida("cerrajeros")).toBe(true);
    expect(esCategoriaValida("fontaneros")).toBe(true);
    expect(esCategoriaValida("esta-pagina-no-existe-qa-test")).toBe(false);
    expect(esCategoriaValida("registro")).toBe(false);
    expect(esCategoriaValida("")).toBe(false);
    expect(esCategoriaValida(undefined)).toBe(false);
  });

  it("no lanza fetch a /datos/<slug>.json para rutas desconocidas", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    const res = await cargarCategoria("esta-pagina-no-existe-qa-test");
    expect(res).toEqual([]);
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});
