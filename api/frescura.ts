import type { VercelRequest, VercelResponse } from "@vercel/node";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import crypto from "node:crypto";
import { DIAS_FRESCURA, rutaFichaNegocio, estadoFrescura } from "../shared/frescura.mjs";
import { firmarTokenFrescura, verificarTokenFrescura } from "../shared/frescura-token.mjs";

const SUPABASE_URL = process.env.VITE_SUPABASE_URL || "";
const SUPABASE_ANON = process.env.VITE_SUPABASE_ANON_KEY || "";
const SUPABASE_SERVICE = process.env.SUPABASE_SERVICE_ROLE_KEY || "";
const SITE = "https://vistoenmaps.com";
const CAMPOS = "id,nombre,slug,categoria_slug,ciudad_slug,ciudad_nombre,barrio_slug,direccion,telefono,web,horario,servicios_destacados,servicios_detallados,estado,user_id,datos_confirmados_at,proximo_recordatorio_frescura_at";

function secreto(): string {
  if (process.env.FRESCURA_TOKEN_SECRET) return process.env.FRESCURA_TOKEN_SECRET;
  if (!SUPABASE_SERVICE) return "";
  return crypto.createHmac("sha256", SUPABASE_SERVICE).update("vem-frescura-secret-v1").digest("hex");
}

function db(): SupabaseClient | null {
  if (!SUPABASE_URL || !SUPABASE_SERVICE) return null;
  return createClient(SUPABASE_URL, SUPABASE_SERVICE, { auth: { persistSession: false, autoRefreshToken: false } });
}

async function autenticar(req: VercelRequest, servicio: SupabaseClient) {
  const h = req.headers.authorization || "";
  const token = h.startsWith("Bearer ") ? h.slice(7) : "";
  if (!token || !SUPABASE_ANON) return null;
  const publico = createClient(SUPABASE_URL, SUPABASE_ANON, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data } = await publico.auth.getUser(token);
  if (!data.user) return null;
  const { data: perfil } = await servicio.from("profiles").select("rol").eq("id", data.user.id).maybeSingle();
  return { id: data.user.id, admin: perfil?.rol === "admin" };
}

function servicios(n: any): string[] {
  const det = Array.isArray(n.servicios_detallados) ? n.servicios_detallados.map((s: any) => s?.nombre).filter(Boolean) : [];
  const des = Array.isArray(n.servicios_destacados) ? n.servicios_destacados.filter((s: any) => typeof s === "string") : [];
  return [...new Set([...det, ...des].map((s: string) => s.trim()).filter(Boolean))].slice(0, 30);
}

function resumen(n: any) {
  return {
    id: n.id,
    nombre: n.nombre,
    ruta: rutaFichaNegocio(n),
    ciudad: n.ciudad_nombre || n.ciudad_slug,
    direccion: n.direccion || null,
    telefono: n.telefono || null,
    web: n.web || null,
    horario: n.horario || null,
    servicios: servicios(n),
    datos_confirmados_at: n.datos_confirmados_at || null,
    proximo_recordatorio_frescura_at: n.proximo_recordatorio_frescura_at || null,
    frescura: estadoFrescura(n.datos_confirmados_at),
  };
}

