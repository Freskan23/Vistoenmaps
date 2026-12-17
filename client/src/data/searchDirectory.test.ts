import { describe, expect, it } from "vitest";
import type { Negocio } from "./types";
import { rutaDeBusqueda, searchDirectory } from "./index";

function ficha(parcial: Partial<Negocio> & Pick<Negocio, "nombre" | "slug" | "categoria_slug" | "ciudad_slug">): Negocio {
  return {
    barrio_slug: "centro",
    direccion: "",
    telefono: "",
    horario: "",
    coordenadas: { lat: 40.4, lng: -3.7 },
    valoracion_media: 4,
    num_resenas: 10,
    url_google_maps: "",
    ...parcial,
  };
}

const rotos: Negocio[] = [
  ficha({
    nombre: "YoteaBRO",
    slug: "yoteabro-madrid",
    categoria_slug: "cerrajeros",
    ciudad_slug: "madrid",
    servicios_destacados: undefined,
  }),
  ficha({
    nombre: "ARM REFORM",
    slug: "arm-reform-barcelona",
    categoria_slug: "reformas",
    ciudad_slug: "barcelona",
    servicios_destacados: undefined,
    coordenadas: { lat: 41.4, lng: 2.17 },
  }),
  ficha({
    nombre: "Fontanería López",
    slug: "fontaneria-lopez-madrid",
    categoria_slug: "fontaneros",
    ciudad_slug: "madrid",
    servicios_destacados: ["Instalación de grifería", "Desatascos"],
    num_resenas: 80,
  }),
  ficha({
    nombre: "Fontaneros del Sur",
    slug: "fontaneros-del-sur-malaga",
    categoria_slug: "fontaneros",
    ciudad_slug: "malaga",
    servicios_destacados: ["Fugas"],
    coordenadas: { lat: 36.7, lng: -4.4 },
  }),
];

describe("searchDirectory", () => {
  it("no revienta si una ficha no trae servicios_destacados", () => {
    expect(() => searchDirectory("fontanero", 10, rotos)).not.toThrow();
    expect(() => searchDirectory("%%%", 10, rotos)).not.toThrow();
    expect(() => searchDirectory("fontanero!!!", 10, rotos)).not.toThrow();
    const porNombre = searchDirectory("yoteabro", 10, rotos);
    expect(porNombre.some((r) => r.label === "YoteaBRO")).toBe(true);
  });

  it("encuentra categoría y ciudad juntas, también con mayúsculas y tildes", () => {
    const combo = searchDirectory("fontaneros madrid", 10, rotos);
    expect(combo[0]).toMatchObject({ href: "/fontaneros/madrid", type: "categoria" });
    expect(combo.some((r) => r.href === "/fontaneros/madrid/centro/fontaneria-lopez-madrid")).toBe(true);
    expect(combo.some((r) => r.href.includes("malaga"))).toBe(false);

    expect(rutaDeBusqueda("FONTANEROS en Madrid")).toBe("/fontaneros/madrid");
    expect(searchDirectory("MÁLAGA", 5)[0]).toMatchObject({ label: "Málaga", type: "ciudad" });
    expect(searchDirectory("malaga", 5).some((r) => r.label === "Málaga" || r.href.endsWith("/malaga"))).toBe(true);
  });

  it("resuelve palabra clave, solo ciudad, sin resultados y la ruta directa", () => {
    const clave = searchDirectory("FONTANERO", 10, rotos);
    expect(clave.some((r) => r.href === "/fontaneros")).toBe(true);
    expect(rutaDeBusqueda("Fontaneros")).toBe("/fontaneros");
    expect(rutaDeBusqueda("fontanero")).toBeNull();

    const ciudad = searchDirectory("madrid", 10, rotos);
    expect(ciudad.some((r) => r.href === "/cerrajeros/madrid")).toBe(true);
    expect(ciudad.some((r) => r.href === "/fontaneros/madrid")).toBe(true);
    expect(ciudad.find((r) => r.href === "/cerrajeros/madrid")?.sublabel).toBe("1 negocio");

    expect(searchDirectory("zzzz-no-existe-99", 10, rotos)).toEqual([]);
    expect(searchDirectory("a", 10, rotos)).toEqual([]);
    expect(searchDirectory("   ", 10, rotos)).toEqual([]);
    expect(searchDirectory("a coruña", 5).some((r) => r.label === "A Coruña" || r.href.includes("a-coruna"))).toBe(true);
  });

  it("con ubicación mantiene la categoría delante y no ordena una ciudad pedida por distancia", () => {
    const cerca = searchDirectory("fontanero", 10, rotos, { lat: 36.72, lng: -4.42 });
    expect(cerca[0]?.type).toBe("categoria");
    const madrid = searchDirectory("madrid", 10, rotos, { lat: 36.72, lng: -4.42 });
    expect(madrid[0]?.href).toBe("/cerrajeros/madrid");
  });
});
