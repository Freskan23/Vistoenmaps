import type { VercelRequest, VercelResponse } from "@vercel/node";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { generarTokenMcp } from "../../shared/mcp.mjs";

const URL = process.env.VITE_SUPABASE_URL || "";
const ANON = process.env.VITE_SUPABASE_ANON_KEY || "";
const SERVICE = process.env.SUPABASE_SERVICE_ROLE_KEY || "";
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

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader("Cache-Control", "no-store");
  const servicio = db();
  if (!servicio) return res.status(503).json({ error: "falta SUPABASE_SERVICE_ROLE_KEY" });

  const token = String(req.headers.authorization || "").replace(/^Bearer\s+/i, "").trim();
  const permiso = await acceso(token);
  if (permiso !== 200) return res.status(permiso).json({ error: "admin" });

  if (req.method === "GET") {
    const [colabsRes, altasRes] = await Promise.all([
      servicio
        .from("vem_mcp_colaboradores")
        .select("id,nombre,email,notas,token_prefix,activo,total_altas,ultimo_uso_at,creado_at")
        .order("creado_at", { ascending: false }),
      servicio
        .from("vem_mcp_altas_log")
        .select(
          "id,colaborador_id,colaborador_nombre,accion,negocio_id,negocio_slug,negocio_nombre,categoria_slug,ciudad_slug,barrio_slug,url_publica,creado_at",
        )
        .order("creado_at", { ascending: false })
        .limit(100),
    ]);

    if (colabsRes.error || altasRes.error) {
      return res.status(500).json({ error: "No se han podido cargar los colaboradores MCP" });
    }

    return res.status(200).json({
      colaboradores: colabsRes.data || [],
      altas: altasRes.data || [],
    });
  }

  if (req.method === "POST") {
    const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};
    const nombre = String(body.nombre || "").trim().slice(0, 120);
    if (nombre.length < 2) {
      return res.status(400).json({ error: "El nombre del colaborador es obligatorio (mínimo 2 caracteres)." });
    }
    const emailRaw = String(body.email || "").trim().toLowerCase().slice(0, 200);
    if (emailRaw && !EMAIL.test(emailRaw)) {
      return res.status(400).json({ error: "El email no tiene un formato válido." });
    }
    const notas = String(body.notas || "").trim().slice(0, 500) || null;

    const { token: plainToken, hash, prefix } = generarTokenMcp();

    const { data: creado, error } = await servicio
      .from("vem_mcp_colaboradores")
      .insert({
        nombre,
        email: emailRaw || null,
        notas,
        token_hash: hash,
        token_prefix: prefix,
        activo: true,
      })
      .select("id,nombre,email,notas,token_prefix,activo,total_altas,ultimo_uso_at,creado_at")
      .single();

    if (error || !creado) {
      return res.status(500).json({ error: "No se pudo crear el colaborador." });
    }

    return res.status(201).json({
      colaborador: creado,
      token: plainToken,
    });
  }

  if (req.method === "PATCH") {
    const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};
    const id = String(body.id || "").trim();
    if (!UUID.test(id)) return res.status(400).json({ error: "Identificador incorrecto." });
    if (typeof body.activo !== "boolean") {
      return res.status(400).json({ error: "El campo 'activo' debe ser booleano." });
    }

    const { data: actualizado, error } = await servicio
      .from("vem_mcp_colaboradores")
      .update({ activo: body.activo })
      .eq("id", id)
      .select("id,nombre,email,notas,token_prefix,activo,total_altas,ultimo_uso_at,creado_at")
      .maybeSingle();

    if (error) return res.status(500).json({ error: "No se pudo actualizar el estado del colaborador." });
    if (!actualizado) return res.status(404).json({ error: "Colaborador no encontrado." });

    return res.status(200).json({ colaborador: actualizado });
  }

  res.setHeader("Allow", "GET, POST, PATCH");
  return res.status(405).json({ error: "Método no permitido" });
}
