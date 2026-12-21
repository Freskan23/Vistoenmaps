import { createClient } from "@supabase/supabase-js";
import {
  construirEmailNuevoNegocio,
  enviarEmailAdmin,
} from "../shared/notificar-admin.mjs";

const SUPABASE_URL = process.env.VITE_SUPABASE_URL || "";
const SUPABASE_SERVICE = process.env.SUPABASE_SERVICE_ROLE_KEY || "";

const ALLOWED_ORIGINS = [
  "https://vistoenmaps.vercel.app",
  "https://vistoenmaps.com",
  "https://www.vistoenmaps.com",
  "http://localhost:5173",
];

export default async function handler(req: any, res: any) {
  const origin = req.headers.origin || "";
  if (ALLOWED_ORIGINS.includes(origin)) {
    res.setHeader("Access-Control-Allow-Origin", origin);
  }
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  if (req.method !== "POST") {
    return res.status(405).json({ error: "Metodo no permitido" });
  }

  const {
    tipo = "alta",
    nombre,
    fichaNombre,
    fichaSlug,
    categoria,
    ciudad,
    provincia,
    direccion,
    email,
    telefono,
    web,
    verificacionDominio,
    origen,
    user_id,
    yaNotificadoEnDb,
    pagina,
    referrer,
    utm_source,
    utm_medium,
    utm_campaign,
  } = req.body || {};

  if (!nombre && !fichaNombre) {
    return res.status(400).json({ error: "Datos incompletos" });
  }

  const esReclamacion = tipo === "reclamacion";
  const emailPayload = construirEmailNuevoNegocio({
    tipo: esReclamacion ? "reclamacion" : "alta",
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
  });

  // Para reclamaciones con sesión iniciada (que no pasan por el trigger handle_new_user),
  // registramos también la fila en notificaciones_admin.
  const tareas: Promise<unknown>[] = [enviarEmailAdmin(emailPayload)];
  if (esReclamacion && !yaNotificadoEnDb && SUPABASE_URL && SUPABASE_SERVICE) {
    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    tareas.push(
      supabase
        .from("notificaciones_admin")
        .insert({
          tipo: "reclamacion",
          mensaje: `Reclamación de ficha: ${fichaNombre || nombre}${ciudad ? ` en ${ciudad}` : ""}`,
          datos: {
            user_id: user_id || null,
            modo: "reclamacion",
            ficha_slug: fichaSlug || null,
            ficha_nombre: fichaNombre || null,
            nombre: nombre || null,
            categoria: categoria || null,
            ciudad: ciudad || null,
            email: email || null,
          },
          leida: false,
        })
        .then(({ error }) => {
          if (error) console.error("Error insertando notificaciones_admin (reclamacion):", error);
        })
    );
  }

  const [emailResult] = (await Promise.allSettled(tareas)) as [
    PromiseSettledResult<{ ok: boolean; id?: string | null; error?: string }>,
    ...PromiseSettledResult<unknown>[],
  ];

  if (emailResult.status !== "fulfilled" || !emailResult.value.ok) {
    const errMsg =
      emailResult.status === "fulfilled"
        ? emailResult.value.error || "Error al enviar email"
        : "Error interno";
    return res.status(500).json({ error: errMsg });
  }

  return res.status(200).json({ success: true, id: emailResult.value.id });
}
