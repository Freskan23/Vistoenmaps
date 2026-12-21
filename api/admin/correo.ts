import { randomUUID } from "node:crypto";
import type { VercelRequest, VercelResponse } from "@vercel/node";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { asuntoRespuesta, htmlDeTexto, snippetCorreo, variantesMessageId } from "../../shared/correo.mjs";

const URL = process.env.VITE_SUPABASE_URL || "";
const ANON = process.env.VITE_SUPABASE_ANON_KEY || "";
const SERVICE = process.env.SUPABASE_SERVICE_ROLE_KEY || "";
const DESDE = "Visto en Maps <hola@vistoenmaps.com>";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function db(): SupabaseClient | null {
  if (!URL || !SERVICE) return null;
  return createClient(URL, SERVICE, { auth: { persistSession: false, autoRefreshToken: false } });
}

async function acceso(token: string): Promise<200 | 401 | 403> {
  if (!token || !URL || !ANON) return 401;
  const publico = createClient(URL, ANON, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data } = await publico.auth.getUser(token);
  if (!data.user) return 401;
  const servicio = db();
  if (!servicio) return 401;
  const { data: perfil } = await servicio.from("profiles").select("rol").eq("id", data.user.id).maybeSingle();
  return perfil?.rol === "admin" ? 200 : 403;
}

function query(req: VercelRequest, nombre: string): string {
  const valor = req.query[nombre];
  return (Array.isArray(valor) ? valor[0] : valor) || "";
}

function emailsDe(valor: unknown, max: number): string[] {
  const lista = Array.isArray(valor) ? valor : typeof valor === "string" ? valor.split(/[,\s;]+/) : [];
  const salida: string[] = [];
  for (const item of lista) {
    const email = String(item || "").trim().toLowerCase().replace(/[\r\n]/g, "");
    if (!email) continue;
    if (!EMAIL.test(email) || email.length > 320) continue;
    if (!salida.includes(email)) salida.push(email);
    if (salida.length >= max) break;
  }
  return salida;
}

async function noLeidos(servicio: SupabaseClient): Promise<number> {
  const { data } = await servicio.from("vem_correo_hilos").select("no_leidos").eq("archivado", false).gt("no_leidos", 0);
  return (data || []).reduce((suma, fila) => suma + (Number(fila.no_leidos) || 0), 0);
}

