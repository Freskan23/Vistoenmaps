import type { VercelRequest, VercelResponse } from "@vercel/node";
import { createClient } from "@supabase/supabase-js";
import { admitePresupuestoGestionado } from "../shared/leads.mjs";

const URL = process.env.VITE_SUPABASE_URL || "";
const ANON = process.env.VITE_SUPABASE_ANON_KEY || "";
const SERVICE = process.env.SUPABASE_SERVICE_ROLE_KEY || "";
const ESTADOS = ["nuevo", "enviado", "respondido", "ganado", "perdido"];

function db() {
  if (!URL || !SERVICE) return null;
  return createClient(URL, SERVICE, { auth: { persistSession: false, autoRefreshToken: false } });
}

async function usuario(token: string) {
  if (!token || !URL || !ANON) return null;
  const publico = createClient(URL, ANON, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data } = await publico.auth.getUser(token);
  return data.user || null;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader("Cache-Control", "no-store");

  if (req.method !== "GET" && req.method !== "POST") {
    res.setHeader("Allow", "GET, POST");
    return res.status(405).json({ error: "Method Not Allowed" });
  }

  const token = String(req.headers.authorization || "").replace(/^Bearer /, "").trim();

  if (req.method === "GET") {
    const user = await usuario(token);
    if (!user) return res.status(401).json({ error: "admin" });
    const servicio = db();
    if (!servicio) return res.status(503).json({ error: "falta SUPABASE_SERVICE_ROLE_KEY" });
    const { data: perfil } = await servicio.from("profiles").select("rol").eq("id", user.id).maybeSingle();
    if (perfil?.rol !== "admin") return res.status(403).json({ error: "admin" });
    const { data } = await servicio.from("vem_leads").select("id,creado_at,ruta,categoria,ciudad,negocio_slug,nombre,email,telefono,mensaje,estado").order("creado_at", { ascending: false }).limit(200);
    const { data: reglas } = await servicio.from("vem_mail_reglas").select("clave,activo").in("clave", ["lead_negocio", "lead_recordatorio"]);
    return res.status(200).json({
      leads: data || [],
      reglas: reglas || [],
      nota: "lead_negocio y lead_recordatorio siguen inactivas. No se envía correo ni el recordatorio de 48 h.",
    });
  }

  const servicio = db();
  if (!servicio) return res.status(503).json({ error: "falta SUPABASE_SERVICE_ROLE_KEY" });
  const accion = String(req.body?.accion || "crear");

  if (accion === "optin") {
    const user = await usuario(token);
    if (!user) return res.status(401).json({ error: "cuenta" });
    const { error } = await servicio.from("negocios").update({ acepta_leads: req.body?.acepta === true }).eq("user_id", user.id);
    return res.status(error ? 500 : 200).json({ ok: !error });
  }

  if (accion === "estado") {
    const user = await usuario(token);
    if (!user) return res.status(401).json({ error: "admin" });
    const { data: perfil } = await servicio.from("profiles").select("rol").eq("id", user.id).maybeSingle();
    if (perfil?.rol !== "admin") return res.status(403).json({ error: "admin" });
    const estado = String(req.body?.estado || "");
    const id = String(req.body?.id || "");
    if (!ESTADOS.includes(estado) || !/^[0-9a-f-]{36}$/i.test(id)) return res.status(400).json({ error: "datos" });
    const { error } = await servicio.from("vem_leads").update({ estado }).eq("id", id);
    return res.status(error ? 500 : 200).json({ ok: !error });
  }

  if (req.body?.consentimiento !== true) return res.status(400).json({ error: "consentimiento" });
  if (String(req.body?.empresa || "").trim()) return res.status(200).json({ ok: true });
  const nombre = String(req.body?.nombre || "").trim().slice(0, 120);
  const email = String(req.body?.email || "").trim().toLowerCase().slice(0, 160);
  const telefono = String(req.body?.telefono || "").trim().slice(0, 30);
  const mensaje = String(req.body?.mensaje || "").trim().slice(0, 2000);
  const ruta = String(req.body?.ruta || "").slice(0, 200);
  const categoria = String(req.body?.categoria || "").trim().slice(0, 80);
  if (!admitePresupuestoGestionado(categoria) || ruta.split("/")[1] !== categoria) return res.status(400).json({ error: "Esta categoría no admite solicitudes de presupuesto." });
  if (!nombre || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || telefono.replace(/\D/g, "").length < 9 || mensaje.length < 10 || !ruta.startsWith("/")) {
    return res.status(400).json({ error: "Revisa nombre, email, teléfono (9 dígitos) y el mensaje." });
  }
  const { error } = await servicio.from("vem_leads").insert({
    ruta,
    categoria,
    ciudad: String(req.body?.ciudad || "").slice(0, 80),
    negocio_slug: String(req.body?.negocio || "").slice(0, 120) || null,
    nombre, email, telefono, mensaje, consentimiento: true, estado: "nuevo",
  });
  if (error) return res.status(500).json({ error: "No se ha guardado la solicitud." });
  return res.status(200).json({
    ok: true,
    enviado: false,
    motivo: "Las reglas lead_negocio y lead_recordatorio están inactivas y LEADS_EMAIL_ACTIVO no envía correos.",
  });
}
