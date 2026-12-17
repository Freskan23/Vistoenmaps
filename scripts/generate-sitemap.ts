import {incorporarFichasEditoriales,incorporarBarriosEditoriales,rutaLaTatuajeria} from "../client/src/data/fichasEditoriales.ts";
import { negocioFueraDeEspana } from "../shared/fuera-espana.mjs";
import { MIN_FICHAS_INDEXABLES } from "../shared/indexacion.mjs";
/**
 * Sitemap index at /sitemap.xml.
 * Children: one per category (listings, split above 45k), one for cities
 * and neighbourhoods, one for static pages and the blog.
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
const barrios = incorporarBarriosEditoriales(JSON.parse(fs.readFileSync(path.join(dataDir, "barrios.json"), "utf-8")));
const negocios = incorporarFichasEditoriales(JSON.parse(fs.readFileSync(path.join(dataDir, "negocios.json"), "utf-8"))).filter(
  (n: any) => !negocioFueraDeEspana(n).fuera,
);

const BASE_URL = "https://vistoenmaps.com";
const LIMITE = 45000;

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
    <loc>${xml(BASE_URL + u.loc)}</loc>${u.lastmod ? `
    <lastmod>${u.lastmod}</lastmod>` : ""}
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

const porBarrio = new Map<string, any[]>();
for (const n of negocios as any[]) {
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

const hijos: { loc: string }[] = [];

const paginas: Entrada[] = [
  { loc: "/" },
  { loc: "/directorios" },
  { loc: "/contacto" },
  { loc: "/alta" },
  { loc: "/herramientas" },
  { loc: "/criterios" },
  { loc: "/blog" },
  { loc: "/blog/mejores-estudios-tatuajes-a-coruna", lastmod: "2026-12-16" },
  { loc: "/blog/consultores-seo-local-espana" },
  { loc: "/precios" },
  { loc: "/eventos" },
  { loc: "/aviso-legal" },
  { loc: "/privacidad" },
  { loc: "/cookies" },
  { loc: "/publicidad" },
  { loc: "/destacados" },
  { loc: "/condiciones-contratacion" },
  { loc: "/cancelaciones" },
];

try {
  const costes = JSON.parse(
    fs.readFileSync(path.join(publicDir, "datos", "costes.json"), "utf-8"),
  );
  for (const guia of costes) {
    if (guia?.slug) paginas.push({ loc: `/precios/${guia.slug}`, lastmod: fechaReal(guia) });
  }
  console.log("guias antes-de-contratar en sitemap:", costes.length);
} catch {
  console.warn("sin costes.json: el sitemap sale sin esas guias");
}

try {
  const guias = JSON.parse(fs.readFileSync(path.join(publicDir, "datos", "blog.json"), "utf-8"));
  for (const guia of guias) {
    if (guia?.slug) paginas.push({ loc: `/blog/${guia.slug}`, lastmod: fechaReal(guia) });
  }
  console.log("guias en sitemap:", guias.length);
} catch {
  console.warn("sin blog.json: el sitemap sale sin guias");
}

const fichasPorCategoria = new Map<string, number>();
for (const n of negocios as any[]) {
  if (!n?.categoria_slug) continue;
  fichasPorCategoria.set(n.categoria_slug, (fichasPorCategoria.get(n.categoria_slug) || 0) + 1);
}
for (const cat of categorias) {
  if ((fichasPorCategoria.get(cat.slug) || 0) === 0) continue;
  paginas.push({ loc: `/${cat.slug}` });
}

fs.mkdirSync(sitemapsDir, { recursive: true });
for (const previo of fs.readdirSync(sitemapsDir)) {
  if (previo.endsWith(".xml")) fs.unlinkSync(path.join(sitemapsDir, previo));
}

hijos.push(escribir("paginas.xml", paginas));

const lugares: Entrada[] = [];
const fichasPorCat = new Map<string, Entrada[]>();

for (const cat of categorias) {
  for (const ciu of ciudades) {
    const cityBarrios = barriosPorCiudad.get(ciu.slug) || [];
    const conFichas = cityBarrios.filter((bar: any) => (porBarrio.get(`${cat.slug}|${ciu.slug}|${bar.slug}`) || []).length > 0);
    if (!conFichas.length) continue;
    const totalCiudad = conFichas.reduce(
      (suma: number, bar: any) => suma + (porBarrio.get(`${cat.slug}|${ciu.slug}|${bar.slug}`) || []).length,
      0,
    );
    const ciudadIndexable = totalCiudad >= MIN_FICHAS_INDEXABLES;
    if (ciudadIndexable) lugares.push({ loc: `/${cat.slug}/${ciu.slug}` });
    const barrioUnico = conFichas.length === 1;
    for (const bar of conFichas) {
      const grupo = porBarrio.get(`${cat.slug}|${ciu.slug}|${bar.slug}`) || [];
      if (ciudadIndexable && !barrioUnico && grupo.length >= MIN_FICHAS_INDEXABLES) {
        lugares.push({ loc: `/${cat.slug}/${ciu.slug}/${bar.slug}` });
      }
      if (!fichasPorCat.has(cat.slug)) fichasPorCat.set(cat.slug, []);
      const lista = fichasPorCat.get(cat.slug)!;
      for (const neg of grupo) {
        if (neg.categoria_rechazada === true) continue;
        const entrada: Entrada = { loc: `/${cat.slug}/${ciu.slug}/${bar.slug}/${neg.slug}` };
        const fecha = fechaReal(neg);
        if (fecha) entrada.lastmod = fecha;
        lista.push(entrada);
      }
    }
  }
}

hijos.push(escribir("ciudades-barrios.xml", lugares));

let fichas = 0;
for (const cat of categorias) {
  const lista = fichasPorCat.get(cat.slug) || [];
  if (!lista.length) continue;
  fichas += lista.length;
  const trozos = Math.ceil(lista.length / LIMITE);
  for (let i = 0; i < trozos; i++) {
    const nombre = trozos === 1 ? `${cat.slug}.xml` : `${cat.slug}-${i + 1}.xml`;
    hijos.push(escribir(nombre, lista.slice(i * LIMITE, (i + 1) * LIMITE)));
  }
}

hijos.push({ loc: `${BASE_URL}/api/guias-sitemap` });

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
console.log(
  `Sitemap index: ${hijos.length} hijos, ${fichas} fichas, ${lugares.length} ciudades/barrios, ${paginas.length} paginas`,
);
