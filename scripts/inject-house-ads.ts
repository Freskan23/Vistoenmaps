// Publicidad de lanzamiento en HTML estático. La aplicación consulta el inventario real.
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import categorias from "../client/src/data/categorias.json";
import ciudades from "../client/src/data/ciudades.json";
const dir=path.join(path.dirname(fileURLToPath(import.meta.url)),"..","dist","public");
const sectores=new Set(categorias.map(c=>c.slug));
function walk(d:string){for(const e of fs.readdirSync(d,{withFileTypes:true})){const f=path.join(d,e.name);if(e.isDirectory())walk(f);else if(e.name==="index.html"){const parts=path.relative(dir,f).split(path.sep).slice(0,-1);const cat=sectores.has(parts[0])?parts[0]:"";const ciudad=cat&&parts.length>=2?ciudades.find(c=>c.slug===parts[1]):undefined;const regional=!!ciudad&&parts.length<=3;const query=new URLSearchParams({plan:regional?"regional":"nacional",sector:cat,comunidad:regional?ciudad?.comunidad_autonoma||"":"",origen:"/"+parts.join("/")});let h=fs.readFileSync(f,"utf8");if(!h.includes("ssr-content")||!/<\/h1>/i.test(h)||/^(404|privacidad|cookies|aviso-legal|publicidad|admin|dashboard|login|register)$/.test(parts[0]||""))continue;const html='<aside data-vem-ad="patrocinio" style="border:1px dashed #e6a14a;border-radius:12px;padding:14px;margin:18px 0"><small>Publicidad · Oferta de lanzamiento</small><p><strong>Tu negocio aquí desde '+(regional?'100':'1.100')+' €/año</strong></p><a href="/publicidad?'+query.toString().replace(/&/g,"&amp;")+'">Consultar plazas exclusivas y espacios →</a></aside>';fs.writeFileSync(f,h.replace(/<\/h1>/i,m=>m+html));}}}
if(fs.existsSync(dir))walk(dir);
