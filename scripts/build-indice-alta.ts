/**
 * Índice ligero para el buscador de /alta.
 * Nombre, slug, categoría, ciudad y barrio. Sin teléfonos ni textos largos.
 * Se regenera en el build a partir de /datos/*.json.
 */
import {incorporarFichasEditoriales} from "../client/src/data/fichasEditoriales.ts";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const datosDir = path.join(__dirname, "..", "client", "public", "datos");
const salida = path.join(datosDir, "indice-alta.json");

// Incorporar las altas editoriales antes de generar el índice y copiar los datos a dist.
const archivoTatuajes=path.join(datosDir,"tatuajes.json");
fs.writeFileSync(archivoTatuajes,JSON.stringify(incorporarFichasEditoriales(JSON.parse(fs.readFileSync(archivoTatuajes,"utf-8")))));

const SALTAR = new Set(["blog.json", "costes.json", "indice-alta.json"]);

interface Fila {
  n: string;
  s: string;
  c: string;
  i: string;
  b: string;
}

const filas: Fila[] = [];
const vistos = new Set<string>();

for (const archivo of fs.readdirSync(datosDir)) {
  if (!archivo.endsWith(".json") || SALTAR.has(archivo)) continue;
  const bruto = JSON.parse(fs.readFileSync(path.join(datosDir, archivo), "utf-8"));
  if (!Array.isArray(bruto)) continue;
  for (const n of bruto) {
    if (!n || typeof n.nombre !== "string" || typeof n.slug !== "string") continue;
    const c = n.categoria_slug || archivo.replace(/\.json$/, "");
    const i = n.ciudad_slug || "";
    const b = n.barrio_slug || "centro";
    const clave = `${n.slug}__${c}`;
    if (vistos.has(clave)) continue;
    vistos.add(clave);
    filas.push({ n: n.nombre, s: n.slug, c, i, b });
  }
}

fs.writeFileSync(salida, JSON.stringify(filas));
console.log(`indice-alta: ${filas.length} fichas, ${fs.statSync(salida).size} bytes`);
