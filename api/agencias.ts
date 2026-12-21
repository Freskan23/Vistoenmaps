import type { VercelRequest, VercelResponse } from "@vercel/node";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import {
  BASE_URL,
  esCategoriaValida,
  slugify,
  urlPublicaNegocio,
} from "../shared/mcp.mjs";
import {
  MAX_FILAS_LOTE,
  MAX_LOTES_HORA,
  analizarLoteFilas,
  normalizarHostWeb,
  normalizarTelefonoDigitos,
  type NegocioNormalizadoCsv,
} from "../shared/agencias-csv.mjs";
import {
  construirEmailLoteAgencia,
  enviarEmailAdmin,
} from "../shared/notificar-admin.mjs";

const SUPABASE_URL = process.env.VITE_SUPABASE_URL || "";
const SUPABASE_ANON = process.env.VITE_SUPABASE_ANON_KEY || "";
const SUPABASE_SERVICE = process.env.SUPABASE_SERVICE_ROLE_KEY || "";

type AuthUser = {
  id: string;
  email: string;
  rol: string;
};

type NegocioExistente = {
  id?: string | null;
  user_id?: string | null;
  slug: string;
  nombre: string;
  categoria_slug: string;
  ciudad_slug: string;
  barrio_slug: string;
  telefono: string | null;
  web: string | null;
  estado?: string | null;
  fuente: "supabase" | "catalogo";
};

