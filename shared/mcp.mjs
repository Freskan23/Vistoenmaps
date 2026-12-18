import { createHash, randomBytes } from "node:crypto";

export const BASE_URL = "https://vistoenmaps.com";
export const PROTOCOLOS_SOPORTADOS = ["2025-03-26", "2024-11-05"];
export const PROTOCOLO_DEFECTO = "2025-03-26";

export const CATEGORIAS_MCP = [
  {
    "slug": "cerrajeros",
    "nombre": "Cerrajeros"
  },
  {
    "slug": "fontaneros",
    "nombre": "Fontaneros"
  },
  {
    "slug": "electricistas",
    "nombre": "Electricistas"
  },
  {
    "slug": "pintores",
    "nombre": "Pintores"
  },
  {
    "slug": "limpieza",
    "nombre": "Limpieza"
  },
  {
    "slug": "reformas",
    "nombre": "Reformas"
  },
  {
    "slug": "dentistas",
    "nombre": "Dentistas"
  },
  {
    "slug": "fisioterapeutas",
    "nombre": "Fisioterapeutas"
  },
  {
    "slug": "veterinarios",
    "nombre": "Veterinarios"
  },
  {
    "slug": "farmacias",
    "nombre": "Farmacias"
  },
  {
    "slug": "psicologos",
    "nombre": "Psicólogos"
  },
  {
    "slug": "gimnasios",
    "nombre": "Gimnasios"
  },
  {
    "slug": "cines",
    "nombre": "Cines"
  },
  {
    "slug": "teatros",
    "nombre": "Teatros"
  },
  {
    "slug": "parques",
    "nombre": "Parques"
  },
  {
    "slug": "turismo",
    "nombre": "Turismo"
  },
  {
    "slug": "restaurantes",
    "nombre": "Restaurantes"
  },
  {
    "slug": "bares",
    "nombre": "Bares"
  },
  {
    "slug": "cafeterias",
    "nombre": "Cafeterías"
  },
  {
    "slug": "comida-rapida",
    "nombre": "Comida rápida"
  },
  {
    "slug": "marketing-diseno",
    "nombre": "Marketing y diseño"
  },
  {
    "slug": "arte-manualidades",
    "nombre": "Arte y manualidades"
  },
  {
    "slug": "pavimentos-suelos",
    "nombre": "Pavimentos y suelos"
  },
  {
    "slug": "taxis-transporte-pasajeros",
    "nombre": "Taxis y VTC"
  },
  {
    "slug": "tatuajes",
    "nombre": "Tatuajes y piercings"
  },
  {
    "slug": "ocio-nocturno",
    "nombre": "Ocio nocturno"
  },
  {
    "slug": "talleres-mecanicos",
    "nombre": "Talleres mecánicos"
  },
  {
    "slug": "tejados-impermeabilizacion",
    "nombre": "Tejados e impermeabilización"
  },
  {
    "slug": "control-plagas",
    "nombre": "Control de plagas"
  },
  {
    "slug": "nautica-embarcaciones",
    "nombre": "Náutica y embarcaciones"
  },
  {
    "slug": "interiorismo-decoracion",
    "nombre": "Interiorismo y decoración"
  },
  {
    "slug": "academias-formacion",
    "nombre": "Academias y formación"
  },
  {
    "slug": "tiendas",
    "nombre": "Tiendas"
  },
  {
    "slug": "peluquerias-estetica",
    "nombre": "Peluquerías y estética"
  },
  {
    "slug": "eventos-bodas",
    "nombre": "Eventos y bodas"
  },
  {
    "slug": "mudanzas-trasteros",
    "nombre": "Mudanzas y trasteros"
  },
  {
    "slug": "energia-solar",
    "nombre": "Energía solar"
  },
  {
    "slug": "aislamiento-eficiencia",
    "nombre": "Aislamiento y eficiencia"
  },
  {
    "slug": "moda-ropa",
    "nombre": "Moda y ropa"
  },
  {
    "slug": "reparacion-electrodomesticos",
    "nombre": "Reparación de electrodomésticos"
  },
  {
    "slug": "jardineria",
    "nombre": "Jardinería"
  },
  {
    "slug": "transporte-logistica",
    "nombre": "Transporte y logística"
  },
  {
    "slug": "ventanas-cerramientos",
    "nombre": "Ventanas y cerramientos"
  },
  {
    "slug": "carpinteria-muebles",
    "nombre": "Carpintería y muebles"
  },
  {
    "slug": "inmobiliarias",
    "nombre": "Inmobiliarias"
  },
  {
    "slug": "tapiceria-cortinas",
    "nombre": "Tapicería y cortinas"
  },
  {
    "slug": "servicios-empresa",
    "nombre": "Servicios para empresas"
  },
  {
    "slug": "seguridad-alarmas",
    "nombre": "Seguridad y alarmas"
  },
  {
    "slug": "piscinas",
    "nombre": "Piscinas"
  },
  {
    "slug": "arquitectura",
    "nombre": "Arquitectura"
  },
  {
    "slug": "imprenta-rotulacion",
    "nombre": "Imprenta y rotulación"
  },
  {
    "slug": "informatica-moviles",
    "nombre": "Informática y móviles"
  },
  {
    "slug": "ocio-infantil",
    "nombre": "Ocio infantil"
  },
  {
    "slug": "residencias-mayores",
    "nombre": "Residencias y mayores"
  },
  {
    "slug": "autoescuelas",
    "nombre": "Autoescuelas"
  },
  {
    "slug": "ascensores",
    "nombre": "Ascensores"
  },
  {
    "slug": "fotografia-video",
    "nombre": "Fotografía y vídeo"
  },
  {
    "slug": "seguros",
    "nombre": "Seguros"
  },
  {
    "slug": "mascotas-servicios",
    "nombre": "Mascotas"
  },
  {
    "slug": "clinicas-medicas",
    "nombre": "Clínicas médicas"
  },
  {
    "slug": "coworking-oficinas",
    "nombre": "Coworking y oficinas"
  },
  {
    "slug": "masajes-bienestar",
    "nombre": "Masajes y bienestar"
  },
  {
    "slug": "ferreterias",
    "nombre": "Ferreterías"
  },
  {
    "slug": "deportes-clubes",
    "nombre": "Deportes y clubes"
  },
  {
    "slug": "alimentacion",
    "nombre": "Alimentación"
  },
  {
    "slug": "floristerias",
    "nombre": "Floristerías"
  },
  {
    "slug": "musica-danza",
    "nombre": "Música y danza"
  },
  {
    "slug": "joyerias",
    "nombre": "Joyerías y relojerías"
  },
  {
    "slug": "detectives",
    "nombre": "Detectives"
  },
  {
    "slug": "clubes-cannabis",
    "nombre": "Clubes cannábicos"
  },
  {
    "slug": "fotografia",
    "nombre": "Fotografía"
  },
  {
    "slug": "centros-estetica",
    "nombre": "Centros de estética"
  },
  {
    "slug": "alquiler-de-coches",
    "nombre": "Alquiler de coches"
  },
  {
    "slug": "funerarias",
    "nombre": "Funerarias"
  },
  {
    "slug": "terapias-infantiles",
    "nombre": "Terapias infantiles"
  },
  {
    "slug": "asesorias",
    "nombre": "Asesorías"
  }
];

