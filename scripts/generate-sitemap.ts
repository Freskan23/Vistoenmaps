import {
  incorporarFichasEditoriales,
  incorporarBarriosEditoriales,
} from "../client/src/data/fichasEditoriales.ts";
import { negocioFueraDeEspana } from "../shared/fuera-espana.mjs";
import {
  esBarrioIndexable,
  esCategoriaIndexable,
  esCiudadIndexable,
  esFichaTier1,
} from "../shared/indexacion.mjs";
/**
 * Sitemap index at /sitemap.xml with 3 clean child sitemaps:
 *  1. /sitemaps/sitemap-hubs.xml         (Home, static pages, indexable categories, city hubs, rich barrios)
 *  2. /sitemaps/sitemap-guias.xml        (/blog/* and /precios/*)
 *  3. /sitemaps/sitemap-fichas-tier1.xml (ONLY Tier 1 indexable business listings)
 *
 * Also writes client/src/data/ultimasResenas.json (top 16 most recent analyzed listings)
 * so Home.tsx and prerender.ts stay 100% in sync.
 *
 * Run: npx tsx scripts/generate-sitemap.ts
 */

import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { fechaReal } from "../client/src/lib/lastmod.ts";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.join(__dirname, "..", "client", "src", "data");
const publicDir = path.join(__dirname, "..", "client", "public");
const sitemapsDir = path.join(publicDir, "sitemaps");

const categorias = JSON.parse(fs.readFileSync(path.join(dataDir, "categorias.json"), "utf-8"));
const ciudades = JSON.parse(fs.readFileSync(path.join(dataDir, "ciudades.json"), "utf-8"));
const barrios = incorporarBarriosEditoriales(
  JSON.parse(fs.readFileSync(path.join(dataDir, "barrios.json"), "utf-8")),
);
const negocios = incorporarFichasEditoriales(
  JSON.parse(fs.readFileSync(path.join(dataDir, "negocios.json"), "utf-8")),
).filter((n: any) => !negocioFueraDeEspana(n).fuera);

const BASE_URL = "https://vistoenmaps.com";

// Fechas reales por ficha (slug -> AAAA-MM-DD): última modificación real según el
// historial del repositorio, updated_at/aprobado_at de Supabase o la fecha del
// resumen de reseñas. Generado el 29-12-2026; las altas posteriores reciben su
// fecha de Supabase más abajo.
const fechasFichas: Record<string, string> = JSON.parse(
  fs.readFileSync(path.join(dataDir, "fechas-fichas.json"), "utf-8"),
);
const fechasSupabase = new Map<string, string>();
await (async () => {
  try {
    const url = process.env.VITE_SUPABASE_URL || "https://efywsccaxaxntmkeuqec.supabase.co";
    const key = process.env.VITE_SUPABASE_ANON_KEY || "sb_publishable_ycwDkJ9E1USanHYKn-CouA_z9uPusCd";
    const res = await fetch(
      `${url}/rest/v1/negocios?estado=eq.aprobado&select=slug,updated_at,aprobado_at&limit=5000`,
      { headers: { apikey: key, Authorization: `Bearer ${key}` } },
    );
    if (!res.ok) return;
    for (const fila of (await res.json()) as any[]) {
      const fechas = [fila?.updated_at, fila?.aprobado_at]
        .filter((f: unknown) => typeof f === "string" && /^\d{4}-\d{2}-\d{2}/.test(f as string))
        .map((f: string) => f.slice(0, 10))
        .sort();
      if (fila?.slug && fechas.length) fechasSupabase.set(fila.slug, fechas[fechas.length - 1]);
    }
    console.log("fechas de Supabase para lastmod:", fechasSupabase.size);
  } catch {
    console.warn("Supabase no respondió: lastmod solo con las fechas guardadas");
  }
})();

function fechaMasReciente(...fechas: (string | undefined)[]): string | undefined {
  const ok = fechas.filter((f): f is string => typeof f === "string" && /^\d{4}-\d{2}-\d{2}$/.test(f)).sort();
  return ok.length ? ok[ok.length - 1] : undefined;
}

function lastmodDeFicha(neg: any): string | undefined {
  return fechaMasReciente(fechaReal(neg), fechasFichas[neg?.slug], fechasSupabase.get(neg?.slug));
}

