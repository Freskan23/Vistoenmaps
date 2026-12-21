import { describe, it, expect } from "vitest";
import QRCode from "qrcode";
import {
  normalizarRutaFicha,
  urlOpinar,
  mensajeSolicitudResena,
  validarPayloadOpinion,
  calcularResumenOpiniones,
  construirJsonLdResenas,
} from "../../../shared/opiniones.mjs";

describe("Motor de reseñas propias y QR (shared/opiniones)", () => {
  it("normaliza rutas de ficha, URLs completas y rutas /opinar/...", () => {
    expect(normalizarRutaFicha("/cerrajeros/madrid/centro/cerrajeria-sol")).toBe(
      "/cerrajeros/madrid/centro/cerrajeria-sol"
    );
    expect(
      normalizarRutaFicha("https://vistoenmaps.com/cerrajeros/madrid/centro/cerrajeria-sol/?utm=1")
    ).toBe("/cerrajeros/madrid/centro/cerrajeria-sol");
    expect(
      normalizarRutaFicha("/opinar/cerrajeros/madrid/centro/cerrajeria-sol/")
    ).toBe("/cerrajeros/madrid/centro/cerrajeria-sol");
    expect(normalizarRutaFicha("/solo-dos/segmentos")).toBeNull();
    expect(normalizarRutaFicha("")).toBeNull();
  });

  it("construye enlaces directos y con atribución src=qr / ganareviews / whatsapp", () => {
    const ruta = "/dentistas/barcelona/eixample/clinica-sonrisa";
    expect(urlOpinar(ruta)).toBe(
      "https://vistoenmaps.com/opinar/dentistas/barcelona/eixample/clinica-sonrisa"
    );
    expect(urlOpinar(ruta, "qr")).toBe(
      "https://vistoenmaps.com/opinar/dentistas/barcelona/eixample/clinica-sonrisa?src=qr"
    );
    expect(urlOpinar(ruta, "ganareviews")).toBe(
      "https://vistoenmaps.com/opinar/dentistas/barcelona/eixample/clinica-sonrisa?src=ganareviews"
    );
    expect(urlOpinar("/invalida")).toBe("");
  });

  it("genera textos listos para WhatsApp, Email y Ganareviews con el enlace", () => {
    const url = "https://vistoenmaps.com/opinar/cerrajeros/madrid/centro/cerrajeria-sol?src=whatsapp";
    const wa = mensajeSolicitudResena({ nombre: "Cerrajería Sol", url, canal: "whatsapp" });
    expect(wa).toContain("Cerrajería Sol");
    expect(wa).toContain(url);

    const gr = mensajeSolicitudResena({ nombre: "Cerrajería Sol", url, canal: "ganareviews" });
    expect(gr).toContain("Cerrajería Sol");
    expect(gr).toContain(url);

    const em = mensajeSolicitudResena({ nombre: "Cerrajería Sol", url, canal: "email" });
    expect(em).toContain("Cerrajería Sol");
    expect(em).toContain(url);
  });

  it("valida payloads de reseñas y detecta honeypot y spam de enlaces", () => {
    const ok = validarPayloadOpinion({
      ficha_ruta: "/cerrajeros/madrid/centro/cerrajeria-sol",
      estrellas: 5,
      alias: "Carlos G.",
      servicio: "Apertura urgente",
      comentario: "Llegaron en menos de 20 minutos y abrieron la puerta sin romper la cerradura.",
      experiencia_propia: true,
      origen: "qr",
      website: "",
    });
    expect(ok.ok).toBe(true);
    if (ok.ok && !ok.honeypot) {
      expect(ok.data.origen).toBe("qr");
      expect(ok.data.servicio).toBe("Apertura urgente");
    }

    // Honeypot relleno -> ok: true, honeypot: true
    const bot = validarPayloadOpinion({
      ficha_ruta: "/cerrajeros/madrid/centro/cerrajeria-sol",
      estrellas: 5,
      alias: "Bot",
      comentario: "Texto suficientemente largo para pasar la validación normal.",
      experiencia_propia: true,
      website: "https://spam.example",
    });
    expect(bot.ok).toBe(true);
    if (bot.ok) expect(bot.honeypot).toBe(true);

    // Estrellas fuera de rango
    expect(
      validarPayloadOpinion({
        ficha_ruta: "/cerrajeros/madrid/centro/cerrajeria-sol",
        estrellas: 6,
        alias: "Ana",
        comentario: "Comentario de prueba suficientemente largo para el mínimo.",
        experiencia_propia: true,
      }).ok
    ).toBe(false);

    // Comentario demasiado corto
    expect(
      validarPayloadOpinion({
        ficha_ruta: "/cerrajeros/madrid/centro/cerrajeria-sol",
        estrellas: 4,
        alias: "Ana",
        comentario: "Muy bien",
        experiencia_propia: true,
      }).ok
    ).toBe(false);

    // Spam con más de 2 enlaces
    expect(
      validarPayloadOpinion({
        ficha_ruta: "/cerrajeros/madrid/centro/cerrajeria-sol",
        estrellas: 5,
        alias: "Spammer",
        comentario: "Visita https://a.com y https://b.com y https://c.com para ofertas.",
        experiencia_propia: true,
      }).ok
    ).toBe(false);
  });

  it("emite aggregateRating y review en JSON-LD solo cuando hay reseñas reales aprobadas", () => {
    // 0 reseñas -> objeto vacío (nunca inventa valoraciones)
    expect(construirJsonLdResenas([])).toEqual({});
    expect(calcularResumenOpiniones([])).toEqual({
      total: 0,
      media: 0,
      distribucion: [0, 0, 0, 0, 0],
    });

    const ops = [
      {
        alias: "Laura",
        estrellas: 5,
        comentario: "Trato impecable y presupuesto cerrado desde el primer momento.",
        creado_en: "2026-12-20T10:00:00.000Z",
      },
      {
        alias: "Javier",
        estrellas: 4,
        comentario: "Muy profesionales, puntuales y dejaron todo limpio al terminar.",
        creado_en: "2026-12-19T09:00:00.000Z",
      },
    ];
    const ld = construirJsonLdResenas(ops);
    expect(ld.aggregateRating).toEqual({
      "@type": "AggregateRating",
      ratingValue: 4.5,
      reviewCount: 2,
      bestRating: 5,
      worstRating: 1,
    });
    expect(ld.review).toHaveLength(2);
    expect(ld.review?.[0]).toEqual({
      "@type": "Review",
      author: { "@type": "Person", name: "Laura" },
      datePublished: "2026-12-20",
      reviewBody: "Trato impecable y presupuesto cerrado desde el primer momento.",
      reviewRating: { "@type": "Rating", ratingValue: 5, bestRating: 5, worstRating: 1 },
    });
  });

  it("genera un código QR SVG real y escaneable para la URL /opinar/...", async () => {
    const url = urlOpinar("/cerrajeros/madrid/centro/cerrajeria-sol", "qr");
    const svg = await QRCode.toString(url, { type: "svg", margin: 2 });
    expect(svg).toContain("<svg");
    expect(svg).toContain("</svg>");
    expect(svg).toContain("<path");
  });
});
