import { buffer } from "node:stream/consumers";
import type { VercelRequest, VercelResponse } from "@vercel/node";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import {
  dirigidoAVisto,
  esCorreoVisto,
  hiloPorAsunto,
  idsMensaje,
  listaEmails,
  parsearDireccion,
  textoDesdeHtml,
  valorCabecera,
  variantesMessageId,
} from "../../shared/correo.mjs";
import { verificarFirmaSvix } from "../../shared/correo-firma.mjs";

export const config = { api: { bodyParser: false } };

const URL = process.env.VITE_SUPABASE_URL || "";
const SERVICE = process.env.SUPABASE_SERVICE_ROLE_KEY || "";
const TOPE_TEXTO = 100_000;
const TOPE_HTML = 300_000;

function db(): SupabaseClient | null {
  if (!URL || !SERVICE) return null;
  return createClient(URL, SERVICE, { auth: { persistSession: false, autoRefreshToken: false } });
}

function cabecera(req: VercelRequest, nombre: string): string {
  const valor = req.headers[nombre];
  if (Array.isArray(valor)) return valor[0] || "";
  return valor || "";
}

async function cuerpoCrudo(req: VercelRequest): Promise<string> {
  if (typeof req.body === "string") return req.body;
  if (Buffer.isBuffer(req.body)) return req.body.toString("utf8");
  try {
    const crudo = await Promise.race([
      buffer(req),
      new Promise<Buffer>((_, reject) => setTimeout(() => reject(new Error("cuerpo")), 8000)),
    ]);
    return crudo.toString("utf8");
  } catch {
    return "";
  }
}

type Adjunto = {
  id: string;
  filename: string;
  content_type: string;
  content_disposition: string | null;
  content_id: string | null;
  size: number | null;
};

function adjuntosDe(valor: unknown): Adjunto[] {
  if (!Array.isArray(valor)) return [];
  return valor.slice(0, 20).map((item) => {
    const fila = item && typeof item === "object" ? (item as Record<string, unknown>) : {};
    const size = typeof fila.size === "number" ? fila.size : null;
    return {
      id: String(fila.id || "").slice(0, 80),
      filename: String(fila.filename || fila.name || "adjunto").slice(0, 180),
      content_type: String(fila.content_type || fila.contentType || "").slice(0, 120),
      content_disposition: fila.content_disposition ? String(fila.content_disposition).slice(0, 40) : null,
      content_id: fila.content_id ? String(fila.content_id).slice(0, 180) : null,
      size,
    };
  }).filter((item) => item.id || item.filename);
}

function textoDe(valor: unknown): string {
  return typeof valor === "string" ? valor : "";
}

