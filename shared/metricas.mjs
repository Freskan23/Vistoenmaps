export const TIPOS = [
  "impresion_destacado",
  "impresion_anuncio",
  "visita_ficha",
  "clic_anuncio",
  "clic_telefono",
  "clic_whatsapp",
  "clic_web",
  "alta_vista",
  "alta_busqueda",
  "alta_enviada",
  "reclamacion_enviada",
  "lead_solicitud",
];

const TIPOS_CLIC = new Set(["clic_anuncio", "clic_telefono", "clic_whatsapp", "clic_web"]);
const TIPOS_IMPRESION = new Set(["impresion_destacado", "impresion_anuncio"]);

export function esBot(ua) {
  const texto = String(ua || "").trim().toLowerCase();
  if (texto.length < 8) return true;
  return /bot|spider|crawl|slurp|preview|headless|wget|curl|python-|go-http|semrush|ahrefs|petal|bytespider|gptbot|claudebot|facebookexternalhit/.test(texto);
}

export function rutaValida(ruta) {
  return typeof ruta === "string" && /^\/[a-z0-9][a-z0-9-]{0,80}(\/[a-z0-9][a-z0-9-]{0,80}){0,3}$/.test(ruta);
}

export function sesionValida(sesion) {
  return typeof sesion === "string" && /^[a-zA-Z0-9_-]{8,80}$/.test(sesion);
}

export function eventoValido(evento) {
  if (!evento || typeof evento !== "object") return null;
  if (!TIPOS.includes(evento.tipo) || !rutaValida(evento.ruta)) return null;
  const slot = String(evento.slot || "").slice(0, 80).replace(/[^\w.:-]/g, "");
  return { tipo: evento.tipo, ruta: evento.ruta, slot };
}

export function ctr(clics, impresiones) {
  const c = Number(clics) || 0;
  const i = Number(impresiones) || 0;
  if (i <= 0) return null;
  return Math.round((c / i) * 1000) / 10;
}

function clavePeriodo(dia, periodo) {
  if (periodo === "mes") return String(dia).slice(0, 7);
  if (periodo !== "semana") return String(dia);
  const fecha = new Date(`${dia}T00:00:00Z`);
  const diaSemana = fecha.getUTCDay() || 7;
  fecha.setUTCDate(fecha.getUTCDate() + 4 - diaSemana);
  const inicio = new Date(Date.UTC(fecha.getUTCFullYear(), 0, 1));
  const semana = Math.ceil(((fecha - inicio) / 86400000 + 1) / 7);
  return `${fecha.getUTCFullYear()}-W${String(semana).padStart(2, "0")}`;
}

export function agregar(filas, periodo) {
  const grupos = new Map();
  for (const fila of filas || []) {
    const clave = clavePeriodo(fila.dia, periodo);
    if (!grupos.has(clave)) grupos.set(clave, { periodo: clave, impresiones: 0, clics: 0, visitas: 0, totalEventos: 0, porTipo: {} });
    const grupo = grupos.get(clave);
    const total = Number(fila.total) || 0;
    grupo.totalEventos += total;
    grupo.porTipo[fila.tipo] = (grupo.porTipo[fila.tipo] || 0) + total;
    if (TIPOS_IMPRESION.has(fila.tipo)) grupo.impresiones += total;
    else if (TIPOS_CLIC.has(fila.tipo)) grupo.clics += total;
    else if (fila.tipo === "visita_ficha") grupo.visitas += total;
  }
  return [...grupos.values()]
    .sort((a, b) => a.periodo.localeCompare(b.periodo))
    .map((grupo) => ({ ...grupo, ctr: ctr(grupo.clics, grupo.impresiones) }));
}

export function resumenGlobal(filas) {
  let impresiones = 0;
  let clics = 0;
  let visitas = 0;
  let totalEventos = 0;
  const rutas = new Set();
  const porTipo = {};

  for (const fila of filas || []) {
    const total = Number(fila.total) || 0;
    if (total <= 0) continue;
    totalEventos += total;
    if (fila.ruta) rutas.add(fila.ruta);
    porTipo[fila.tipo] = (porTipo[fila.tipo] || 0) + total;
    if (TIPOS_IMPRESION.has(fila.tipo)) impresiones += total;
    else if (TIPOS_CLIC.has(fila.tipo)) clics += total;
    else if (fila.tipo === "visita_ficha") visitas += total;
  }

  return {
    impresiones,
    clics,
    visitas,
    ctr: ctr(clics, impresiones),
    totalEventos,
    rutasConActividad: rutas.size,
    porTipo,
  };
}

export function rankingRutas(filas) {
  const mapa = new Map();
  for (const fila of filas || []) {
    const ruta = fila.ruta;
    const total = Number(fila.total) || 0;
    if (!ruta || total <= 0) continue;
    if (!mapa.has(ruta)) {
      mapa.set(ruta, { ruta, impresiones: 0, clics: 0, visitas: 0, totalEventos: 0, porTipo: {} });
    }
    const item = mapa.get(ruta);
    item.totalEventos += total;
    item.porTipo[fila.tipo] = (item.porTipo[fila.tipo] || 0) + total;
    if (TIPOS_IMPRESION.has(fila.tipo)) item.impresiones += total;
    else if (TIPOS_CLIC.has(fila.tipo)) item.clics += total;
    else if (fila.tipo === "visita_ficha") item.visitas += total;
  }

  return [...mapa.values()]
    .map((item) => ({ ...item, ctr: ctr(item.clics, item.impresiones) }))
    .sort((a, b) => {
      if (b.visitas !== a.visitas) return b.visitas - a.visitas;
      if (b.impresiones !== a.impresiones) return b.impresiones - a.impresiones;
      if (b.clics !== a.clics) return b.clics - a.clics;
      if (b.totalEventos !== a.totalEventos) return b.totalEventos - a.totalEventos;
      return a.ruta.localeCompare(b.ruta);
    });
}
