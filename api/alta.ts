import type { VercelRequest, VercelResponse } from "@vercel/node";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

/**
 * Alta y reclamación desde /alta.
 * - Comprueba honeypot y tiempo mínimo de rellenado.
 * - Limita por IP (hash) y por cuenta en la base de datos.
 * - Guarda el origen (referrer, landing, UTM, user agent, hash de IP).
 * - Soporta negocios de área de servicio sin dirección (SAB), con radio máximo de 40 km.
 * La ficha sigue quedando pendiente: la aprueba el administrador como hasta ahora.
 */

const SUPABASE_URL = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL || "";
const SUPABASE_ANON = process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY || "";
const SUPABASE_SERVICE = process.env.SUPABASE_SERVICE_ROLE_KEY || "";
const TIEMPO_MINIMO_MS = 3000;
const MAX_RADIO_SAB_KM = 40;

const ALLOWED_ORIGINS = [
  "https://vistoenmaps.vercel.app",
  "https://vistoenmaps.com",
  "https://www.vistoenmaps.com",
  "http://localhost:5173",
];

const MSG_LIMITE_IP = "Hemos recibido demasiadas solicitudes desde esta conexión en las últimas 24 horas. Si necesitas dar de alta o reclamar otra ficha, escríbenos desde la página de contacto y lo revisamos.";
const MSG_LIMITE_CUENTA = "Tu cuenta ya ha enviado 5 solicitudes en las últimas 24 horas. Si necesitas añadir más fichas, escríbenos desde la página de contacto y lo revisamos.";
const MSG_ANTIBOT = "No hemos podido validar el envío. Recarga la página y vuelve a intentarlo con calma.";

interface CiudadCatalogo {
  slug: string;
  nombre: string;
  coordenadas?: { lat: number; lng: number };
}

let _ciudadesCache: CiudadCatalogo[] | null = null;
function cargarCiudades(): CiudadCatalogo[] {
  if (_ciudadesCache) return _ciudadesCache;
  try {
    const p = path.join(process.cwd(), "client", "src", "data", "ciudades.json");
    if (fs.existsSync(p)) {
      _ciudadesCache = JSON.parse(fs.readFileSync(p, "utf-8"));
      return _ciudadesCache || [];
    }
  } catch { /* fallback vacío */ }
  _ciudadesCache = [];
  return _ciudadesCache;
}

