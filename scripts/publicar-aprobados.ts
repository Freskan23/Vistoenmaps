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
const ciudadesPath = path.join(root, "client", "src", "data", "ciudades.json");
const barriosPath = path.join(root, "client", "src", "data", "barrios.json");

// Sin su ciudad en ciudades.json o su barrio en barrios.json, el prerender y el
// sitemap no generan la ficha (queda el HTML de la home con canonical a la home).
// Por eso cada alta nueva da de alta también su ciudad y su barrio si faltan.
const PROVINCIAS: Record<string, [string, string]> = {
  girona: ["Província de Girona", "Cataluña"],
  barcelona: ["Província de Barcelona", "Cataluña"],
  lleida: ["Província de Lleida", "Cataluña"],
  tarragona: ["Província de Tarragona", "Cataluña"],
  cordoba: ["Córdoba", "Andalucía"],
  segovia: ["Segovia", "Castilla y León"],
  baleares: ["Illes Balears", "Islas Baleares"],
  madrid: ["Madrid", "Comunidad de Madrid"],
};

function normalizaClave(v: unknown): string {
  return String(v || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
}

function asegurarLugar(filas: Record<string, any>[]) {
  const ciudades = JSON.parse(fs.readFileSync(ciudadesPath, "utf-8")) as Record<string, any>[];
  const barrios = JSON.parse(fs.readFileSync(barriosPath, "utf-8")) as Record<string, any>[];
  const ciudadesPorSlug = new Map(ciudades.map((c) => [c.slug, c]));
  const clavesBarrio = new Set(barrios.map((b) => b.ciudad_slug + "|" + b.slug));
  let nuevasCiudades = 0;
  let nuevosBarrios = 0;
  // Solo cuentan las altas que aún no están en el JSON estático: si ya existe
  // con otro barrio (p. ej. centro en vez de centre), su URL publicada es esa.
  const slugsExistentes = new Set(
    (JSON.parse(fs.readFileSync(negociosPath, "utf-8")) as Record<string, any>[]).map((n) => n.slug),
  );
  for (const fila of filas) {
    if (!fila?.slug || !fila.ciudad_slug) continue;
    if (fila.tipo && fila.tipo !== "alta") continue;
    if (slugsExistentes.has(fila.slug)) continue;
    const coords =
      fila.lat != null && fila.lng != null && fila.lat !== "" && fila.lng !== ""
        ? { lat: Number(fila.lat), lng: Number(fila.lng) }
        : null;
    if (!ciudadesPorSlug.has(fila.ciudad_slug)) {
      const prov = PROVINCIAS[normalizaClave(fila.provincia)];
      const ciudad: Record<string, any> = {
        slug: fila.ciudad_slug,
        nombre: fila.ciudad_nombre || fila.ciudad_slug,
        provincia: prov ? prov[0] : "",
        comunidad_autonoma: prov ? prov[1] : "",
        coordenadas: coords || { lat: 0, lng: 0 },
        imagen: "",
      };
      ciudades.push(ciudad);
      ciudadesPorSlug.set(ciudad.slug, ciudad);
      nuevasCiudades++;
    }
    const barrioSlug = fila.barrio_slug || "centro";
    const clave = fila.ciudad_slug + "|" + barrioSlug;
    if (!clavesBarrio.has(clave)) {
      const ciudad = ciudadesPorSlug.get(fila.ciudad_slug);
      barrios.push({
        slug: barrioSlug,
        nombre:
          fila.barrio_nombre ||
          (barrioSlug === "centro" ? "Centro" : barrioSlug === "centre" ? "Centre" : barrioSlug),
        ciudad_slug: fila.ciudad_slug,
        coordenadas: coords || ciudad?.coordenadas || { lat: 0, lng: 0 },
      });
      clavesBarrio.add(clave);
      nuevosBarrios++;
    }
  }
  if (nuevasCiudades) fs.writeFileSync(ciudadesPath, JSON.stringify(ciudades, null, 2) + "\n", "utf-8");
  if (nuevosBarrios) fs.writeFileSync(barriosPath, JSON.stringify(barrios, null, 2) + "\n", "utf-8");
  if (nuevasCiudades || nuevosBarrios) {
    console.log("publicar-aprobados: ciudades nuevas " + nuevasCiudades + ", barrios nuevos " + nuevosBarrios);
  }
}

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
  const esSab = fila.es_sab === true;
  if (esSab) {
    ficha.es_sab = true;
    if (fila.area_centro_lat != null && fila.area_centro_lng != null && fila.area_centro_lat !== "" && fila.area_centro_lng !== "") {
      ficha.area_centro = { lat: Number(fila.area_centro_lat), lng: Number(fila.area_centro_lng) };
    }
    if (fila.area_radio_km != null) {
      ficha.area_radio_km = Math.min(40, Math.max(1, Number(fila.area_radio_km)));
    }
    if (Array.isArray(fila.area_municipios) && fila.area_municipios.length) {
      ficha.area_municipios = fila.area_municipios;
    }
    if (fila.area_codigo_postal) ficha.area_codigo_postal = fila.area_codigo_postal;
  } else {
    const direccion = direccionPublica(fila.direccion);
    if (direccion) ficha.direccion = direccion;
    if (fila.lat != null && fila.lng != null && fila.lat !== "" && fila.lng !== "") {
      ficha.coordenadas = { lat: Number(fila.lat), lng: Number(fila.lng) };
    }
  }
  if (fila.telefono) ficha.telefono = fila.telefono;
  if (fila.web) ficha.web = fila.web;
  if (fila.horario) ficha.horario = fila.horario;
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
  const existe = raw.includes(`"slug":"${ficha.slug}"`) || raw.includes(`"slug": "${ficha.slug}"`);
  if (existe) {
    if (ficha.es_sab === true) {
      const lista = JSON.parse(raw) as Record<string, unknown>[];
      const idx = lista.findIndex((item) => item.slug === ficha.slug);
      if (idx >= 0) {
        const prev = lista[idx];
        const next: Record<string, unknown> = { ...prev, ...ficha };
        delete next.direccion;
        delete next.coordenadas;
        if (JSON.stringify(prev) !== JSON.stringify(next)) {
          lista[idx] = next;
          fs.writeFileSync(archivo, JSON.stringify(lista), "utf-8");
          return true;
        }
      }
    }
    return false;
  }
  const limpio = raw.replace(/\s+$/, "");
  if (!limpio.endsWith("]")) throw new Error(`JSON inesperado en ${archivo}`);
  fs.writeFileSync(archivo, `${limpio.slice(0, -1)},${JSON.stringify(ficha)}]`, "utf-8");
  return true;
}

async function main() {
  const res = await fetch(
    `${SUPABASE_URL}/rest/v1/negocios?estado=eq.aprobado&select=slug,nombre,categoria_slug,ciudad_slug,barrio_slug,direccion,telefono,web,url_google_maps,lat,lng,valoracion_media,num_resenas,horario,servicios_destacados,descripcion,tipo,provincia,ciudad_nombre,barrio_nombre,es_sab,area_centro_lat,area_centro_lng,area_radio_km,area_municipios,area_codigo_postal`,
    { headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` } },
  );
  if (!res.ok) {
    console.warn("publicar-aprobados: Supabase no respondió", res.status);
    return;
  }
  const filas = (await res.json()) as Record<string, any>[];
  let n = 0;
  asegurarLugar(filas);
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
