import type { VercelRequest, VercelResponse } from "@vercel/node";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import {
  BASE_URL,
  CATEGORIAS_MCP,
  MCP_TOOLS,
  esCategoriaValida,
  extraerTokenMcp,
  hashTokenMcp,
  jsonRpcError,
  jsonRpcOk,
  negociarProtocolo,
  normalizarNegocioActualizar,
  normalizarNegocioCrear,
  slugify,
  toolError,
  toolOk,
  urlPublicaNegocio,
} from "../shared/mcp.mjs";

const SUPABASE_URL = process.env.VITE_SUPABASE_URL || "";
const SUPABASE_SERVICE = process.env.SUPABASE_SERVICE_ROLE_KEY || "";

type Colaborador = {
  id: string;
  nombre: string;
  activo: boolean;
  total_altas: number;
};

type FichaResumen = {
  id?: string | null;
  slug: string;
  nombre: string;
  categoria_slug: string;
  ciudad_slug: string;
  barrio_slug: string;
  direccion: string | null;
  telefono: string | null;
  url_publica: string;
  fuente: "supabase" | "catalogo";
};

function db(): SupabaseClient | null {
  if (!SUPABASE_URL || !SUPABASE_SERVICE) return null;
  return createClient(SUPABASE_URL, SUPABASE_SERVICE, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function setCors(res: VercelResponse) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader(
    "Access-Control-Allow-Headers",
    "Content-Type, Authorization, x-api-key, Accept, Mcp-Session-Id, MCP-Protocol-Version",
  );
  res.setHeader("Cache-Control", "no-store");
}

function soloDigitos(v: unknown): string {
  return String(v || "").replace(/\D/g, "");
}

const cacheCatalogo = new Map<string, { at: number; items: Record<string, any>[] }>();

async function cargarCatalogoCategoria(categoriaSlug: string): Promise<Record<string, any>[]> {
  if (!esCategoriaValida(categoriaSlug)) return [];
  const cached = cacheCatalogo.get(categoriaSlug);
  if (cached && Date.now() - cached.at < 5 * 60_000) return cached.items;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 2500);
  try {
    const r = await fetch(`${BASE_URL}/datos/${encodeURIComponent(categoriaSlug)}.json`, {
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

async function handleListarCategorias(args: Record<string, unknown>) {
  const filtro = String(args?.filtro || "").trim().toLowerCase();
  const lista = filtro
    ? CATEGORIAS_MCP.filter(
        (c: { slug: string; nombre: string }) =>
          c.slug.includes(filtro) ||
          c.nombre.toLowerCase().includes(filtro) ||
          slugify(c.nombre).includes(slugify(filtro)),
      )
    : CATEGORIAS_MCP;
  return toolOk({ total: lista.length, categorias: lista });
}

async function handleBuscarNegocios(servicio: SupabaseClient, args: Record<string, unknown>) {
  const query = String(args?.query || "").trim();
  if (query.length < 2) {
    return toolError("El parámetro 'query' es obligatorio y debe tener al menos 2 caracteres.");
  }
  const categoriaSlug = args?.categoria_slug ? String(args.categoria_slug).trim().toLowerCase() : "";
  if (categoriaSlug && !esCategoriaValida(categoriaSlug)) {
    return toolError(`La categoría '${categoriaSlug}' no es válida.`);
  }
  const ciudadFiltro = args?.ciudad ? slugify(args.ciudad) : "";
  const limiteRaw = Number(args?.limite ?? 15);
  const limite = Number.isFinite(limiteRaw) ? Math.min(Math.max(Math.trunc(limiteRaw), 1), 50) : 15;

  const qLimpia = query.replace(/[%_,()*"\\]/g, " ").trim().slice(0, 80);
  const patron = `"%${qLimpia}%"`;

  let consulta = servicio
    .from("negocios")
    .select("id,slug,nombre,categoria_slug,ciudad_slug,barrio_slug,direccion,telefono,estado")
    .neq("estado", "rechazado")
    .or(`nombre.ilike.${patron},slug.ilike.${patron},telefono.ilike.${patron},ciudad_slug.ilike.${patron},ciudad_nombre.ilike.${patron}`)
    .limit(limite);

  if (categoriaSlug) consulta = consulta.eq("categoria_slug", categoriaSlug);
  if (ciudadFiltro) consulta = consulta.eq("ciudad_slug", ciudadFiltro);

  const { data: filasDb, error } = await consulta;
  if (error) return toolError("Error consultando negocios en Supabase.");

  const porSlug = new Map<string, FichaResumen>();
  for (const f of filasDb || []) {
    const barrio = f.barrio_slug || "centro";
    porSlug.set(f.slug, {
      id: f.id,
      slug: f.slug,
      nombre: f.nombre,
      categoria_slug: f.categoria_slug,
      ciudad_slug: f.ciudad_slug,
      barrio_slug: barrio,
      direccion: f.direccion || null,
      telefono: f.telefono || null,
      url_publica: urlPublicaNegocio({
        categoria_slug: f.categoria_slug,
        ciudad_slug: f.ciudad_slug,
        barrio_slug: barrio,
        slug: f.slug,
      }),
      fuente: "supabase",
    });
  }

  if (categoriaSlug && porSlug.size < limite) {
    const items = await cargarCatalogoCategoria(categoriaSlug);
    const qNorm = slugify(query);
    const qLower = query.toLowerCase();
    const qDigits = soloDigitos(query);
    for (const item of items) {
      if (porSlug.size >= limite) break;
      if (!item?.slug || porSlug.has(item.slug)) continue;
      if (ciudadFiltro && item.ciudad_slug !== ciudadFiltro) continue;
      const coincideNombre =
        String(item.nombre || "").toLowerCase().includes(qLower) ||
        slugify(item.nombre || "").includes(qNorm) ||
        String(item.slug || "").includes(qNorm);
      const coincideCiudad = String(item.ciudad_slug || "").includes(qNorm);
      const coincideTel = qDigits.length >= 6 && soloDigitos(item.telefono).includes(qDigits);
      if (coincideNombre || coincideCiudad || coincideTel) {
        const barrio = item.barrio_slug || "centro";
        porSlug.set(item.slug, {
          slug: item.slug,
          nombre: item.nombre,
          categoria_slug: item.categoria_slug || categoriaSlug,
          ciudad_slug: item.ciudad_slug || "",
          barrio_slug: barrio,
          direccion: item.direccion || null,
          telefono: item.telefono || null,
          url_publica: urlPublicaNegocio({
            categoria_slug: item.categoria_slug || categoriaSlug,
            ciudad_slug: item.ciudad_slug || "",
            barrio_slug: barrio,
            slug: item.slug,
          }),
          fuente: "catalogo",
        });
      }
    }
  }

  const resultados = [...porSlug.values()].slice(0, limite);
  return toolOk({
    total: resultados.length,
    query,
    resultados,
  });
}

async function handleCrearNegocio(
  servicio: SupabaseClient,
  colaborador: Colaborador,
  args: Record<string, unknown>,
) {
  const norm = normalizarNegocioCrear(args);
  if (!norm.ok) return toolError(norm.error);
  const d = norm.data;

  // 1. Comprobar duplicados en Supabase
  const { data: existentesDb } = await servicio
    .from("negocios")
    .select("id,slug,nombre,categoria_slug,ciudad_slug,barrio_slug,telefono")
    .or(`slug.eq.${d.slug},and(categoria_slug.eq.${d.categoria_slug},ciudad_slug.eq.${d.ciudad_slug})`)
    .limit(50);

  const nombreNorm = slugify(d.nombre);
  const telDigitos = soloDigitos(d.telefono);

  const dupDb = (existentesDb || []).find((f) => {
    if (f.slug === d.slug) return true;
    if (f.categoria_slug === d.categoria_slug && f.ciudad_slug === d.ciudad_slug) {
      if (slugify(f.nombre) === nombreNorm) return true;
      if (telDigitos.length >= 9 && soloDigitos(f.telefono) === telDigitos) return true;
    }
    return false;
  });

  if (dupDb) {
    return toolError("Ya existe un negocio equivalente en Visto en Maps.", {
      duplicado: {
        id: dupDb.id,
        slug: dupDb.slug,
        nombre: dupDb.nombre,
        url_publica: urlPublicaNegocio({
          categoria_slug: dupDb.categoria_slug,
          ciudad_slug: dupDb.ciudad_slug,
          barrio_slug: dupDb.barrio_slug || "centro",
          slug: dupDb.slug,
        }),
      },
    });
  }

  // 2. Comprobar duplicados en el catálogo estático de la categoría
  const itemsCat = await cargarCatalogoCategoria(d.categoria_slug);
  const dupCat = itemsCat.find((item) => {
    if (!item?.slug) return false;
    if (item.slug === d.slug) return true;
    if (item.ciudad_slug === d.ciudad_slug) {
      if (slugify(item.nombre) === nombreNorm) return true;
      if (telDigitos.length >= 9 && soloDigitos(item.telefono) === telDigitos) return true;
    }
    return false;
  });

  if (dupCat) {
    return toolError("Este negocio ya existe en el directorio publicado de Visto en Maps.", {
      duplicado: {
        slug: dupCat.slug,
        nombre: dupCat.nombre,
        url_publica: urlPublicaNegocio({
          categoria_slug: dupCat.categoria_slug || d.categoria_slug,
          ciudad_slug: dupCat.ciudad_slug || d.ciudad_slug,
          barrio_slug: dupCat.barrio_slug || "centro",
          slug: dupCat.slug,
        }),
      },
    });
  }

  const now = new Date().toISOString();
  const { data: insertado, error: errInsert } = await servicio
    .from("negocios")
    .insert({
      ...d,
      estado: "aprobado",
      activo: true,
      tipo: "alta",
      origen: "mcp",
      aprobado_at: now,
    })
    .select("id,slug,nombre,categoria_slug,ciudad_slug,barrio_slug")
    .single();

  if (errInsert || !insertado) {
    if (errInsert?.code === "23505") {
      return toolError("Ya existe un negocio con ese slug en Visto en Maps.");
    }
    return toolError("No se pudo guardar el negocio en la base de datos.", {
      detalle: errInsert?.message || "error desconocido",
    });
  }

  const urlPublica = urlPublicaNegocio({
    categoria_slug: insertado.categoria_slug,
    ciudad_slug: insertado.ciudad_slug,
    barrio_slug: insertado.barrio_slug || "centro",
    slug: insertado.slug,
  });

  await Promise.all([
    servicio.from("vem_mcp_altas_log").insert({
      colaborador_id: colaborador.id,
      colaborador_nombre: colaborador.nombre,
      accion: "crear",
      negocio_id: String(insertado.id),
      negocio_slug: insertado.slug,
      negocio_nombre: insertado.nombre,
      categoria_slug: insertado.categoria_slug,
      ciudad_slug: insertado.ciudad_slug,
      barrio_slug: insertado.barrio_slug || "centro",
      url_publica: urlPublica,
    }),
    servicio
      .from("vem_mcp_colaboradores")
      .update({ total_altas: (colaborador.total_altas || 0) + 1, ultimo_uso_at: now })
      .eq("id", colaborador.id),
  ]);

  return toolOk({
    ok: true,
    id: insertado.id,
    slug: insertado.slug,
    nombre: insertado.nombre,
    categoria_slug: insertado.categoria_slug,
    ciudad_slug: insertado.ciudad_slug,
    barrio_slug: insertado.barrio_slug || "centro",
    estado: "aprobado",
    url_publica: urlPublica,
  });
}

async function handleActualizarNegocio(
  servicio: SupabaseClient,
  colaborador: Colaborador,
  args: Record<string, unknown>,
) {
  const norm = normalizarNegocioActualizar(args);
  if (!norm.ok) return toolError(norm.error);
  const { negocio_slug, negocio_id, patch } = norm.data;

  // Verificar propiedad en vem_mcp_altas_log
  let logQuery = servicio
    .from("vem_mcp_altas_log")
    .select("negocio_id,negocio_slug")
    .eq("colaborador_id", colaborador.id)
    .limit(1);
  if (negocio_id) logQuery = logQuery.eq("negocio_id", negocio_id);
  else if (negocio_slug) logQuery = logQuery.eq("negocio_slug", negocio_slug);

  const { data: propios, error: errProp } = await logQuery;
  if (errProp) return toolError("No se pudo verificar la autoría del negocio.");
  const registro = (propios || [])[0];
  if (!registro) {
    return toolError(
      "No tienes permiso para modificar este negocio o no fue dado de alta con tu clave de colaborador.",
    );
  }

  let targetQuery = servicio
    .from("negocios")
    .select("id,slug,nombre,categoria_slug,ciudad_slug,barrio_slug");
  if (registro.negocio_id) targetQuery = targetQuery.eq("id", registro.negocio_id);
  else targetQuery = targetQuery.eq("slug", registro.negocio_slug);

  const { data: actual } = await targetQuery.maybeSingle();
  if (!actual) return toolError("El negocio ya no existe en la base de datos.");

  const now = new Date().toISOString();
  const { data: actualizado, error: errUpd } = await servicio
    .from("negocios")
    .update({ ...patch, updated_at: now })
    .eq("id", actual.id)
    .select("id,slug,nombre,categoria_slug,ciudad_slug,barrio_slug")
    .single();

  if (errUpd || !actualizado) {
    return toolError("No se pudo actualizar el negocio.", {
      detalle: errUpd?.message || "error desconocido",
    });
  }

  const urlPublica = urlPublicaNegocio({
    categoria_slug: actualizado.categoria_slug,
    ciudad_slug: actualizado.ciudad_slug,
    barrio_slug: actualizado.barrio_slug || "centro",
    slug: actualizado.slug,
  });

  await servicio.from("vem_mcp_altas_log").insert({
    colaborador_id: colaborador.id,
    colaborador_nombre: colaborador.nombre,
    accion: "actualizar",
    negocio_id: String(actualizado.id),
    negocio_slug: actualizado.slug,
    negocio_nombre: actualizado.nombre,
    categoria_slug: actualizado.categoria_slug,
    ciudad_slug: actualizado.ciudad_slug,
    barrio_slug: actualizado.barrio_slug || "centro",
    url_publica: urlPublica,
  });

  return toolOk({
    ok: true,
    id: actualizado.id,
    slug: actualizado.slug,
    nombre: actualizado.nombre,
    categoria_slug: actualizado.categoria_slug,
    ciudad_slug: actualizado.ciudad_slug,
    barrio_slug: actualizado.barrio_slug || "centro",
    url_publica: urlPublica,
    campos_actualizados: Object.keys(patch),
  });
}

async function handleMisAltas(
  servicio: SupabaseClient,
  colaborador: Colaborador,
  args: Record<string, unknown>,
) {
  const limiteRaw = Number(args?.limite ?? 20);
  const limite = Number.isFinite(limiteRaw) ? Math.min(Math.max(Math.trunc(limiteRaw), 1), 100) : 20;

  const { data, error } = await servicio
    .from("vem_mcp_altas_log")
    .select(
      "id,accion,negocio_id,negocio_slug,negocio_nombre,categoria_slug,ciudad_slug,barrio_slug,url_publica,creado_at",
    )
    .eq("colaborador_id", colaborador.id)
    .order("creado_at", { ascending: false })
    .limit(limite);

  if (error) return toolError("No se pudo recuperar el historial de altas.");

  return toolOk({
    colaborador: colaborador.nombre,
    total_altas: colaborador.total_altas,
    registros: data || [],
  });
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  setCors(res);

  if (req.method === "OPTIONS") {
    return res.status(204).end();
  }

  if (req.method === "GET") {
    res.setHeader("Allow", "POST, OPTIONS");
    return res.status(405).json({
      error: "Usa POST con JSON-RPC 2.0 para conectar al servidor MCP de Visto en Maps.",
      endpoint: `${BASE_URL}/api/mcp`,
      protocol: "MCP Streamable HTTP (JSON-RPC 2.0)",
    });
  }

  if (req.method !== "POST") {
    res.setHeader("Allow", "POST, OPTIONS");
    return res.status(405).json({ error: "Método no permitido" });
  }

  // Parse body
  let body: any = req.body;
  if (typeof body === "string") {
    try {
      body = JSON.parse(body);
    } catch {
      return res.status(400).json(jsonRpcError(null, -32700, "JSON inválido"));
    }
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return res.status(400).json(jsonRpcError(null, -32600, "Solicitud JSON-RPC 2.0 inválida"));
  }

  const reqId = body.id;
  const method = typeof body.method === "string" ? body.method : "";
  const params = body.params && typeof body.params === "object" ? body.params : {};

  // Autenticación Bearer / x-api-key
  const token = extraerTokenMcp(req.headers as Record<string, string | string[] | undefined>);
  if (!token) {
    return res
      .status(401)
      .json(
        jsonRpcError(
          reqId ?? null,
          -32001,
          "Autenticación requerida: envía Authorization: Bearer <clave> o x-api-key.",
        ),
      );
  }

  const servicio = db();
  if (!servicio) {
    return res.status(503).json(jsonRpcError(reqId ?? null, -32000, "Servicio de base de datos no disponible"));
  }

  const tokenHash = hashTokenMcp(token);
  const { data: colaborador, error: errAuth } = await servicio
    .from("vem_mcp_colaboradores")
    .select("id,nombre,activo,total_altas")
    .eq("token_hash", tokenHash)
    .maybeSingle();

  if (errAuth || !colaborador || !colaborador.activo) {
    return res
      .status(401)
      .json(jsonRpcError(reqId ?? null, -32001, "Clave de colaborador inválida o revocada."));
  }

  // Registrar último uso
  await servicio
    .from("vem_mcp_colaboradores")
    .update({ ultimo_uso_at: new Date().toISOString() })
    .eq("id", colaborador.id);

  // Notificaciones MCP (sin id o notifications/*)
  if (method.startsWith("notifications/") || reqId === undefined) {
    return res.status(202).end();
  }

  if (body.jsonrpc !== "2.0" || !method) {
    return res.status(400).json(jsonRpcError(reqId ?? null, -32600, "Solicitud JSON-RPC 2.0 inválida"));
  }

  if (method === "initialize") {
    const protocolVersion = negociarProtocolo(params.protocolVersion);
    return res.status(200).json(
      jsonRpcOk(reqId, {
        protocolVersion,
        capabilities: {
          tools: { listChanged: false },
        },
        serverInfo: {
          name: "vistoenmaps-colaboradores",
          version: "1.0.0",
        },
        instructions:
          "Servidor MCP de Visto en Maps para consultar categorías, evitar duplicados y publicar negocios directamente en vivo en https://vistoenmaps.com.",
      }),
    );
  }

  if (method === "ping") {
    return res.status(200).json(jsonRpcOk(reqId, {}));
  }

  if (method === "tools/list") {
    return res.status(200).json(jsonRpcOk(reqId, { tools: MCP_TOOLS }));
  }

  if (method === "tools/call") {
    const toolName = typeof params.name === "string" ? params.name : "";
    const toolArgs = params.arguments && typeof params.arguments === "object" ? params.arguments : {};

    let result;
    switch (toolName) {
      case "listar_categorias":
        result = await handleListarCategorias(toolArgs);
        break;
      case "buscar_negocios":
        result = await handleBuscarNegocios(servicio, toolArgs);
        break;
      case "crear_negocio":
        result = await handleCrearNegocio(servicio, colaborador, toolArgs);
        break;
      case "actualizar_negocio":
        result = await handleActualizarNegocio(servicio, colaborador, toolArgs);
        break;
      case "mis_altas":
        result = await handleMisAltas(servicio, colaborador, toolArgs);
        break;
      default:
        return res.status(200).json(jsonRpcError(reqId, -32602, `Herramienta desconocida: ${toolName}`));
    }

    return res.status(200).json(jsonRpcOk(reqId, result));
  }

  return res.status(200).json(jsonRpcError(reqId, -32601, `Método no soportado: ${method}`));
}
