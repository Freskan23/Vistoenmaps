import { CATEGORIAS_MCP, slugify } from "./categorias-mcp.mjs";

export const MAX_FILAS_LOTE = 300;
export const MAX_LOTES_HORA = 10;

export const PLANTILLA_COLUMNAS = [
  {
    key: "nombre",
    label: "nombre",
    obligatorio: true,
    ejemplo: "Ejemplo Cerrajería Centro",
    descripcion: "Nombre comercial exacto del negocio",
  },
  {
    key: "categoria_slug",
    label: "categoria_slug",
    obligatorio: true,
    ejemplo: "cerrajeros",
    descripcion: "Slug o nombre de categoría (ej. cerrajeros, dentistas, control-plagas)",
  },
  {
    key: "ciudad",
    label: "ciudad",
    obligatorio: true,
    ejemplo: "Madrid",
    descripcion: "Ciudad o municipio donde presta servicio",
  },
  {
    key: "direccion",
    label: "direccion",
    obligatorio: true,
    ejemplo: "Calle Mayor 12",
    descripcion: "Calle y número del establecimiento",
  },
  {
    key: "codigo_postal",
    label: "codigo_postal",
    obligatorio: false,
    ejemplo: "28013",
    descripcion: "Código postal español de 5 dígitos",
  },
  {
    key: "barrio",
    label: "barrio",
    obligatorio: false,
    ejemplo: "Centro",
    descripcion: "Barrio o zona (por defecto Centro)",
  },
  {
    key: "telefono",
    label: "telefono",
    obligatorio: false,
    ejemplo: "910 123 456",
    descripcion: "Teléfono de contacto del negocio",
  },
  {
    key: "web",
    label: "web",
    obligatorio: false,
    ejemplo: "https://ejemplo-cerrajeria.es",
    descripcion: "Web oficial (https:// opcional)",
  },
  {
    key: "email",
    label: "email",
    obligatorio: false,
    ejemplo: "hola@ejemplo-cerrajeria.es",
    descripcion: "Correo de contacto del negocio",
  },
  {
    key: "horario",
    label: "horario",
    obligatorio: false,
    ejemplo: "L-V 09:00-20:00 | S 10:00-14:00",
    descripcion: "Horario comercial en texto libre",
  },
  {
    key: "descripcion",
    label: "descripcion",
    obligatorio: false,
    ejemplo: "Apertura de puertas 24h, cambio de bombines antibumping y cerraduras de seguridad.",
    descripcion: "Descripción de servicios y propuesta de valor (máx. 2000 caracteres)",
  },
  {
    key: "servicios_destacados",
    label: "servicios_destacados",
    obligatorio: false,
    ejemplo: "Apertura 24h|Cambio de bombín|Cerraduras antibumping",
    descripcion: "Lista de servicios separados por | (máx. 20)",
  },
  {
    key: "google_maps_url",
    label: "google_maps_url",
    obligatorio: false,
    ejemplo: "",
    descripcion: "Enlace a la ficha de Google Maps (extrae coordenadas si las incluye)",
  },
  {
    key: "lat",
    label: "lat",
    obligatorio: false,
    ejemplo: "",
    descripcion: "Latitud GPS opcional (-90 a 90)",
  },
  {
    key: "lng",
    label: "lng",
    obligatorio: false,
    ejemplo: "",
    descripcion: "Longitud GPS opcional (-180 a 180)",
  },
];

