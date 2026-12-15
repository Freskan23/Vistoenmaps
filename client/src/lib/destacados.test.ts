import { describe, expect, it } from "vitest";
import {
  comunidadDeCiudad,
  destacadoAplicaEnCiudad,
  listadoEnCiudad,
  relWeb,
  textoHorario,
} from "./destacados";
import type { Negocio } from "@/data/types";

function ficha(parcial: Partial<Negocio> & Pick<Negocio, "slug" | "ciudad_slug">): Negocio {
  return {
    nombre: parcial.slug,
    categoria_slug: "reformas",
    barrio_slug: "centro",
    direccion: "",
    telefono: "",
    horario: "",
    coordenadas: { lat: 0, lng: 0 },
    valoracion_media: 4,
    num_resenas: 1,
    servicios_destacados: [],
    url_google_maps: "",
    peso: 10,
    ...parcial,
  };
}

describe("comunidad y alcance", () => {
  it("agrupa Granada y Málaga en Andalucía, y no con Madrid", () => {
    expect(comunidadDeCiudad("granada")).toBeTruthy();
    expect(comunidadDeCiudad("granada")).toBe(comunidadDeCiudad("malaga"));
    expect(comunidadDeCiudad("granada")).not.toBe(comunidadDeCiudad("madrid"));
    expect(comunidadDeCiudad("vitoria")).toBe(comunidadDeCiudad("bilbao"));
    expect(comunidadDeCiudad("castellon")).toBe(comunidadDeCiudad("valencia"));
    expect(comunidadDeCiudad("eivissa")).toBe("Islas Baleares");
  });

  it("un destacado de comunidad sale en otra ciudad de la misma comunidad y no fuera", () => {
    const negocio = ficha({ slug: "a", ciudad_slug: "granada", destacado: true });
    expect(destacadoAplicaEnCiudad(negocio, "malaga")).toBe(true);
    expect(destacadoAplicaEnCiudad(negocio, "madrid")).toBe(false);
    expect(destacadoAplicaEnCiudad(ficha({ slug: "b", ciudad_slug: "granada" }), "malaga")).toBe(false);
  });

  it("alcance españa sale en cualquier ciudad y el super destacado va delante", () => {
    const nacional = ficha({
      slug: "nacional",
      ciudad_slug: "granada",
      destacado: true,
      destacado_alcance: "espana",
      peso: 1,
    });
    const local = ficha({ slug: "local", ciudad_slug: "madrid", peso: 99 });
    const superFicha = ficha({
      slug: "super",
      ciudad_slug: "barcelona",
      super_destacado: true,
      destacado_alcance: "espana",
      peso: 1,
    });
    expect(destacadoAplicaEnCiudad(nacional, "bilbao")).toBe(true);
    const lista = listadoEnCiudad([local, nacional, superFicha], "madrid");
    expect(lista.map((n) => n.slug).slice(0, 2)).toEqual(["super", "nacional"]);
  });
});

describe("horario y enlaces", () => {
  it("formatea el horario por días y deja el texto tal cual", () => {
    expect(textoHorario("24h")).toBe("24h");
    expect(textoHorario({ lunes: "9-14", domingo: "Cerrado" })).toBe("Lunes: 9-14\nDomingo: Cerrado");
  });

  it("el destacado se sigue y el resto lleva nofollow", () => {
    expect(relWeb({ destacado: true })).toBe("noopener");
    expect(relWeb({ super_destacado: true })).toBe("noopener");
    expect(relWeb({})).toContain("nofollow");
  });
});
