import { describe, expect, it } from "vitest";
import {
  areaServedJsonLd,
  cubreCiudad,
  distanciaEfectivaKm,
  MAX_RADIO_SAB_KM,
  radioSabKm,
  textoAreaServicio,
  validarMunicipiosSab,
} from "./sab";
import { sortByDistance } from "./location";

const TORREDEMBARRA = { lat: 41.142141, lng: 1.401255 };
const TARRAGONA = { lat: 41.118628, lng: 1.252347 };
const SALOU = { lat: 41.07663, lng: 1.14163 };
const BARCELONA = { lat: 41.3874, lng: 2.1686 };

const CATALOGO = [
  { slug: "torredembarra", nombre: "Torredembarra", coordenadas: TORREDEMBARRA },
  { slug: "tarragona", nombre: "Tarragona", coordenadas: TARRAGONA },
  { slug: "salou", nombre: "Salou", coordenadas: SALOU },
  { slug: "vila-seca", nombre: "Vila-seca", coordenadas: { lat: 41.1111, lng: 1.1456 } },
  { slug: "barcelona", nombre: "Barcelona", coordenadas: BARCELONA },
];

describe("sab helpers", () => {
  it("limita el radio a 40 km como máximo", () => {
    expect(MAX_RADIO_SAB_KM).toBe(40);
    expect(radioSabKm({ es_sab: true, area_radio_km: 41 })).toBe(40);
    expect(radioSabKm({ es_sab: true, area_radio_km: 25 })).toBe(25);
  });

  it("calcula distancia efectiva 0 dentro del círculo de servicio", () => {
    const prosecuritec = {
      es_sab: true,
      ciudad_slug: "torredembarra",
      area_centro: TORREDEMBARRA,
      area_radio_km: 25,
      area_municipios: ["Torredembarra", "Altafulla", "Tarragona", "Vila-seca", "Salou"],
    };
    expect(distanciaEfectivaKm(TARRAGONA, prosecuritec)).toBe(0);
    expect(distanciaEfectivaKm(SALOU, prosecuritec)).toBe(0);
    // Barcelona está a ~70 km -> 70 - 25 > 35 km
    expect(distanciaEfectivaKm(BARCELONA, prosecuritec)).toBeGreaterThan(35);
  });

  it("sortByDistance coloca un SAB que cubre al usuario antes que un local lejano", () => {
    const sab = {
      slug: "prosecuritec",
      es_sab: true,
      area_centro: TORREDEMBARRA,
      area_radio_km: 25,
    };
    const localLejano = {
      slug: "barcelona-local",
      coordenadas: BARCELONA,
    };
    const ordenados = sortByDistance([localLejano, sab], SALOU);
    expect(ordenados[0].slug).toBe("prosecuritec");
  });

  it("cubreCiudad incluye ciudades dentro del radio o declaradas", () => {
    const prosecuritec = {
      es_sab: true,
      ciudad_slug: "torredembarra",
      area_centro: TORREDEMBARRA,
      area_radio_km: 25,
      area_municipios: ["Torredembarra", "Altafulla", "Tarragona", "Vila-seca", "Salou"],
    };
    expect(cubreCiudad(prosecuritec, CATALOGO[1])).toBe(true); // Tarragona
    expect(cubreCiudad(prosecuritec, CATALOGO[2])).toBe(true); // Salou
    expect(cubreCiudad(prosecuritec, CATALOGO[4])).toBe(false); // Barcelona
  });

  it("validarMunicipiosSab rechaza municipios a más de 40 km", () => {
    const res = validarMunicipiosSab(TORREDEMBARRA, ["Tarragona", "Salou", "Barcelona"], CATALOGO, 40);
    expect(res.validos).toEqual(["Tarragona", "Salou"]);
    expect(res.fueraDeRango.map((x) => x.nombre)).toEqual(["Barcelona"]);
  });

  it("formatea textoAreaServicio y areaServedJsonLd", () => {
    const neg = {
      es_sab: true,
      area_centro: TORREDEMBARRA,
      area_radio_km: 25,
      area_municipios: ["Torredembarra", "Tarragona", "Salou"],
    };
    expect(textoAreaServicio(neg, "Torredembarra")).toBe(
      "Da servicio en: Torredembarra, Tarragona, Salou (hasta 25 km desde Torredembarra)",
    );
    const jsonLd = areaServedJsonLd(neg, "Torredembarra");
    expect(jsonLd[0]["@type"]).toBe("GeoCircle");
    expect(jsonLd[0]["geoRadius"]).toBe("25000");
    expect(jsonLd.slice(1).map((x) => x.name)).toEqual(["Torredembarra", "Tarragona", "Salou"]);
  });
});