// Última modificación real de cada página estática (último cambio de su código).
const LASTMOD_ESTATICAS: Record<string, string> = {
  "/": "2026-12-23",
  "/directorios": "2026-12-15",
  "/contacto": "2026-12-15",
  "/alta": "2026-12-21",
  "/herramientas": "2026-09-12",
  "/criterios": "2026-12-16",
  "/eventos": "2026-12-15",
  "/destacados": "2026-12-23",
  "/blog": "2026-12-17",
  "/precios": "2026-09-14",
  "/blog/consultores-seo-local-espana": "2026-09-24",
  "/aviso-legal": "2026-10-02",
  "/privacidad": "2026-12-16",
  "/cookies": "2026-09-11",
  "/publicidad": "2026-12-16",
  "/condiciones-contratacion": "2026-12-17",
  "/cancelaciones": "2026-12-17",
};
const LASTMOD_PRECIOS_POR_DEFECTO = "2026-09-14";

const maxPorCategoria = new Map<string, string>();
const maxPorCiudad = new Map<string, string>();
const maxPorBarrio = new Map<string, string>();
function anotaMax(mapa: Map<string, string>, clave: string, fecha?: string) {
  if (!fecha) return;
  const previo = mapa.get(clave);
  if (!previo || fecha > previo) mapa.set(clave, fecha);
}
for (const n of negocios as any[]) {
  if (!n?.categoria_slug || !n.ciudad_slug || !n.barrio_slug || !n.slug) continue;
  const f = lastmodDeFicha(n);
  anotaMax(maxPorCategoria, n.categoria_slug, f);
  anotaMax(maxPorCiudad, `${n.categoria_slug}|${n.ciudad_slug}`, f);
  anotaMax(maxPorBarrio, `${n.categoria_slug}|${n.ciudad_slug}|${n.barrio_slug}`, f);
}
const maxGlobal = fechaMasReciente(...(negocios as any[]).map((n) => lastmodDeFicha(n)));

type Entrada = { loc: string; lastmod?: string };

