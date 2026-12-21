import type { VercelRequest, VercelResponse } from "@vercel/node";
import { createClient } from "@supabase/supabase-js";
import crypto from "node:crypto";
import {
  normalizarRutaFicha,
  validarPayloadOpinion,
  calcularResumenOpiniones,
} from "../shared/opiniones.mjs";
import {
  construirEmailNuevaOpinion,
  enviarEmailAdmin,
} from "../shared/notificar-admin.mjs";

const SUPABASE_URL = process.env.VITE_SUPABASE_URL || "";
const SUPABASE_SERVICE = process.env.SUPABASE_SERVICE_ROLE_KEY || "";
const RATE_LIMIT_SALT = process.env.OPINIONES_IP_SALT || "vem-opiniones-v1";

const MAX_POR_IP_HORA = 5;
const MIN_TIEMPO_FORM_MS = 1200;

function obtenerIp(req: VercelRequest): string {
  const fwd = req.headers["x-forwarded-for"];
  if (typeof fwd === "string" && fwd.trim()) {
    return fwd.split(",")[0].trim();
  }
  const realIp = req.headers["x-real-ip"];
  if (typeof realIp === "string" && realIp.trim()) {
    return realIp.trim();
  }
  return req.socket?.remoteAddress || "unknown";
}

function hashIp(ip: string): string {
  return crypto
    .createHash("sha256")
    .update(RATE_LIMIT_SALT + "|" + ip)
    .digest("hex")
    .slice(0, 32);
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  if (!SUPABASE_URL || !SUPABASE_SERVICE) {
    return res.status(500).json({ error: "Servicio de reseñas no configurado." });
  }

  const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  if (req.method === "GET") {
    const rutaRaw = typeof req.query.ruta === "string" ? req.query.ruta : "";
    const ruta = normalizarRutaFicha(rutaRaw);
    if (!ruta) {
      return res.status(400).json({ error: "Parámetro ruta inválido." });
    }
    const limiteRaw = Number(req.query.limite || 20);
    const limite = Number.isInteger(limiteRaw) ? Math.min(Math.max(limiteRaw, 1), 50) : 20;

    const [{ data, error }, { data: allStars, error: starsError }] = await Promise.all([
      supabase
        .from("opiniones_vem")
        .select("id,ficha_ruta,alias,estrellas,comentario,servicio,origen,creado_en")
        .eq("ficha_ruta", ruta)
        .eq("estado", "aprobada")
        .order("creado_en", { ascending: false })
        .limit(limite),
      supabase
        .from("opiniones_vem")
        .select("estrellas")
        .eq("ficha_ruta", ruta)
        .eq("estado", "aprobada"),
    ]);

    if (error || starsError) {
      return res.status(500).json({ error: "No se pudieron cargar las reseñas." });
    }

    const resumen = calcularResumenOpiniones(allStars || []);
    res.setHeader("Cache-Control", "public, s-maxage=60, stale-while-revalidate=300");
    return res.status(200).json({
      ok: true,
      ruta,
      resumen,
      opiniones: data || [],
    });
  }

  if (req.method !== "POST") {
    return res.status(405).json({ error: "Método no permitido." });
  }

  const body = typeof req.body === "string" ? (() => { try { return JSON.parse(req.body); } catch { return null; } })() : req.body;

  // Anti-bot timing check opcional (si el cliente manda form_loaded_at)
  if (body && typeof body.form_loaded_at === "number" && Number.isFinite(body.form_loaded_at)) {
    const elapsed = Date.now() - body.form_loaded_at;
    if (elapsed >= 0 && elapsed < MIN_TIEMPO_FORM_MS) {
      return res.status(429).json({
        error: "Envío demasiado rápido. Revisa tu comentario e inténtalo de nuevo.",
      });
    }
  }

  const validacion = validarPayloadOpinion(body);
  if (!validacion.ok) {
    return res.status(400).json({ error: validacion.error, field: validacion.field });
  }

  // Honeypot activado: respuesta 200 silenciosa sin guardar nada
  if (validacion.honeypot) {
    return res.status(200).json({
      ok: true,
      estado: "pendiente",
      mensaje: "¡Gracias! Tu reseña está pendiente de revisión.",
    });
  }

  const datos = validacion.data;
  const ipHash = hashIp(obtenerIp(req));
  const hace24h = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const hace1h = new Date(Date.now() - 60 * 60 * 1000).toISOString();

  // Rate limit en servidor respaldado por Supabase
  const [{ count: mismaFicha24h }, { count: global1h }] = await Promise.all([
    supabase
      .from("opiniones_vem")
      .select("id", { count: "exact", head: true })
      .eq("ip_hash", ipHash)
      .eq("ficha_ruta", datos.ficha_ruta)
      .gte("creado_en", hace24h),
    supabase
      .from("opiniones_vem")
      .select("id", { count: "exact", head: true })
      .eq("ip_hash", ipHash)
      .gte("creado_en", hace1h),
  ]);

  if ((mismaFicha24h || 0) >= 1) {
    return res.status(429).json({
      error: "Ya hemos recibido una reseña tuya para este negocio recientemente. Gracias por participar.",
    });
  }

  if ((global1h || 0) >= MAX_POR_IP_HORA) {
    return res.status(429).json({
      error: "Has alcanzado el límite temporal de reseñas. Inténtalo de nuevo más tarde.",
    });
  }

  const { data: creada, error: insertError } = await supabase
    .from("opiniones_vem")
    .insert({
      usuario_id: null,
      ficha_ruta: datos.ficha_ruta,
      alias: datos.alias,
      estrellas: datos.estrellas,
      comentario: datos.comentario,
      servicio: datos.servicio,
      negocio_nombre: datos.negocio_nombre,
      origen: datos.origen,
      experiencia_propia: true,
      estado: "pendiente",
      ip_hash: ipHash,
    })
    .select("id,estado,creado_en")
    .single();

  if (insertError || !creada) {
    console.error("Error insertando opinión:", insertError);
    return res.status(500).json({ error: "No se pudo guardar la reseña. Inténtalo más tarde." });
  }

  // Registrar notificación en notificaciones_admin y avisar por email al admin (no bloquea la respuesta si falla)
  const etiquetaNegocio = datos.negocio_nombre || datos.ficha_ruta;
  const emailOpinion = construirEmailNuevaOpinion({
    negocioNombre: datos.negocio_nombre,
    fichaRuta: datos.ficha_ruta,
    alias: datos.alias,
    estrellas: datos.estrellas,
    comentario: datos.comentario,
    servicio: datos.servicio,
    origen: datos.origen,
  });

  await Promise.allSettled([
    supabase
      .from("notificaciones_admin")
      .insert({
        tipo: "nueva_opinion",
        mensaje: `Nueva reseña pendiente (${datos.estrellas}★) en ${etiquetaNegocio} — ${datos.alias}: "${datos.comentario.slice(0, 120)}${datos.comentario.length > 120 ? "…" : ""}"`,
        datos: {
          opinion_id: creada.id,
          ficha_ruta: datos.ficha_ruta,
          negocio_nombre: datos.negocio_nombre,
          alias: datos.alias,
          estrellas: datos.estrellas,
          servicio: datos.servicio || null,
          origen: datos.origen,
        },
        leida: false,
      })
      .then(({ error }) => {
        if (error) console.error("Error insertando notificaciones_admin (opinion):", error);
      }),
    enviarEmailAdmin(emailOpinion),
  ]);

  return res.status(201).json({
    ok: true,
    id: creada.id,
    estado: creada.estado,
    mensaje: "¡Gracias! Tu reseña está pendiente de moderación y se publicará en breve.",
  });
}
