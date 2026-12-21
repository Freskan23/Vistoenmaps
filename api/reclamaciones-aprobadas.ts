import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * GET /api/reclamaciones-aprobadas
 *
 * Lista pública y mínima de fichas con una reclamación APROBADA, para mostrar
 * el sello «Verificado». Solo devuelve la ruta de la ficha (slug, categoría,
 * ciudad y barrio): ningún dato del reclamante (nombre, email, teléfono, user_id).
 *
 * POST /api/reclamaciones-aprobadas
 *
 * Solo administradores (Bearer token de Supabase con profiles.rol = 'admin').
 * Aprueba una reclamación y crea o vincula automáticamente su fila en
 * `public.negocios` (con `user_id`, `estado = 'aprobado'`, `tipo = 'alta'`,
 * `origen = 'reclamacion'`) sin duplicar nunca la ficha.
 */

const URL = process.env.VITE_SUPABASE_URL || "https://efywsccaxaxntmkeuqec.supabase.co";
const ANON = process.env.VITE_SUPABASE_ANON_KEY || "";
const SITE = "https://vistoenmaps.com";

export type FichaReclamada = {
  slug: string;
  categoria: string;
  ciudad: string;
  barrio: string;
};

type DatosEstaticos = {
  nombre?: string | null;
  barrio_slug?: string | null;
  direccion?: string | null;
  telefono?: string | null;
  email?: string | null;
  web?: string | null;
  horario?: string | Record<string, unknown> | null;
  descripcion?: string | null;
  servicios_destacados?: string[] | null;
  url_google_maps?: string | null;
  coordenadas?: { lat?: number; lng?: number } | null;
  valoracion_media?: number | null;
  num_resenas?: number | null;
  ciudad_nombre?: string | null;
  provincia?: string | null;
  comunidad?: string | null;
};

function limpiarTexto(valor: unknown): string {
  if (typeof valor !== "string") return "";
  // Quita caracteres de icono privado de Google Maps (p. ej. \ue0c8) y espacios sobrantes
  return valor.replace(/[\uE000-\uF8FF]/g, "").trim();
}

function titleCase(slug: string): string {
  return slug
    .split("-")
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

async function verificarAdmin(req: any, db: SupabaseClient): Promise<string | null> {
  const h = (req.headers?.authorization || "") as string;
  const token = h.startsWith("Bearer ") ? h.slice(7).trim() : "";
  if (!token || !ANON) return null;
  const publico = createClient(URL, ANON, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data } = await publico.auth.getUser(token);
  if (!data.user) return null;
  const { data: perfil } = await db.from("profiles").select("rol").eq("id", data.user.id).maybeSingle();
  return perfil?.rol === "admin" ? data.user.id : null;
}

async function cargarEstaticoRemoto(categoria: string, slug: string): Promise<DatosEstaticos | null> {
  if (!categoria || !slug) return null;
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 5000);
    const r = await fetch(`${SITE}/datos/${encodeURIComponent(categoria)}.json`, { signal: ctrl.signal });
    clearTimeout(timer);
    if (!r.ok) return null;
    const lista = await r.json();
    if (!Array.isArray(lista)) return null;
    return (lista.find((n: any) => n?.slug === slug) as DatosEstaticos) || null;
  } catch {
    return null;
  }
}

