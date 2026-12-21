// Utilidades puras de frescura de fichas (cliente y servidor)
export const DIAS_FRESCURA = 90;
export const DIAS_CADUCIDAD_ENLACE = 30;
const DIA_MS = 24 * 60 * 60 * 1000;
const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sept", "oct", "nov", "dic"];

function aFecha(valor) {
  if (!valor) return null;
  const d = valor instanceof Date ? valor : new Date(valor);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function estadoFrescura(confirmadoAt, ahora = new Date()) {
  const d = aFecha(confirmadoAt);
  if (!d) return { estado: "pendiente", dias: null };
  const dias = Math.max(0, Math.floor((aFecha(ahora).getTime() - d.getTime()) / DIA_MS));
  return { estado: dias < DIAS_FRESCURA ? "al_dia" : "revisar", dias };
}

export function textoHaceDias(dias) {
  if (dias === 0) return "hoy";
  if (dias === 1) return "hace 1 día";
  return "hace " + dias + " días";
}

export function etiquetaFrescura(confirmadoAt, ahora = new Date()) {
  const { estado, dias } = estadoFrescura(confirmadoAt, ahora);
  if (estado === "pendiente") return "Pendiente de confirmar";
  if (estado === "al_dia") return "Al día · confirmado " + textoHaceDias(dias);
  return "Conviene revisar · confirmado " + textoHaceDias(dias);
}

export function etiquetaMesAno(fecha) {
  const d = aFecha(fecha);
  if (!d) return "";
  const p = new Intl.DateTimeFormat("es-ES", { timeZone: "Europe/Madrid", year: "numeric", month: "numeric" }).formatToParts(d);
  const mes = Number(p.find((x) => x.type === "month")?.value || d.getUTCMonth() + 1);
  const ano = p.find((x) => x.type === "year")?.value || String(d.getUTCFullYear());
  return MESES[mes - 1] + " " + ano;
}

export function etiquetaPublicaFrescura(confirmadoAt) {
  const m = etiquetaMesAno(confirmadoAt);
  return m ? "Datos confirmados por el propietario · " + m : "";
}

export function rutaFichaNegocio(n) {
  if (!n || !n.categoria_slug || !n.ciudad_slug || !n.slug) return "";
  return "/" + [n.categoria_slug, n.ciudad_slug, n.barrio_slug || "centro", n.slug].join("/");
}