const HEADER_ALIASES = {
  nombre: "nombre",
  nombre_negocio: "nombre",
  negocio: "nombre",
  empresa: "nombre",
  razon_social: "nombre",
  title: "nombre",
  name: "nombre",

  categoria: "categoria_slug",
  categoria_slug: "categoria_slug",
  sector: "categoria_slug",
  category: "categoria_slug",
  actividad: "categoria_slug",

  ciudad: "ciudad",
  localidad: "ciudad",
  municipio: "ciudad",
  poblacion: "ciudad",
  city: "ciudad",

  direccion: "direccion",
  calle: "direccion",
  domicilio: "direccion",
  address: "direccion",

  codigo_postal: "codigo_postal",
  cp: "codigo_postal",
  cod_postal: "codigo_postal",
  postal_code: "codigo_postal",
  zip: "codigo_postal",

  barrio: "barrio",
  zona: "barrio",
  distrito: "barrio",
  neighborhood: "barrio",

  telefono: "telefono",
  tel: "telefono",
  tfno: "telefono",
  movil: "telefono",
  phone: "telefono",

  web: "web",
  website: "web",
  sitio_web: "web",
  pagina_web: "web",
  url: "web",

  email: "email",
  correo: "email",
  correo_electronico: "email",
  mail: "email",

  horario: "horario",
  horarios: "horario",
  hours: "horario",
  opening_hours: "horario",

  descripcion: "descripcion",
  desc: "descripcion",
  resumen: "descripcion",
  description: "descripcion",

  servicios_destacados: "servicios_destacados",
  servicios: "servicios_destacados",
  services: "servicios_destacados",

  google_maps_url: "google_maps_url",
  url_google_maps: "google_maps_url",
  google_maps: "google_maps_url",
  maps_url: "google_maps_url",
  maps: "google_maps_url",

  lat: "lat",
  latitud: "lat",
  latitude: "lat",

  lng: "lng",
  lon: "lng",
  longitud: "lng",
  longitude: "lng",
};

const CATEGORIAS_BY_SLUG = new Map(CATEGORIAS_MCP.map((c) => [c.slug, c]));
const CATEGORIAS_BY_NORM = new Map();
for (const c of CATEGORIAS_MCP) {
  CATEGORIAS_BY_NORM.set(c.slug, c.slug);
  CATEGORIAS_BY_NORM.set(slugify(c.nombre), c.slug);
}

function normalizarClaveHeader(raw) {
  return String(raw || "")
    .replace(/^\uFEFF/, "")
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

function limpiarTexto(valor, maxLen = 240) {
  if (valor === undefined || valor === null) return "";
  return String(valor).replace(/\s+/g, " ").trim().slice(0, maxLen);
}

export function normalizarTelefonoDigitos(valor) {
  const dig = String(valor || "").replace(/\D/g, "");
  if (dig.startsWith("34") && dig.length === 11) return dig.slice(2);
  return dig;
}

export function normalizarHostWeb(valor) {
  const bruto = String(valor || "").trim();
  if (!bruto) return "";
  try {
    const conProto = /^https?:\/\//i.test(bruto) ? bruto : "https://" + bruto;
    const u = new URL(conProto);
    return u.hostname.toLowerCase().replace(/^www\./, "");
  } catch {
    return "";
  }
}

function normalizarUrl(valor) {
  const limpio = limpiarTexto(valor, 500);
  if (!limpio) return "";
  const conProto = /^https?:\/\//i.test(limpio) ? limpio : "https://" + limpio;
  try {
    const u = new URL(conProto);
    if (u.protocol !== "http:" && u.protocol !== "https:") return null;
    if (!u.hostname || !u.hostname.includes(".")) return null;
    return u.toString();
  } catch {
    return null;
  }
}

function normalizarEmail(valor) {
  const limpio = limpiarTexto(valor, 160).toLowerCase();
  if (!limpio) return "";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(limpio)) return null;
  return limpio;
}

function normalizarNumero(valor, min, max) {
  if (valor === undefined || valor === null || String(valor).trim() === "") return undefined;
  const n = Number(String(valor).trim().replace(",", "."));
  if (!Number.isFinite(n) || n < min || n > max) return null;
  return n;
}

