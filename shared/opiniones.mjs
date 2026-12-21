/**
 * Utilidades compartidas del motor de reseñas propias de Visto en Maps.
 * Usadas por /api/opiniones, /opinar/..., NegocioPage, KitResenasQr, prerender y tests.
 */

export const BASE_URL_OPINIONES = "https://vistoenmaps.com";
export const RUTA_FICHA_RE = /^(\/[a-z0-9][a-z0-9-]*){4}$/;
export const ORIGENES_OPINION = ["ficha", "qr", "enlace", "ganareviews", "whatsapp", "email"];

export const MIN_ALIAS = 2;
export const MAX_ALIAS = 40;
export const MIN_COMENTARIO = 20;
export const MAX_COMENTARIO = 2000;
export const MAX_SERVICIO = 80;
export const MAX_NEGOCIO_NOMBRE = 120;

export function normalizarRutaFicha(ruta) {
  if (typeof ruta !== "string") return null;
  let limpia = ruta.trim();
  if (!limpia) return null;
  if (/^https?:\/\//i.test(limpia)) {
    try {
      limpia = new URL(limpia).pathname;
    } catch {
      return null;
    }
  }
  limpia = limpia.split("?")[0].split("#")[0].trim().toLowerCase();
  if (limpia.startsWith("/opinar/")) {
    limpia = limpia.slice("/opinar".length);
  }
  if (!limpia.startsWith("/")) limpia = "/" + limpia;
  if (limpia.length > 1 && limpia.endsWith("/")) limpia = limpia.slice(0, -1);
  if (limpia.length > 500 || !RUTA_FICHA_RE.test(limpia)) return null;
  return limpia;
}

export function normalizarOrigenOpinion(origen) {
  if (typeof origen !== "string") return "enlace";
  const v = origen.trim().toLowerCase();
  return ORIGENES_OPINION.includes(v) ? v : "enlace";
}

export function urlOpinar(rutaFicha, origen, baseUrl = BASE_URL_OPINIONES) {
  const ruta = normalizarRutaFicha(rutaFicha);
  if (!ruta) return "";
  const base = String(baseUrl || BASE_URL_OPINIONES).replace(/\/+$/, "");
  const orig = origen ? normalizarOrigenOpinion(origen) : "";
  const qs = orig && orig !== "enlace" && orig !== "ficha" ? "?src=" + encodeURIComponent(orig) : "";
  return base + "/opinar" + ruta + qs;
}

export function mensajeSolicitudResena({ nombre, url, canal = "whatsapp" }) {
  const neg = String(nombre || "nuestro negocio").trim();
  const enlace = String(url || "").trim();
  if (canal === "email") {
    return (
      "Hola,\n\n" +
      "Muchas gracias por confiar en " + neg + ". Si tienes 30 segundos, nos ayudaría muchísimo que compartieras tu experiencia en nuestra ficha de Visto en Maps:\n\n" +
      enlace + "\n\n" +
      "No hace falta registrarse y tu opinión ayuda a otros clientes de la zona a elegir con confianza.\n\n" +
      "¡Un saludo y gracias de nuevo!\n" +
      "El equipo de " + neg
    );
  }
  if (canal === "ganareviews") {
    return (
      "¡Gracias por tu visita a " + neg + "! ¿Nos dejas tu opinión en 30 segundos en Visto en Maps? " + enlace
    );
  }
  // whatsapp (por defecto)
  return (
    "¡Hola! Gracias por confiar en " + neg + " 🙌 ¿Nos ayudas con una reseña rápida en Visto en Maps? Se tarda 30 segundos y no requiere registro: " + enlace
  );
}