type Msg = {
  hilo_id: string;
  texto: string | null;
  direccion: string;
  created_at: string;
  message_id: string | null;
  references_ids: string[] | null;
};

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader("Cache-Control", "no-store");
  const servicio = db();
  if (!servicio) return res.status(503).json({ error: "falta SUPABASE_SERVICE_ROLE_KEY" });
  const token = String(req.headers.authorization || "").replace(/^Bearer /, "");
  const permiso = await acceso(token);
  if (permiso !== 200) return res.status(permiso).json({ error: "admin" });

  if (req.method === "GET") {
    if (query(req, "badge") === "1") return res.status(200).json({ noLeidos: await noLeidos(servicio) });

    const id = query(req, "id");
    if (id) {
      if (!UUID.test(id)) return res.status(400).json({ error: "Identificador incorrecto" });
      const { data: hilo } = await servicio.from("vem_correo_hilos").select("id,asunto,contacto_email,contacto_nombre,ultimo_mensaje_at,no_leidos,archivado,created_at").eq("id", id).maybeSingle();
      if (!hilo) return res.status(404).json({ error: "No se ha encontrado el hilo" });
      const { data: mensajes } = await servicio
        .from("vem_correo_mensajes")
        .select("id,hilo_id,direccion,de_email,de_nombre,para_emails,cc_emails,asunto,texto,html,message_id,in_reply_to,references_ids,resend_id,adjuntos,leido,created_at")
        .eq("hilo_id", id)
        .order("created_at", { ascending: true });
      await servicio.from("vem_correo_mensajes").update({ leido: true }).eq("hilo_id", id).eq("leido", false);
      await servicio.from("vem_correo_hilos").update({ no_leidos: 0 }).eq("id", id);
      return res.status(200).json({
        hilo: { ...hilo, no_leidos: 0 },
        mensajes: (mensajes || []).map((mensaje) => ({ ...mensaje, leido: true })),
        noLeidos: await noLeidos(servicio),
      });
    }

    const filtro = query(req, "filtro") || "inbox";
    if (!["inbox", "unread", "archived", "sent"].includes(filtro)) return res.status(400).json({ error: "Filtro no válido" });
    const busqueda = query(req, "q").replace(/[%_,()*"\\]/g, " ").trim().slice(0, 80);
    let consulta = servicio
      .from("vem_correo_hilos")
      .select("id,asunto,contacto_email,contacto_nombre,ultimo_mensaje_at,no_leidos,archivado,created_at")
      .order("ultimo_mensaje_at", { ascending: false, nullsFirst: false })
      .limit(80);
    if (filtro === "inbox") consulta = consulta.eq("archivado", false);
    if (filtro === "unread") consulta = consulta.eq("archivado", false).gt("no_leidos", 0);
    if (filtro === "archived") consulta = consulta.eq("archivado", true);
    if (filtro === "sent") {
      const { data: salientes } = await servicio.from("vem_correo_mensajes").select("hilo_id").eq("direccion", "saliente").order("created_at", { ascending: false }).limit(300);
      const ids = [...new Set((salientes || []).map((fila) => fila.hilo_id).filter(Boolean))];
      if (!ids.length) return res.status(200).json({ hilos: [], noLeidos: await noLeidos(servicio) });
      consulta = consulta.in("id", ids);
    }
    if (busqueda) {
      const patron = `"%${busqueda.replace(/"/g, "")}%"`;
      consulta = consulta.or(`contacto_email.ilike.${patron},contacto_nombre.ilike.${patron},asunto.ilike.${patron}`);
    }
    const { data: hilos, error } = await consulta;
    if (error) return res.status(500).json({ error: "No se han podido cargar los hilos" });
    const ids = (hilos || []).map((hilo) => hilo.id);
    const ultimos = new Map<string, Msg>();
    if (ids.length) {
      const { data: mensajes } = await servicio
        .from("vem_correo_mensajes")
        .select("hilo_id,texto,direccion,created_at,message_id,references_ids")
        .in("hilo_id", ids)
        .order("created_at", { ascending: false })
        .limit(1000);
      for (const mensaje of (mensajes || []) as Msg[]) {
        if (!ultimos.has(mensaje.hilo_id)) ultimos.set(mensaje.hilo_id, mensaje);
      }
    }
    return res.status(200).json({
      hilos: (hilos || []).map((hilo) => {
        const ultimo = ultimos.get(hilo.id);
        return {
          ...hilo,
          snippet: snippetCorreo(ultimo?.texto || hilo.asunto || ""),
          direccion_ultima: ultimo?.direccion || null,
        };
      }),
      noLeidos: await noLeidos(servicio),
    });
  }

  if (req.method !== "POST") return res.status(405).json({ error: "Método no permitido" });
  const body = req.body && typeof req.body === "object" ? req.body as Record<string, unknown> : {};
  const accion = String(body.accion || "");
  const hiloId = String(body.hiloId || "");

  if (accion === "archivar" || accion === "lectura") {
    if (!UUID.test(hiloId)) return res.status(400).json({ error: "Identificador incorrecto" });
    if (accion === "archivar") {
      const archivado = body.archivado === true;
      const { error } = await servicio.from("vem_correo_hilos").update({ archivado }).eq("id", hiloId);
      if (error) return res.status(500).json({ error: "No se ha podido archivar" });
      return res.status(200).json({ ok: true, noLeidos: await noLeidos(servicio) });
    }
    const leido = body.leido !== false;
    if (leido) {
      await servicio.from("vem_correo_mensajes").update({ leido: true }).eq("hilo_id", hiloId).eq("leido", false);
      const { error } = await servicio.from("vem_correo_hilos").update({ no_leidos: 0 }).eq("id", hiloId);
      if (error) return res.status(500).json({ error: "No se ha podido marcar" });
    } else {
      const { error } = await servicio.from("vem_correo_hilos").update({ no_leidos: 1 }).eq("id", hiloId);
      if (error) return res.status(500).json({ error: "No se ha podido marcar" });
      const { data: ultimo } = await servicio.from("vem_correo_mensajes").select("id").eq("hilo_id", hiloId).eq("direccion", "entrante").order("created_at", { ascending: false }).limit(1).maybeSingle();
      if (ultimo) await servicio.from("vem_correo_mensajes").update({ leido: false }).eq("id", ultimo.id);
    }
    return res.status(200).json({ ok: true, noLeidos: await noLeidos(servicio) });
  }

  if (accion === "adjunto") {
    const mensajeId = String(body.mensajeId || "");
    const adjuntoId = String(body.adjuntoId || "");
    if (!UUID.test(mensajeId) || !/^[A-Za-z0-9_-]{8,80}$/.test(adjuntoId)) return res.status(400).json({ error: "Datos del adjunto" });
    const receivingKey = process.env.RESEND_RECEIVING_API_KEY || process.env.RESEND_API_KEY;
    if (!receivingKey) return res.status(503).json({ error: "Correo no configurado" });
    const { data: mensaje } = await servicio.from("vem_correo_mensajes").select("resend_id,direccion,adjuntos").eq("id", mensajeId).maybeSingle();
    if (!mensaje || mensaje.direccion !== "entrante" || !mensaje.resend_id) return res.status(404).json({ error: "Adjunto no disponible" });
    const lista = Array.isArray(mensaje.adjuntos) ? mensaje.adjuntos : [];
    const existe = lista.some((item) => item && typeof item === "object" && String((item as { id?: string }).id || "") === adjuntoId);
    if (!existe) return res.status(404).json({ error: "Adjunto no disponible" });
    const respuesta = await fetch(`https://api.resend.com/emails/receiving/${encodeURIComponent(mensaje.resend_id)}/attachments/${encodeURIComponent(adjuntoId)}`, {
      headers: { Authorization: `Bearer ${receivingKey}` },
      signal: AbortSignal.timeout(8000),
    });
    const json = await respuesta.json().catch(() => ({}));
    const download = typeof json.download_url === "string" ? json.download_url : "";
    if (!respuesta.ok || !download.startsWith("https://")) return res.status(502).json({ error: "No se ha podido abrir el adjunto" });
    return res.status(200).json({ download_url: download });
  }

  if (accion !== "enviar") return res.status(400).json({ error: "Acción no válida" });
  if (!process.env.RESEND_API_KEY) return res.status(503).json({ error: "Correo no configurado" });

  const texto = String(body.texto || "").replace(/\r\n/g, "\n").trim().slice(0, 20000);
  if (texto.length < 1) return res.status(400).json({ error: "Escribe el mensaje" });
  const cc = emailsDe(body.cc, 5);
  const clienteId = UUID.test(String(body.clienteId || "")) ? String(body.clienteId) : randomUUID();

  let hilo: { id: string; asunto: string | null; contacto_email: string | null; contacto_nombre: string | null } | null = null;
  let para: string[] = [];
  let asunto = "";
  let inReplyTo = "";
  let references: string[] = [];

  if (hiloId) {
    if (!UUID.test(hiloId)) return res.status(400).json({ error: "Identificador incorrecto" });
    const { data } = await servicio.from("vem_correo_hilos").select("id,asunto,contacto_email,contacto_nombre").eq("id", hiloId).maybeSingle();
    if (!data?.contacto_email || !EMAIL.test(data.contacto_email)) return res.status(400).json({ error: "El hilo no tiene destinatario" });
    hilo = data;
    para = [data.contacto_email];
    asunto = asuntoRespuesta(data.asunto || "");
    const { data: mensajes } = await servicio.from("vem_correo_mensajes").select("message_id,references_ids,created_at").eq("hilo_id", hiloId).order("created_at", { ascending: true });
    const ids = (mensajes || []).flatMap((mensaje) => [
      ...(mensaje.message_id ? [mensaje.message_id] : []),
      ...(Array.isArray(mensaje.references_ids) ? mensaje.references_ids : []),
    ]);
    references = [...new Set(ids.map(String))].slice(-20);
    inReplyTo = [...(mensajes || [])].reverse().find((mensaje) => mensaje.message_id)?.message_id || "";
  } else {
    para = emailsDe(body.para, 5);
    asunto = String(body.asunto || "").replace(/[\r\n]+/g, " ").trim().slice(0, 180);
    if (!para.length || !asunto) return res.status(400).json({ error: "Indica destinatario y asunto" });
    const contacto = para[0];
    const { data: existentes } = await servicio.from("vem_correo_hilos").select("id,asunto,contacto_email,contacto_nombre").eq("contacto_email", contacto).order("ultimo_mensaje_at", { ascending: false }).limit(20);
    const mismo = (existentes || []).find((fila) => (fila.asunto || "").trim().toLowerCase() === asunto.trim().toLowerCase());
    hilo = mismo || null;
  }

  const headers: Record<string, string> = {};
  if (inReplyTo) headers["In-Reply-To"] = inReplyTo;
  if (references.length) headers.References = references.join(" ");
  const cuerpo = {
    from: DESDE,
    to: para,
    cc: cc.length ? cc : undefined,
    subject: asunto,
    text: texto,
    html: htmlDeTexto(texto),
    reply_to: "hola@vistoenmaps.com",
    headers: Object.keys(headers).length ? headers : undefined,
  };
  const envio = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      "Content-Type": "application/json",
      "Idempotency-Key": `vem-correo/${clienteId}`,
    },
    body: JSON.stringify(cuerpo),
    signal: AbortSignal.timeout(10000),
  });
  const resultado = await envio.json().catch(() => ({}));
  const resendId = typeof resultado.id === "string" ? resultado.id : "";
  if (!envio.ok || !resendId) {
    const detalle = typeof resultado.message === "string" ? resultado.message.replace(/[\r\n]+/g, " ").slice(0, 180) : "";
    return res.status(502).json({ error: detalle || "No se ha podido enviar el correo" });
  }

  if (!hilo) {
    const { data: creado, error } = await servicio.from("vem_correo_hilos").insert({
      asunto,
      contacto_email: para[0],
      contacto_nombre: null,
      ultimo_mensaje_at: new Date().toISOString(),
      no_leidos: 0,
      archivado: false,
    }).select("id,asunto,contacto_email,contacto_nombre").single();
    if (error || !creado) return res.status(500).json({ error: "Enviado, pero no se ha guardado el hilo", resendId });
    hilo = creado;
  }

  const messageId = `<${resendId}@vistoenmaps.com>`;
  const { error: errorMensaje } = await servicio.from("vem_correo_mensajes").insert({
    hilo_id: hilo.id,
    direccion: "saliente",
    de_email: "hola@vistoenmaps.com",
    de_nombre: "Visto en Maps",
    para_emails: para,
    cc_emails: cc,
    asunto,
    texto,
    html: htmlDeTexto(texto),
    message_id: messageId,
    in_reply_to: inReplyTo || null,
    references_ids: [...references, ...variantesMessageId(inReplyTo)].filter((id, i, arr) => id && arr.indexOf(id) === i).slice(0, 20),
    resend_id: resendId,
    adjuntos: [],
    leido: true,
  });
  if (errorMensaje && errorMensaje.code !== "23505") {
    return res.status(500).json({ error: "Enviado, pero no se ha guardado la copia", resendId, hiloId: hilo.id });
  }
  await servicio.from("vem_correo_hilos").update({
    ultimo_mensaje_at: new Date().toISOString(),
    asunto: hilo.asunto || asunto,
    contacto_email: hilo.contacto_email || para[0],
    archivado: false,
  }).eq("id", hilo.id);

  return res.status(200).json({ ok: true, hiloId: hilo.id, noLeidos: await noLeidos(servicio) });
}