function extraerDeGoogleMaps(url) {
  const texto = String(url || "").trim();
  if (!texto) return {};
  const placeId =
    texto.match(/[?&]query_place_id=([^&#]+)/i)?.[1] ||
    texto.match(/place_id[:=]([A-Za-z0-9_-]+)/)?.[1] ||
    undefined;
  const pin = texto.match(/!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/);
  const vista = texto.match(/@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/);
  const qll = texto.match(/[?&]ll=(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/);
  const coords = pin || qll || vista;
  const lat = coords ? normalizarNumero(coords[1], -90, 90) : undefined;
  const lng = coords ? normalizarNumero(coords[2], -180, 180) : undefined;
  return {
    place_id: placeId || undefined,
    lat: typeof lat === "number" ? lat : undefined,
    lng: typeof lng === "number" ? lng : undefined,
  };
}

function componerDireccion(direccion, codigoPostal, ciudad) {
  const base = limpiarTexto(direccion, 240);
  const cp = limpiarTexto(codigoPostal, 12);
  const cd = limpiarTexto(ciudad, 100);
  if (!cp) return base;
  if (base.includes(cp)) return base;
  const sufijo = cd && !base.toLowerCase().includes(cd.toLowerCase()) ? cp + " " + cd : cp;
  return (base + ", " + sufijo).slice(0, 260);
}

export function resolverCategoriaSlug(valor) {
  const raw = limpiarTexto(valor, 120);
  if (!raw) return { slug: null, sugerencias: [] };
  const lower = raw.toLowerCase();
  if (CATEGORIAS_BY_SLUG.has(lower)) return { slug: lower, sugerencias: [] };
  const norm = slugify(raw);
  if (CATEGORIAS_BY_NORM.has(norm)) {
    return { slug: CATEGORIAS_BY_NORM.get(norm), sugerencias: [] };
  }
  const sugerencias = CATEGORIAS_MCP.filter(
    (c) => c.slug.includes(norm) || norm.includes(c.slug) || slugify(c.nombre).includes(norm),
  )
    .slice(0, 3)
    .map((c) => c.slug);
  return { slug: null, sugerencias };
}

function escaparCeldaCsv(valor, sep = ";") {
  const s = String(valor ?? "");
  if (s.includes(sep) || s.includes('"') || s.includes("\n") || s.includes("\r")) {
    return '"' + s.replace(/"/g, '""') + '"';
  }
  return s;
}

export function generarPlantillaCsv() {
  const sep = ";";
  const header = PLANTILLA_COLUMNAS.map((c) => escaparCeldaCsv(c.label, sep)).join(sep);
  const ejemplo = PLANTILLA_COLUMNAS.map((c) => escaparCeldaCsv(c.ejemplo, sep)).join(sep);
  return "\uFEFF" + header + "\r\n" + ejemplo + "\r\n";
}

export function detectarSeparadorCsv(texto) {
  const limpio = String(texto || "").replace(/^\uFEFF/, "");
  const primeraLinea = limpio.split(/\r?\n/).find((l) => l.trim().length > 0) || "";
  let enComillas = false;
  const conteo = { ";": 0, ",": 0, "\t": 0 };
  for (let i = 0; i < primeraLinea.length; i++) {
    const ch = primeraLinea[i];
    if (ch === '"') {
      if (enComillas && primeraLinea[i + 1] === '"') {
        i++;
      } else {
        enComillas = !enComillas;
      }
    } else if (!enComillas && ch in conteo) {
      conteo[ch]++;
    }
  }
  if (conteo[";"] >= conteo[","] && conteo[";"] >= conteo["\t"] && conteo[";"] > 0) return ";";
  if (conteo["\t"] > conteo[","] && conteo["\t"] > 0) return "\t";
  return ",";
}

export function parsearCsvTexto(texto) {
  const limpio = String(texto || "").replace(/^\uFEFF/, "");
  if (!limpio.trim()) return [];
  const sep = detectarSeparadorCsv(limpio);
  const filas = [];
  let fila = [];
  let celda = "";
  let enComillas = false;

  for (let i = 0; i < limpio.length; i++) {
    const ch = limpio[i];
    if (enComillas) {
      if (ch === '"') {
        if (limpio[i + 1] === '"') {
          celda += '"';
          i++;
        } else {
          enComillas = false;
        }
      } else {
        celda += ch;
      }
    } else {
      if (ch === '"') {
        enComillas = true;
      } else if (ch === sep) {
        fila.push(celda);
        celda = "";
      } else if (ch === "\r") {
        if (limpio[i + 1] === "\n") i++;
        fila.push(celda);
        celda = "";
        if (fila.some((c) => c.trim() !== "")) filas.push(fila);
        fila = [];
      } else if (ch === "\n") {
        fila.push(celda);
        celda = "";
        if (fila.some((c) => c.trim() !== "")) filas.push(fila);
        fila = [];
      } else {
        celda += ch;
      }
    }
  }
  fila.push(celda);
  if (fila.some((c) => c.trim() !== "")) filas.push(fila);
  return filas;
}

export function mapearCabeceras(headers) {
  return (headers || []).map((h) => {
    const norm = normalizarClaveHeader(h);
    return HEADER_ALIASES[norm] || null;
  });
}

export function filasDesdeMatriz(matriz) {
  if (!Array.isArray(matriz) || matriz.length < 2) {
    return {
      ok: false,
      error: "El archivo debe incluir una fila de cabeceras y al menos una fila de datos.",
      filas: [],
      columnasDetectadas: [],
    };
  }
  const cabecerasRaw = matriz[0];
  const mapeo = mapearCabeceras(cabecerasRaw);
  const columnasDetectadas = mapeo.filter(Boolean);
  const obligatorias = ["nombre", "categoria_slug", "ciudad", "direccion"];
  const faltantes = obligatorias.filter((k) => !columnasDetectadas.includes(k));
  if (faltantes.length > 0) {
    return {
      ok: false,
      error:
        "Faltan columnas obligatorias en la cabecera: " +
        faltantes.join(", ") +
        ". Descarga la plantilla CSV para usar el formato correcto.",
      filas: [],
      columnasDetectadas,
    };
  }

  const filas = [];
  for (let i = 1; i < matriz.length; i++) {
    const row = matriz[i] || [];
    if (!row.some((c) => String(c ?? "").trim() !== "")) continue;
    const obj = {};
    for (let j = 0; j < mapeo.length; j++) {
      const key = mapeo[j];
      if (!key) continue;
      const val = row[j] !== undefined && row[j] !== null ? String(row[j]).trim() : "";
      if (val !== "" || obj[key] === undefined) {
        obj[key] = val;
      }
    }
    filas.push(obj);
  }
  return { ok: true, filas, columnasDetectadas };
}

function normalizarServiciosInput(valor) {
  if (valor === undefined || valor === null) return [];
  if (Array.isArray(valor)) {
    return valor.map((v) => limpiarTexto(v, 80)).filter(Boolean).slice(0, 20);
  }
  const s = String(valor).trim();
  if (!s) return [];
  const sep = s.includes("|") ? "|" : s.includes(";") ? ";" : ",";
  return s
    .split(sep)
    .map((v) => limpiarTexto(v, 80))
    .filter(Boolean)
    .slice(0, 20);
}

export function normalizarFilaAgencia(raw, numeroFila) {
  const errores = [];
  const avisos = [];

  if (!raw || typeof raw !== "object") {
    return { fila: numeroFila, ok: false, data: null, errores: ["Fila vacía o mal formada."], avisos };
  }

  const nombre = limpiarTexto(raw.nombre, 160);
  if (!nombre || nombre.length < 2) {
    errores.push("Falta 'nombre' (mínimo 2 caracteres).");
  }

  const catRes = resolverCategoriaSlug(raw.categoria_slug ?? raw.categoria);
  if (!catRes.slug) {
    const sug = catRes.sugerencias.length > 0 ? " ¿Quizás: " + catRes.sugerencias.join(", ") + "?" : "";
    errores.push("Categoría no válida ('" + limpiarTexto(raw.categoria_slug ?? raw.categoria, 60) + "')." + sug);
  }

  const ciudad = limpiarTexto(raw.ciudad, 100);
  const ciudad_slug = ciudad ? slugify(ciudad) : "";
  if (!ciudad || ciudad.length < 2 || !ciudad_slug) {
    errores.push("Falta 'ciudad' válida.");
  }

  const direccionRaw = limpiarTexto(raw.direccion, 240);
  if (!direccionRaw || direccionRaw.length < 4) {
    errores.push("Falta 'direccion' (mínimo 4 caracteres).");
  }

  const codigo_postal = limpiarTexto(raw.codigo_postal, 12);
  if (codigo_postal && !/^[0-9]{5}$/.test(codigo_postal)) {
    errores.push("El 'codigo_postal' debe tener 5 dígitos (ej. 28013).");
  }

  const web = normalizarUrl(raw.web);
  if (web === null) {
    errores.push("La 'web' no tiene un formato de URL válido.");
  }

  const google_maps_url = normalizarUrl(raw.google_maps_url);
  if (google_maps_url === null) {
    errores.push("El enlace 'google_maps_url' no es una URL válida.");
  }

  const email = normalizarEmail(raw.email);
  if (email === null) {
    errores.push("El 'email' no tiene un formato válido.");
  }

  let lat = normalizarNumero(raw.lat, -90, 90);
  if (lat === null) {
    errores.push("'lat' debe ser un número entre -90 y 90.");
  }
  let lng = normalizarNumero(raw.lng, -180, 180);
  if (lng === null) {
    errores.push("'lng' debe ser un número entre -180 y 180.");
  }

  const mapsInfo = google_maps_url ? extraerDeGoogleMaps(google_maps_url) : {};
  if (lat === undefined && mapsInfo.lat !== undefined) lat = mapsInfo.lat;
  if (lng === undefined && mapsInfo.lng !== undefined) lng = mapsInfo.lng;

  const telefono = limpiarTexto(raw.telefono, 40);
  const descripcion = limpiarTexto(raw.descripcion, 2000);
  const horario = limpiarTexto(raw.horario, 300);
  const barrio = limpiarTexto(raw.barrio, 100);
  const barrio_slug = barrio ? slugify(barrio) || "centro" : "centro";
  const barrio_nombre = barrio || "Centro";
  const servicios_destacados = normalizarServiciosInput(raw.servicios_destacados);

  if (!telefono && !web) {
    avisos.push("Sin teléfono ni web: añadir al menos uno mejora la conversión y la calidad del feed.");
  }
  if (!horario) {
    avisos.push("Sin horario comercial (recomendado para visibilidad en Google).");
  }
  if (!descripcion) {
    avisos.push("Sin descripción de servicios.");
  }
  if (/^ejemplo\b/i.test(nombre) || (web && web.includes("ejemplo-cerrajeria.es"))) {
    avisos.push("Parece la fila de ejemplo de la plantilla; revísala o elimínala antes de importar.");
  }

  if (errores.length > 0) {
    return { fila: numeroFila, ok: false, data: null, errores, avisos };
  }

  const baseSlug = slugify(nombre);
  const slug = baseSlug.endsWith("-" + ciudad_slug) ? baseSlug : slugify(nombre + "-" + ciudad);
  if (!slug) {
    return { fila: numeroFila, ok: false, data: null, errores: ["No se pudo generar un slug válido."], avisos };
  }

  const direccion = componerDireccion(direccionRaw, codigo_postal, ciudad);

  return {
    fila: numeroFila,
    ok: true,
    errores: [],
    avisos,
    data: {
      slug,
      nombre,
      categoria_slug: catRes.slug,
      ciudad_slug,
      ciudad_nombre: ciudad,
      barrio_slug,
      barrio_nombre,
      direccion,
      telefono: telefono || null,
      web: web || null,
      email: email || null,
      descripcion: descripcion || null,
      servicios_destacados,
      horario: horario || null,
      url_google_maps: google_maps_url || null,
      place_id: mapsInfo.place_id || null,
      lat: typeof lat === "number" ? lat : null,
      lng: typeof lng === "number" ? lng : null,
    },
  };
}

export function analizarLoteFilas(filasCrudas, maxFilas = MAX_FILAS_LOTE) {
  const lista = Array.isArray(filasCrudas) ? filasCrudas : [];
  const truncado = lista.length > maxFilas;
  const recortadas = truncado ? lista.slice(0, maxFilas) : lista;

  const vistosSlug = new Set();
  const vistosClave = new Set();
  const vistosTel = new Set();

  const filas = [];
  let validas = 0;
  let conErrores = 0;
  let conAvisos = 0;
  let duplicadosArchivo = 0;

  for (let i = 0; i < recortadas.length; i++) {
    const res = normalizarFilaAgencia(recortadas[i], i + 2);
    if (!res.ok || !res.data) {
      conErrores++;
      filas.push({ ...res, estado: "error" });
      continue;
    }

    const d = res.data;
    const claveNombre = d.categoria_slug + "|" + d.ciudad_slug + "|" + slugify(d.nombre);
    const telDig = normalizarTelefonoDigitos(d.telefono);
    const claveTel = telDig.length >= 9 ? d.categoria_slug + "|" + d.ciudad_slug + "|" + telDig : "";

    if (vistosSlug.has(d.slug) || vistosClave.has(claveNombre) || (claveTel && vistosTel.has(claveTel))) {
      duplicadosArchivo++;
      filas.push({
        ...res,
        ok: false,
        estado: "duplicado_archivo",
        errores: ["Fila duplicada dentro del mismo archivo."],
      });
      continue;
    }

    vistosSlug.add(d.slug);
    vistosClave.add(claveNombre);
    if (claveTel) vistosTel.add(claveTel);

    validas++;
    if (res.avisos.length > 0) conAvisos++;
    filas.push({ ...res, estado: "valida" });
  }

  return {
    filas,
    truncado,
    totalOriginal: lista.length,
    resumen: {
      total: filas.length,
      validas,
      conErrores,
      conAvisos,
      duplicadosArchivo,
    },
  };
}