async function leerRecibido(emailId: string): Promise<{ ok: boolean; transitorio: boolean; datos: Record<string, unknown> | null }> {
  const key = process.env.RESEND_RECEIVING_API_KEY || process.env.RESEND_API_KEY;
  if (!key || !/^[A-Za-z0-9_-]{8,80}$/.test(emailId)) return { ok: false, transitorio: !key, datos: null };
  try {
    const respuesta = await fetch(`https://api.resend.com/emails/receiving/${encodeURIComponent(emailId)}?html_format=cid`, {
      headers: { Authorization: `Bearer ${key}` },
      signal: AbortSignal.timeout(8000),
    });
    if (respuesta.ok) {
      const json = await respuesta.json().catch(() => null);
      const raw = json && typeof json === "object" ? (json as Record<string, unknown>) : null;
      const datos = raw && raw.data && typeof raw.data === "object" ? (raw.data as Record<string, unknown>) : raw;
      return { ok: true, transitorio: false, datos };
    }
    console.error("[correo] resend receiving status", respuesta.status, emailId);
    return { ok: false, transitorio: respuesta.status === 429 || respuesta.status >= 500, datos: null };
  } catch (error) {
    console.error("[correo] resend receiving error", emailId, error instanceof Error ? error.message : String(error));
    return { ok: false, transitorio: true, datos: null };
  }
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return res.status(405).json({ error: "Método no permitido" });

  const secret = process.env.RESEND_WEBHOOK_SECRET || "";
  if (!secret) return res.status(503).json({ error: "Falta RESEND_WEBHOOK_SECRET" });

  const crudo = await cuerpoCrudo(req);
  const firmaOk = verificarFirmaSvix(crudo, {
    id: cabecera(req, "svix-id"),
    timestamp: cabecera(req, "svix-timestamp"),
    signature: cabecera(req, "svix-signature"),
  }, secret);
  if (!firmaOk) return res.status(400).json({ error: "Firma no válida" });

  let evento: Record<string, unknown>;
  try {
    const parsed = JSON.parse(crudo) as unknown;
    if (!parsed || typeof parsed !== "object") return res.status(400).json({ error: "Cuerpo no válido" });
    evento = parsed as Record<string, unknown>;
  } catch {
    return res.status(400).json({ error: "JSON no válido" });
  }

  if (evento.type !== "email.received") return res.status(200).json({ ignored: true });
  const data = evento.data && typeof evento.data === "object" ? evento.data as Record<string, unknown> : {};
  const emailId = String(data.email_id || data.id || "").trim();
  if (!/^[A-Za-z0-9_-]{8,80}$/.test(emailId)) return res.status(400).json({ error: "email_id" });

  const destinatariosPayload = [
    ...listaEmails(data.to),
    ...listaEmails(data.cc),
    ...listaEmails(data.bcc),
  ];
  if (!dirigidoAVisto(destinatariosPayload)) return res.status(200).json({ ignored: true });

  const servicio = db();
  if (!servicio) return res.status(503).json({ error: "falta SUPABASE_SERVICE_ROLE_KEY" });

  const { data: ya } = await servicio.from("vem_correo_mensajes").select("id").eq("resend_id", emailId).maybeSingle();
  if (ya) return res.status(200).json({ ok: true, duplicate: true });

  const lectura = await leerRecibido(emailId);
  const completo = lectura.datos;
  const payloadTieneCuerpo = Boolean(textoDe(data.text) || textoDe(data.html) || textoDe(data.body));
  if (!completo && lectura.transitorio && !payloadTieneCuerpo) {
    return res.status(503).json({ error: "No se ha podido leer el correo en Resend" });
  }

  const fuente = completo || data;
  const headers = fuente.headers ?? data.headers;
  const desde = parsearDireccion(textoDe(fuente.from) || textoDe(data.from) || valorCabecera(headers, "from"));
  const para = listaEmails(fuente.to ?? data.to);
  const cc = listaEmails(fuente.cc ?? data.cc);
  const bcc = listaEmails(fuente.bcc ?? data.bcc);
  const receivedFor = listaEmails(fuente.received_for);
  if (!dirigidoAVisto([...para, ...cc, ...bcc, ...receivedFor, ...destinatariosPayload])) {
    return res.status(200).json({ ignored: true });
  }

  const asunto = (textoDe(fuente.subject) || textoDe(data.subject) || valorCabecera(headers, "subject") || "(sin asunto)").replace(/[\r\n]+/g, " ").trim().slice(0, 500);
  let texto = (textoDe(fuente.text) || textoDe(data.text)).replace(/\0/g, "").slice(0, TOPE_TEXTO);
  let html = (textoDe(fuente.html) || textoDe(data.html)).replace(/\0/g, "").slice(0, TOPE_HTML);
  if (!texto && html) texto = textoDesdeHtml(html).slice(0, TOPE_TEXTO);
  const messageId = (textoDe(fuente.message_id) || valorCabecera(headers, "message-id") || idsMensaje(valorCabecera(headers, "message-id"))[0] || "").trim().slice(0, 500);
  const inReplyTo = (valorCabecera(headers, "in-reply-to") || textoDe(fuente.in_reply_to) || "").trim().slice(0, 500);
  const references = [...new Set([
    ...idsMensaje(valorCabecera(headers, "references")),
    ...idsMensaje(fuente.references),
    ...idsMensaje(inReplyTo),
  ])].slice(0, 50);
  const candidatos = [...new Set([
    ...variantesMessageId(inReplyTo),
    ...references.flatMap((id) => variantesMessageId(id)),
  ])].filter(Boolean).slice(0, 80);

  const externo = !esCorreoVisto(desde.email)
    ? desde
    : [...listaEmails(fuente.reply_to), ...para, ...cc].map((email) => parsearDireccion(email)).find((dir) => dir.email && !esCorreoVisto(dir.email)) || desde;
  const contactoEmail = (externo.email || desde.email || "desconocido").slice(0, 320);
  const contactoNombre = (externo.nombre || desde.nombre || "").slice(0, 120);
  const marca = new Date(textoDe(fuente.created_at) || textoDe(data.created_at));
  const creado = Number.isNaN(marca.getTime()) ? new Date().toISOString() : marca.toISOString();

  let hiloId: string | null = null;
  if (candidatos.length) {
    const { data: coincidencias } = await servicio
      .from("vem_correo_mensajes")
      .select("hilo_id")
      .in("message_id", candidatos)
      .limit(1);
    hiloId = coincidencias?.[0]?.hilo_id || null;
  }
  if (!hiloId && contactoEmail) {
    const { data: hilos } = await servicio
      .from("vem_correo_hilos")
      .select("id,asunto")
      .eq("contacto_email", contactoEmail)
      .order("ultimo_mensaje_at", { ascending: false })
      .limit(40);
    hiloId = hiloPorAsunto(hilos || [], asunto);
  }

  let hiloNuevo = false;
  if (!hiloId) {
    const { data: creadoHilo, error } = await servicio.from("vem_correo_hilos").insert({
      asunto,
      contacto_email: contactoEmail,
      contacto_nombre: contactoNombre || null,
      ultimo_mensaje_at: creado,
      no_leidos: 0,
      archivado: false,
    }).select("id").single();
    if (error || !creadoHilo) return res.status(500).json({ error: "No se ha creado el hilo" });
    hiloId = creadoHilo.id;
    hiloNuevo = true;
  }

  const { error: errorMensaje } = await servicio.from("vem_correo_mensajes").insert({
    hilo_id: hiloId,
    direccion: "entrante",
    de_email: desde.email || null,
    de_nombre: desde.nombre || null,
    para_emails: para,
    cc_emails: cc,
    asunto,
    texto: texto || null,
    html: html || null,
    message_id: messageId || null,
    in_reply_to: inReplyTo || null,
    references_ids: references,
    resend_id: emailId,
    adjuntos: adjuntosDe(fuente.attachments ?? data.attachments),
    leido: false,
    created_at: creado,
  });

  if (errorMensaje) {
    if (errorMensaje.code === "23505") {
      if (hiloNuevo && hiloId) await servicio.from("vem_correo_hilos").delete().eq("id", hiloId);
      return res.status(200).json({ ok: true, duplicate: true });
    }
    if (hiloNuevo && hiloId) await servicio.from("vem_correo_hilos").delete().eq("id", hiloId);
    return res.status(500).json({ error: "No se ha guardado el mensaje" });
  }

  const { data: hiloActual } = await servicio.from("vem_correo_hilos").select("no_leidos,asunto").eq("id", hiloId).maybeSingle();
  await servicio.from("vem_correo_hilos").update({
    no_leidos: (hiloActual?.no_leidos || 0) + 1,
    ultimo_mensaje_at: creado,
    archivado: false,
    asunto: hiloActual?.asunto || asunto,
    contacto_email: contactoEmail,
    contacto_nombre: contactoNombre || null,
  }).eq("id", hiloId);

  const { error: aviso } = await servicio.from("notificaciones_admin").insert({
    tipo: "correo",
    mensaje: `Nuevo correo de ${contactoNombre || contactoEmail}: ${asunto}`.slice(0, 300),
    datos: { hilo_id: hiloId, email: contactoEmail, asunto },
    leida: false,
  });
  if (aviso) console.error("[correo] notificacion", aviso.code || aviso.message);

  return res.status(200).json({ ok: true, hiloId });
}
