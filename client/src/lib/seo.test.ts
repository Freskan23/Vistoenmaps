import { describe, expect, it } from "vitest";
import { metaDescripcion, tituloPagina, valoracionVisible } from "./seo";

describe("valoracionVisible", () => {
  it("oculta la nota si no hay opiniones o la puntuación no vale", () => {
    expect(valoracionVisible(5, 0)).toBeNull();
    expect(valoracionVisible(0, 3)).toBeNull();
    expect(valoracionVisible(null, 4)).toBeNull();
    expect(valoracionVisible(4.9, 12)).toEqual({ nota: 4.9, opiniones: 12 });
  });
});

describe("tituloPagina", () => {
  it("deja el sufijo cuando cabe y lo quita cuando no", () => {
    const corto = tituloPagina("Contacto");
    expect(corto).toBe("Contacto | Visto en Maps");
    expect(corto.length).toBeLessThanOrEqual(65);
    const medio = tituloPagina("Guía para contratar un cerrajero de confianza en tu barrio");
    expect(medio.endsWith("| Visto en Maps")).toBe(false);
    expect(medio.length).toBeLessThanOrEqual(60);
    const largo = tituloPagina("Herramientas para posicionar tu negocio en Google Maps y en el directorio local de Madrid");
    expect(largo.length).toBeLessThanOrEqual(65);
    expect(largo.startsWith("Herramientas")).toBe(true);
    expect(largo.endsWith("| Visto en Maps")).toBe(false);
  });
});

describe("metaDescripcion", () => {
  it("no pasa de 160 caracteres", () => {
    const texto = metaDescripcion(["palabra ".repeat(40)]);
    expect(texto.length).toBeLessThanOrEqual(160);
  });
});
