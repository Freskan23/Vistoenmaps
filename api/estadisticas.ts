import type { VercelRequest, VercelResponse } from "@vercel/node";
import { createClient } from "@supabase/supabase-js";
import { createHmac, timingSafeEqual } from "node:crypto";
import { agregar, rankingRutas, resumenGlobal, rutaValida } from "../shared/metricas.mjs";

const URL = process.env.VITE_SUPABASE_URL || "";
const ANON = process.env.VITE_SUPABASE_ANON_KEY || "";
const SERVICE = process.env.SUPABASE_SERVICE_ROLE_KEY || "";

function servicio() {
  if (!URL || !SERVICE) return null;
  return createClient(URL, SERVICE, { auth: { persistSession: false, autoRefreshToken: false } });
}

function firma(email: string, exp: number) {
  const clave = process.env.VEM_MAIL_WORKER_SECRET || "";
  return createHmac("sha256", clave).update(`estadisticas:${email}:${exp}`).digest("hex");
}

function tokenValido(token: string) {
  const [email, expRaw, mac] = String(token || "").split(".");
  const exp = Number(expRaw);
  if (!email || !Number.isFinite(exp) || exp < Date.now() || !/^[a-f0-9]{64}$/.test(mac || "")) return null;
  if (!process.env.VEM_MAIL_WORKER_SECRET) return null;
  const buena = firma(email.toLowerCase(), exp);
  const a = Buffer.from(mac);
  const b = Buffer.from(buena);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  return email.toLowerCase();
}