const MAPA_CATEGORIAS = new Map(CATEGORIAS_MCP.map((c) => [c.slug, c]));

export function esCategoriaValida(slug) {
  return typeof slug === "string" && MAPA_CATEGORIAS.has(slug.trim().toLowerCase());
}

export function getCategoriaMcp(slug) {
  if (typeof slug !== "string") return null;
  return MAPA_CATEGORIAS.get(slug.trim().toLowerCase()) || null;
}

export function slugify(texto) {
  return String(texto || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 120);
}

export function hashTokenMcp(token) {
  return createHash("sha256").update(String(token || "")).digest("hex");
}

export function generarTokenMcp() {
  const token = "vem_mcp_" + randomBytes(16).toString("hex");
  return {
    token,
    hash: hashTokenMcp(token),
    prefix: token.slice(0, 12),
  };
}

export function extraerTokenMcp(headers) {
  if (!headers || typeof headers !== "object") return "";
  const auth = headers.authorization || headers.Authorization || "";
  const authStr = Array.isArray(auth) ? auth[0] || "" : String(auth);
  if (/^Bearer\s+/i.test(authStr)) {
    return authStr.replace(/^Bearer\s+/i, "").trim();
  }
  const apiKey = headers["x-api-key"] || headers["X-Api-Key"] || "";
  const keyStr = Array.isArray(apiKey) ? apiKey[0] || "" : String(apiKey);
  return keyStr.trim();
}