function db(): SupabaseClient | null {
  if (!SUPABASE_URL || !SUPABASE_SERVICE) return null;
  return createClient(SUPABASE_URL, SUPABASE_SERVICE, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

async function autenticar(token: string, servicio: SupabaseClient): Promise<AuthUser | null> {
  if (!token || !SUPABASE_URL || !SUPABASE_ANON) return null;
  const publico = createClient(SUPABASE_URL, SUPABASE_ANON, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data } = await publico.auth.getUser(token);
  if (!data.user) return null;
  const { data: perfil } = await servicio
    .from("profiles")
    .select("email,rol")
    .eq("id", data.user.id)
    .maybeSingle();
  return {
    id: data.user.id,
    email: perfil?.email || data.user.email || "",
    rol: perfil?.rol || "business",
  };
}

const cacheCatalogo = new Map<string, { at: number; items: Record<string, any>[] }>();

async function cargarCatalogoCategoria(categoriaSlug: string): Promise<Record<string, any>[]> {
  if (!esCategoriaValida(categoriaSlug)) return [];
  const cached = cacheCatalogo.get(categoriaSlug);
  if (cached && Date.now() - cached.at < 5 * 60_000) return cached.items;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 3000);
  try {
    const r = await fetch(BASE_URL + "/datos/" + encodeURIComponent(categoriaSlug) + ".json", {
      signal: ctrl.signal,
    });
    if (!r.ok) return [];
    const data = await r.json();
    const items = Array.isArray(data) ? data : [];
    cacheCatalogo.set(categoriaSlug, { at: Date.now(), items });
    return items;
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
  }
}

function construirIndiceExistentes(items: NegocioExistente[]) {
  const porSlug = new Map<string, NegocioExistente>();
  const porNombre = new Map<string, NegocioExistente>();
  const porTel = new Map<string, NegocioExistente>();
  const porWeb = new Map<string, NegocioExistente>();

  for (const item of items) {
    if (item.slug && !porSlug.has(item.slug)) porSlug.set(item.slug, item);
    const kNombre = item.categoria_slug + "|" + item.ciudad_slug + "|" + slugify(item.nombre);
    if (!porNombre.has(kNombre)) porNombre.set(kNombre, item);
    const tel = normalizarTelefonoDigitos(item.telefono);
    if (tel.length >= 9) {
      const kTel = item.categoria_slug + "|" + item.ciudad_slug + "|" + tel;
      if (!porTel.has(kTel)) porTel.set(kTel, item);
    }
    const host = normalizarHostWeb(item.web);
    if (host) {
      const kWeb = item.categoria_slug + "|" + item.ciudad_slug + "|" + host;
      if (!porWeb.has(kWeb)) porWeb.set(kWeb, item);
    }
  }

  return {
    buscar(d: NegocioNormalizadoCsv): { match: NegocioExistente; motivo: string } | null {
      const bySlug = porSlug.get(d.slug);
      if (bySlug) return { match: bySlug, motivo: "mismo slug" };
      const byNombre = porNombre.get(d.categoria_slug + "|" + d.ciudad_slug + "|" + slugify(d.nombre));
      if (byNombre) return { match: byNombre, motivo: "mismo nombre en la misma ciudad y categoría" };
      const tel = normalizarTelefonoDigitos(d.telefono);
      if (tel.length >= 9) {
        const byTel = porTel.get(d.categoria_slug + "|" + d.ciudad_slug + "|" + tel);
        if (byTel) return { match: byTel, motivo: "mismo teléfono en la misma ciudad y categoría" };
      }
      const host = normalizarHostWeb(d.web);
      if (host) {
        const byWeb = porWeb.get(d.categoria_slug + "|" + d.ciudad_slug + "|" + host);
        if (byWeb) return { match: byWeb, motivo: "mismo dominio web en la misma ciudad y categoría" };
      }
      return null;
    },
  };
}

async function clasificarLote(
  servicio: SupabaseClient,
  user: AuthUser,
  filasCrudas: Record<string, unknown>[],
) {
  const analisis = analizarLoteFilas(filasCrudas, MAX_FILAS_LOTE);
  const categoriasUnicas = Array.from(
    new Set(
      analisis.filas
        .filter((f) => f.ok && f.data)
        .map((f) => f.data!.categoria_slug),
    ),
  );
  const slugsUnicos = analisis.filas
    .filter((f) => f.ok && f.data)
    .map((f) => f.data!.slug);

  const existentesDb: NegocioExistente[] = [];
  if (categoriasUnicas.length > 0) {
    const [porCatRes, porSlugRes] = await Promise.all([
      servicio
        .from("negocios")
        .select("id,user_id,slug,nombre,categoria_slug,ciudad_slug,barrio_slug,telefono,web,estado")
        .in("categoria_slug", categoriasUnicas)
        .limit(2000),
      slugsUnicos.length > 0
        ? servicio
            .from("negocios")
            .select("id,user_id,slug,nombre,categoria_slug,ciudad_slug,barrio_slug,telefono,web,estado")
            .in("slug", slugsUnicos.slice(0, 300))
        : Promise.resolve({ data: [] as any[] }),
    ]);

    const vistosId = new Set<string>();
    for (const row of [...(porSlugRes.data || []), ...(porCatRes.data || [])]) {
      const key = String(row.id || row.slug);
      if (vistosId.has(key)) continue;
      vistosId.add(key);
      existentesDb.push({
        id: row.id,
        user_id: row.user_id,
        slug: row.slug,
        nombre: row.nombre,
        categoria_slug: row.categoria_slug,
        ciudad_slug: row.ciudad_slug,
        barrio_slug: row.barrio_slug || "centro",
        telefono: row.telefono || null,
        web: row.web || null,
        estado: row.estado || null,
        fuente: "supabase",
      });
    }
  }

  const existentesCat: NegocioExistente[] = [];
  for (let i = 0; i < categoriasUnicas.length; i += 8) {
    const slice = categoriasUnicas.slice(i, i + 8);
    const results = await Promise.all(slice.map((cat) => cargarCatalogoCategoria(cat)));
    results.forEach((items, idx) => {
      const cat = slice[idx];
      for (const item of items) {
        if (!item?.slug) continue;
        existentesCat.push({
          slug: item.slug,
          nombre: item.nombre || item.slug,
          categoria_slug: item.categoria_slug || cat,
          ciudad_slug: item.ciudad_slug || "",
          barrio_slug: item.barrio_slug || "centro",
          telefono: item.telefono || null,
          web: item.web || null,
          fuente: "catalogo",
        });
      }
    });
  }

  const propios = existentesDb.filter((e) => e.user_id === user.id);
  const ajenosDb = existentesDb.filter((e) => e.user_id !== user.id);
  const idxPropios = construirIndiceExistentes(propios);
  const idxAjenos = construirIndiceExistentes([...ajenosDb, ...existentesCat]);

  let crear = 0;
  let actualizar = 0;
  let duplicados = 0;
  let errores = 0;
  let conAvisos = 0;

  const filasClasificadas = analisis.filas.map((f) => {
    if (!f.ok || !f.data) {
      if (f.estado === "duplicado_archivo") {
        duplicados++;
        return {
          fila: f.fila,
          accion: "duplicado" as const,
          data: f.data,
          errores: f.errores,
          avisos: f.avisos,
          existente: null,
          motivo: "Duplicado dentro del mismo archivo",
        };
      }
      errores++;
      return {
        fila: f.fila,
        accion: "error" as const,
        data: null,
        errores: f.errores,
        avisos: f.avisos,
        existente: null,
        motivo: null,
      };
    }

    if (f.avisos.length > 0) conAvisos++;

    const matchPropio = idxPropios.buscar(f.data);
    if (matchPropio && matchPropio.match.id) {
      actualizar++;
      return {
        fila: f.fila,
        accion: "actualizar" as const,
        data: f.data,
        errores: [],
        avisos: f.avisos,
        existente: {
          id: matchPropio.match.id,
          slug: matchPropio.match.slug,
          nombre: matchPropio.match.nombre,
          estado: matchPropio.match.estado,
          url_publica: urlPublicaNegocio({
            categoria_slug: matchPropio.match.categoria_slug,
            ciudad_slug: matchPropio.match.ciudad_slug,
            barrio_slug: matchPropio.match.barrio_slug || "centro",
            slug: matchPropio.match.slug,
          }),
        },
        motivo: "Ficha propia (" + matchPropio.motivo + ")",
      };
    }

    const matchAjeno = idxAjenos.buscar(f.data);
    if (matchAjeno) {
      duplicados++;
      return {
        fila: f.fila,
        accion: "duplicado" as const,
        data: f.data,
        errores: [],
        avisos: f.avisos,
        existente: {
          id: matchAjeno.match.id || null,
          slug: matchAjeno.match.slug,
          nombre: matchAjeno.match.nombre,
          estado: matchAjeno.match.estado || "publicado",
          url_publica: urlPublicaNegocio({
            categoria_slug: matchAjeno.match.categoria_slug,
            ciudad_slug: matchAjeno.match.ciudad_slug,
            barrio_slug: matchAjeno.match.barrio_slug || "centro",
            slug: matchAjeno.match.slug,
          }),
        },
        motivo: "Ya existe en el directorio (" + matchAjeno.motivo + ")",
      };
    }

    crear++;
    return {
      fila: f.fila,
      accion: "crear" as const,
      data: f.data,
      errores: [],
      avisos: f.avisos,
      existente: null,
      motivo: null,
    };
  });

  return {
    truncado: analisis.truncado,
    totalOriginal: analisis.totalOriginal,
    resumen: {
      total: filasClasificadas.length,
      crear,
      actualizar,
      duplicados,
      errores,
      conAvisos,
    },
    filas: filasClasificadas,
  };
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader("Cache-Control", "no-store");
  const servicio = db();
  if (!servicio) return res.status(503).json({ error: "Servicio no configurado" });

  const token = String(req.headers.authorization || "").replace(/^Bearer\s+/i, "").trim();
  const user = await autenticar(token, servicio);
  if (!user) return res.status(401).json({ error: "Inicia sesión para usar el panel de agencias." });

  if (req.method === "GET") {
    const [agenciaRes, lotesRes, negociosRes] = await Promise.all([
      servicio.from("vem_agencias").select("*").eq("user_id", user.id).maybeSingle(),
      servicio
        .from("vem_agencia_lotes")
        .select("id,archivo_nombre,total_filas,creadas,actualizadas,omitidas,errores,estado_publicacion,creado_at")
        .eq("user_id", user.id)
        .order("creado_at", { ascending: false })
        .limit(30),
      servicio
        .from("negocios")
        .select("id,slug,nombre,categoria_slug,ciudad_slug,ciudad_nombre,barrio_slug,direccion,telefono,web,estado,origen,created_at,updated_at")
        .eq("user_id", user.id)
        .order("updated_at", { ascending: false })
        .limit(100),
    ]);

    return res.status(200).json({
      agencia: agenciaRes.data || null,
      lotes: lotesRes.data || [],
      negocios: (negociosRes.data || []).map((n) => ({
        ...n,
        url_publica: urlPublicaNegocio({
          categoria_slug: n.categoria_slug,
          ciudad_slug: n.ciudad_slug,
          barrio_slug: n.barrio_slug || "centro",
          slug: n.slug,
        }),
      })),
      limites: {
        max_filas: MAX_FILAS_LOTE,
        max_lotes_hora: MAX_LOTES_HORA,
      },
    });
  }

  if (req.method !== "POST") {
    return res.status(405).json({ error: "Método no permitido" });
  }

  const body = (req.body || {}) as Record<string, any>;
  const accion = String(body.accion || "").trim();

  if (accion === "activar") {
    const nombre = String(body.nombre || "").trim().slice(0, 120);
    if (nombre.length < 2) {
      return res.status(400).json({ error: "Indica el nombre de tu agencia o consultora (mínimo 2 caracteres)." });
    }
    const webRaw = String(body.web || "").trim().slice(0, 240);
    const web = webRaw ? (/^https?:\/\//i.test(webRaw) ? webRaw : "https://" + webRaw) : null;
    const telefono = String(body.telefono || "").trim().slice(0, 40) || null;
    const now = new Date().toISOString();

    const { data: existente } = await servicio
      .from("vem_agencias")
      .select("id")
      .eq("user_id", user.id)
      .maybeSingle();

    if (existente) {
      const { data: updated, error } = await servicio
        .from("vem_agencias")
        .update({ nombre, web, telefono, updated_at: now })
        .eq("id", existente.id)
        .select("*")
        .single();
      if (error) return res.status(500).json({ error: "No se pudo actualizar el perfil de agencia." });
      return res.status(200).json({ agencia: updated });
    }

    const { data: creada, error } = await servicio
      .from("vem_agencias")
      .insert({
        user_id: user.id,
        nombre,
        email: user.email,
        web,
        telefono,
        activa: true,
        auto_aprobar: user.rol === "admin",
      })
      .select("*")
      .single();

    if (error || !creada) {
      return res.status(500).json({ error: "No se pudo activar el espacio de agencia." });
    }
    return res.status(201).json({ agencia: creada });
  }

  if (accion === "previsualizar") {
    const filasCrudas = Array.isArray(body.filas) ? body.filas : [];
    if (filasCrudas.length === 0) {
      return res.status(400).json({ error: "No hay filas para previsualizar." });
    }
    const resultado = await clasificarLote(servicio, user, filasCrudas);
    return res.status(200).json(resultado);
  }

  if (accion === "importar") {
    const { data: agencia } = await servicio
      .from("vem_agencias")
      .select("*")
      .eq("user_id", user.id)
      .maybeSingle();

    if (!agencia) {
      return res.status(400).json({ error: "Activa primero tu espacio de agencia." });
    }
    if (!agencia.activa) {
      return res.status(403).json({ error: "Tu espacio de agencia está pausado. Contacta con soporte." });
    }

    const filasCrudas = Array.isArray(body.filas) ? body.filas : [];
    if (filasCrudas.length === 0) {
      return res.status(400).json({ error: "El archivo no contiene filas válidas." });
    }
    if (filasCrudas.length > MAX_FILAS_LOTE) {
      return res.status(400).json({
        error: "El límite por lote es de " + MAX_FILAS_LOTE + " filas (has enviado " + filasCrudas.length + "). Divide el archivo en varios lotes.",
      });
    }

    const haceUnaHora = new Date(Date.now() - 60 * 60_000).toISOString();
    const { count: lotesRecientes } = await servicio
      .from("vem_agencia_lotes")
      .select("id", { count: "exact", head: true })
      .eq("agencia_id", agencia.id)
      .gte("creado_at", haceUnaHora);

    if ((lotesRecientes || 0) >= MAX_LOTES_HORA) {
      return res.status(429).json({
        error: "Has alcanzado el límite de " + MAX_LOTES_HORA + " lotes por hora. Espera unos minutos antes de subir otro archivo.",
      });
    }

    const actualizarExistentes = body.actualizar_existentes !== false;
    const archivoNombre = String(body.archivo_nombre || "subida-agencia.csv").trim().slice(0, 160);
    const autoAprobar = Boolean(agencia.auto_aprobar || user.rol === "admin");
    const estadoPublicacion = autoAprobar ? "aprobado" : "pendiente";

    const clasificacion = await clasificarLote(servicio, user, filasCrudas);
    const now = new Date().toISOString();

    const { data: lote, error: errLote } = await servicio
      .from("vem_agencia_lotes")
      .insert({
        agencia_id: agencia.id,
        user_id: user.id,
        agencia_nombre: agencia.nombre,
        archivo_nombre: archivoNombre,
        total_filas: clasificacion.resumen.total,
        estado_publicacion: estadoPublicacion,
      })
      .select("id")
      .single();

    if (errLote || !lote) {
      return res.status(500).json({ error: "No se pudo registrar el lote de importación." });
    }

    let creadas = 0;
    let actualizadas = 0;
    let omitidas = 0;
    let errores = 0;
    const detalle: Array<{
      fila: number;
      nombre: string;
      slug: string | null;
      accion: "creada" | "actualizada" | "omitida" | "error";
      motivo?: string;
      url_publica?: string;
    }> = [];

    for (const item of clasificacion.filas) {
      if (item.accion === "error" || !item.data) {
        errores++;
        detalle.push({
          fila: item.fila,
          nombre: String((filasCrudas[item.fila - 2] as any)?.nombre || "Fila " + item.fila),
          slug: null,
          accion: "error",
          motivo: item.errores.join(" "),
        });
        continue;
      }

      if (item.accion === "duplicado") {
        omitidas++;
        detalle.push({
          fila: item.fila,
          nombre: item.data.nombre,
          slug: item.existente?.slug || item.data.slug,
          accion: "omitida",
          motivo: item.motivo || "Duplicado",
          url_publica: item.existente?.url_publica,
        });
        continue;
      }

      if (item.accion === "actualizar" && item.existente?.id) {
        if (!actualizarExistentes) {
          omitidas++;
          detalle.push({
            fila: item.fila,
            nombre: item.data.nombre,
            slug: item.existente.slug,
            accion: "omitida",
            motivo: "Actualización de fichas existentes desactivada",
            url_publica: item.existente.url_publica,
          });
          continue;
        }

        const { error: errUpd } = await servicio
          .from("negocios")
          .update({
            nombre: item.data.nombre,
            ciudad_nombre: item.data.ciudad_nombre,
            barrio_slug: item.data.barrio_slug,
            barrio_nombre: item.data.barrio_nombre,
            direccion: item.data.direccion,
            telefono: item.data.telefono,
            web: item.data.web,
            email: item.data.email,
            descripcion: item.data.descripcion,
            servicios_destacados: item.data.servicios_destacados,
            horario: item.data.horario,
            url_google_maps: item.data.url_google_maps,
            place_id: item.data.place_id,
            lat: item.data.lat,
            lng: item.data.lng,
            lote_id: lote.id,
            updated_at: now,
          })
          .eq("id", item.existente.id)
          .eq("user_id", user.id);

        if (errUpd) {
          errores++;
          detalle.push({
            fila: item.fila,
            nombre: item.data.nombre,
            slug: item.existente.slug,
            accion: "error",
            motivo: errUpd.message,
          });
        } else {
          actualizadas++;
          detalle.push({
            fila: item.fila,
            nombre: item.data.nombre,
            slug: item.existente.slug,
            accion: "actualizada",
            url_publica: item.existente.url_publica,
          });
        }
        continue;
      }

      const { data: ins, error: errIns } = await servicio
        .from("negocios")
        .insert({
          ...item.data,
          user_id: user.id,
          lote_id: lote.id,
          estado: estadoPublicacion,
          activo: autoAprobar,
          tipo: "alta",
          origen: "agencia_csv",
          aprobado_at: autoAprobar ? now : null,
        })
        .select("id,slug,categoria_slug,ciudad_slug,barrio_slug")
        .single();

      if (errIns || !ins) {
        errores++;
        detalle.push({
          fila: item.fila,
          nombre: item.data.nombre,
          slug: item.data.slug,
          accion: "error",
          motivo: errIns?.code === "23505" ? "Ya existe una ficha con ese slug." : errIns?.message || "Error al guardar",
        });
      } else {
        creadas++;
        detalle.push({
          fila: item.fila,
          nombre: item.data.nombre,
          slug: ins.slug,
          accion: "creada",
          url_publica: urlPublicaNegocio({
            categoria_slug: ins.categoria_slug,
            ciudad_slug: ins.ciudad_slug,
            barrio_slug: ins.barrio_slug || "centro",
            slug: ins.slug,
          }),
        });
      }
    }

    await Promise.all([
      servicio
        .from("vem_agencia_lotes")
        .update({
          creadas,
          actualizadas,
          omitidas,
          errores,
          detalle: detalle.slice(0, 300),
        })
        .eq("id", lote.id),
      servicio
        .from("vem_agencias")
        .update({
          total_lotes: (agencia.total_lotes || 0) + 1,
          total_creadas: (agencia.total_creadas || 0) + creadas,
          total_actualizadas: (agencia.total_actualizadas || 0) + actualizadas,
          ultimo_lote_at: now,
          updated_at: now,
        })
        .eq("id", agencia.id),
      creadas + actualizadas > 0
        ? servicio.from("notificaciones_admin").insert({
            tipo: "agencia_lote",
            mensaje: "Lote CSV de " + agencia.nombre + ": " + creadas + " creadas, " + actualizadas + " actualizadas (" + estadoPublicacion + ").",
            datos: {
              lote_id: lote.id,
              agencia_id: agencia.id,
              agencia_nombre: agencia.nombre,
              archivo_nombre: archivoNombre,
              creadas,
              actualizadas,
              omitidas,
              errores,
              estado_publicacion: estadoPublicacion,
            },
            leida: false,
          })
        : Promise.resolve(),
      creadas + actualizadas > 0
        ? enviarEmailAdmin(
            construirEmailLoteAgencia({
              agenciaNombre: agencia.nombre,
              agenciaEmail: agencia.email || user.email || "",
              archivoNombre,
              creadas,
              actualizadas,
              omitidas,
              errores,
              estadoPublicacion,
            })
          )
        : Promise.resolve(),
    ]);

    return res.status(200).json({
      ok: true,
      lote_id: lote.id,
      estado_publicacion: estadoPublicacion,
      resumen: {
        total: clasificacion.resumen.total,
        creadas,
        actualizadas,
        omitidas,
        errores,
      },
      detalle,
    });
  }

  return res.status(400).json({ error: "Acción no reconocida." });
}
