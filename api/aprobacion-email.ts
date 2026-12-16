import type { VercelRequest, VercelResponse } from "@vercel/node";
import { createClient } from "@supabase/supabase-js";

/**
 * Correo de alta aprobada. Apagado salvo APROBACION_EMAIL_ACTIVO=true.
 * Un fallo de envío no debe deshacer la aprobación: esta ruta se llama después.
 */

const REMITENTE = "Visto en Maps <hola@vistoenmaps.com>";
const SUPABASE_URL = process.env.VITE_SUPABASE_URL || "https://efywsccaxaxntmkeuqec.supabase.co";
const SUPABASE_ANON = process.env.VITE_SUPABASE_ANON_KEY || "sb_publishable_ycwDkJ9E1USanHYKn-CouA_z9uPusCd";

const PLANTILLA = `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>¡Ya formas parte de Visto en Maps!</title></head><body style="margin:0;padding:0;background:#edf2f6;font-family:Arial,Helvetica,sans-serif;color:#102d43;-webkit-text-size-adjust:100%;"><div style="display:none;max-height:0;overflow:hidden;mso-hide:all;">Tu solicitud ha sido aprobada. Descubre tu ficha y comparte tu negocio.</div><table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:#edf2f6;"><tr><td align="center" style="padding:24px 12px;"><table role="presentation" width="600" cellspacing="0" cellpadding="0" border="0" style="width:100%;max-width:600px;background:#ffffff;border:1px solid #dfe7ed;border-radius:20px;overflow:hidden;"><tr><td align="center" style="padding:19px 22px;background:#ffffff;"><table role="presentation" cellspacing="0" cellpadding="0" border="0"><tr><td style="padding-right:10px;"><img src="https://vistoenmaps.com/logo-pin.png" width="36" alt="" style="display:block;width:36px;height:auto;border:0;"></td><td style="font-size:27px;font-weight:900;letter-spacing:-1px;color:#102d43;white-space:nowrap;">Visto en <span style="color:#f58210;">Maps</span></td></tr></table></td></tr><tr><td align="center" style="padding:32px 24px 34px;background:#102e45;color:#ffffff;border-top:4px solid #ff8a00;"><table role="presentation" cellspacing="0" cellpadding="0" border="0" align="center"><tr><td align="center" width="56" height="56" style="background:#ff9b23;border-radius:50%;font-size:34px;font-weight:bold;color:#102e45;">&#10003;</td></tr></table><p style="font-size:11px;font-weight:bold;letter-spacing:2px;color:#ffc47b;margin:18px 0 10px;">SOLICITUD APROBADA</p><h1 style="font-size:32px;line-height:1.13;letter-spacing:-1px;margin:0;font-weight:800;color:#ffffff;">¡Ya formas parte de<br><span style="color:#ffac41;">Visto en Maps!</span></h1><p style="font-size:15px;line-height:1.5;color:#d9e8f1;margin:15px 0 0;">Tu negocio tiene un nuevo escaparate digital.</p></td></tr><tr><td style="padding:28px 25px 24px;"><p style="font-size:17px;font-weight:bold;margin:0 0 12px;">¡Enhorabuena, equipo de Tu negocio!</p><p style="font-size:15px;line-height:1.65;color:#40576a;margin:0 0 20px;">Hemos aprobado tu solicitud de alta. Tu negocio ya forma parte de nuestro directorio de negocios locales de España, donde las personas pueden descubrir profesionales y contactar directamente con ellos.</p><table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:#f3f7fa;border:1px solid #dce7ef;border-radius:14px;"><tr><td width="5" bgcolor="#ff8a00" style="width:5px;">&nbsp;</td><td style="padding:17px;"><p style="margin:0 0 7px;font-size:11px;font-weight:bold;color:#526b7d;letter-spacing:1px;">TU FICHA EN EL DIRECTORIO</p><p style="font-size:21px;font-weight:bold;line-height:1.25;margin:0 0 8px;color:#102d43;">Tu negocio</p><p style="margin:0;font-size:13px;font-weight:bold;color:#176a49;">&#10003; Alta aprobada</p></td></tr></table><table role="presentation" cellspacing="0" cellpadding="0" border="0" align="center" style="margin:24px auto 10px;"><tr><td align="center" bgcolor="#ff8a00" style="border-radius:11px;"><a href="https://vistoenmaps.com/" style="display:inline-block;padding:15px 28px;color:#102e45;text-decoration:none;font-size:16px;font-weight:800;">Ver mi ficha &rarr;</a></td></tr></table><p style="text-align:center;margin:0;font-size:12px;color:#64788a;">Comparte tu ficha con tus clientes.</p></td></tr><tr><td style="padding:6px 25px 25px;"><h2 style="font-size:20px;letter-spacing:-.3px;color:#102d43;margin:0 0 14px;">Saca partido a tu presencia</h2><table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0"><tr><td valign="top" width="32" style="padding:0 8px 14px 0;color:#e67300;font-weight:bold;font-size:20px;">01</td><td valign="top" style="padding:0 0 14px;"><strong style="font-size:15px;">Revisa tus datos</strong><p style="margin:4px 0 0;line-height:1.5;font-size:14px;color:#40576a;">Comprueba que tu información de contacto y tus servicios sean correctos.</p></td></tr><tr><td valign="top" style="padding:0 8px 14px 0;color:#e67300;font-weight:bold;font-size:20px;">02</td><td valign="top" style="padding:0 0 14px;"><strong style="font-size:15px;">Comparte tu negocio</strong><p style="margin:4px 0 0;line-height:1.5;font-size:14px;color:#40576a;">Difunde el enlace de tu ficha entre tus clientes y en tus redes.</p></td></tr><tr><td valign="top" style="padding:0 8px 0 0;color:#e67300;font-weight:bold;font-size:20px;">03</td><td valign="top"><strong style="font-size:15px;">Recibe opiniones reales</strong><p style="margin:4px 0 0;line-height:1.5;font-size:14px;color:#40576a;">Invita a tus clientes a compartir su experiencia, positiva o negativa, en Visto en Maps.</p></td></tr></table></td></tr><tr><td style="padding:22px 25px;background:#f4f8fa;border-top:1px solid #e1e9ee;"><p style="margin:0 0 7px;font-size:15px;font-weight:bold;color:#102d43;">¿Necesitas ayuda con tu ficha?</p><p style="margin:0;line-height:1.6;font-size:14px;color:#40576a;">Estamos aquí para ayudarte. <a href="https://vistoenmaps.com/contacto" style="font-weight:bold;color:#9b4800;">Contacta con nuestro equipo</a>.</p><p style="margin:18px 0 0;font-size:14px;color:#102d43;">¡Bienvenido!<br><strong>El equipo de Visto en Maps</strong></p></td></tr><tr><td align="center" style="background:#102e45;padding:21px 20px;color:#c8dce8;"><a href="https://vistoenmaps.com" style="font-size:15px;font-weight:bold;text-decoration:none;color:#ffad43;">vistoenmaps.com</a><p style="font-size:11px;line-height:1.55;margin:9px 0 0;">Recibes este mensaje porque solicitaste el alta de tu negocio.<br><a href="https://vistoenmaps.com/privacidad" style="color:#c8dce8;text-decoration:underline;">Política de privacidad</a> &nbsp;·&nbsp; <a href="https://vistoenmaps.com/contacto" style="color:#c8dce8;text-decoration:underline;">Contacto</a></p></td></tr></table></td></tr></table></body></html>`;

