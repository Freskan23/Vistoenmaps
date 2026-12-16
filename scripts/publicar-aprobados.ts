/**
 * Mete en el JSON estático las altas ya aprobadas que aún no están.
 * Así el prerender y el sitemap las publican. No inventa campos.
 */
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { direccionPublica } from "../client/src/lib/direccionPublica.ts";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, "..");
const negociosPath = path.join(root, "client", "src", "data", "negocios.json");
const datosDir = path.join(root, "client", "public", "datos");

const SUPABASE_URL = process.env.VITE_SUPABASE_URL || "https://efywsccaxaxntmkeuqec.supabase.co";
const SUPABASE_KEY =
  process.env.VITE_SUPABASE_ANON_KEY || "sb_publishable_ycwDkJ9E1USanHYKn-CouA_z9uPusCd";

function fichaDe(fila: Record<string, any>) {
  const barrio = fila.barrio_slug || "centro";
  const ficha: Record<string, unknown> = {
    nombre: fila.nombre,
    slug: fila.slug,
    categoria_slug: fila.categoria_slug,
    ciudad_slug: fila.ciudad_slug,
    barrio_slug: barrio,
  };
  const direccion = direccionPublica(fila.direccion);
  if (direccion) ficha.direccion = direccion;
  if (fila.telefono) ficha.telefono = fila.telefono;
  if (fila.web) ficha.web = fila.web;
  if (fila.horario) ficha.horario = fila.horario;
  if (fila.lat != null && fila.lng != null && fila.lat !== "" && fila.lng !== "") {
    ficha.coordenadas = { lat: Number(fila.lat), lng: Number(fila.lng) };
  }
  if (fila.valoracion_media != null && fila.valoracion_media !== "") {
    ficha.valoracion_media = Number(fila.valoracion_media);
  }
  if (fila.num_resenas != null) ficha.num_resenas = Number(fila.num_resenas);
  if (Array.isArray(fila.servicios_destacados) && fila.servicios_destacados.length) {
    ficha.servicios_destacados = fila.servicios_destacados;
  }
  if (fila.url_google_maps) ficha.url_google_maps = fila.url_google_maps;
  if (fila.descripcion) ficha.descripcion = fila.descripcion;
  return ficha;
}

function anexar(archivo: string, ficha: Record<string, unknown>) {
  const raw = fs.readFileSync(archivo, "utf-8");
  if (raw.includes(`"slug":"${ficha.slug}"`) || raw.includes(`"slug": "${ficha.slug}"`)) return false;
  const limpio = raw.replace(/\s+$/, "");
  if (!limpio.endsWith("]")) throw new Error(`JSON inesperado en ${archivo}`);
  fs.writeFileSync(archivo, `${limpio.slice(0, -1)},${JSON.stringify(ficha)}]`, "utf-8");
  return true;
}

async function main() {
  const res = await fetch(
    `${SUPABASE_URL}/rest/v1/negocios?estado=eq.aprobado&select=slug,nombre,categoria_slug,ciudad_slug,barrio_slug,direccion,telefono,web,url_google_maps,lat,lng,valoracion_media,num_resenas,horario,servicios_destacados,descripcion,tipo`,
    { headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` } },
  );
  if (!res.ok) {
    console.warn("publicar-aprobados: Supabase no respondió", res.status);
    return;
  }
  const filas = (await res.json()) as Record<string, any>[];
  let n = 0;
  for (const fila of filas) {
    if (!fila?.slug || !fila.nombre || !fila.categoria_slug || !fila.ciudad_slug) continue;
    if (fila.tipo && fila.tipo !== "alta") continue;
    const ficha = fichaDe(fila);
    const principal = anexar(negociosPath, ficha);
    const categoria = path.join(datosDir, `${fila.categoria_slug}.json`);
    if (fs.existsSync(categoria)) anexar(categoria, ficha);
    if (principal) n++;
  }
  console.log(`publicar-aprobados: ${n} fichas nuevas`);
}

main().catch((error) => {
  console.warn("publicar-aprobados:", error?.message || error);
});