async function handleAprobar(req: any, res: any, db: SupabaseClient) {
  res.setHeader("Cache-Control", "no-store");
  const adminId = await verificarAdmin(req, db);
  if (!adminId) return res.status(403).json({ error: "Solo administradores" });

  const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};
  const reclamacionId = typeof body.reclamacion_id === "string" ? body.reclamacion_id.trim() : "";
  if (!reclamacionId) return res.status(400).json({ error: "Falta reclamacion_id" });

  const { data: claim, error: claimErr } = await db
    .from("reclamaciones")
    .select("*")
    .eq("id", reclamacionId)
    .maybeSingle();

  if (claimErr || !claim) return res.status(404).json({ error: "Reclamación no encontrada" });

  const ahora = new Date().toISOString();
  const { error: updClaimErr } = await db
    .from("reclamaciones")
    .update({ estado: "aprobada", motivo_rechazo: null, updated_at: ahora })
    .eq("id", reclamacionId);

  if (updClaimErr) {
    return res.status(500).json({ error: "No se pudo actualizar la reclamación" });
  }

  const slug = limpiarTexto(claim.ficha_slug);
  const categoria = limpiarTexto(claim.ficha_categoria_slug) || limpiarTexto(claim.categoria_slug);
  const ciudadSlug = limpiarTexto(claim.ficha_ciudad_slug) || limpiarTexto(claim.ciudad_slug);
  if (!slug || !categoria || !ciudadSlug || !claim.user_id) {
    return res.status(200).json({ ok: true, accion: "solo_reclamacion" });
  }

  const estaticoCliente =
    body.datos_estaticos && typeof body.datos_estaticos === "object"
      ? (body.datos_estaticos as DatosEstaticos)
      : null;
  const estatico = estaticoCliente || (await cargarEstaticoRemoto(categoria, slug));

  const barrioSlug = limpiarTexto(claim.ficha_barrio_slug) || limpiarTexto(estatico?.barrio_slug) || "centro";
  const nombre = limpiarTexto(claim.ficha_nombre) || limpiarTexto(estatico?.nombre) || limpiarTexto(claim.nombre) || slug;
  const ciudadNombre = limpiarTexto(claim.ciudad_nombre) || limpiarTexto(estatico?.ciudad_nombre) || titleCase(ciudadSlug);
  const direccion = limpiarTexto(claim.direccion) || limpiarTexto(estatico?.direccion) || null;
  const telefono = limpiarTexto(claim.telefono) || limpiarTexto(estatico?.telefono) || null;
  const email = limpiarTexto(claim.email) || limpiarTexto(estatico?.email) || null;
  const web = limpiarTexto(claim.web) || limpiarTexto(estatico?.web) || null;
  const urlMaps = limpiarTexto(claim.url_google_maps) || limpiarTexto(estatico?.url_google_maps) || null;
  const horario = typeof estatico?.horario === "string" ? limpiarTexto(estatico.horario) || null : null;
  const descripcion = limpiarTexto(estatico?.descripcion) || null;
  const serviciosDestacados =
    Array.isArray(estatico?.servicios_destacados) && estatico.servicios_destacados.length > 0
      ? estatico.servicios_destacados.filter((s): s is string => typeof s === "string" && s.trim().length > 0)
      : null;
  const lat =
    typeof claim.lat === "number" && claim.lat !== 0
      ? claim.lat
      : typeof estatico?.coordenadas?.lat === "number" && estatico.coordenadas.lat !== 0
        ? estatico.coordenadas.lat
        : null;
  const lng =
    typeof claim.lng === "number" && claim.lng !== 0
      ? claim.lng
      : typeof estatico?.coordenadas?.lng === "number" && estatico.coordenadas.lng !== 0
        ? estatico.coordenadas.lng
        : null;
  const valoracionMedia =
    typeof estatico?.valoracion_media === "number" && estatico.valoracion_media > 0
      ? estatico.valoracion_media
      : null;
  const numResenas =
    typeof estatico?.num_resenas === "number" && estatico.num_resenas > 0
      ? estatico.num_resenas
      : 0;

  const { data: existente } = await db
    .from("negocios")
    .select("*")
    .eq("slug", slug)
    .maybeSingle();

  if (existente) {
    const parche: Record<string, any> = {
      user_id: claim.user_id,
      estado: "aprobado",
      activo: true,
      tipo: "alta",
      origen: existente.origen || "reclamacion",
      aprobado_at: existente.aprobado_at || ahora,
      updated_at: ahora,
    };
    if (!limpiarTexto(existente.direccion) && direccion) parche.direccion = direccion;
    if (!limpiarTexto(existente.telefono) && telefono) parche.telefono = telefono;
    if (!limpiarTexto(existente.email) && email) parche.email = email;
    if (!limpiarTexto(existente.web) && web) parche.web = web;
    if (!limpiarTexto(existente.url_google_maps) && urlMaps) parche.url_google_maps = urlMaps;
    if (!existente.place_id && claim.place_id) parche.place_id = claim.place_id;
    if (!existente.lat && lat) parche.lat = lat;
    if (!existente.lng && lng) parche.lng = lng;
    if (!limpiarTexto(existente.horario) && horario) parche.horario = horario;
    if (!limpiarTexto(existente.descripcion) && descripcion) parche.descripcion = descripcion;
    if ((!Array.isArray(existente.servicios_destacados) || existente.servicios_destacados.length === 0) && serviciosDestacados) {
      parche.servicios_destacados = serviciosDestacados;
    }
    if (!existente.valoracion_media && valoracionMedia) parche.valoracion_media = valoracionMedia;
    if (!existente.num_resenas && numResenas) parche.num_resenas = numResenas;
    if (!limpiarTexto(existente.ciudad_nombre) && ciudadNombre) parche.ciudad_nombre = ciudadNombre;
    if (!limpiarTexto(existente.provincia) && limpiarTexto(estatico?.provincia)) parche.provincia = limpiarTexto(estatico?.provincia);
    if (!limpiarTexto(existente.comunidad) && limpiarTexto(estatico?.comunidad)) parche.comunidad = limpiarTexto(estatico?.comunidad);

    const { data: actualizado, error: updErr } = await db
      .from("negocios")
      .update(parche)
      .eq("id", existente.id)
      .select("id")
      .single();

    if (updErr || !actualizado) {
      return res.status(500).json({ error: "Reclamación aprobada pero no se pudo vincular el negocio existente" });
    }
    return res.status(200).json({ ok: true, negocio_id: actualizado.id, accion: "vinculado" });
  }

  const nuevoNegocio: Record<string, any> = {
    user_id: claim.user_id,
    slug,
    nombre,
    categoria_slug: categoria,
    ciudad_slug: ciudadSlug,
    ciudad_nombre: ciudadNombre,
    provincia: limpiarTexto(estatico?.provincia) || null,
    comunidad: limpiarTexto(estatico?.comunidad) || null,
    barrio_slug: barrioSlug,
    barrio_nombre: titleCase(barrioSlug),
    direccion,
    telefono,
    email,
    web,
    horario,
    descripcion,
    servicios_destacados: serviciosDestacados,
    url_google_maps: urlMaps,
    place_id: claim.place_id || null,
    lat,
    lng,
    valoracion_media: valoracionMedia,
    num_resenas: numResenas,
    estado: "aprobado",
    activo: true,
    tipo: "alta",
    origen: "reclamacion",
    verificacion_dominio: claim.verificacion_dominio || null,
    aprobado_at: ahora,
  };

  const { data: insertado, error: insErr } = await db
    .from("negocios")
    .insert(nuevoNegocio)
    .select("id")
    .single();

  if (insErr || !insertado) {
    return res.status(500).json({ error: "Reclamación aprobada pero no se pudo crear la vinculación en negocios" });
  }
  return res.status(200).json({ ok: true, negocio_id: insertado.id, accion: "creado" });
}

