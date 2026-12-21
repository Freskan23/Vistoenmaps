import type { VercelRequest, VercelResponse } from "@vercel/node";
import { createClient } from "@supabase/supabase-js";
import { admitePresupuestoGestionado } from "../shared/leads.mjs";
import {
  ADMIN_FROM,
  construirEmailNuevoLead,
  enviarEmailAdmin,
  escaparHtml,
} from "../shared/notificar-admin.mjs";

const URL = process.env.VITE_SUPABASE_URL || "";
const ANON = process.env.VITE_SUPABASE_ANON_KEY || "";
const SERVICE = process.env.SUPABASE_SERVICE_ROLE_KEY || "";
const ESTADOS = ["nuevo", "enviado", "respondido", "ganado", "perdido"];

type ReglaLead = {
  clave: string;
  activo: boolean;
  disponible?: boolean;
  asunto?: string | null;
  mensaje?: string | null;
  demora_dias?: number | null;
};

export function construirNotaLeads(reglas: ReglaLead[] | null | undefined): string {
  const lista = reglas || [];
  const rNeg = lista.find((r) => r.clave === "lead_negocio");
  const rRec = lista.find((r) => r.clave === "lead_recordatorio");
  const negActiva = rNeg?.activo === true && rNeg?.disponible !== false;
  const recActiva = rRec?.activo === true && rRec?.disponible !== false;
  if (negActiva && recActiva) return "";
  if (!negActiva && !recActiva) {
    return "lead_negocio y lead_recordatorio siguen inactivas. No se envía correo ni el recordatorio de 48 h.";
  }
  if (!negActiva) {
    return "lead_negocio está pausada. No se envía correo automático al negocio.";
  }
  return "lead_recordatorio está pausada. No se envía el recordatorio de 48 h.";
}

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

async function resolverCorreoNegocio(
  servicio: NonNullable<ReturnType<typeof db>>,
  negocioSlug: string,
): Promise<{ id: string; nombre: string; email: string } | null> {
  if (!negocioSlug) return null;
  const { data: neg } = await servicio
    .from("negocios")
    .select("id,nombre,email,user_id,acepta_leads,estado,activo")
    .eq("slug", negocioSlug)
    .eq("estado", "aprobado")
    .maybeSingle();
  if (!neg || neg.activo === false || neg.acepta_leads !== true) return null;

  let email = typeof neg.email === "string" ? neg.email.trim().toLowerCase() : "";
  if (neg.user_id) {
    try {
      const { data: authData } = await servicio.auth.admin.getUserById(neg.user_id);
      const authEmail = authData?.user?.email?.trim().toLowerCase() || "";
      if (authEmail) email = authEmail;
    } catch {
      // Fallback al correo de la ficha
    }
  }
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return null;
  return { id: String(neg.id), nombre: String(neg.nombre || negocioSlug), email };
}

