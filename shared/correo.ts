/** Utilidades del buzón manual. Sin Node ni secretos: las usa la API y la interfaz. */

const PREFIJO_ASUNTO = /^(re|rv|fwd|fw|enc|aw|wg|rif|tr|antw)\s*:\s*/i;

export function normAsunto(asunto: string): string {
  let texto = asunto.replace(/[\r\n]+/g, " ").replace(/\s+/g, " ").trim();
  let previo = "";
  while (texto && texto !== previo) {
    previo = texto;
    texto = texto.replace(PREFIJO_ASUNTO, "").trim();
  }
  return texto.toLowerCase();
}

export function asuntoRespuesta(asunto: string): string {
  const limpio = asunto.replace(/[\r\n]+/g, " ").replace(/\s+/g, " ").trim();
  if (/^(re|rv)\s*:/i.test(limpio)) return limpio.slice(0, 180);
  return `Re: ${limpio}`.slice(0, 180);
}

export function parsearDireccion(raw: string): { email: string; nombre: string } {
  const texto = raw.replace(/[\r\n]+/g, " ").trim();
  const conNombre = texto.match(/^(.*?)<\s*([^<>\s]+@[^<>\s]+)\s*>\s*$/);
  if (conNombre) {
    const nombre = conNombre[1].replace(/^["'\s]+|["'\s]+$/g, "").trim();
    return { email: conNombre[2].toLowerCase(), nombre: nombre.slice(0, 120) };
  }
  const suelto = texto.match(/[^\s<>"']+@[^\s<>"']+\.[^\s<>"']+/);
  return { email: (suelto ? suelto[0] : "").toLowerCase(), nombre: "" };
}

export function esCorreoVisto(email: string): boolean {
  return email.trim().toLowerCase().endsWith("@vistoenmaps.com");
}

export function listaEmails(valor: unknown): string[] {
  const partes = Array.isArray(valor) ? valor : typeof valor === "string" ? valor.split(",") : [];
  const salida: string[] = [];
  for (const parte of partes) {
    const { email } = parsearDireccion(String(parte ?? ""));
    if (email.includes("@") && email.length <= 320) salida.push(email);
  }
  return salida;
}

export function dirigidoAVisto(direcciones: string[]): boolean {
  return direcciones.some((email) => esCorreoVisto(email));
}

export function idsMensaje(valor: unknown): string[] {
  if (Array.isArray(valor)) return valor.flatMap((item) => idsMensaje(item));
  if (typeof valor !== "string") return [];
  const entreAngulos = valor.match(/<[^<>\s]+>/g);
  if (entreAngulos?.length) return entreAngulos.slice(0, 50);
  return valor
    .split(/\s+/)
    .map((parte) => parte.trim())
    .filter((parte) => parte.includes("@"))
    .slice(0, 50);
}

export function variantesMessageId(id: string): string[] {
  const texto = id.trim();
  if (!texto) return [];
  const interior = texto.replace(/^<|>$/g, "");
  return [...new Set([texto, `<${interior}>`, interior])];
}

export function valorCabecera(headers: unknown, nombre: string): string {
  if (!headers) return "";
  if (Array.isArray(headers)) {
    const encontrada = headers.find((item) => {
      if (!item || typeof item !== "object") return false;
      return String((item as { name?: string }).name || "").toLowerCase() === nombre.toLowerCase();
    }) as { value?: unknown } | undefined;
    return encontrada ? String(encontrada.value || "") : "";
  }
  if (typeof headers === "object") {
    const registro = headers as Record<string, unknown>;
    const clave = Object.keys(registro).find((key) => key.toLowerCase() === nombre.toLowerCase());
    const valor = clave ? registro[clave] : "";
    if (typeof valor === "string") return valor;
    if (Array.isArray(valor)) return valor.map(String).join(" ");
  }
  return "";
}

export function hiloPorAsunto(hilos: { id: string; asunto: string | null }[], asunto: string): string | null {
  const normalizado = normAsunto(asunto);
  if (!normalizado) return null;
  return hilos.find((hilo) => normAsunto(hilo.asunto || "") === normalizado)?.id || null;
}

export function escaparHtml(valor: string): string {
  return valor
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function htmlDeTexto(texto: string): string {
  const cuerpo = escaparHtml(texto).replace(/\n/g, "<br>");
  return `<div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.6;color:#102d43">${cuerpo}</div><p style="font-family:Arial,Helvetica,sans-serif;font-size:13px;line-height:1.5;color:#64788a">Visto en Maps<br>hola@vistoenmaps.com</p>`;
}

export function textoDesdeHtml(html: string): string {
  return html
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/p>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&#39;/gi, "'")
    .replace(/&quot;/gi, '"')
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/[ \t]{2,}/g, " ")
    .trim();
}

export function snippetCorreo(texto: string): string {
  return texto.replace(/\s+/g, " ").trim().slice(0, 140);
}