function normalizarLugar(t: string): string {
  return (t || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function haversineKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const rad = (v: number) => (v * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

function coordsValidas(c?: { lat: number; lng: number } | null): c is { lat: number; lng: number } {
  return Boolean(
    c &&
      Number.isFinite(c.lat) &&
      Number.isFinite(c.lng) &&
      Math.abs(c.lat) <= 90 &&
      Math.abs(c.lng) <= 180 &&
      (c.lat !== 0 || c.lng !== 0),
  );
}

function texto(v: unknown, max = 500): string {
  if (typeof v === "number") return String(v);
  if (typeof v !== "string") return "";
  return v.trim().slice(0, max);
}

function ipDe(req: VercelRequest): string {
  const h = req.headers;
  const cand = h["x-vercel-forwarded-for"] || h["x-forwarded-for"] || h["x-real-ip"] || "";
  return String(Array.isArray(cand) ? cand[0] : cand).split(",")[0].trim();
}

function hashIp(ip: string): string | null {
  if (!ip) return null;
  const secreto = process.env.VEM_IP_HASH_SECRET || SUPABASE_SERVICE;
  return crypto.createHmac("sha256", secreto).update("vem-ip:" + ip).digest("hex").slice(0, 32);
}

function numeroONull(v: unknown): number | null {
  if (typeof v === "number") return Number.isFinite(v) ? v : null;
  if (typeof v === "string" && v.trim()) {
    const n = Number(v);
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

function origenLimpio(o: any, req: VercelRequest) {
  const src = o && typeof o === "object" ? o : {};
  const refServidor = texto(req.headers.referer || req.headers.referrer, 1000);
  return {
    referrer: texto(src.referrer, 1000),
    landing: texto(src.landing, 1000),
    pagina: texto(src.pagina, 1000) || refServidor,
    utm_source: texto(src.utm_source, 200),
    utm_medium: texto(src.utm_medium, 200),
    utm_campaign: texto(src.utm_campaign, 200),
    utm_term: texto(src.utm_term, 200),
    utm_content: texto(src.utm_content, 200),
    referer_servidor: refServidor,
  };
}

function tokenHash(token: string): string {
  return crypto.createHash("sha256").update(token, "utf8").digest("hex");
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const origin = String(req.headers.origin || "");
  if (ALLOWED_ORIGINS.includes(origin)) res.setHeader("Access-Control-Allow-Origin", origin);
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
  res.setHeader("Cache-Control", "no-store");
  if (req.method === "OPTIONS") return res.status(200).end();
  if (req.method !== "POST") return res.status(405).json({ error: "Método no permitido" });

  if (!SUPABASE_URL || !SUPABASE_SERVICE || !SUPABASE_ANON) {
    return res.status(503).json({ error: "El formulario no está disponible ahora mismo. Inténtalo de nuevo en unos minutos." });
  }

  let body: any = req.body;
  if (typeof body === "string") {
    try { body = JSON.parse(body); } catch { body = {}; }
  }
  body = body && typeof body === "object" ? body : {};

  const servicio: SupabaseClient = createClient(SUPABASE_URL, SUPABASE_SERVICE, { auth: { persistSession: false, autoRefreshToken: false } });
  const ipHash = hashIp(ipDe(req));
  const ua = texto(req.headers["user-agent"], 500);

  const registrarIntento = async (resultado: string, userId: string | null, email: string | null) => {
    try { await servicio.rpc("vem_alta_intento_registrar", { p_ip_hash: ipHash, p_user_id: userId, p_email: email, p_resultado: resultado }); } catch { /* no bloquear */ }
  };

  // Sesión iniciada (opcional)
  let usuario: { id: string; email?: string } | null = null;
  const auth = String(req.headers.authorization || "");
  if (auth.toLowerCase().startsWith("bearer ")) {
    const jwt = auth.slice(7).trim();
    if (jwt && jwt !== SUPABASE_ANON) {
      const { data } = await servicio.auth.getUser(jwt);
      if (data?.user) usuario = { id: data.user.id, email: data.user.email || undefined };
    }
  }

  const s = body.solicitud && typeof body.solicitud === "object" ? body.solicitud : {};
  const email = usuario ? (usuario.email || "") : texto(body.email, 200).toLowerCase();

  // 1. Honeypot y tiempo mínimo
  const trampa = texto(body.sitio_web_empresa, 200);
  const inicio = Number(body.inicio_ms);
  const transcurrido = Number.isFinite(inicio) && inicio > 0 ? Date.now() - inicio : -1;
  if (trampa || transcurrido < TIEMPO_MINIMO_MS || transcurrido > 1000 * 60 * 60 * 24) {
    await registrarIntento(trampa ? "honeypot" : "tiempo", usuario?.id || null, email || null);
    return res.status(400).json({ error: MSG_ANTIBOT, motivo: "antibot" });
  }

  // 2. Validación básica (igual que el formulario)
  const modo = s.modo === "reclamacion" ? "reclamacion" : "alta";
  const esSab = modo === "alta" && Boolean(s.es_sab);
  const nombre = texto(s.nombre, 200);
  const categoria = texto(s.categoria_slug, 100);
  const ciudadSlug = texto(s.ciudad_slug, 120);
  const ciudadNombre = texto(s.ciudad_nombre, 150);
  const direccion = esSab ? "" : texto(s.direccion, 300);
  const telefono = texto(s.telefono, 50);

  if (!nombre || !categoria || !ciudadSlug || !telefono || (!esSab && !direccion)) {
    return res.status(400).json({
      error: esSab
        ? "Nombre, categoría, municipio base, radio de servicio y teléfono son obligatorios"
        : "Nombre, categoría, ciudad, dirección y teléfono son obligatorios",
    });
  }
  if (telefono.replace(/\D/g, "").length < 9) {
    return res.status(400).json({ error: "El teléfono necesita al menos 9 dígitos" });
  }

  // Validación de área de servicio (SAB, máx. 40 km)
  let areaRadioKm: number | null = null;
  let areaCentroLat: number | null = null;
  let areaCentroLng: number | null = null;
  let areaMunicipios: string[] = [];
  let areaCodigoPostal = "";

  if (esSab) {
    const rawRadio = numeroONull(s.area_radio_km);
    if (rawRadio === null || !Number.isInteger(rawRadio) || rawRadio < 1 || rawRadio > MAX_RADIO_SAB_KM) {
      return res.status(400).json({
        error: `El radio de servicio debe ser un número entero entre 1 y ${MAX_RADIO_SAB_KM} km desde el punto central.`,
        motivo: "sab_radio_invalido",
      });
    }
    areaRadioKm = rawRadio;
    areaCodigoPostal = texto(s.area_codigo_postal, 12);

    const catalogo = cargarCiudades();
    const porNombre = new Map<string, CiudadCatalogo>();
    const porSlug = new Map<string, CiudadCatalogo>();
    for (const c of catalogo) {
      porSlug.set(c.slug, c);
      porNombre.set(normalizarLugar(c.nombre), c);
      porNombre.set(normalizarLugar(c.slug), c);
    }

    const latIn = numeroONull(s.area_centro_lat);
    const lngIn = numeroONull(s.area_centro_lng);
    if (latIn !== null && lngIn !== null && coordsValidas({ lat: latIn, lng: lngIn })) {
      areaCentroLat = latIn;
      areaCentroLng = lngIn;
    } else {
      const ciuBase = porSlug.get(ciudadSlug) || porNombre.get(normalizarLugar(ciudadNombre));
      if (ciuBase && coordsValidas(ciuBase.coordenadas)) {
        areaCentroLat = ciuBase.coordenadas.lat;
        areaCentroLng = ciuBase.coordenadas.lng;
      }
    }

    const rawMunis = Array.isArray(s.area_municipios) ? s.area_municipios : [];
    const vistos = new Set<string>();
    const fueraDeRango: string[] = [];
    const centro = areaCentroLat !== null && areaCentroLng !== null ? { lat: areaCentroLat, lng: areaCentroLng } : null;

    for (const item of rawMunis) {
      const limpio = texto(item, 120);
      if (!limpio) continue;
      const norm = normalizarLugar(limpio);
      if (!norm || vistos.has(norm)) continue;
      vistos.add(norm);

      const encontrado = porNombre.get(norm);
      if (centro && encontrado && coordsValidas(encontrado.coordenadas)) {
        const km = haversineKm(centro, encontrado.coordenadas);
        if (km > MAX_RADIO_SAB_KM + 0.01) {
          fueraDeRango.push(`${limpio} (${Math.round(km)} km)`);
          continue;
        }
      }
      areaMunicipios.push(limpio);
      if (areaMunicipios.length >= 30) break;
    }

    if (fueraDeRango.length > 0) {
      return res.status(400).json({
        error: `Estos municipios superan el límite de ${MAX_RADIO_SAB_KM} km desde el punto central: ${fueraDeRango.join(", ")}.`,
        motivo: "sab_municipio_fuera_de_rango",
      });
    }
  }

  const password = typeof body.password === "string" ? body.password : "";
  if (!usuario) {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 6) {
      return res.status(400).json({ error: "Hace falta un email y una contraseña de al menos 6 caracteres" });
    }
  }
  const ficha = s.ficha && typeof s.ficha === "object" ? s.ficha : null;
  if (modo === "reclamacion" && !ficha) {
    return res.status(400).json({ error: "Falta la ficha que quieres reclamar." });
  }
  const verif = ["coincide", "no_coincide", "sin_web"].includes(s.verificacion_dominio) ? s.verificacion_dominio : "sin_web";

  const solicitud = {
    modo,
    es_sab: esSab,
    nombre,
    slug: texto(s.slug, 200) || "negocio",
    categoria_slug: categoria,
    ciudad_slug: ciudadSlug,
    ciudad_nombre: ciudadNombre,
    barrio_slug: texto(s.barrio_slug, 120) || "centro",
    direccion,
    telefono,
    web: texto(s.web, 300),
    url_google_maps: texto(s.url_google_maps, 1000),
    place_id: texto(s.place_id, 200),
    lat: esSab ? "" : (s.lat === undefined || s.lat === null ? "" : s.lat),
    lng: esSab ? "" : (s.lng === undefined || s.lng === null ? "" : s.lng),
    area_radio_km: esSab ? areaRadioKm : null,
    area_centro_lat: esSab ? areaCentroLat : null,
    area_centro_lng: esSab ? areaCentroLng : null,
    area_municipios: esSab ? areaMunicipios : [],
    area_codigo_postal: esSab ? areaCodigoPostal : "",
    verificacion_dominio: verif,
    ficha: ficha ? {
      slug: texto(ficha.slug, 200),
      categoria_slug: texto(ficha.categoria_slug, 100),
      ciudad_slug: texto(ficha.ciudad_slug, 120),
      barrio_slug: texto(ficha.barrio_slug, 120) || "centro",
      nombre: texto(ficha.nombre, 200),
    } : null,
  };

  // 3. Límite por IP y por cuenta + permiso de un solo uso
  const token = crypto.randomBytes(24).toString("hex");
  const hash = tokenHash(token);
  const { data: permiso, error: errPermiso } = await servicio.rpc("vem_alta_permiso_crear", {
    p_token_hash: hash,
    p_ip_hash: ipHash,
    p_user_agent: ua,
    p_origen: origenLimpio(body.origen, req),
    p_email: email || null,
    p_user_id: usuario?.id || null,
  });
  if (errPermiso) {
    console.error("vem_alta_permiso_crear", errPermiso.message);
    return res.status(500).json({ error: "No se ha podido enviar la solicitud. Inténtalo de nuevo en unos minutos." });
  }
  if (!permiso?.ok) {
    const motivo = permiso?.motivo === "limite_cuenta" ? "limite_cuenta" : "limite_ip";
    return res.status(429).json({ error: motivo === "limite_cuenta" ? MSG_LIMITE_CUENTA : MSG_LIMITE_IP, motivo });
  }

  // 4a. Con sesión: insertar con service role y guardar origen
  if (usuario) {
    let negocioId: string | null = null;
    let reclamacionId: string | null = null;
    if (modo === "reclamacion" && solicitud.ficha) {
      const { data, error } = await servicio.from("reclamaciones").insert({
        user_id: usuario.id,
        ficha_slug: solicitud.ficha.slug,
        ficha_categoria_slug: solicitud.ficha.categoria_slug,
        ficha_ciudad_slug: solicitud.ficha.ciudad_slug,
        ficha_barrio_slug: solicitud.ficha.barrio_slug,
        ficha_nombre: solicitud.ficha.nombre,
        nombre: solicitud.nombre,
        categoria_slug: solicitud.categoria_slug,
        ciudad_slug: solicitud.ciudad_slug,
        ciudad_nombre: solicitud.ciudad_nombre,
        direccion: solicitud.direccion,
        telefono: solicitud.telefono,
        email: email || null,
        web: solicitud.web || null,
        url_google_maps: solicitud.url_google_maps || null,
        place_id: solicitud.place_id || null,
        lat: numeroONull(solicitud.lat),
        lng: numeroONull(solicitud.lng),
        estado: "pendiente",
        verificacion_dominio: solicitud.verificacion_dominio,
      }).select("id").single();
      if (error) return res.status(400).json({ error: error.message });
      reclamacionId = data.id;
    } else {
      let slug = solicitud.slug;
      let ultimo = "";
      for (let intento = 0; intento < 3; intento++) {
        const { data, error } = await servicio.from("negocios").insert({
          nombre: solicitud.nombre,
          slug,
          categoria_slug: solicitud.categoria_slug,
          ciudad_slug: solicitud.ciudad_slug,
          barrio_slug: solicitud.barrio_slug || "centro",
          ciudad_nombre: solicitud.ciudad_nombre,
          direccion: esSab ? null : solicitud.direccion,
          telefono: solicitud.telefono,
          email: email || null,
          web: solicitud.web || null,
          url_google_maps: solicitud.url_google_maps || null,
          place_id: solicitud.place_id || null,
          lat: esSab ? null : numeroONull(solicitud.lat),
          lng: esSab ? null : numeroONull(solicitud.lng),
          es_sab: esSab,
          area_centro_lat: esSab ? areaCentroLat : null,
          area_centro_lng: esSab ? areaCentroLng : null,
          area_radio_km: esSab ? areaRadioKm : null,
          area_municipios: esSab ? areaMunicipios : [],
          area_codigo_postal: esSab && areaCodigoPostal ? areaCodigoPostal : null,
          user_id: usuario.id,
          estado: "pendiente",
          origen: "alta",
          tipo: "alta",
          verificacion_dominio: solicitud.verificacion_dominio,
        }).select("id").single();
        if (!error && data) { negocioId = data.id; break; }
        ultimo = error?.message || "";
        if (error?.code === "23505") { slug = solicitud.slug + "-" + crypto.randomBytes(3).toString("hex"); continue; }
        break;
      }
      if (!negocioId) return res.status(400).json({ error: ultimo || "No se ha podido guardar la solicitud." });
    }
    await servicio.rpc("vem_alta_origen_guardar", {
      p_token_hash: hash,
      p_tipo: modo,
      p_negocio_id: negocioId,
      p_reclamacion_id: reclamacionId,
      p_user_id: usuario.id,
      p_email: email || null,
    });
    return res.status(200).json({ ok: true, sesion: null, negocio_id: negocioId, reclamacion_id: reclamacionId });
  }

  // 4b. Sin sesión: crear la cuenta; el trigger valida el permiso y guarda el origen
  const publico = createClient(SUPABASE_URL, SUPABASE_ANON, { auth: { persistSession: false, autoRefreshToken: false } });
  const proto = String(req.headers["x-forwarded-proto"] || "https");
  const host = String(req.headers["x-forwarded-host"] || req.headers.host || "vistoenmaps.com");
  const { data, error } = await publico.auth.signUp({
    email,
    password,
    options: {
      data: {
        role: "business",
        nombre_negocio: solicitud.nombre,
        categoria_negocio: solicitud.categoria_slug,
        ciudad: solicitud.ciudad_nombre,
        alta_solicitud: solicitud,
        alta_permiso: token,
      },
      emailRedirectTo: proto + "://" + host + "/login",
    },
  });
  if (error) {
    await registrarIntento("error_registro", null, email);
    const msg = String(error.message || "");
    if (/vem_alta_limite/.test(msg)) return res.status(429).json({ error: MSG_LIMITE_IP, motivo: "limite_ip" });
    if (/vem_sab_radio/.test(msg)) return res.status(400).json({ error: `El radio de servicio no puede superar los ${MAX_RADIO_SAB_KM} km.`, motivo: "sab_radio_invalido" });
    if (/vem_alta_/.test(msg) || /database error/i.test(msg)) return res.status(400).json({ error: MSG_ANTIBOT, motivo: "antibot" });
    return res.status(400).json({ error: msg || "No se ha podido crear la cuenta." });
  }
  return res.status(200).json({
    ok: true,
    user_id: data.user?.id || null,
    sesion: data.session ? {
      access_token: data.session.access_token,
      refresh_token: data.session.refresh_token,
    } : null,
  });
}
