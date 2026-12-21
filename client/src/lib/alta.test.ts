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

  it("refleja los cambios editados por el propietario en Supabase y conserva destacado y metadatos estáticos", () => {
    const json = [
      {
        nombre: "Webker",
        slug: "webker-vitoria",
        categoria_slug: "marketing-diseno",
        ciudad_slug: "vitoria",
        barrio_slug: "centro",
        direccion: "",
        telefono: "",
        horario: "",
        web: undefined as string | undefined,
        descripcion: "Descripción original",
        coordenadas: { lat: 42.8439037, lng: -2.6679782 },
        valoracion_media: 4.9,
        num_resenas: 35,
        servicios_destacados: ["Diseño web"],
        url_google_maps: "https://www.google.com/maps/place/Webker",
        destacado: true,
        super_destacado: true,
        destacado_alcance: "comunidad" as const,
        meta_descripcion: "Meta original",
      },
    ];
    const aprobados = [
      {
        nombre: "Webker | Diseño Web y SEO",
        slug: "webker-vitoria",
        categoria_slug: "marketing-diseno",
        ciudad_slug: "vitoria",
        barrio_slug: "centro",
        direccion: "C. Jesús Guridi, 1, 01004 Vitoria-Gasteiz",
        telefono: "945 49 20 30",
        horario: "Lunes a viernes 9:00-18:00",
        web: "https://webker.es",
        descripcion: "Agencia de diseño web y SEO local en Vitoria.",
        coordenadas: { lat: 0, lng: 0 },
        valoracion_media: 0,
        num_resenas: 0,
        servicios_destacados: [],
        url_google_maps: "",
        destacado: false,
        super_destacado: false,
      },
    ];

    const unidos = fusionarNegocios(json, aprobados);
    expect(unidos).toHaveLength(1);
    const merged = unidos[0];
    // Cambios del propietario aplicados
    expect(merged.nombre).toBe("Webker | Diseño Web y SEO");
    expect(merged.direccion).toBe("C. Jesús Guridi, 1, 01004 Vitoria-Gasteiz");
    expect(merged.telefono).toBe("945 49 20 30");
    expect(merged.horario).toBe("Lunes a viernes 9:00-18:00");
    expect(merged.web).toBe("https://webker.es");
    expect(merged.descripcion).toBe("Agencia de diseño web y SEO local en Vitoria.");
    // Metadatos y destacados estáticos conservados cuando Supabase no los trae o están vacíos
    expect(merged.destacado).toBe(true);
    expect(merged.super_destacado).toBe(true);
    expect(merged.destacado_alcance).toBe("comunidad");
    expect(merged.meta_descripcion).toBe("Meta original");
    expect(merged.coordenadas).toEqual({ lat: 42.8439037, lng: -2.6679782 });
    expect(merged.valoracion_media).toBe(4.9);
    expect(merged.num_resenas).toBe(35);
    expect(merged.servicios_destacados).toEqual(["Diseño web"]);
    expect(merged.url_google_maps).toBe("https://www.google.com/maps/place/Webker");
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
