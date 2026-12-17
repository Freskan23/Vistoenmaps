import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { COMUNIDAD_POR_CIUDAD } from "./comunidad-ciudad";
import {
  CUPO_NACIONAL,
  CUPO_REGIONAL,
  PRECIO_NACIONAL_CENTIMOS,
  PRECIO_REGIONAL_CENTIMOS,
  RESERVA_MINUTOS,
  TITULAR,
  cuentaCupo,
  etiquetaPrecio,
  motivoHueco,
  parametrosCheckout,
  transicionCaducidad,
  transicionPago,
  type EstadoContrato,
  type FilaHueco,
  type TipoDestacado,
} from "./reglas";

function comunidadesUnicas() {
  const vistas: Record<string, true> = {};
  const lista: string[] = [];
  for (const nombre of Object.values(COMUNIDAD_POR_CIUDAD)) {
    if (vistas[nombre]) continue;
    vistas[nombre] = true;
    lista.push(nombre);
  }
  return lista;
}
function plano(valor: string) {
  return valor.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
}
function comunidadDe(slug: string | null | undefined, cruda: string | null | undefined) {
  if (slug && COMUNIDAD_POR_CIUDAD[slug]) return COMUNIDAD_POR_CIUDAD[slug];
  if (!cruda) return null;
  const buscada = plano(cruda);
  return comunidadesUnicas().find((nombre) => plano(nombre) === buscada || plano(nombre).endsWith(buscada)) || null;
}

const URL = process.env.VITE_SUPABASE_URL || "https://efywsccaxaxntmkeuqec.supabase.co";
const ANON = process.env.VITE_SUPABASE_ANON_KEY || "sb_publishable_ycwDkJ9E1USanHYKn-CouA_z9uPusCd";
const ADMIN = "eduardo.laborda.triguero@gmail.com";
const REMITENTE = "Visto en Maps <hola@vistoenmaps.com>";

export function servicio(): SupabaseClient | null {
  const clave = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!clave) return null;
  return createClient(URL, clave, { auth: { persistSession: false, autoRefreshToken: false } });
}

export function pagosListos(): boolean {
  return Boolean(process.env.STRIPE_SECRET_KEY && servicio());
}