async function enviarCorreoLeadNegocio({
  to,
  negocioNombre,
  asuntoBase,
  mensajeBase,
  clienteNombre,
  clienteEmail,
  clienteTelefono,
  clienteMensaje,
}: {
  to: string;
  negocioNombre: string;
  asuntoBase: string;
  mensajeBase: string;
  clienteNombre: string;
  clienteEmail: string;
  clienteTelefono: string;
  clienteMensaje: string;
}) {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return { ok: false, id: null as string | null, error: "RESEND_API_KEY no configurada" };

  const subject = (asuntoBase || "Tienes una nueva solicitud de presupuesto").replace(/[\r\n]/g, " ").slice(0, 180);
  const intro = mensajeBase || "Has recibido una nueva solicitud de presupuesto desde tu ficha en Visto en Maps.";
  const html = `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escaparHtml(subject)}</title></head><body style="margin:0;background:#edf2f6;font-family:Arial,Helvetica,sans-serif;color:#102d43;"><table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td align="center" style="padding:24px 12px;"><table role="presentation" width="600" cellspacing="0" cellpadding="0" style="width:100%;max-width:600px;background:#fff;border:1px solid #dfe7ed;border-radius:20px;overflow:hidden;"><tr><td style="padding:26px 25px;background:#102e45;border-top:4px solid #ff8a00;color:#fff;"><p style="font-size:11px;letter-spacing:2px;color:#ffba64;font-weight:bold;margin:0 0 8px;">VISTO EN MAPS · PRESUPUESTO</p><h1 style="margin:0;font-size:24px;line-height:1.2;">${escaparHtml(subject)}</h1></td></tr><tr><td style="padding:26px 25px;"><p style="font-size:16px;font-weight:bold;margin-top:0;">Hola, ${escaparHtml(negocioNombre)}</p><p style="line-height:1.65;color:#40576a;font-size:15px;">${escaparHtml(intro)}</p><div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;padding:16px;margin:18px 0;font-size:14px;line-height:1.6;"><p style="margin:0 0 6px;"><strong>Cliente:</strong> ${escaparHtml(clienteNombre)}</p><p style="margin:0 0 6px;"><strong>Email:</strong> ${escaparHtml(clienteEmail)}</p><p style="margin:0 0 6px;"><strong>Teléfono:</strong> ${escaparHtml(clienteTelefono)}</p><p style="margin:10px 0 0;"><strong>Mensaje:</strong><br>${escaparHtml(clienteMensaje)}</p></div><p style="margin:20px 0 0;"><a href="https://vistoenmaps.com/dashboard" style="display:inline-block;background:#ff8a00;color:#102e45;font-weight:bold;font-size:14px;padding:12px 22px;border-radius:10px;text-decoration:none;">Acceder a mi panel →</a></p></td></tr></table></td></tr></table></body></html>`;
  const text = `${subject}\n\nHola, ${negocioNombre}\n\n${intro}\n\nCliente: ${clienteNombre}\nEmail: ${clienteEmail}\nTeléfono: ${clienteTelefono}\nMensaje: ${clienteMensaje}\n\nPanel: https://vistoenmaps.com/dashboard`;

  try {
    const r = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        from: ADMIN_FROM,
        to: [to],
        reply_to: clienteEmail,
        subject,
        html,
        text,
      }),
      signal: AbortSignal.timeout(10000),
    });
    const data = await r.json().catch(() => ({}));
    return {
      ok: r.ok && typeof data?.id === "string",
      id: typeof data?.id === "string" ? data.id : null,
      error: r.ok ? null : `Resend HTTP ${r.status}`,
    };
  } catch (err) {
    return { ok: false, id: null as string | null, error: err instanceof Error ? err.message : "Error de red" };
  }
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
    const { data } = await servicio
      .from("vem_leads")
      .select("id,creado_at,ruta,categoria,ciudad,negocio_slug,nombre,email,telefono,mensaje,estado")
      .order("creado_at", { ascending: false })
      .limit(200);
    const { data: reglas } = await servicio
      .from("vem_mail_reglas")
      .select("clave,activo,disponible")
      .in("clave", ["lead_negocio", "lead_recordatorio"]);
    return res.status(200).json({
      leads: data || [],
      reglas: reglas || [],
      nota: construirNotaLeads(reglas as ReglaLead[] | null),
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
  const ciudad = String(req.body?.ciudad || "").slice(0, 80);
  const negocioSlug = String(req.body?.negocio || "").slice(0, 120) || "";

  if (!admitePresupuestoGestionado(categoria) || ruta.split("/")[1] !== categoria) {
    return res.status(400).json({ error: "Esta categoría no admite solicitudes de presupuesto." });
  }
  if (!nombre || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || telefono.replace(/\D/g, "").length < 9 || mensaje.length < 10 || !ruta.startsWith("/")) {
    return res.status(400).json({ error: "Revisa nombre, email, teléfono (9 dígitos) y el mensaje." });
  }

  const { data: lead, error } = await servicio
    .from("vem_leads")
    .insert({
      ruta,
      categoria,
      ciudad,
      negocio_slug: negocioSlug || null,
      nombre,
      email,
      telefono,
      mensaje,
      consentimiento: true,
      estado: "nuevo",
    })
    .select("id")
    .single();
  if (error || !lead) return res.status(500).json({ error: "No se ha guardado la solicitud." });

  const { data: reglas } = await servicio
    .from("vem_mail_reglas")
    .select("clave,activo,disponible,asunto,mensaje,demora_dias")
    .in("clave", ["lead_negocio", "lead_recordatorio"]);
  const rNeg = (reglas as ReglaLead[] | null)?.find((r) => r.clave === "lead_negocio");
  const rRec = (reglas as ReglaLead[] | null)?.find((r) => r.clave === "lead_recordatorio");
  const negActiva = rNeg?.activo === true && rNeg?.disponible !== false;
  const recActiva = rRec?.activo === true && rRec?.disponible !== false;

  let enviado = false;
  let motivo = "";

  if (negActiva) {
    const destinatario = await resolverCorreoNegocio(servicio, negocioSlug);
    if (destinatario) {
      const envio = await enviarCorreoLeadNegocio({
        to: destinatario.email,
        negocioNombre: destinatario.nombre,
        asuntoBase: rNeg?.asunto || "Tienes una nueva solicitud de presupuesto",
        mensajeBase: rNeg?.mensaje || "Se te ha asignado una solicitud de presupuesto. Accede al panel para consultarla.",
        clienteNombre: nombre,
        clienteEmail: email,
        clienteTelefono: telefono,
        clienteMensaje: mensaje,
      });
      enviado = envio.ok;
      const datosLead = {
        fuente: "lead",
        id: lead.id,
        negocio_id: destinatario.id,
        nombre: destinatario.nombre,
        ruta: "/dashboard",
      };
      await servicio.from("emails_enviados").upsert(
        {
          negocio_id: lead.id,
          tipo: "lead_negocio",
          email: destinatario.email,
          estado: envio.ok ? "enviado" : "error",
          resend_id: envio.id,
          error: envio.error,
          datos: datosLead,
          programado_at: new Date().toISOString(),
        },
        { onConflict: "negocio_id,tipo" },
      );
      if (envio.ok) {
        await servicio.from("vem_leads").update({ estado: "enviado" }).eq("id", lead.id);
        if (recActiva) {
          const dias = Math.max(1, Number(rRec?.demora_dias) || 2);
          const recordatorioAt = new Date(Date.now() + dias * 86_400_000).toISOString();
          await servicio.from("emails_enviados").upsert(
            {
              negocio_id: lead.id,
              tipo: "lead_recordatorio",
              email: destinatario.email,
              estado: "pendiente",
              datos: datosLead,
              programado_at: recordatorioAt,
            },
            { onConflict: "negocio_id,tipo" },
          );
        }
      } else {
        motivo = envio.error || "No se pudo entregar el correo al negocio.";
      }
    } else {
      motivo = "Solicitud registrada en administración; el negocio aún no tiene activada la recepción directa.";
    }
  } else {
    motivo = "La regla lead_negocio está pausada.";
  }

  // Aviso inmediato al administrador
  await enviarEmailAdmin(
    construirEmailNuevoLead({
      nombre,
      email,
      telefono,
      mensaje,
      categoria,
      ciudad,
      negocioSlug,
      ruta,
      enviadoAlNegocio: enviado,
    }),
  ).catch(() => {});

  return res.status(200).json({
    ok: true,
    enviado,
    ...(motivo ? { motivo } : {}),
  });
}