export function urlPublicaNegocio({ categoria_slug, ciudad_slug, barrio_slug, slug }) {
  const barrio = barrio_slug || "centro";
  return `${BASE_URL}/${categoria_slug}/${ciudad_slug}/${barrio}/${slug}`;
}

export function negociarProtocolo(requested) {
  if (typeof requested === "string" && PROTOCOLOS_SOPORTADOS.includes(requested)) {
    return requested;
  }
  return PROTOCOLO_DEFECTO;
}

export function jsonRpcOk(id, result) {
  return { jsonrpc: "2.0", id: id ?? null, result };
}

export function jsonRpcError(id, code, message, data) {
  const error = data === undefined ? { code, message } : { code, message, data };
  return { jsonrpc: "2.0", id: id ?? null, error };
}

export function toolOk(payload) {
  return {
    content: [{ type: "text", text: JSON.stringify(payload, null, 2) }],
  };
}

export function toolError(message, extra) {
  const payload = extra ? { error: message, ...extra } : { error: message };
  return {
    isError: true,
    content: [{ type: "text", text: JSON.stringify(payload, null, 2) }],
  };
}

function limpiarTexto(valor, max = 300) {
  if (valor === undefined || valor === null) return undefined;
  const s = String(valor).trim();
  if (!s) return undefined;
  return s.slice(0, max);
}

function normalizarUrl(valor) {
  const s = limpiarTexto(valor, 500);
  if (!s) return undefined;
  if (/^https?:\/\//i.test(s)) return s;
  if (/^[a-z0-9.-]+\.[a-z]{2,}/i.test(s)) return "https://" + s;
  return null;
}

function normalizarEmail(valor) {
  const s = limpiarTexto(valor, 200);
  if (!s) return undefined;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)) return null;
  return s.toLowerCase();
}

function normalizarNumero(valor, min, max) {
  if (valor === undefined || valor === null || valor === "") return undefined;
  const n = Number(valor);
  if (!Number.isFinite(n) || n < min || n > max) return null;
  return n;
}

function normalizarServicios(valor) {
  if (valor === undefined || valor === null) return undefined;
  if (!Array.isArray(valor)) return null;
  const limpios = valor
    .map((v) => String(v || "").trim().slice(0, 120))
    .filter(Boolean)
    .slice(0, 20);
  return limpios;
}

function componerDireccion(direccion, codigoPostal, ciudad) {
  let out = direccion;
  if (codigoPostal && !out.includes(codigoPostal)) {
    out = `${out}, ${codigoPostal}`;
  }
  if (ciudad && !out.toLowerCase().includes(ciudad.toLowerCase())) {
    out = `${out}, ${ciudad}`;
  }
  return out.slice(0, 300);
}