function esc(valor: string) {
  return valor
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function htmlDe(nombre: string, url: string) {
  const seguro = esc(nombre);
  return PLANTILLA
    .replace("equipo de Tu negocio", `equipo de ${seguro}`)
    .replace(">Tu negocio<", `>${seguro}<`)
    .replace('href="https://vistoenmaps.com/"', `href="${esc(url)}"`);
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST") return res.status(405).json({ error: "Método no permitido" });

  const token = String(req.headers.authorization || "").replace(/^Bearer\s+/i, "");
  if (!token) return res.status(401).json({ error: "No autorizado" });

  const usuario = createClient(SUPABASE_URL, SUPABASE_ANON, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: sesion, error: errorSesion } = await usuario.auth.getUser(token);
  if (errorSesion || !sesion.user) return res.status(401).json({ error: "No autorizado" });
  const { data: perfil } = await usuario.from("profiles").select("rol").eq("id", sesion.user.id).single();
  if (perfil?.rol !== "admin") return res.status(403).json({ error: "No autorizado" });

  if (process.env.APROBACION_EMAIL_ACTIVO !== "true") {
    return res.status(200).json({ ok: true, enviado: false });
  }

  const servicio = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!servicio || !process.env.RESEND_API_KEY) {
    return res.status(200).json({ ok: true, enviado: false });
  }

  const id = String((req.body || {}).id || "");
  if (!id) return res.status(400).json({ error: "Falta el negocio" });

  const admin = createClient(SUPABASE_URL, servicio, { auth: { persistSession: false } });
  try {
    const { data: ya } = await admin
      .from("emails_enviados")
      .select("id")
      .eq("negocio_id", id)
      .eq("tipo", "aprobacion")
      .maybeSingle();
    if (ya) return res.status(200).json({ ok: true, enviado: false });

    const { data: negocio } = await admin
      .from("negocios")
      .select("id,nombre,email,slug,categoria_slug,ciudad_slug,barrio_slug,estado")
      .eq("id", id)
      .maybeSingle();
    if (!negocio || negocio.estado !== "aprobado" || !negocio.email) {
      return res.status(200).json({ ok: true, enviado: false });
    }

    const barrio = negocio.barrio_slug || "centro";
    const url = `https://vistoenmaps.com/${negocio.categoria_slug}/${negocio.ciudad_slug}/${barrio}/${negocio.slug}`;
    const envio = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      },
      body: JSON.stringify({
        from: REMITENTE,
        to: [negocio.email],
        subject: "¡Ya formas parte de Visto en Maps!",
        html: htmlDe(negocio.nombre || "tu negocio", url),
      }),
    });
    const cuerpo = await envio.json().catch(() => ({}));
    if (!envio.ok) {
      await admin.from("emails_enviados").insert({
        negocio_id: id,
        tipo: "aprobacion",
        email: negocio.email,
        estado: "error",
        error: JSON.stringify(cuerpo).slice(0, 500),
      });
      return res.status(200).json({ ok: true, enviado: false });
    }
    await admin.from("emails_enviados").insert({
      negocio_id: id,
      tipo: "aprobacion",
      email: negocio.email,
      resend_id: cuerpo.id || null,
      estado: "enviado",
    });
    return res.status(200).json({ ok: true, enviado: true });
  } catch (error: any) {
    return res.status(200).json({ ok: true, enviado: false, error: error?.message || "error" });
  }
}