async function rutasDe(db: ReturnType<typeof servicio>, userId: string | null, email: string | null) {
  const rutas = new Set<string>();
  if (userId) {
    const { data } = await db!.from("negocios").select("slug,categoria_slug,ciudad_slug,barrio_slug").eq("user_id", userId);
    for (const n of data || []) {
      if (n.slug && n.categoria_slug && n.ciudad_slug) rutas.add(`/${n.categoria_slug}/${n.ciudad_slug}/${n.barrio_slug || "centro"}/${n.slug}`);
    }
    const { data: rec } = await db!.from("reclamaciones").select("ficha_slug,ficha_categoria_slug,ficha_ciudad_slug,ficha_barrio_slug,estado").eq("user_id", userId).eq("estado", "aprobada");
    for (const n of rec || []) {
      if (n.ficha_slug && n.ficha_categoria_slug && n.ficha_ciudad_slug) {
        rutas.add(`/${n.ficha_categoria_slug}/${n.ficha_ciudad_slug}/${n.ficha_barrio_slug || "centro"}/${n.ficha_slug}`);
      }
    }
  }
  if (email) {
    const { data } = await db!.from("negocios").select("slug,categoria_slug,ciudad_slug,barrio_slug,email").ilike("email", email);
    for (const n of data || []) {
      if (n.slug && n.categoria_slug && n.ciudad_slug) rutas.add(`/${n.categoria_slug}/${n.ciudad_slug}/${n.barrio_slug || "centro"}/${n.slug}`);
    }
  }
  return [...rutas];
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const db = servicio();
  if (!db) return res.status(503).json({ error: "falta SUPABASE_SERVICE_ROLE_KEY" });

  if (req.method === "POST") {
    const email = String(req.body?.email || "").trim().toLowerCase();
    const ruta = String(req.body?.ruta || "");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !rutaValida(ruta)) return res.status(400).json({ error: "datos" });
    if (process.env.ESTADISTICAS_EMAIL_ACTIVO !== "true") {
      return res.status(200).json({ enviado: false, motivo: "ESTADISTICAS_EMAIL_ACTIVO no está activo. Entra con tu cuenta." });
    }
    if (!process.env.RESEND_API_KEY || !process.env.VEM_MAIL_WORKER_SECRET) {
      return res.status(503).json({ error: "falta RESEND_API_KEY o VEM_MAIL_WORKER_SECRET" });
    }
    const exp = Date.now() + 7 * 24 * 60 * 60 * 1000;
    const token = `${email}.${exp}.${firma(email, exp)}`;
    const enlace = `https://vistoenmaps.com/panel/estadisticas?t=${encodeURIComponent(token)}&ruta=${encodeURIComponent(ruta)}`;
    const envio = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: "Visto en Maps <hola@vistoenmaps.com>",
        to: [email],
        subject: "Tu enlace de estadísticas",
        text: `Abre tus estadísticas (caduca en 7 días):\n${enlace}\n`,
      }),
    });
    return res.status(envio.ok ? 200 : 502).json({ enviado: envio.ok });
  }

  const auth = String(req.headers.authorization || "");
  const bearer = auth.startsWith("Bearer ") ? auth.slice(7) : "";
  const magico = tokenValido(String(req.query.t || ""));
  let admin = false;
  let userId: string | null = null;
  let email = magico;
  if (bearer && URL && ANON) {
    const publico = createClient(URL, ANON, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data } = await publico.auth.getUser(bearer);
    userId = data.user?.id || null;
    email = email || data.user?.email?.toLowerCase() || null;
    if (userId) {
      const { data: perfil } = await db.from("profiles").select("rol").eq("id", userId).maybeSingle();
      admin = perfil?.rol === "admin";
    }
  }
  if (!admin && !userId && !magico) return res.status(401).json({ error: "acceso" });

  const pedida = typeof req.query.ruta === "string" ? req.query.ruta.trim() : "";
  const propias = admin ? [] : await rutasDe(db, userId, email);
  if (!admin && pedida && !propias.includes(pedida)) return res.status(403).json({ error: "ficha" });

  const desde = new Date();
  desde.setUTCDate(desde.getUTCDate() - 90);
  const desdeIso = desde.toISOString().slice(0, 10);

  let consulta = db
    .from("vem_eventos_dia")
    .select("dia,ruta,tipo,slot,total")
    .gte("dia", desdeIso)
    .limit(20000);
  if (!admin) {
    consulta = consulta.in("ruta", propias.length ? propias : ["/_ninguna"]);
  }

  const { data, error } = await consulta;
  if (error) return res.status(500).json({ error: "lectura" });

  const filasTodas = data || [];
  const ranking = rankingRutas(filasTodas);
  const filasFiltradas = pedida ? filasTodas.filter((f) => f.ruta === pedida) : filasTodas;

  const { data: reglas } = await db
    .from("vem_mail_reglas")
    .select("clave,activo,disponible")
    .in("clave", ["informe_negocio", "informe_publicidad"]);

  const infNeg = reglas?.find((r) => r.clave === "informe_negocio");
  const infPub = reglas?.find((r) => r.clave === "informe_publicidad");
  const informeNegocioActivo = infNeg?.activo === true && infNeg?.disponible !== false;
  const informePublicidadActivo = infPub?.activo === true && infPub?.disponible !== false;
  const notaInformes =
    informeNegocioActivo && informePublicidadActivo
      ? "Informes mensuales automáticos activos."
      : informeNegocioActivo || informePublicidadActivo
        ? "Solo una de las reglas de informes mensuales está activa."
        : "Las reglas de informes mensuales están pausadas.";

  return res.status(200).json({
    desde: desdeIso,
    rutaActiva: pedida || null,
    rutas: admin ? ranking.map((r) => r.ruta).slice(0, 500) : propias,
    resumen: resumenGlobal(filasFiltradas),
    topRutas: admin ? ranking.slice(0, 200) : ranking,
    dia: agregar(filasFiltradas, "dia"),
    semana: agregar(filasFiltradas, "semana"),
    mes: agregar(filasFiltradas, "mes"),
    informes: {
      informe_negocio: informeNegocioActivo,
      informe_publicidad: informePublicidadActivo,
      nota: notaInformes,
    },
  });
}