export default async function handler(req: any, res: any) {
  const clave = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (req.method === "POST") {
    if (!clave) return res.status(500).json({ error: "Servicio no configurado" });
    const db = createClient(URL, clave, { auth: { persistSession: false, autoRefreshToken: false } });
    try {
      return await handleAprobar(req, res, db);
    } catch (e: any) {
      return res.status(500).json({ error: e?.message || "Error interno" });
    }
  }

  if (req.method !== "GET") {
    res.setHeader("Allow", "GET, POST");
    return res.status(405).json({ reclamadas: [] });
  }
  res.setHeader("Cache-Control", "public, max-age=60, s-maxage=300, stale-while-revalidate=600");
  if (!clave) return res.status(200).json({ reclamadas: [] });
  try {
    const db = createClient(URL, clave, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data, error } = await db
      .from("reclamaciones")
      .select("ficha_slug,ficha_categoria_slug,ficha_ciudad_slug,ficha_barrio_slug")
      .eq("estado", "aprobada")
      .limit(5000);
    if (error || !data) return res.status(200).json({ reclamadas: [] });
    const vistas = new Set<string>();
    const reclamadas: FichaReclamada[] = [];
    for (const fila of data as Record<string, string | null>[]) {
      if (!fila.ficha_slug) continue;
      const ficha: FichaReclamada = {
        slug: fila.ficha_slug,
        categoria: fila.ficha_categoria_slug || "",
        ciudad: fila.ficha_ciudad_slug || "",
        barrio: fila.ficha_barrio_slug || "centro",
      };
      const claveRuta = [ficha.categoria, ficha.ciudad, ficha.barrio, ficha.slug].join("/");
      if (vistas.has(claveRuta)) continue;
      vistas.add(claveRuta);
      reclamadas.push(ficha);
    }
    return res.status(200).json({ reclamadas });
  } catch {
    return res.status(200).json({ reclamadas: [] });
  }
}