function xml(texto: string): string {
  return texto
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function urlset(entradas: Entrada[]): string {
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entradas
  .map(
    (u) => `  <url>
    <loc>${xml(BASE_URL + u.loc)}</loc>${
      u.lastmod
        ? `
    <lastmod>${u.lastmod}</lastmod>`
        : ""
    }
  </url>`,
  )
  .join("\n")}
</urlset>
`;
}

function escribir(nombre: string, entradas: Entrada[]) {
  const rel = `sitemaps/${nombre}`;
  fs.writeFileSync(path.join(publicDir, rel), urlset(entradas), "utf-8");
  return { loc: `${BASE_URL}/${rel}`, urls: entradas.length };
}

function recortarExtracto(texto: string, maxLen = 155): string {
  const limpio = texto.replace(/\s+/g, " ").trim();
  if (limpio.length <= maxLen) return limpio;
  const corte = limpio.slice(0, maxLen);
  const ultimoEspacio = corte.lastIndexOf(" ");
  return (ultimoEspacio > 80 ? corte.slice(0, ultimoEspacio) : corte) + "…";
}

const catNombrePorSlug = new Map<string, string>(
  (categorias as any[]).map((c) => [c.slug, c.nombre]),
);
const ciuNombrePorSlug = new Map<string, string>(
  (ciudades as any[]).map((c) => [c.slug, c.nombre]),
);

const porBarrio = new Map<string, any[]>();
const fichasPorCategoria = new Map<string, number>();

for (const n of negocios as any[]) {
  if (n?.categoria_slug) {
    fichasPorCategoria.set(n.categoria_slug, (fichasPorCategoria.get(n.categoria_slug) || 0) + 1);
  }
  if (!n?.categoria_slug || !n.ciudad_slug || !n.barrio_slug || !n.slug) continue;
  const clave = `${n.categoria_slug}|${n.ciudad_slug}|${n.barrio_slug}`;
  if (!porBarrio.has(clave)) porBarrio.set(clave, []);
  porBarrio.get(clave)!.push(n);
}

const barriosPorCiudad = new Map<string, any[]>();
for (const barrio of barrios as any[]) {
  if (!barriosPorCiudad.has(barrio.ciudad_slug)) barriosPorCiudad.set(barrio.ciudad_slug, []);
  barriosPorCiudad.get(barrio.ciudad_slug)!.push(barrio);
}

// Track non-indexable routes for strict verification
const rutasNoIndex = new Set<string>();

// 1. Sitemap Hubs (Home, static indexable pages, indexable categories, city hubs, rich barrios)
const hubs: Entrada[] = [
  { loc: "/", lastmod: fechaMasReciente(LASTMOD_ESTATICAS["/"], maxGlobal) },
  { loc: "/directorios", lastmod: LASTMOD_ESTATICAS["/directorios"] },
  { loc: "/contacto", lastmod: LASTMOD_ESTATICAS["/contacto"] },
  { loc: "/alta", lastmod: LASTMOD_ESTATICAS["/alta"] },
  { loc: "/herramientas", lastmod: LASTMOD_ESTATICAS["/herramientas"] },
  { loc: "/criterios", lastmod: LASTMOD_ESTATICAS["/criterios"] },
  { loc: "/eventos", lastmod: LASTMOD_ESTATICAS["/eventos"] },
  { loc: "/aviso-legal", lastmod: LASTMOD_ESTATICAS["/aviso-legal"] },
  { loc: "/privacidad", lastmod: LASTMOD_ESTATICAS["/privacidad"] },
  { loc: "/cookies", lastmod: LASTMOD_ESTATICAS["/cookies"] },
  { loc: "/publicidad", lastmod: LASTMOD_ESTATICAS["/publicidad"] },
  { loc: "/destacados", lastmod: LASTMOD_ESTATICAS["/destacados"] },
  { loc: "/condiciones-contratacion", lastmod: LASTMOD_ESTATICAS["/condiciones-contratacion"] },
  { loc: "/cancelaciones", lastmod: LASTMOD_ESTATICAS["/cancelaciones"] },
];

for (const cat of categorias as any[]) {
  const totalCat = fichasPorCategoria.get(cat.slug) || 0;
  const rutaCat = `/${cat.slug}`;
  if (esCategoriaIndexable(totalCat)) {
    hubs.push({ loc: rutaCat, lastmod: maxPorCategoria.get(cat.slug) });
  } else {
    rutasNoIndex.add(rutaCat);
  }
}

// 2. Sitemap Guías (/blog/* and /precios/*)
const guias: Entrada[] = [
  { loc: "/blog", lastmod: LASTMOD_ESTATICAS["/blog"] },
  { loc: "/blog/mejores-estudios-tatuajes-a-coruna", lastmod: "2026-12-16" },
  { loc: "/blog/consultores-seo-local-espana", lastmod: LASTMOD_ESTATICAS["/blog/consultores-seo-local-espana"] },
  { loc: "/precios", lastmod: LASTMOD_ESTATICAS["/precios"] },
];

try {
  const costes = JSON.parse(
    fs.readFileSync(path.join(publicDir, "datos", "costes.json"), "utf-8"),
  );
  for (const guia of costes) {
    if (guia?.slug) guias.push({ loc: `/precios/${guia.slug}`, lastmod: fechaReal(guia) || LASTMOD_PRECIOS_POR_DEFECTO });
  }
  console.log("guias antes-de-contratar en sitemap:", costes.length);
} catch {
  console.warn("sin costes.json: el sitemap sale sin esas guias");
}

try {
  const posts = JSON.parse(fs.readFileSync(path.join(publicDir, "datos", "blog.json"), "utf-8"));
  for (const guia of posts) {
    if (guia?.slug) guias.push({ loc: `/blog/${guia.slug}`, lastmod: fechaReal(guia) });
  }
  console.log("guias en sitemap:", posts.length);
} catch {
  console.warn("sin blog.json: el sitemap sale sin guias");
}

// 3. Hubs ciudad/barrio + Fichas Tier 1
const fichasTier1: Entrada[] = [];
let totalFichasNoIndex = 0;

for (const cat of categorias as any[]) {
  for (const ciu of ciudades as any[]) {
    const cityBarrios = barriosPorCiudad.get(ciu.slug) || [];
    const conFichas = cityBarrios.filter(
      (bar: any) => (porBarrio.get(`${cat.slug}|${ciu.slug}|${bar.slug}`) || []).length > 0,
    );
    if (!conFichas.length) continue;

    const totalCiudad = conFichas.reduce(
      (suma: number, bar: any) =>
        suma + (porBarrio.get(`${cat.slug}|${ciu.slug}|${bar.slug}`) || []).length,
      0,
    );
    const rutaCiudad = `/${cat.slug}/${ciu.slug}`;
    if (esCiudadIndexable(totalCiudad)) {
      hubs.push({ loc: rutaCiudad, lastmod: maxPorCiudad.get(`${cat.slug}|${ciu.slug}`) });
    } else {
      rutasNoIndex.add(rutaCiudad);
    }

    const barrioIgualCiudad = conFichas.length === 1;
    for (const bar of conFichas) {
      const grupo = porBarrio.get(`${cat.slug}|${ciu.slug}|${bar.slug}`) || [];
      const rutaBarrio = `/${cat.slug}/${ciu.slug}/${bar.slug}`;
      if (esBarrioIndexable(grupo.length, barrioIgualCiudad)) {
        hubs.push({ loc: rutaBarrio, lastmod: maxPorBarrio.get(`${cat.slug}|${ciu.slug}|${bar.slug}`) });
      } else {
        rutasNoIndex.add(rutaBarrio);
      }

      for (const neg of grupo) {
        const rutaFicha = `/${cat.slug}/${ciu.slug}/${bar.slug}/${neg.slug}`;
        if (!esFichaTier1(neg)) {
          rutasNoIndex.add(rutaFicha);
          totalFichasNoIndex++;
          continue;
        }
        const entrada: Entrada = { loc: rutaFicha };
        const fecha = lastmodDeFicha(neg) || (neg?.slug === "la-tatuajeria-a-coruna" ? "2026-12-16" : undefined);
        if (fecha) entrada.lastmod = fecha;
        fichasTier1.push(entrada);
      }
    }
  }
}

// Programmatic verification: 0 noindex URLs in any sitemap
for (const [nombre, lista] of [
  ["sitemap-hubs.xml", hubs],
  ["sitemap-guias.xml", guias],
  ["sitemap-fichas-tier1.xml", fichasTier1],
] as const) {
  const fugas = lista.filter((e) => rutasNoIndex.has(e.loc));
  if (fugas.length > 0) {
    throw new Error(`ERROR: ${fugas.length} URLs noindex detectadas en ${nombre}: ${fugas[0].loc}`);
  }
}

// Clean old child sitemaps and write the 3 clean ones
fs.mkdirSync(sitemapsDir, { recursive: true });
for (const previo of fs.readdirSync(sitemapsDir)) {
  if (previo.endsWith(".xml")) fs.unlinkSync(path.join(sitemapsDir, previo));
}

const hijos = [
  escribir("sitemap-hubs.xml", hubs),
  escribir("sitemap-guias.xml", guias),
  escribir("sitemap-fichas-tier1.xml", fichasTier1),
];

const indice = `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${hijos
  .map(
    (h) => `  <sitemap>
    <loc>${xml(h.loc)}</loc>
  </sitemap>`,
  )
  .join("\n")}
</sitemapindex>
`;

fs.writeFileSync(path.join(publicDir, "sitemap.xml"), indice, "utf-8");

// Generate client/src/data/ultimasResenas.json (top 16 most recent analyzed listings for Home 1-click discovery)
const ultimasResenas = (negocios as any[])
  .filter(
    (n) =>
      n &&
      n.categoria_rechazada !== true &&
      typeof n.resumen_resenas?.texto === "string" &&
      n.resumen_resenas.texto.trim().length > 0 &&
      n.categoria_slug &&
      n.ciudad_slug &&
      n.barrio_slug &&
      n.slug,
  )
  .sort((a, b) => {
    const fa = typeof a.resumen_resenas?.fecha === "string" ? a.resumen_resenas.fecha : "";
    const fb = typeof b.resumen_resenas?.fecha === "string" ? b.resumen_resenas.fecha : "";
    if (fa !== fb) return fb.localeCompare(fa);
    const ra = Number(a.num_resenas || 0);
    const rb = Number(b.num_resenas || 0);
    if (ra !== rb) return rb - ra;
    const va = Number(a.valoracion_media || 0);
    const vb = Number(b.valoracion_media || 0);
    if (va !== vb) return vb - va;
    return String(a.slug).localeCompare(String(b.slug));
  })
  .slice(0, 16)
  .map((n) => ({
    nombre: n.nombre,
    slug: n.slug,
    categoria_slug: n.categoria_slug,
    categoria_nombre: catNombrePorSlug.get(n.categoria_slug) || n.categoria_slug,
    ciudad_slug: n.ciudad_slug,
    ciudad_nombre: ciuNombrePorSlug.get(n.ciudad_slug) || n.ciudad_slug,
    barrio_slug: n.barrio_slug,
    valoracion_media: Number(n.valoracion_media || 0),
    num_resenas: Number(n.num_resenas || 0),
    fecha: typeof n.resumen_resenas?.fecha === "string" ? n.resumen_resenas.fecha : undefined,
    num_resenas_analizadas: Number(n.resumen_resenas?.num_resenas_analizadas || 0) || undefined,
    extracto: recortarExtracto(n.resumen_resenas.texto),
  }));

fs.writeFileSync(
  path.join(dataDir, "ultimasResenas.json"),
  JSON.stringify(ultimasResenas, null, 2) + "\n",
  "utf-8",
);

const conLastmod = fichasTier1.filter((e) => Boolean(e.lastmod)).length;
console.log(
  `Sitemap index: ${hijos.length} hijos | hubs=${hubs.length}, guias=${guias.length}, fichasTier1=${fichasTier1.length} (con lastmod=${conLastmod}), fichasNoIndex=${totalFichasNoIndex} | totalURLs=${hubs.length + guias.length + fichasTier1.length} | ultimasResenas=${ultimasResenas.length}`,
);
