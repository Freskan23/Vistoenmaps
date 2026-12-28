/**
 * Mapa de redirecciones para el middleware.
 *
 * - Fichas: un txt por las dos primeras letras del slug (`/datos/redir/s/ab.txt`).
 *   El middleware solo lo pide cuando la URL estática da 404 o es una plana
 *   `/{slug}`. No se meten miles de reglas en vercel.json.
 * - Barrios antiguos: un txt por categoría (`/datos/redir/b/{categoria}.txt`),
 *   a partir de `data/barrios-historicos.txt` (rutas sacadas de los sitemaps
 *   que hubo en git). Si esa ruta ya es un barrio de verdad, no se redirige.
 * - `shared/rutas-publicas.mjs`: páginas de un segmento y los negocios de
 *   fuera de España, para que el middleware no haga un fetch en /cerrajeros
 *   y redirija esas fichas aunque el HTML exista.
 */
import { incorporarFichasEditoriales } from "../client/src/data/fichasEditoriales.ts";
import { negocioFueraDeEspana } from "../shared/fuera-espana.mjs";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, "..");
const dataDir = path.join(root, "client", "src", "data");
const redirDir = path.join(root, "client", "public", "datos", "redir");
const slugDir = path.join(redirDir, "s");
const barrioDir = path.join(redirDir, "b");

const categorias = JSON.parse(fs.readFileSync(path.join(dataDir, "categorias.json"), "utf-8"));
const negocios = incorporarFichasEditoriales(
  JSON.parse(fs.readFileSync(path.join(dataDir, "negocios.json"), "utf-8")),
) as any[];

const PAGINAS_FIJAS = [
  "blog",
  "herramientas",
  "criterios",
  "contacto",
  "alta",
  "opinar",
  "publicidad",
  "destacados",
  "oferta-fundador",
  "condiciones-contratacion",
  "cancelaciones",
  "directorios",
  "eventos",
  "precios",
  "aviso-legal",
  "privacidad",
  "cookies",
  "login",
  "register",
  "dashboard",
  "admin",
  "comunidades",
  "provincias",
  "404",
  "comparar",
  "guias",
  "para-negocios",
  "agencias-seo",
  "agencias",
  "panel",
];

const categoriasSlugs = categorias.map((c: { slug: string }) => c.slug);
const estaticas = new Set([...PAGINAS_FIJAS, ...categoriasSlugs]);

fs.rmSync(slugDir, { recursive: true, force: true });
fs.mkdirSync(slugDir, { recursive: true });
fs.mkdirSync(barrioDir, { recursive: true });

const porPrefijo = new Map<string, string[]>();
const fuera: { slug: string; nombre: string; categoria: string; ciudad: string; destino: string; motivos: string[]; direccion: string; telefono: string }[] = [];
const slugs = new Map<string, string>();
let colisiones = 0;

for (const n of negocios) {
  if (!n?.slug || !n.categoria_slug || !n.ciudad_slug || !n.barrio_slug) continue;
  const juicio = negocioFueraDeEspana(n);
  const destino = juicio.fuera
    ? `!/${n.categoria_slug}/${n.ciudad_slug}`
    : `/${n.categoria_slug}/${n.ciudad_slug}/${n.barrio_slug}/${n.slug}`;
  if (slugs.has(n.slug)) {
    colisiones++;
    continue;
  }
  slugs.set(n.slug, destino);
  if (juicio.fuera) {
    fuera.push({
      slug: n.slug,
      nombre: n.nombre,
      categoria: n.categoria_slug,
      ciudad: n.ciudad_slug,
      destino: destino.slice(1),
      motivos: juicio.motivos,
      direccion: n.direccion || "",
      telefono: n.telefono || "",
    });
  }
  if (estaticas.has(n.slug)) continue;
  const pref = String(n.slug).slice(0, 2).toLowerCase();
  if (!porPrefijo.has(pref)) porPrefijo.set(pref, []);
  porPrefijo.get(pref)!.push(`${n.slug}\t${destino}`);
}

for (const [pref, lineas] of porPrefijo) {
  fs.writeFileSync(path.join(slugDir, `${pref}.txt`), lineas.sort().join("\n") + "\n", "utf-8");
}

const historicoPath = path.join(root, "data", "barrios-historicos.txt");
const actuales3 = new Set<string>();
for (const n of negocios) {
  if (negocioFueraDeEspana(n).fuera) continue;
  actuales3.add(`${n.categoria_slug}/${n.ciudad_slug}/${n.barrio_slug}`);
}
const porCat = new Map<string, string[]>();
let barriosRedir = 0;
if (fs.existsSync(historicoPath)) {
  for (const linea of fs.readFileSync(historicoPath, "utf-8").split("\n")) {
    const ruta = linea.trim();
    if (!ruta || ruta.startsWith("#")) continue;
    const partes = ruta.split("/").filter(Boolean);
    if (partes.length !== 3) continue;
    const clave = partes.join("/");
    if (actuales3.has(clave)) continue;
    if (!porCat.has(partes[0])) porCat.set(partes[0], []);
    porCat.get(partes[0])!.push(`${partes[1]}/${partes[2]}`);
    barriosRedir++;
  }
}
for (const previo of fs.readdirSync(barrioDir)) {
  if (previo.endsWith(".txt")) fs.unlinkSync(path.join(barrioDir, previo));
}
for (const [cat, lineas] of porCat) {
  const unicas = [...new Set(lineas)].sort();
  fs.writeFileSync(path.join(barrioDir, `${cat}.txt`), unicas.join("\n") + "\n", "utf-8");
}

const fueraMapa = Object.fromEntries(fuera.map((f) => [f.slug, f.destino]));
const modulo = `// Generado por scripts/build-redirects.ts. No editar a mano.
export const CATEGORIAS = ${JSON.stringify(categoriasSlugs)};
export const PAGINAS_UN_SEGMENTO = ${JSON.stringify([...estaticas].sort())};
export const FUERA = ${JSON.stringify(fueraMapa, null, 2)};
`;
fs.writeFileSync(path.join(root, "shared", "rutas-publicas.mjs"), modulo, "utf-8");

fuera.sort((a, b) => a.categoria.localeCompare(b.categoria) || a.slug.localeCompare(b.slug));
fs.writeFileSync(
  path.join(root, "client", "public", "datos", "fuera-de-espana.json"),
  JSON.stringify({ total: fuera.length, negocios: fuera }, null, 2) + "\n",
  "utf-8",
);

const resumen = {
  fichas: slugs.size,
  prefijos: porPrefijo.size,
  fuera: fuera.length,
  barriosAntiguos: barriosRedir,
  colisionesSlug: colisiones,
};
fs.writeFileSync(path.join(redirDir, "resumen.json"), JSON.stringify(resumen, null, 2) + "\n", "utf-8");
console.log("Redirecciones:", JSON.stringify(resumen));
