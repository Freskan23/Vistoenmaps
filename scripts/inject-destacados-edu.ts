// Destacados propios de Edu en el HTML estático (prerender):
// - bloque nacional "Destacado · Toda España" justo después del </h1>
// - bloque pequeño provincial antes del cierre de #ssr-content
// Usa la misma selección determinista que React (client/src/data/destacadosEdu.ts).
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import categorias from "../client/src/data/categorias.json";
import ciudades from "../client/src/data/ciudades.json";
import {
  seleccionarDestacados,
  esZonaBarcelonaTexto,
  fichaDe,
  type NegocioEdu,
} from "../client/src/data/destacadosEdu.ts";

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "dist", "public");
const sectores = new Set((categorias as any[]).map((c) => c.slug));
const slug = (s: string) =>
  s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const EXCLUIR = /^(404|privacidad|cookies|aviso-legal|publicidad|destacados|admin|dashboard|login|register|panel|condiciones-contratacion|cancelaciones)$/;

function esc(t: string) {
  return t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function zona(p: string[]): { barcelona: boolean; provincia?: string } {
  if (p[0] === "provincias" || p[0] === "comunidades") {
    const t = (ciudades as any[]).find((c) =>
      slug((p[0] === "comunidades" ? c.comunidad_autonoma : c.provincia) || "") === p[1],
    );
    const nombre = t ? (p[0] === "comunidades" ? t.comunidad_autonoma : t.provincia) : p[1];
    return { barcelona: esZonaBarcelonaTexto(nombre), provincia: p[0] === "provincias" ? t?.provincia : t?.comunidad_autonoma };
  }
  if (p.length >= 2 && sectores.has(p[0])) {
    const c = (ciudades as any[]).find((c) => c.slug === p[1]);
    if (c) return { barcelona: esZonaBarcelonaTexto(c.provincia) || esZonaBarcelonaTexto(c.comunidad_autonoma), provincia: c.provincia };
  }
  return { barcelona: false };
}

function botones(n: NegocioEdu) {
  const tel = n.telefono ? `<a href="tel:${esc(n.telefono.replace(/\s/g, ""))}">Llamar ${esc(n.telefono)}</a> · ` : "";
  const web = n.web ? `<a href="${esc(n.web)}" rel="noopener">Web</a> · ` : "";
  return `<p>${tel}${web}<a href="${esc(fichaDe(n))}">Ver ficha</a></p>`;
}

function nacionalHtml(n: NegocioEdu) {
  const foto = n.foto ? `<img src="${esc(n.foto)}" alt="${esc(n.nombre)}" width="960" height="540" loading="lazy" decoding="async" style="max-height:160px;width:100%;object-fit:cover;border-radius:10px">` : "";
  return `<aside data-destacado-edu="nacional" style="border:2px solid #1B4965;border-radius:14px;padding:14px;margin:16px 0"><p><strong>Destacado · Toda España</strong></p><p><a href="${esc(fichaDe(n))}"><strong>${esc(n.nombre)}</strong></a> — Cerrajeros en ${esc(n.ciudadNombre)}${n.direccion ? " · " + esc(n.direccion) : ""}</p>${botones(n)}${foto}</aside>`;
}

function provincialHtml(n: NegocioEdu, provincia?: string) {
  const prov = (provincia || "").replace(/^Prov[ií]ncia de /i, "").replace(/^Provincia d[ae] /i, "");
  return `<aside data-destacado-edu="provincial" style="border:1px solid #f0c36b;border-radius:12px;padding:12px;margin:16px 0"><small><strong>Destacado${prov ? " · " + esc(prov) : " · Provincias"}</strong></small><p><a href="${esc(fichaDe(n))}"><strong>${esc(n.nombre)}</strong></a> — Cerrajeros en ${esc(n.ciudadNombre)}</p>${botones(n)}</aside>`;
}

let paginas = 0;
function walk(d: string) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const f = path.join(d, e.name);
    if (e.isDirectory()) walk(f);
    else if (e.name === "index.html") {
      const p = path.relative(dir, f).split(path.sep).slice(0, -1);
      if (EXCLUIR.test(p[0] || "")) continue;
      let h = fs.readFileSync(f, "utf8");
      if (!h.includes('id="ssr-content"') || h.includes("data-destacado-edu")) continue;
      const ruta = "/" + p.join("/");
      const z = zona(p);
      const sel = seleccionarDestacados(ruta, z.barcelona);
      const nac = nacionalHtml(sel.nacional);
      // Siempre DESPUÉS de la cabecera de la página (migas + h1 + hero), nunca encima.
      const inicioSsr = h.indexOf('id="ssr-content"');
      const cabeceraRel = /<\/header>/i.exec(h.slice(inicioSsr));
      const cabecera = cabeceraRel ? { index: inicioSsr + cabeceraRel.index, 0: cabeceraRel[0] } : null;
      const h1 = /<\/h1>/i.exec(h.slice(inicioSsr));
      if (h1) h1.index += inicioSsr;
      if (cabecera && (!h1 || cabecera.index > h1.index)) {
        const pos = cabecera.index + cabecera[0].length;
        h = h.slice(0, pos) + nac + h.slice(pos);
      } else if (h1) {
        const pos = h1.index + h1[0].length;
        h = h.slice(0, pos) + nac + h.slice(pos);
      } else h = h.replace(/(<div id="ssr-content"[^>]*>)/, (m) => m + nac);
      const prov = provincialHtml(sel.provincial, z.provincia);
      const cierre = h.lastIndexOf("</div>");
      // insertar antes del cierre de ssr-content: buscamos el último </div> previo a </body> dentro de root
      const body = h.indexOf("</body>");
      const pos = h.lastIndexOf("</div>", body > 0 ? body : h.length);
      h = pos > 0 ? h.slice(0, pos) + prov + h.slice(pos) : h + prov;
      fs.writeFileSync(f, h);
      paginas++;
    }
  }
}
if (fs.existsSync(dir)) walk(dir);
console.log(`destacados-edu: ${paginas} páginas con destacados propios`);
