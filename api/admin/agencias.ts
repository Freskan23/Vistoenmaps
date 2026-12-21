import type { VercelRequest, VercelResponse } from "@vercel/node";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const URL = process.env.VITE_SUPABASE_URL || "";
const ANON = process.env.VITE_SUPABASE_ANON_KEY || "";
const SERVICE = process.env.SUPABASE_SERVICE_ROLE_KEY || "";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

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
    const [agenciasRes, lotesRes, pendientesRes] = await Promise.all([
      servicio
        .from("vem_agencias")
        .select("*")
        .order("ultimo_lote_at", { ascending: false, nullsFirst: false })
        .order("creado_at", { ascending: false }),
      servicio
        .from("vem_agencia_lotes")
        .select("*")
        .order("creado_at", { ascending: false })
        .limit(100),
      servicio
        .from("negocios")
        .select("lote_id")
        .eq("origen", "agencia_csv")
        .eq("estado", "pendiente")
        .not("lote_id", "is", null),
    ]);

    if (agenciasRes.error || lotesRes.error) {
      return res.status(500).json({ error: "No se pudieron cargar las agencias." });
    }

    const pendientesPorLote: Record<string, number> = {};
    for (const row of pendientesRes.data || []) {
      const lid = String(row.lote_id || "");
      if (lid) pendientesPorLote[lid] = (pendientesPorLote[lid] || 0) + 1;
    }

    return res.status(200).json({
      agencias: agenciasRes.data || [],
      lotes: (lotesRes.data || []).map((l) => ({
        ...l,
        pendientes_actuales: pendientesPorLote[l.id] || 0,
      })),
    });
  }

  if (req.method === "PATCH") {
    const body = (req.body || {}) as Record<string, any>;
    const id = String(body.id || "");
    if (!UUID.test(id)) return res.status(400).json({ error: "ID de agencia inválido." });

    const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
    if (typeof body.activa === "boolean") patch.activa = body.activa;
    if (typeof body.auto_aprobar === "boolean") patch.auto_aprobar = body.auto_aprobar;

    const { data, error } = await servicio
      .from("vem_agencias")
      .update(patch)
      .eq("id", id)
      .select("*")
      .single();

    if (error || !data) return res.status(500).json({ error: "No se pudo actualizar la agencia." });
    return res.status(200).json({ agencia: data });
  }

  if (req.method === "POST") {
    const body = (req.body || {}) as Record<string, any>;
    if (body.accion === "aprobar_lote") {
      const loteId = String(body.lote_id || "");
      if (!UUID.test(loteId)) return res.status(400).json({ error: "ID de lote inválido." });
      const now = new Date().toISOString();

      const { data: aprobadas, error: errNeg } = await servicio
        .from("negocios")
        .update({ estado: "aprobado", activo: true, aprobado_at: now, updated_at: now })
        .eq("lote_id", loteId)
        .eq("estado", "pendiente")
        .select("id");

      if (errNeg) return res.status(500).json({ error: "No se pudieron aprobar las fichas del lote." });

      await servicio
        .from("vem_agencia_lotes")
        .update({ estado_publicacion: "aprobado" })
        .eq("id", loteId);

      return res.status(200).json({
        ok: true,
        aprobadas: (aprobadas || []).length,
      });
    }
    return res.status(400).json({ error: "Acción no reconocida." });
  }

  return res.status(405).json({ error: "Método no permitido" });
}
