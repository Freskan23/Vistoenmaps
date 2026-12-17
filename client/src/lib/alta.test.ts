import { describe, expect, it } from "vitest";
import {
  barrioOrCentro,
  buscarEnIndice,
  fichaReclamable,
  fusionarNegocios,
  parseGoogleMapsUrl,
  verificacionDominio,
} from "./alta";

describe("parseGoogleMapsUrl", () => {
  it("lee place_id, nombre y la chincheta !3d!4d", () => {
    const url =
      "https://www.google.com/maps/place/Nails%26Friends+%7C+Muntaner/@41.3953681,2.1454545,17z/data=!3m1!4b1!4m6!3m5!1s0x12a4a2908cdfd67b:0xa952d80cb1e772b2!8m2!3d41.3953681!4d2.1480348";
    expect(parseGoogleMapsUrl(url)).toEqual({
      nombre: "Nails&Friends | Muntaner",
      lat: 41.3953681,
      lng: 2.1480348,
    });
  });

  it("lee un place_id de la query", () => {
    const extraido = parseGoogleMapsUrl(
      "https://www.google.com/maps/place/?q=place_id:ChIJzd-tIAA3Yg0RoKRpa_6HCOU",
    );
    expect(extraido.placeId).toBe("ChIJzd-tIAA3Yg0RoKRpa_6HCOU");
    expect(extraido.nombre).toBeUndefined();
  });

  it("devuelve vacío si el enlace no dice nada", () => {
    expect(parseGoogleMapsUrl("")).toEqual({});
    expect(parseGoogleMapsUrl("https://ejemplo.com")).toEqual({});
  });
});

describe("verificacionDominio", () => {
  it("marca coincide, no_coincide y sin_web", () => {
    expect(verificacionDominio("hola@estudio.es", "https://www.estudio.es")).toBe("coincide");
    expect(verificacionDominio("hola@gmail.com", "https://estudio.es")).toBe("no_coincide");
    expect(verificacionDominio("hola@estudio.es", "")).toBe("sin_web");
  });
});

describe("barrio y fusión", () => {
  it("usa centro cuando el barrio viene vacío", () => {
    expect(barrioOrCentro("")).toBe("centro");
    expect(barrioOrCentro(null)).toBe("centro");
    expect(barrioOrCentro("El Carmen")).toBe("el-carmen");
  });

  it("no duplica una reclamación ni una ficha que ya está en el JSON", () => {
    const json = [
      {
        nombre: "YoteaBRO",
        slug: "yoteabro-madrid",
        categoria_slug: "cerrajeros",
        ciudad_slug: "madrid",
        barrio_slug: "centro",
        direccion: "Calle Mayor 1",
      },
    ];
    const aprobados = [
      {
        nombre: "YoteaBRO copia",
        slug: "yoteabro-madrid",
        categoria_slug: "cerrajeros",
        ciudad_slug: "madrid",
        barrio_slug: "centro",
        direccion: "Otra",
      },
      {
        nombre: "MMV Estudio",
        slug: "mmv-estudio-malaga",
        categoria_slug: "carpinteria-muebles",
        ciudad_slug: "malaga",
        barrio_slug: "centro",
        direccion: "Calle Nueva 2",
      },
      {
        nombre: "Misma puerta",
        slug: "otro-slug",
        categoria_slug: "cerrajeros",
        ciudad_slug: "madrid",
        barrio_slug: "centro",
        direccion: "Calle Mayor, 1",
      },
    ];
    const unidos = fusionarNegocios(json, aprobados);
    expect(unidos.map((n) => n.slug)).toEqual(["yoteabro-madrid", "mmv-estudio-malaga"]);
  });
});

describe("buscarEnIndice", () => {
  const indice = [
    { n: "Estudio Lumbre", s: "estudio-lumbre", c: "fotografia", i: "murcia", b: "centro" },
    { n: "Lumbre Norte", s: "lumbre-norte", c: "fotografia", i: "madrid", b: "centro" },
  ];

  it("filtra por nombre y por ciudad", () => {
    expect(buscarEnIndice(indice, "lumbre", "murcia").map((f) => f.s)).toEqual(["estudio-lumbre"]);
    expect(buscarEnIndice(indice, "lu", "")).toEqual([]);
  });

  it("preselecciona la ficha del enlace de reclamación", () => {
    expect(fichaReclamable(indice, "estudio-lumbre", "fotografia")?.n).toBe("Estudio Lumbre");
    expect(fichaReclamable(indice, "estudio-lumbre", "bares")).toBeNull();
    expect(fichaReclamable(indice, "", "fotografia")).toBeNull();
  });
});
