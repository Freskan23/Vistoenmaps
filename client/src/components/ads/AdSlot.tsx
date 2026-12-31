import {useEffect,useState} from "react";
import {useLocation} from "wouter";
import {activo,leerPatrocinios,ubicacionPublicidad,type Patrocinio} from "@/lib/patrocinios";
import {categorias} from "@/data";
import type {AdFormat} from "@/lib/adConfig";
import CreativeCard from "./CreativeCard";
import MedirImpresion from "@/components/MedirImpresion";
import { registrar } from "@/lib/metricas";

// Solo muestra patrocinadores activos. Ya no se anuncian las antiguas tarifas de publicidad.
export default function AdSlot({slot,format="horizontal",className="",wrapperClassName}:{slot:string;format?:AdFormat;className?:string;wrapperClassName?:string}){
 const [ruta]=useLocation();const [filas,setFilas]=useState<Patrocinio[]>([]);
 const ctx=ubicacionPublicidad(ruta);const card=format==="card";
 useEffect(()=>{let mounted=true;leerPatrocinios().then(v=>{if(mounted){setFilas(v)}}).catch(()=>{});return()=>{mounted=false}},[ruta]);
 const candidatos=filas.filter(p=>activo(p)&&p.modalidad===ctx.modalidad&&(!ctx.sector||p.sector===ctx.sector)&&(ctx.modalidad==="nacional"|| (!!ctx.comunidad&&p.comunidad===ctx.comunidad))).sort((a,b)=>a.plaza-b.plaza);
 const hash=[...ruta+slot].reduce((s,c)=>(s*31+c.charCodeAt(0))>>>0,0);
 const patrocinador=candidatos.length?candidatos[hash%candidatos.length]:undefined;
 const label=ctx.modalidad==="regional"?"Comunidad autónoma":"España";
 useEffect(()=>{if(patrocinador&&window.location.hash==="#publicidad-"+slot){const timer=window.setTimeout(()=>document.getElementById("publicidad-"+slot)?.scrollIntoView({block:"start"}),500);return()=>window.clearTimeout(timer)}},[slot,ruta,patrocinador]);
 if(!patrocinador)return null;
 const rutaAnuncio=ruta||"/";
 const anuncio=<aside id={"publicidad-"+slot} aria-label="Publicidad" className={"scroll-mt-40 min-w-0 "+className} onClick={()=>registrar("clic_anuncio",rutaAnuncio,slot)}>
 <MedirImpresion tipo="impresion_anuncio" ruta={rutaAnuncio} slot={slot}/>
 <CreativeCard creativo={patrocinador.creativo} nombre={patrocinador.anunciante} mensaje={patrocinador.mensaje||"Patrocinador exclusivo de "+(categorias.find(c=>c.slug===patrocinador.sector)?.nombre||patrocinador.sector)} etiqueta={"Publicidad · "+label} href={patrocinador.url} patrocinado compacto={card}/>
 </aside>;
 return wrapperClassName?<div className={wrapperClassName}>{anuncio}</div>:anuncio;
}