async function confirmar(s: SupabaseClient, n: any, userId: string | null, origen: "panel" | "enlace_1clic" | "admin") {
  const ahora = new Date();
  const proximo = new Date(ahora.getTime() + DIAS_FRESCURA * 86400000);
  const r = resumen(n);
  const campos = { nombre: r.nombre, direccion: r.direccion, telefono: r.telefono, web: r.web, horario: r.horario, servicios: r.servicios };
  const { data, error } = await s.from("negocios")
    .update({ datos_confirmados_at: ahora.toISOString(), datos_confirmados_por: userId, proximo_recordatorio_frescura_at: proximo.toISOString() })
    .eq("id", n.id).select(CAMPOS).single();
  if (error || !data) return null;
  const { error: e2 } = await s.from("vem_confirmaciones_frescura").insert({ negocio_id: n.id, ficha_ruta: r.ruta, user_id: userId, origen, campos_confirmados: campos });
  if (e2) console.error("auditoria frescura", e2.message);
  return resumen(data);
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader("X-Robots-Tag", "noindex, nofollow");
  res.setHeader("Cache-Control", "no-store");
  const s = db();
  const sec = secreto();
  if (!s || !sec) return res.status(500).json({ error: "Servicio no configurado." });

  const cargar = async (id: string) => {
    const { data } = await s.from("negocios").select(CAMPOS).eq("id", id).maybeSingle();
    return data && data.estado === "aprobado" ? data : null;
  };

  if (req.method === "GET") {
    const ruta = typeof req.query.ruta === "string" ? req.query.ruta : "";
    if (ruta) {
      const p = ruta.split("/").filter(Boolean);
      if (p.length !== 4 || p.some((x) => !/^[a-z0-9-]{1,120}$/.test(x))) return res.status(400).json({ error: "Ruta inválida." });
      const { data } = await s.from("negocios").select("datos_confirmados_at")
        .eq("estado", "aprobado").eq("categoria_slug", p[0]).eq("ciudad_slug", p[1]).eq("barrio_slug", p[2]).eq("slug", p[3])
        .not("datos_confirmados_at", "is", null).limit(1).maybeSingle();
      res.setHeader("Cache-Control", "public, s-maxage=300, stale-while-revalidate=3600");
      return res.status(200).json({ ok: true, datos_confirmados_at: data?.datos_confirmados_at || null });
    }
    const token = typeof req.query.token === "string" ? req.query.token : "";
    const v = verificarTokenFrescura(token, sec);
    if (!v.ok) return res.status((v as { error?: string }).error === "caducado" ? 410 : 400).json({ error: (v as { error?: string }).error === "caducado" ? "Este enlace ha caducado. Pide uno nuevo o confirma desde tu panel." : "Enlace no válido." , codigo: (v as { error?: string }).error });
    const n = await cargar((v as { negocioId: string }).negocioId);
    if (!n) return res.status(404).json({ error: "Ficha no encontrada o no publicada." });
    return res.status(200).json({ ok: true, expira: (v as { expira?: string }).expira, ficha: resumen(n) });
  }

  if (req.method !== "POST") return res.status(405).json({ error: "Método no permitido." });
  const body = typeof req.body === "string" ? (() => { try { return JSON.parse(req.body); } catch { return {}; } })() : req.body || {};
  const accion = body.accion || "confirmar";

  if (body.token && accion === "confirmar") {
    const v = verificarTokenFrescura(String(body.token), sec);
    if (!v.ok) return res.status((v as { error?: string }).error === "caducado" ? 410 : 400).json({ error: (v as { error?: string }).error === "caducado" ? "Este enlace ha caducado." : "Enlace no válido.", codigo: (v as { error?: string }).error });
    const n = await cargar((v as { negocioId: string }).negocioId);
    if (!n) return res.status(404).json({ error: "Ficha no encontrada o no publicada." });
    const ficha = await confirmar(s, n, n.user_id || null, "enlace_1clic");
    if (!ficha) return res.status(500).json({ error: "No se pudo guardar la confirmación." });
    return res.status(200).json({ ok: true, ficha });
  }

  const user = await autenticar(req, s);
  if (!user) return res.status(401).json({ error: "Inicia sesión de nuevo." });
  const id = typeof body.negocio_id === "string" ? body.negocio_id : "";
  if (!/^[0-9a-f-]{36}$/i.test(id)) return res.status(400).json({ error: "Ficha no válida." });
  const n = await cargar(id);
  if (!n) return res.status(404).json({ error: "Ficha no encontrada o no publicada." });

  if (accion === "generar_enlace") {
    if (!user.admin) return res.status(403).json({ error: "Solo administradores." });
    const token = firmarTokenFrescura(n.id, sec);
    const v = verificarTokenFrescura(token, sec);
    return res.status(200).json({ ok: true, url: SITE + "/confirmar-datos?token=" + encodeURIComponent(token), expira: v.ok ? (v as { expira?: string }).expira : null });
  }
  if (accion === "confirmar") {
    const esDueno = n.user_id === user.id;
    if (!esDueno && !user.admin) return res.status(403).json({ error: "Esta ficha no es tuya." });
    const ficha = await confirmar(s, n, user.id, esDueno ? "panel" : "admin");
    if (!ficha) return res.status(500).json({ error: "No se pudo guardar la confirmación." });
    return res.status(200).json({ ok: true, ficha });
  }
  return res.status(400).json({ error: "Acción no válida." });
}
