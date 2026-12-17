/**
 * Recorre el HTML prerenderizado.
 * Falla si hay aggregateRating, más de un BreadcrumbList, o un ItemList sin url.
 */
import fs from "fs";
import path from "path";

const root = path.resolve("dist/public");
let pages = 0;
let aggregate = 0;
let reviews = 0;
let sinMigas = 0;
let migasDeMas = 0;
let itemSinUrl = 0;
let titulosLargos = 0;
const problemas = [];

function walk(dir) {
  for (const name of fs.readdirSync(dir)) {
    const full = path.join(dir, name);
    const stat = fs.statSync(full);
    if (stat.isDirectory()) walk(full);
    else if (name.endsWith(".html")) pages++, revisar(full);
  }
}

function revisar(file) {
  const html = fs.readFileSync(file, "utf8");
  if (html.includes('http-equiv="refresh"')) return;
  aggregate += (html.match(/aggregateRating/g) || []).length;
  const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => {
    try { return JSON.parse(m[1]); } catch { return null; }
  }).filter(Boolean);
  const tipos = blocks.map((b) => b["@type"]);
  const migas = tipos.filter((t) => t === "BreadcrumbList").length;
  if (migas === 0) sinMigas++;
  if (migas > 1) migasDeMas++;
  for (const b of blocks) {
    if (b["@type"] === "Review" || (Array.isArray(b.review))) reviews++;
    const items = b.itemListElement || [];
    if (b["@type"] === "ItemList") {
      for (const it of items) {
        if (!it.url && !it.item) itemSinUrl++;
        else if (it["@type"] === "ListItem" && !it.url) itemSinUrl++;
      }
    }
    const crumbs = b["@type"] === "BreadcrumbList" ? items : [];
    for (const c of crumbs) {
      if (!c.name || !c.item) problemas.push(`miga incompleta ${file}`);
    }
  }
  const title = (html.match(/<title>([^<]*)<\/title>/) || [])[1] || "";
  const visible = title.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"');
  if (visible.length > 65) titulosLargos++;
}

if (!fs.existsSync(root)) {
  console.error("no hay dist/public");
  process.exit(1);
}
walk(root);
const resumen = { pages, aggregate, reviews, sinMigas, migasDeMas, itemSinUrl, titulosLargos, problemas: problemas.slice(0, 8) };
console.log(JSON.stringify(resumen, null, 2));
if (aggregate || reviews || sinMigas || migasDeMas || itemSinUrl || titulosLargos) process.exit(1);