export async function usuarioDe(authorization: unknown) {
  const token = String(authorization || "").replace(/^Bearer\s+/i, "");
  if (!token) return null;
  const client = createClient(URL, ANON, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await client.auth.getUser(token);
  if (error || !data.user) return null;
  const perfil = await client.from("profiles").select("rol").eq("id", data.user.id).maybeSingle();
  return { id: data.user.id, email: data.user.email || "", admin: perfil.data?.rol === "admin" };
}

export async function limpiar(db: SupabaseClient) {
  const ahora = new Date().toISOString();
  await db.from("destacados_contrataciones").update({ estado: "cancelado" }).eq("estado", "reservado").lt("reservado_hasta", ahora);
  await db.from("destacados_contrataciones").update({ estado: "expirado" }).eq("estado", "activo").lt("fin", ahora);
}

async function config(db: SupabaseClient) {
  const { data } = await db.from("destacados_config").select("cupo_regional,cupo_nacional,precio_regional_centimos,precio_nacional_centimos").eq("id", 1).maybeSingle();
  return {
    cupoRegional: data?.cupo_regional ?? CUPO_REGIONAL,
    cupoNacional: data?.cupo_nacional ?? CUPO_NACIONAL,
    precioRegional: data?.precio_regional_centimos ?? PRECIO_REGIONAL_CENTIMOS,
    precioNacional: data?.precio_nacional_centimos ?? PRECIO_NACIONAL_CENTIMOS,
  };
}

function aFila(row: Record<string, unknown>): FilaHueco {
  return {
    id: String(row.id),
    tipo: row.tipo as TipoDestacado,
    categoria: String(row.categoria),
    comunidad: (row.comunidad as string | null) ?? null,
    estado: row.estado as EstadoContrato,
    reservadoHasta: (row.reservado_hasta as string | null) ?? null,
  };
}

export async function consultarDisponibilidad(db: SupabaseClient, categoria?: string, comunidad?: string) {
  await limpiar(db);
  const cfg = await config(db);
  const { data } = await db.from("destacados_contrataciones").select("id,tipo,categoria,comunidad,estado,reservado_hasta").neq("estado", "cancelado");
  const filas = (data || []).map(aFila);
  const ahora = Date.now();
  const libres = {
    regional: Math.max(0, cfg.cupoRegional - cuentaCupo(filas, "regional", ahora)),
    nacional: Math.max(0, cfg.cupoNacional - cuentaCupo(filas, "nacional", ahora)),
  };
  let hueco: { nacional: { libre: boolean; motivo: string | null }; regional: { libre: boolean; motivo: string | null } | null } | null = null;
  if (categoria) {
    hueco = {
      nacional: envolver(motivoHueco(filas, "nacional", categoria, null, ahora, cfg.cupoNacional)),
      regional: comunidad ? envolver(motivoHueco(filas, "regional", categoria, comunidad, ahora, cfg.cupoRegional)) : null,
    };
  }
  return {
    proximamente: false,
    precios: {
      regional: etiquetaPrecio(cfg.precioRegional),
      nacional: etiquetaPrecio(cfg.precioNacional),
    },
    importes: { regional: cfg.precioRegional, nacional: cfg.precioNacional },
    libres,
    cupos: { regional: cfg.cupoRegional, nacional: cfg.cupoNacional },
    hueco,
    titular: TITULAR,
  };
}

function envolver(motivo: string | null) {
  return { libre: !motivo, motivo };
}

function formulario(valor: unknown, prefijo = ""): string {
  if (valor == null) return "";
  if (Array.isArray(valor)) {
    return valor.map((item, i) => formulario(item, `${prefijo}[${i}]`)).filter(Boolean).join("&");
  }
  if (typeof valor === "object") {
    return Object.entries(valor as Record<string, unknown>)
      .map(([clave, item]) => formulario(item, prefijo ? `${prefijo}[${clave}]` : clave))
      .filter(Boolean)
      .join("&");
  }
  return `${encodeURIComponent(prefijo)}=${encodeURIComponent(String(valor))}`;
}

export async function crearSesionStripe(params: Record<string, unknown>, idempotencia: string) {
  const clave = process.env.STRIPE_SECRET_KEY;
  if (!clave) return { error: "sin_clave" as const };
  const enviar = async (cuerpo: Record<string, unknown>, claveIdempotencia: string) => {
    const respuesta = await fetch("https://api.stripe.com/v1/checkout/sessions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${clave}`,
        "Content-Type": "application/x-www-form-urlencoded",
        "Idempotency-Key": claveIdempotencia,
      },
      body: formulario(cuerpo),
    });
    const json = await respuesta.json().catch(() => ({}));
    return { ok: respuesta.ok, status: respuesta.status, json };
  };
  let resultado = await enviar(params, idempotencia);
  const mensaje = JSON.stringify(resultado.json);
  if (!resultado.ok && mensaje.includes("integration_identifier")) {
    const { integration_identifier: _fuera, ...resto } = params;
    resultado = await enviar(resto, `${idempotencia}-sin-etiqueta`);
  }
  if (!resultado.ok) return { error: "stripe" as const, detalle: mensaje.slice(0, 300) };
  const url = resultado.json?.url;
  const id = resultado.json?.id;
  if (typeof url !== "string" || typeof id !== "string") return { error: "stripe" as const, detalle: "sin url" };
  return { url, id };
}

export function origenDe(host: string | undefined) {
  if (host && (host.startsWith("localhost") || host.startsWith("127.0.0.1"))) return `http://${host}`;
  return "https://vistoenmaps.com";
}