export function validarPayloadOpinion(input) {
  if (!input || typeof input !== "object") {
    return { ok: false, error: "Datos de reseña inválidos." };
  }

  // Honeypot anti-spam: si un bot rellena campos ocultos, marcamos honeypot
  const hp = String(input.website ?? input.hp ?? "").trim();
  if (hp.length > 0) {
    return { ok: true, honeypot: true, data: null };
  }

  const ficha_ruta = normalizarRutaFicha(input.ficha_ruta);
  if (!ficha_ruta) {
    return { ok: false, field: "ficha_ruta", error: "La ficha indicada no es válida." };
  }

  const estrellas = Number(input.estrellas);
  if (!Number.isInteger(estrellas) || estrellas < 1 || estrellas > 5) {
    return { ok: false, field: "estrellas", error: "Selecciona una puntuación entre 1 y 5 estrellas." };
  }

  const alias = String(input.alias ?? "").replace(/\s+/g, " ").trim();
  if (alias.length < MIN_ALIAS || alias.length > MAX_ALIAS) {
    return {
      ok: false,
      field: "alias",
      error: "Tu nombre o alias debe tener entre " + MIN_ALIAS + " y " + MAX_ALIAS + " caracteres.",
    };
  }

  const comentario = String(input.comentario ?? "").trim();
  if (comentario.length < MIN_COMENTARIO || comentario.length > MAX_COMENTARIO) {
    return {
      ok: false,
      field: "comentario",
      error: "Cuéntanos un poco más: el comentario debe tener entre " + MIN_COMENTARIO + " y " + MAX_COMENTARIO + " caracteres.",
    };
  }

  // Anti-spam básico: bloquear comentarios llenos de enlaces
  const enlaces = comentario.match(/https?:\/\/|www\./gi) || [];
  if (enlaces.length > 2) {
    return {
      ok: false,
      field: "comentario",
      error: "El comentario no puede incluir múltiples enlaces.",
    };
  }

  if (input.experiencia_propia !== true) {
    return {
      ok: false,
      field: "experiencia_propia",
      error: "Debes confirmar que se trata de tu experiencia personal.",
    };
  }

  const servicioRaw = typeof input.servicio === "string" ? input.servicio.replace(/\s+/g, " ").trim() : "";
  if (servicioRaw.length > MAX_SERVICIO) {
    return {
      ok: false,
      field: "servicio",
      error: "El servicio indicado no puede superar los " + MAX_SERVICIO + " caracteres.",
    };
  }

  const negocioNombreRaw =
    typeof input.negocio_nombre === "string"
      ? input.negocio_nombre.replace(/\s+/g, " ").trim().slice(0, MAX_NEGOCIO_NOMBRE)
      : "";

  const origen = normalizarOrigenOpinion(input.origen);

  return {
    ok: true,
    honeypot: false,
    data: {
      ficha_ruta,
      estrellas,
      alias,
      comentario,
      servicio: servicioRaw || null,
      negocio_nombre: negocioNombreRaw || null,
      origen,
      experiencia_propia: true,
    },
  };
}

export function calcularResumenOpiniones(opiniones) {
  const distribucion = [0, 0, 0, 0, 0];
  let suma = 0;
  let total = 0;
  if (Array.isArray(opiniones)) {
    for (const op of opiniones) {
      const e = Number(op?.estrellas);
      if (Number.isInteger(e) && e >= 1 && e <= 5) {
        distribucion[e - 1] += 1;
        suma += e;
        total += 1;
      }
    }
  }
  const media = total > 0 ? Math.round((suma / total) * 10) / 10 : 0;
  return { total, media, distribucion };
}

/**
 * Emite aggregateRating y review para LocalBusiness JSON-LD únicamente
 * cuando existen reseñas reales aprobadas. Nunca inventa valoraciones.
 */
export function construirJsonLdResenas(opiniones, totalExacto, mediaExacta) {
  const validas = Array.isArray(opiniones)
    ? opiniones.filter(
        (r) =>
          r &&
          typeof r.alias === "string" &&
          r.alias.trim().length > 0 &&
          typeof r.comentario === "string" &&
          r.comentario.trim().length > 0 &&
          Number.isInteger(Number(r.estrellas)) &&
          Number(r.estrellas) >= 1 &&
          Number(r.estrellas) <= 5
      )
    : [];

  const resumen = calcularResumenOpiniones(validas);
  const total =
    typeof totalExacto === "number" && Number.isSafeInteger(totalExacto) && totalExacto > 0
      ? totalExacto
      : resumen.total;
  const mediaBase =
    typeof mediaExacta === "number" && Number.isFinite(mediaExacta) && mediaExacta >= 1 && mediaExacta <= 5
      ? Math.round(mediaExacta * 10) / 10
      : resumen.media;

  if (total <= 0 || mediaBase < 1 || mediaBase > 5) {
    return {};
  }

  const resultado = {
    aggregateRating: {
      "@type": "AggregateRating",
      ratingValue: mediaBase,
      reviewCount: total,
      bestRating: 5,
      worstRating: 1,
    },
  };

  if (validas.length > 0) {
    resultado.review = validas.slice(0, 10).map((r) => {
      const fecha =
        typeof r.creado_en === "string" && r.creado_en.length >= 10
          ? r.creado_en.slice(0, 10)
          : undefined;
      return {
        "@type": "Review",
        author: {
          "@type": "Person",
          name: r.alias.trim(),
        },
        ...(fecha ? { datePublished: fecha } : {}),
        reviewBody: r.comentario.trim(),
        reviewRating: {
          "@type": "Rating",
          ratingValue: Number(r.estrellas),
          bestRating: 5,
          worstRating: 1,
        },
      };
    });
  }

  return resultado;
}