export function normalizarNegocioCrear(args) {
  if (!args || typeof args !== "object") {
    return { ok: false, error: "Argumentos inválidos: se esperaba un objeto." };
  }
  const nombre = limpiarTexto(args.nombre, 160);
  if (!nombre || nombre.length < 2) {
    return { ok: false, error: "El campo 'nombre' es obligatorio (mínimo 2 caracteres)." };
  }

  const categoriaSlugRaw = limpiarTexto(args.categoria_slug, 80)?.toLowerCase();
  if (!categoriaSlugRaw || !esCategoriaValida(categoriaSlugRaw)) {
    return {
      ok: false,
      error: `La categoría '${args.categoria_slug || ""}' no es válida. Usa la herramienta listar_categorias para ver los slugs admitidos.`,
    };
  }

  const ciudad = limpiarTexto(args.ciudad, 100);
  if (!ciudad || ciudad.length < 2) {
    return { ok: false, error: "El campo 'ciudad' es obligatorio (mínimo 2 caracteres)." };
  }
  const ciudad_slug = slugify(ciudad);
  if (!ciudad_slug) {
    return { ok: false, error: "No se pudo generar un slug válido para 'ciudad'." };
  }

  const direccionRaw = limpiarTexto(args.direccion, 240);
  if (!direccionRaw || direccionRaw.length < 4) {
    return { ok: false, error: "El campo 'direccion' es obligatorio (mínimo 4 caracteres)." };
  }

  const barrio = limpiarTexto(args.barrio, 100);
  const barrio_slug = barrio ? slugify(barrio) || "centro" : "centro";
  const barrio_nombre = barrio || "Centro";

  const codigo_postal = limpiarTexto(args.codigo_postal, 12);
  if (codigo_postal && !/^[0-9]{5}$/.test(codigo_postal)) {
    return { ok: false, error: "El campo 'codigo_postal' debe tener 5 dígitos (ej. 28001)." };
  }

  const web = normalizarUrl(args.web);
  if (web === null) {
    return { ok: false, error: "El campo 'web' no es una URL válida." };
  }

  const google_maps_url = normalizarUrl(args.google_maps_url);
  if (google_maps_url === null) {
    return { ok: false, error: "El campo 'google_maps_url' no es una URL válida." };
  }

  const email = normalizarEmail(args.email);
  if (email === null) {
    return { ok: false, error: "El campo 'email' no tiene un formato válido." };
  }

  const lat = normalizarNumero(args.lat, -90, 90);
  if (lat === null) {
    return { ok: false, error: "El campo 'lat' debe ser un número entre -90 y 90." };
  }
  const lng = normalizarNumero(args.lng, -180, 180);
  if (lng === null) {
    return { ok: false, error: "El campo 'lng' debe ser un número entre -180 y 180." };
  }

  const servicios = normalizarServicios(args.servicios_destacados);
  if (servicios === null) {
    return { ok: false, error: "El campo 'servicios_destacados' debe ser un array de textos." };
  }

  const telefono = limpiarTexto(args.telefono, 40);
  const descripcion = limpiarTexto(args.descripcion, 2000);
  const horario = limpiarTexto(args.horario, 300);

  const baseSlug = slugify(nombre);
  const slug = baseSlug.endsWith("-" + ciudad_slug)
    ? baseSlug
    : slugify(`${nombre}-${ciudad}`);
  if (!slug) {
    return { ok: false, error: "No se pudo generar un slug válido para el negocio." };
  }

  const direccion = componerDireccion(direccionRaw, codigo_postal, ciudad);

  return {
    ok: true,
    data: {
      slug,
      nombre,
      categoria_slug: categoriaSlugRaw,
      ciudad_slug,
      ciudad_nombre: ciudad,
      barrio_slug,
      barrio_nombre,
      direccion,
      telefono: telefono || null,
      web: web || null,
      email: email || null,
      descripcion: descripcion || null,
      servicios_destacados: servicios || [],
      horario: horario || null,
      url_google_maps: google_maps_url || null,
      lat: lat ?? null,
      lng: lng ?? null,
    },
  };
}