export async function reservarYCobrar(db: SupabaseClient, input: { negocioId: string; tipo: TipoDestacado; userId: string; emailUsuario: string; admin: boolean; host?: string }) {
  if (!/^[0-9a-f-]{36}$/i.test(input.negocioId)) return { status: 400, body: { error: "Negocio no válido" } };
  await limpiar(db);
  const { data: negocio } = await db.from("negocios").select("id,nombre,slug,categoria_slug,ciudad_slug,barrio_slug,email,estado,tipo,user_id,comunidad").eq("id", input.negocioId).maybeSingle();
  if (!negocio || negocio.estado !== "aprobado" || (negocio.tipo && negocio.tipo !== "alta")) {
    return { status: 400, body: { error: "El negocio tiene que estar aprobado." } };
  }
  const dueno = negocio.user_id === input.userId || (negocio.email && input.emailUsuario && negocio.email.toLowerCase() === input.emailUsuario.toLowerCase());
  if (!dueno && !input.admin) return { status: 403, body: { error: "Solo puede contratarlo quien gestiona la ficha." } };
  const email = negocio.email || input.emailUsuario;
  if (!email) return { status: 400, body: { error: "La ficha no tiene correo para la factura." } };
  const cfg = await config(db);
  const importe = input.tipo === "nacional" ? cfg.precioNacional : cfg.precioRegional;
  const comunidad = input.tipo === "regional" ? comunidadDe(negocio.ciudad_slug, negocio.comunidad) : null;
  if (input.tipo === "regional" && !comunidad) return { status: 400, body: { error: "No podemos saber la comunidad de este negocio." } };

  const { data: existentes } = await db.from("destacados_contrataciones").select("id,tipo,categoria,comunidad,estado,reservado_hasta").neq("estado", "cancelado");
  const filas = (existentes || []).map(aFila);
  const bloqueo = motivoHueco(filas, input.tipo, negocio.categoria_slug, comunidad, Date.now(), input.tipo === "nacional" ? cfg.cupoNacional : cfg.cupoRegional);
  if (bloqueo) return { status: 409, body: { error: bloqueo } };
  const { data: yaSuYo } = await db.from("destacados_contrataciones").select("id").eq("negocio_id", negocio.id).in("estado", ["reservado", "pagado", "activo"]).maybeSingle();
  if (yaSuYo) return { status: 409, body: { error: "Este negocio ya tiene un destacado en curso." } };

  const hasta = new Date(Date.now() + RESERVA_MINUTOS * 60 * 1000).toISOString();
  const { data: reserva, error } = await db.from("destacados_contrataciones").insert({
    negocio_id: negocio.id,
    tipo: input.tipo,
    categoria: negocio.categoria_slug,
    comunidad,
    estado: "reservado",
    importe,
    email,
    reservado_hasta: hasta,
  }).select("id").single();
  if (error || !reserva) {
    const texto = error?.message || "";
    if (texto.includes("cupo")) return { status: 409, body: { error: "Se han agotado las plazas de lanzamiento de esta modalidad." } };
    if (texto.includes("nacional")) return { status: 409, body: { error: "Hay un destacado nacional vigente en esta categoría." } };
    if (texto.includes("regionales")) return { status: 409, body: { error: "Hay un destacado regional vigente en esta categoría." } };
    return { status: 409, body: { error: "Ese hueco acaba de ocuparse." } };
  }

  const base = origenDe(input.host);
  const nombre = input.tipo === "nacional"
    ? `Destacado nacional · ${negocio.categoria_slug}`
    : `Destacado regional · ${negocio.categoria_slug} · ${comunidad}`;
  const sesion = await crearSesionStripe(parametrosCheckout({
    importe,
    expira: Math.floor(Date.now() / 1000) + RESERVA_MINUTOS * 60,
    email,
    successUrl: `${base}/destacados?pago=ok&session_id={CHECKOUT_SESSION_ID}`,
    cancelUrl: `${base}/destacados?pago=cancelado`,
    contratacionId: reserva.id,
    negocioId: negocio.id,
    tipo: input.tipo,
    categoria: negocio.categoria_slug,
    comunidad: comunidad || "",
    nombre,
  }), `destacado-${reserva.id}`);
  if ("error" in sesion) {
    await db.from("destacados_contrataciones").update({ estado: "cancelado", error: sesion.detalle || sesion.error }).eq("id", reserva.id);
    if (sesion.error === "sin_clave") return { status: 200, body: { proximamente: true } };
    return { status: 502, body: { error: "No se ha podido abrir el pago." } };
  }
  await db.from("destacados_contrataciones").update({ stripe_session_id: sesion.id }).eq("id", reserva.id);
  return { status: 200, body: { url: sesion.url } };
}

export async function aplicarEventoStripe(db: SupabaseClient, evento: { type?: string; data?: { object?: Record<string, unknown> } }) {
  const tipo = evento.type || "";
  const sesion = evento.data?.object || {};
  const sessionId = String(sesion.id || "");
  const meta = (sesion.metadata || {}) as Record<string, string>;
  const contratacionId = meta.contratacion_id || "";
  let consulta = db.from("destacados_contrataciones").select("id,estado,email,negocio_id,tipo,categoria,comunidad,importe");
  consulta = contratacionId ? consulta.eq("id", contratacionId) : consulta.eq("stripe_session_id", sessionId);
  const { data: fila } = await consulta.maybeSingle();
  if (!fila) return { ok: true, ignorado: true };

  if (tipo === "checkout.session.expired" || tipo === "checkout.session.async_payment_failed") {
    const siguiente = transicionCaducidad(fila.estado);
    if (siguiente !== fila.estado) await db.from("destacados_contrataciones").update({ estado: siguiente }).eq("id", fila.id).eq("estado", fila.estado);
    return { ok: true };
  }
  if (tipo !== "checkout.session.completed" && tipo !== "checkout.session.async_payment_succeeded") return { ok: true, ignorado: true };

  const pagado = sesion.payment_status === "paid" || sesion.payment_status === "no_payment_required" || tipo === "checkout.session.async_payment_succeeded";
  const paso = transicionPago(fila.estado, pagado);
  if (!paso.activar) return { ok: true, ya: true };
  const inicio = new Date();
  const fin = new Date(inicio);
  fin.setUTCFullYear(fin.getUTCFullYear() + 1);
  const pago = typeof sesion.payment_intent === "string" ? sesion.payment_intent : null;
  const { error } = await db.from("destacados_contrataciones").update({
    estado: "activo",
    inicio: inicio.toISOString(),
    fin: fin.toISOString(),
    stripe_session_id: sessionId || null,
    stripe_payment_intent: pago,
    reservado_hasta: null,
  }).eq("id", fila.id).in("estado", ["reservado", "pagado", "cancelado"]);
  if (error) {
    await db.from("destacados_contrataciones").update({
      estado: "pagado",
      stripe_payment_intent: pago,
      error: "Pagado, pero el hueco lo ocupa otra contratación.",
    }).eq("id", fila.id);
    return { ok: true, conflicto: true };
  }
  await avisarPago(db, { ...fila, fin: fin.toISOString() });
  return { ok: true, activado: true };
}

