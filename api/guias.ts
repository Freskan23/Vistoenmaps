import type { VercelRequest, VercelResponse } from "@vercel/node";
import { createClient } from "@supabase/supabase-js";
const URL = process.env.VITE_SUPABASE_URL || "";
const ANON = process.env.VITE_SUPABASE_ANON_KEY || "";
const SERVICE = process.env.SUPABASE_SERVICE_ROLE_KEY || "";
const ORIGEN = "https://vistoenmaps.com";

function db() {
  if (!URL || !SERVICE) return null;
  return createClient(URL, SERVICE, { auth: { persistSession: false, autoRefreshToken: false } });
}

async function esAdmin(token: string) {
  if (!token || !URL || !ANON) return false;
  const publico = createClient(URL, ANON, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data } = await publico.auth.getUser(token);
  if (!data.user) return false;
  const servicio = db();
  if (!servicio) return false;
  const { data: perfil } = await servicio.from("profiles").select("rol").eq("id", data.user.id).maybeSingle();
  return perfil?.rol === "admin";
}

function slugify(texto: string) {
  return texto.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 80);
}

function notaReal(valor: unknown, opiniones: unknown) {
  if (typeof valor !== "number" || valor < 1 || valor > 5) return null;
  if (typeof opiniones !== "number" || !Number.isInteger(opiniones) || opiniones < 1) return null;
  return { nota: valor, opiniones };
}

function fichaPublica(n: Record<string, unknown>) {
  const nota = notaReal(n.valoracion_media, n.num_resenas);
  const horario = typeof n.horario === "string" ? n.horario : "";
  const fotos = Array.isArray(n.fotos) ? n.fotos.filter((f) => typeof f === "string").slice(0, 3) : [];
  return {
    nombre: String(n.nombre || ""),
    slug: String(n.slug || ""),
    categoria_slug: String(n.categoria_slug || ""),
    ciudad_slug: String(n.ciudad_slug || ""),
    barrio_slug: String(n.barrio_slug || "centro"),
    direccion: typeof n.direccion === "string" ? n.direccion : "",
    servicios: Array.isArray(n.servicios_destacados) ? n.servicios_destacados.filter((s) => typeof s === "string").slice(0, 8) : [],
    horario,
    valoracion: nota ? nota.nota : null,
    opiniones: nota ? nota.opiniones : null,
    destacado: n.destacado === true || n.super_destacado === true,
    fotos,
  };
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method === "GET") {
    const key = ANON;
    if (!URL || !key) return res.status(503).json({ error: "supabase" });
    const publico = createClient(URL, key, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data } = await publico.from("vem_guias").select("slug,titulo,entradilla,sector,ciudad").eq("estado", "publicado").order("actualizado_at", { ascending: false }).limit(100);
    return res.status(200).json({ guias: data || [] });
  }
  if (req.method !== "POST") return res.status(405).end();
  res.setHeader("Cache-Control", "no-store");
  const token = String(req.headers.authorization || "").replace(/^Bearer /, "");
  if (!(await esAdmin(token))) return res.status(401).json({ error: "admin" });
  const servicio = db();
  if (!servicio) return res.status(503).json({ error: "falta SUPABASE_SERVICE_ROLE_KEY" });
  const accion = String(req.body?.accion || "");

  if (accion === "generar") {
    if (!process.env.OPENAI_API_KEY) return res.status(200).json({ error: "falta OPENAI_API_KEY" });
    const sector = String(req.body?.sector || "");
    const ciudad = String(req.body?.ciudad || "");
    const slugs = Array.isArray(req.body?.slugs) ? req.body.slugs.map(String).slice(0, 8) : [];
    if (!/^[a-z0-9-]+$/.test(sector) || !/^[a-z0-9-]+$/.test(ciudad) || slugs.length < 1) return res.status(400).json({ error: "datos" });
    const lista = await fetch(`${ORIGEN}/datos/${sector}.json`).then((r) => r.ok ? r.json() : []).catch(() => []);
    const fichas = (lista as Record<string, unknown>[])
      .filter((n) => n.ciudad_slug === ciudad && slugs.includes(String(n.slug)))
      .map(fichaPublica)
      .sort((a, b) => Number(b.destacado) - Number(a.destacado));
    if (!fichas.length) return res.status(404).json({ error: "fichas" });
    const respuesta = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        temperature: 0.3,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: "Escribes una guía local en español de España. Usa solo los datos del JSON. No inventes cifras, premios, reseñas ni servicios que no estén. Si valoracion es null, no menciones nota. Los destacados van primero y se nombran como destacados en Visto en Maps. Responde JSON con titulo, entradilla y cuerpo (texto con párrafos separados por una línea en blanco)." },
          { role: "user", content: JSON.stringify({ sector, ciudad, fichas }) },
        ],
      }),
    });
    const json = await respuesta.json().catch(() => ({}));
    const texto = json?.choices?.[0]?.message?.content;
    if (!respuesta.ok || typeof texto !== "string") return res.status(502).json({ error: "openai" });
    let borrador: { titulo?: string; entradilla?: string; cuerpo?: string };
    try { borrador = JSON.parse(texto); } catch { return res.status(502).json({ error: "formato" }); }
    const titulo = String(borrador.titulo || "").slice(0, 140);
    const slug = slugify(titulo || `${sector}-${ciudad}`) || `${sector}-${ciudad}`;
    const { data, error } = await servicio.from("vem_guias").insert({
      slug, sector, ciudad, titulo, entradilla: String(borrador.entradilla || "").slice(0, 300), cuerpo: String(borrador.cuerpo || "").slice(0, 8000), fichas, estado: "borrador",
    }).select("id,slug,titulo,entradilla,cuerpo,estado,fichas").single();
    if (error) return res.status(500).json({ error: "guardar" });
    return res.status(200).json({ guia: data });
  }

  if (accion === "guardar") {
    const id = String(req.body?.id || "");
    const estado = String(req.body?.estado || "borrador");
    if (!/^[0-9a-f-]{36}$/i.test(id) || !["borrador", "aprobado", "publicado"].includes(estado)) return res.status(400).json({ error: "datos" });
    const { data, error } = await servicio.from("vem_guias").update({
      titulo: String(req.body?.titulo || "").slice(0, 140),
      entradilla: String(req.body?.entradilla || "").slice(0, 300),
      cuerpo: String(req.body?.cuerpo || "").slice(0, 8000),
      estado,
      actualizado_at: new Date().toISOString(),
    }).eq("id", id).select("id,slug,titulo,entradilla,cuerpo,estado").single();
    if (error || !data) return res.status(500).json({ error: "guardar" });
    return res.status(200).json({ guia: data });
  }

  if (accion === "obtener") {
    const id = String(req.body?.id || "");
    if (!/^[0-9a-f-]{36}$/i.test(id)) return res.status(400).json({ error: "datos" });
    const { data, error } = await servicio.from("vem_guias").select("id,slug,titulo,entradilla,cuerpo,sector,ciudad,estado,actualizado_at").eq("id", id).maybeSingle();
    if (error || !data) return res.status(404).json({ error: "fichas" });
    return res.status(200).json({ guia: data });
  }
  if (accion === "listar") {
    const { data, error } = await servicio.from("vem_guias").select("id,slug,titulo,sector,ciudad,estado,actualizado_at").order("actualizado_at", { ascending: false }).limit(50);
    if (error) return res.status(503).json({ error: "listar" });
    return res.status(200).json({ guias: data || [], iaConfigurada: Boolean(process.env.OPENAI_API_KEY) });
  }

  return res.status(400).json({ error: "accion" });
}