export function normalizarNegocioActualizar(args) {
  if (!args || typeof args !== "object") {
    return { ok: false, error: "Argumentos inválidos: se esperaba un objeto." };
  }
  const negocio_slug = limpiarTexto(args.negocio_slug, 140);
  const negocio_id = limpiarTexto(args.negocio_id, 80);
  if (!negocio_slug && !negocio_id) {
    return { ok: false, error: "Debes indicar 'negocio_slug' o 'negocio_id' para identificar el negocio." };
  }

  const patch = {};

  if (args.nombre !== undefined) {
    const nombre = limpiarTexto(args.nombre, 160);
    if (!nombre || nombre.length < 2) {
      return { ok: false, error: "El campo 'nombre' debe tener al menos 2 caracteres." };
    }
    patch.nombre = nombre;
  }

  if (args.categoria_slug !== undefined) {
    const cat = limpiarTexto(args.categoria_slug, 80)?.toLowerCase();
    if (!cat || !esCategoriaValida(cat)) {
      return { ok: false, error: `La categoría '${args.categoria_slug}' no es válida.` };
    }
    patch.categoria_slug = cat;
  }

  if (args.ciudad !== undefined) {
    const ciudad = limpiarTexto(args.ciudad, 100);
    const ciudad_slug = slugify(ciudad);
    if (!ciudad || !ciudad_slug) {
      return { ok: false, error: "El campo 'ciudad' no es válido." };
    }
    patch.ciudad_slug = ciudad_slug;
    patch.ciudad_nombre = ciudad;
  }

  if (args.barrio !== undefined) {
    const barrio = limpiarTexto(args.barrio, 100);
    patch.barrio_slug = barrio ? slugify(barrio) || "centro" : "centro";
    patch.barrio_nombre = barrio || "Centro";
  }

  if (args.direccion !== undefined) {
    const dir = limpiarTexto(args.direccion, 240);
    if (!dir || dir.length < 4) {
      return { ok: false, error: "El campo 'direccion' debe tener al menos 4 caracteres." };
    }
    const cp = limpiarTexto(args.codigo_postal, 12);
    if (cp && !/^[0-9]{5}$/.test(cp)) {
      return { ok: false, error: "El campo 'codigo_postal' debe tener 5 dígitos." };
    }
    patch.direccion = componerDireccion(dir, cp, patch.ciudad_nombre);
  }

  if (args.telefono !== undefined) patch.telefono = limpiarTexto(args.telefono, 40) || null;
  if (args.descripcion !== undefined) patch.descripcion = limpiarTexto(args.descripcion, 2000) || null;
  if (args.horario !== undefined) patch.horario = limpiarTexto(args.horario, 300) || null;

  if (args.web !== undefined) {
    const web = normalizarUrl(args.web);
    if (web === null) return { ok: false, error: "El campo 'web' no es una URL válida." };
    patch.web = web || null;
  }

  if (args.google_maps_url !== undefined) {
    const gm = normalizarUrl(args.google_maps_url);
    if (gm === null) return { ok: false, error: "El campo 'google_maps_url' no es una URL válida." };
    patch.url_google_maps = gm || null;
  }

  if (args.email !== undefined) {
    const email = normalizarEmail(args.email);
    if (email === null) return { ok: false, error: "El campo 'email' no tiene un formato válido." };
    patch.email = email || null;
  }

  if (args.lat !== undefined) {
    const lat = normalizarNumero(args.lat, -90, 90);
    if (lat === null) return { ok: false, error: "El campo 'lat' debe ser un número entre -90 y 90." };
    patch.lat = lat ?? null;
  }

  if (args.lng !== undefined) {
    const lng = normalizarNumero(args.lng, -180, 180);
    if (lng === null) return { ok: false, error: "El campo 'lng' debe ser un número entre -180 y 180." };
    patch.lng = lng ?? null;
  }

  if (args.servicios_destacados !== undefined) {
    const srv = normalizarServicios(args.servicios_destacados);
    if (srv === null) return { ok: false, error: "El campo 'servicios_destacados' debe ser un array de textos." };
    patch.servicios_destacados = srv;
  }

  if (Object.keys(patch).length === 0) {
    return { ok: false, error: "Debes indicar al menos un campo a actualizar." };
  }

  return { ok: true, data: { negocio_slug, negocio_id, patch } };
}