async function avisarPago(db: SupabaseClient, fila: { id: string; email: string | null; negocio_id: string; tipo: string; categoria: string; comunidad: string | null; importe: number; fin: string }) {
  if (process.env.DESTACADOS_EMAIL_ACTIVO !== "true") return;
  const { data: negocio } = await db.from("negocios").select("nombre,slug,categoria_slug,ciudad_slug,barrio_slug").eq("id", fila.negocio_id).maybeSingle();
  const ruta = negocio ? `/${negocio.categoria_slug}/${negocio.ciudad_slug}/${negocio.barrio_slug || "centro"}/${negocio.slug}` : "/destacados";
  const precio = etiquetaPrecio(fila.importe);
  const ambito = fila.tipo === "nacional" ? "toda España" : fila.comunidad || "tu comunidad";
  if (fila.email) {
    await enviarUna(db, fila.id, "confirmacion", fila.email, "Tu destacado ya está activo", `${negocio?.nombre || "Tu negocio"} queda destacado en ${fila.categoria}, ${ambito}, hasta el ${fila.fin.slice(0, 10)}. Has pagado ${precio}. Es un pago único: no se renueva solo y, una vez activado, no tiene devolución.\n\n${TITULAR.nombre} · EIN ${TITULAR.ein}`);
  }
  await enviarUna(db, fila.id, "admin", ADMIN, `Nuevo destacado pagado: ${negocio?.nombre || fila.negocio_id}`, `${negocio?.nombre || fila.negocio_id} · ${fila.tipo} · ${fila.categoria} · ${precio} · ${ruta}`);
}

export async function avisosDeVencimiento(db: SupabaseClient) {
  await limpiar(db);
  if (process.env.DESTACADOS_EMAIL_ACTIVO !== "true") return { avisos: 0 };
  const { data } = await db.from("destacados_contrataciones").select("id,email,fin,negocio_id").eq("estado", "activo");
  const ahora = Date.now();
  let avisos = 0;
  for (const fila of data || []) {
    if (!fila.email || !fila.fin) continue;
    const dias = (Date.parse(fila.fin) - ahora) / 86_400_000;
    const tipo = dias <= 8 && dias >= 6 ? "aviso_7" : dias <= 31 && dias >= 29 ? "aviso_30" : "";
    if (!tipo) continue;
    const hecho = await enviarUna(db, fila.id, tipo, fila.email, tipo === "aviso_7" ? "Tu destacado caduca en 7 días" : "Tu destacado caduca en 30 días", "El destacado no se renueva solo. Si quieres otro año, vuelve a contratarlo. El precio es el vigente en ese momento, sin IVA añadido.");
    if (hecho) avisos++;
  }
  return { avisos };
}

async function enviarUna(db: SupabaseClient, contratacionId: string, tipo: string, email: string, asunto: string, texto: string) {
  const { data: ya } = await db.from("destacados_emails").select("id").eq("contratacion_id", contratacionId).eq("tipo", tipo).maybeSingle();
  if (ya || !process.env.RESEND_API_KEY) return false;
  const respuesta = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: REMITENTE,
      to: [email],
      subject: asunto,
      text: `${texto}\n\nhttps://vistoenmaps.com/destacados\n\n${TITULAR.nombre} · ${TITULAR.direccion} · ${TITULAR.email}`,
    }),
  });
  const json = await respuesta.json().catch(() => ({}));
  const { error } = await db.from("destacados_emails").insert({
    contratacion_id: contratacionId,
    tipo,
    email,
    resend_id: json.id || null,
    estado: respuesta.ok ? "enviado" : "error",
    error: respuesta.ok ? null : JSON.stringify(json).slice(0, 400),
  });
  return !error && respuesta.ok;
}

export async function eventoFirmado(payload: string, header: string | undefined) {
  const secreto = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secreto) return { error: "sin_secreto" as const };
  const { firmaStripeValida } = await import("./firma");
  if (!firmaStripeValida(payload, header, secreto, Math.floor(Date.now() / 1000))) return { error: "firma" as const };
  try {
    return { evento: JSON.parse(payload) };
  } catch {
    return { error: "json" as const };
  }
}
