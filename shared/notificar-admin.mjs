// Utilidades compartidas para notificaciones de administración por Resend.
// Nunca envía correos a terceros: siempre al correo de administración configurado.

export const ADMIN_EMAIL_DEFAULT = "eduardo.laborda.triguero@gmail.com";
export const ADMIN_FROM = "Visto en Maps <hola@vistoenmaps.com>";
const SITE_URL = "https://vistoenmaps.com";

export function obtenerAdminEmail(env = process.env) {
  const custom = typeof env?.ADMIN_EMAIL === "string" ? env.ADMIN_EMAIL.trim() : "";
  return custom || ADMIN_EMAIL_DEFAULT;
}

export function escaparHtml(valor) {
  return String(valor ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function filaTabla(etiqueta, valor) {
  const texto = String(valor ?? "").trim();
  if (!texto) return "";
  return `<tr>
    <td style="padding:7px 10px 7px 0;font-weight:600;color:#64748b;width:140px;vertical-align:top;">${escaparHtml(etiqueta)}</td>
    <td style="padding:7px 0;color:#0f172a;vertical-align:top;">${escaparHtml(texto)}</td>
  </tr>`;
}

function envolverEmail({ titulo, subtitulo, filasHtml, bloqueExtraHtml = "", estadoTexto, ctaTexto, ctaUrl, enlaceSecundario }) {
  return `<div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;max-width:600px;margin:0 auto;padding:16px;color:#0f172a;">
  <div style="background:#0c1929;color:#ffffff;border-radius:12px 12px 0 0;padding:18px 22px;">
    <div style="font-size:11px;letter-spacing:0.14em;text-transform:uppercase;color:#f59e0b;font-weight:700;">Visto en Maps · Admin</div>
    <h2 style="margin:6px 0 0;font-size:19px;line-height:1.3;color:#ffffff;">${escaparHtml(titulo)}</h2>
    ${subtitulo ? `<p style="margin:6px 0 0;font-size:13px;color:#cbd5e1;">${escaparHtml(subtitulo)}</p>` : ""}
  </div>
  <div style="background:#f8fafc;border:1px solid #e2e8f0;border-top:none;border-radius:0 0 12px 12px;padding:20px 22px;">
    <table style="width:100%;border-collapse:collapse;font-size:14px;">
      ${filasHtml}
    </table>
    ${bloqueExtraHtml}
    ${estadoTexto ? `<p style="margin:14px 0 0;font-size:13px;color:#475569;">Estado: <strong style="color:#d97706;">${escaparHtml(estadoTexto)}</strong></p>` : ""}
    <div style="margin-top:18px;">
      <a href="${escaparHtml(ctaUrl)}" style="display:inline-block;background:#c45b28;color:#ffffff;font-weight:600;font-size:14px;padding:11px 20px;border-radius:8px;text-decoration:none;">
        ${escaparHtml(ctaTexto)}
      </a>
      ${enlaceSecundario ? `<a href="${escaparHtml(enlaceSecundario.url)}" style="display:inline-block;margin-left:12px;color:#0f172a;font-size:13px;text-decoration:underline;">${escaparHtml(enlaceSecundario.texto)}</a>` : ""}
    </div>
  </div>
</div>`;
}

export function construirEmailNuevaOpinion({
  negocioNombre,
  fichaRuta,
  alias,
  estrellas,
  comentario,
  servicio,
  origen,
}) {
  const nEstrellas = Math.max(1, Math.min(5, Number(estrellas) || 5));
  const etiqueta = (negocioNombre && String(negocioNombre).trim()) || String(fichaRuta || "Ficha");
  const estrellasVisual = "★".repeat(nEstrellas) + "☆".repeat(5 - nEstrellas);
  const origenTexto = origen === "qr" ? "QR de mostrador" : origen === "enlace" ? "Enlace directo (/opinar)" : "Ficha pública";
  const rutaLimpia = typeof fichaRuta === "string" && fichaRuta.startsWith("/") ? fichaRuta : "";
  const urlFicha = rutaLimpia ? `${SITE_URL}${rutaLimpia}` : SITE_URL;

  const subject = `Nueva reseña pendiente: ${etiqueta} (${nEstrellas}★)`;
  const filasHtml = [
    filaTabla("Negocio", etiqueta),
    filaTabla("Valoración", `${estrellasVisual} (${nEstrellas}/5)`),
    filaTabla("Autor", alias || "Anónimo"),
    filaTabla("Servicio", servicio || ""),
    filaTabla("Origen", origenTexto),
  ].join("");

  const bloqueExtraHtml = `<div style="margin-top:14px;background:#ffffff;border:1px solid #e2e8f0;border-left:3px solid #c45b28;border-radius:8px;padding:12px 14px;font-size:14px;line-height:1.55;color:#1e293b;">
    "${escaparHtml(comentario || "")}"
  </div>`;

  const html = envolverEmail({
    titulo: `Nueva reseña pendiente (${nEstrellas}★)`,
    subtitulo: etiqueta,
    filasHtml,
    bloqueExtraHtml,
    estadoTexto: "Pendiente de moderación",
    ctaTexto: "Aprobar o moderar reseñas",
    ctaUrl: `${SITE_URL}/admin/opiniones`,
    enlaceSecundario: rutaLimpia ? { texto: "Ver ficha pública", url: urlFicha } : null,
  });

  return { subject, html };
}

export function construirEmailNuevoNegocio({
  tipo = "alta",
  nombre,
  fichaNombre,
  categoria,
  ciudad,
  provincia,
  direccion,
  telefono,
  email,
  web,
  verificacionDominio,
  origen,
  pagina,
  referrer,
  utm_source,
  utm_medium,
  utm_campaign,
}) {
  const esReclamacion = tipo === "reclamacion";
  const nombreVisible = esReclamacion ? (fichaNombre || nombre || "Ficha") : (nombre || "Negocio");
  const subject = esReclamacion
    ? `Nueva reclamación pendiente: ${nombreVisible}`
    : `Nuevo negocio pendiente de aprobar: ${nombreVisible}`;

  const filasHtml = [
    filaTabla(esReclamacion ? "Ficha reclamada" : "Nombre", nombreVisible),
    esReclamacion && nombre && nombre !== nombreVisible ? filaTabla("Nombre enviado", nombre) : "",
    filaTabla("Categoría", categoria || "No especificada"),
    filaTabla("Ciudad", ciudad || "No especificada"),
    filaTabla("Provincia", provincia || ""),
    filaTabla("Dirección", direccion || ""),
    filaTabla("Teléfono", telefono || "No proporcionado"),
    filaTabla("Email", email || "No proporcionado"),
    filaTabla("Web", web || ""),
    filaTabla("Verificación", verificacionDominio || ""),
    filaTabla("Origen", origen || ""),
    filaTabla("Página", pagina || ""),
    filaTabla("Procedencia", referrer || ""),
    filaTabla("UTM", [utm_source, utm_medium, utm_campaign].filter(Boolean).join(" / ")),
  ].join("");

  const html = envolverEmail({
    titulo: esReclamacion ? "Nueva reclamación de ficha" : "Nuevo negocio registrado",
    subtitulo: `${nombreVisible}${ciudad ? ` · ${ciudad}` : ""}`,
    filasHtml,
    estadoTexto: "Pendiente de aprobación",
    ctaTexto: "Revisar y aprobar en Admin",
    ctaUrl: `${SITE_URL}/admin/negocios`,
  });

  return { subject, html };
}

export function construirEmailLoteAgencia({
  agenciaNombre,
  agenciaEmail,
  archivoNombre,
  creadas = 0,
  actualizadas = 0,
  omitidas = 0,
  errores = 0,
  estadoPublicacion = "pendiente",
}) {
  const pendiente = estadoPublicacion === "pendiente";
  const subject = pendiente
    ? `Nuevo lote CSV pendiente de aprobar: ${agenciaNombre} (${creadas} nuevas, ${actualizadas} act.)`
    : `Lote CSV publicado por ${agenciaNombre} (${creadas} nuevas, ${actualizadas} act.)`;

  const filasHtml = [
    filaTabla("Agencia", agenciaNombre || "Agencia"),
    filaTabla("Email agencia", agenciaEmail || ""),
    filaTabla("Archivo", archivoNombre || ""),
    filaTabla("Fichas nuevas", String(creadas)),
    filaTabla("Actualizadas", String(actualizadas)),
    omitidas ? filaTabla("Omitidas", String(omitidas)) : "",
    errores ? filaTabla("Errores", String(errores)) : "",
  ].join("");

  const html = envolverEmail({
    titulo: pendiente ? "Nuevo lote CSV pendiente de aprobación" : "Nuevo lote CSV publicado",
    subtitulo: agenciaNombre || "",
    filasHtml,
    estadoTexto: pendiente ? "Pendiente de aprobación" : "Aprobado automáticamente",
    ctaTexto: "Revisar lote en Admin",
    ctaUrl: `${SITE_URL}/admin/agencias`,
  });

  return { subject, html };
}


export function construirEmailNuevoLead({
  nombre,
  email,
  telefono,
  mensaje,
  categoria,
  ciudad,
  negocioSlug,
  ruta,
  enviadoAlNegocio = false,
}) {
  const etiqueta = negocioSlug || `${categoria || "presupuesto"}${ciudad ? ` en ${ciudad}` : ""}`;
  const subject = `Nueva solicitud de presupuesto: ${etiqueta}`;
  const rutaLimpia = typeof ruta === "string" && ruta.startsWith("/") ? ruta : "";
  const urlFicha = rutaLimpia ? `${SITE_URL}${rutaLimpia}` : SITE_URL;

  const filasHtml = [
    filaTabla("Cliente", nombre || "No indicado"),
    filaTabla("Email", email || "No indicado"),
    filaTabla("Teléfono", telefono || "No indicado"),
    filaTabla("Categoría", categoria || ""),
    filaTabla("Ciudad", ciudad || ""),
    filaTabla("Negocio", negocioSlug || "Solicitud general de zona"),
    filaTabla("Envío al negocio", enviadoAlNegocio ? "Enviado por correo (recordatorio 48 h programado)" : "Pendiente de asignación en admin"),
  ].join("");

  const bloqueExtraHtml = `<div style="margin-top:14px;background:#ffffff;border:1px solid #e2e8f0;border-left:3px solid #c45b28;border-radius:8px;padding:12px 14px;font-size:14px;line-height:1.55;color:#1e293b;">
    ${escaparHtml(mensaje || "")}
  </div>`;

  const html = envolverEmail({
    titulo: "Nueva solicitud de presupuesto",
    subtitulo: etiqueta,
    filasHtml,
    bloqueExtraHtml,
    estadoTexto: enviadoAlNegocio ? "Enviada al negocio" : "Nueva solicitud",
    ctaTexto: "Ver solicitudes en Admin",
    ctaUrl: `${SITE_URL}/admin/leads`,
    enlaceSecundario: rutaLimpia ? { texto: "Ver página de origen", url: urlFicha } : null,
  });

  return { subject, html };
}

export async function enviarEmailAdmin({
  subject,
  html,
  apiKey = process.env.RESEND_API_KEY,
  to = obtenerAdminEmail(),
  fetchImpl = fetch,
}) {
  if (!apiKey) {
    console.warn("[notificar-admin] RESEND_API_KEY no configurada; se omite envío de email.");
    return { ok: false, error: "RESEND_API_KEY no configurada" };
  }

  try {
    const response = await fetchImpl("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        from: ADMIN_FROM,
        to: [to],
        subject,
        html,
      }),
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      console.error("[notificar-admin] Error Resend:", response.status, data);
      return { ok: false, status: response.status, error: data?.message || "Error al enviar email" };
    }
    return { ok: true, id: data?.id || null };
  } catch (err) {
    console.error("[notificar-admin] Excepción enviando email:", err);
    return { ok: false, error: err instanceof Error ? err.message : "Error de red" };
  }
}