export const MCP_TOOLS = [
  {
    name: "listar_categorias",
    description:
      "Devuelve todas las categorías válidas de Visto en Maps (slug y nombre) para usar en crear_negocio o buscar_negocios.",
    inputSchema: {
      type: "object",
      properties: {
        filtro: {
          type: "string",
          description: "Texto opcional para filtrar categorías por nombre o slug.",
        },
      },
      additionalProperties: false,
    },
  },
  {
    name: "buscar_negocios",
    description:
      "Busca negocios existentes en Visto en Maps por nombre, slug, teléfono o ciudad para comprobar si una ficha ya existe antes de darla de alta.",
    inputSchema: {
      type: "object",
      properties: {
        query: {
          type: "string",
          description: "Texto de búsqueda (nombre, slug, teléfono o ciudad). Mínimo 2 caracteres.",
        },
        categoria_slug: {
          type: "string",
          description: "Slug de categoría opcional para buscar también en el catálogo estático de esa categoría.",
        },
        ciudad: {
          type: "string",
          description: "Ciudad opcional para acotar los resultados.",
        },
        limite: {
          type: "integer",
          description: "Máximo de resultados a devolver (por defecto 15, máximo 50).",
          minimum: 1,
          maximum: 50,
        },
      },
      required: ["query"],
      additionalProperties: false,
    },
  },
  {
    name: "crear_negocio",
    description:
      "Crea y publica directamente en vivo un negocio en Visto en Maps. Valida la categoría, comprueba duplicados, registra la autoría del colaborador y devuelve la URL pública en vivo.",
    inputSchema: {
      type: "object",
      properties: {
        nombre: { type: "string", description: "Nombre comercial del negocio." },
        categoria_slug: {
          type: "string",
          description: "Slug exacto de la categoría (consulta listar_categorias).",
        },
        ciudad: { type: "string", description: "Ciudad del negocio (ej. Madrid, Valencia, Sevilla)." },
        direccion: { type: "string", description: "Dirección postal completa del negocio." },
        barrio: {
          type: "string",
          description: "Barrio o zona (opcional; por defecto 'Centro').",
        },
        codigo_postal: {
          type: "string",
          description: "Código postal español de 5 dígitos (opcional, ej. 28001).",
        },
        telefono: { type: "string", description: "Teléfono de contacto (opcional)." },
        web: { type: "string", description: "URL del sitio web oficial (opcional)." },
        email: { type: "string", description: "Email de contacto del negocio (opcional)." },
        descripcion: {
          type: "string",
          description: "Descripción clara de los servicios y propuesta de valor del negocio (opcional).",
        },
        servicios_destacados: {
          type: "array",
          items: { type: "string" },
          description: "Lista de servicios destacados (opcional, hasta 20).",
        },
        horario: { type: "string", description: "Horario comercial en texto libre (opcional)." },
        google_maps_url: {
          type: "string",
          description: "Enlace a la ficha de Google Maps (opcional).",
        },
        lat: { type: "number", description: "Latitud GPS opcional (-90 a 90)." },
        lng: { type: "number", description: "Longitud GPS opcional (-180 a 180)." },
      },
      required: ["nombre", "categoria_slug", "ciudad", "direccion"],
      additionalProperties: false,
    },
  },
  {
    name: "actualizar_negocio",
    description:
      "Actualiza los datos de un negocio publicado previamente por tu propia clave de colaborador. Solo permite editar fichas creadas con tu clave.",
    inputSchema: {
      type: "object",
      properties: {
        negocio_slug: { type: "string", description: "Slug del negocio a actualizar." },
        negocio_id: { type: "string", description: "UUID del negocio a actualizar (alternativa a negocio_slug)." },
        nombre: { type: "string", description: "Nuevo nombre comercial." },
        categoria_slug: { type: "string", description: "Nuevo slug de categoría válido." },
        ciudad: { type: "string", description: "Nueva ciudad." },
        barrio: { type: "string", description: "Nuevo barrio." },
        direccion: { type: "string", description: "Nueva dirección." },
        codigo_postal: { type: "string", description: "Nuevo código postal de 5 dígitos (junto con direccion)." },
        telefono: { type: "string", description: "Nuevo teléfono." },
        web: { type: "string", description: "Nueva URL web." },
        email: { type: "string", description: "Nuevo email." },
        descripcion: { type: "string", description: "Nueva descripción." },
        servicios_destacados: {
          type: "array",
          items: { type: "string" },
          description: "Nueva lista de servicios destacados.",
        },
        horario: { type: "string", description: "Nuevo horario." },
        google_maps_url: { type: "string", description: "Nuevo enlace de Google Maps." },
        lat: { type: "number", description: "Nueva latitud GPS." },
        lng: { type: "number", description: "Nueva longitud GPS." },
      },
      additionalProperties: false,
    },
  },
  {
    name: "mis_altas",
    description:
      "Lista los negocios recientes creados o actualizados por tu clave de colaborador, con su nombre, categoría, ciudad, URL pública y fecha.",
    inputSchema: {
      type: "object",
      properties: {
        limite: {
          type: "integer",
          description: "Número máximo de registros a devolver (por defecto 20, máximo 100).",
          minimum: 1,
          maximum: 100,
        },
      },
      additionalProperties: false,
    },
  },
];
