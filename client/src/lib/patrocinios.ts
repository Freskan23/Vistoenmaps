import { categorias,ciudades } from "@/data";
import { supabase } from "@/lib/supabase";
import type { Creativo } from "@/components/ads/creative-types";
export type Modalidad="regional"|"nacional";
export type Patrocinio={id:string;modalidad:Modalidad;sector:string;comunidad:string;plaza:number;estado:"reservado"|"activo"|"finalizado"|"cancelado";anunciante:string;mensaje:string;url:string;inicio:string|null;fin:string|null;creativo?:Creativo};
export const columnas="id,modalidad,sector,comunidad,plaza,estado,anunciante,mensaje,url,inicio,fin,creativo";
export const tarifas={regional:{lanzamiento:100,dia:9,semana:39,mes:99},nacional:{lanzamiento:1100,dia:49,semana:249,mes:699}} as const;
export const euros=(n:number)=>n.toLocaleString("es-ES",{useGrouping:"always"} as Intl.NumberFormatOptions);
export const precio=(m:Modalidad)=>euros(tarifas[m].lanzamiento);
export const equivalente=(m:Modalidad)=>tarifas[m].mes*12;
export const ahorro=(m:Modalidad)=>(100*(1-tarifas[m].lanzamiento/equivalente(m))).toLocaleString("es-ES",{minimumFractionDigits:1,maximumFractionDigits:1});
export const slugTerritorio=(s:string)=>s.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
export const comunidades=[...new Set(ciudades.map(c=>c.comunidad_autonoma).filter(Boolean))].sort((a,b)=>a.localeCompare(b,"es"));
export const provincias=[...new Set(ciudades.map(c=>c.provincia).filter(Boolean))].sort((a,b)=>a.localeCompare(b,"es"));
export function ubicacionPublicidad(path:string){
 const p=path.split("?")[0].split("/").filter(Boolean);
 const sector=categorias.some(c=>c.slug===p[0])?p[0]:"";
 if(p[0]==="comunidades"||p[0]==="provincias"){
  const territorio=p[0]==="comunidades"?comunidades.find(c=>slugTerritorio(c)===p[1]):provincias.find(c=>slugTerritorio(c)===p[1]);
  const comunidad=p[0]==="comunidades"?territorio:ciudades.find(c=>c.provincia===territorio)?.comunidad_autonoma;
  return {modalidad:"regional" as const,sector:categorias.some(c=>c.slug===p[2])?p[2]:"",comunidad:comunidad||""};
 }
 const ciudad=sector&&p.length>=2?ciudades.find(c=>c.slug===p[1]):undefined;
 if(ciudad&&p.length<=3)return {modalidad:"regional" as const,sector,comunidad:ciudad.comunidad_autonoma||""};
 return {modalidad:"nacional" as const,sector,comunidad:""};
}
export const activo=(p:Patrocinio)=>p.estado==="activo"&&!!p.inicio&&!!p.fin&&Date.parse(p.inicio)<=Date.now()&&Date.parse(p.fin)>Date.now();
let cache:{data:Patrocinio[];time:number}|null=null;let pending:Promise<Patrocinio[]>|null=null;
export async function leerPatrocinios(force=false):Promise<Patrocinio[]>{
 if(!force&&cache&&Date.now()-cache.time<60000)return cache.data;
 if(!force&&pending)return pending;
 const req=async()=>{const {data,error}=await supabase.from("patrocinios_vem").select(columnas).neq("estado","cancelado");if(error)throw error;const filas=(data||[]) as Patrocinio[];cache={data:filas,time:Date.now()};return filas;};
 pending=req();try{return await pending;}finally{pending=null;}
}
export function plazasLibres(filas:Patrocinio[],m:Modalidad){return 10-new Set(filas.filter(p=>p.modalidad===m&&p.estado!=="cancelado").map(p=>p.plaza)).size}
export function ocupado(filas:Patrocinio[],m:Modalidad,sector:string,comunidad:string){return filas.some(p=>p.modalidad===m&&p.sector===sector&&p.comunidad===(m==="regional"?comunidad:"")&&(p.estado==="activo"||p.estado==="reservado"))}
export function enlacePublicidad(path:string){const c=ubicacionPublicidad(path);return "/publicidad?"+new URLSearchParams({plan:c.modalidad,sector:c.sector,comunidad:c.comunidad,origen:path}).toString()}
