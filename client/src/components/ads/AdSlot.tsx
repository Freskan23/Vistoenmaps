import {useEffect,useState} from "react";
import {useLocation} from "wouter";
import {activo,leerPatrocinios,ubicacionPublicidad,precio,ahorro,enlacePublicidad,plazasLibres,type Patrocinio} from "@/lib/patrocinios";
import {categorias} from "@/data";
import type {AdFormat} from "@/lib/adConfig";
import CreativeCard from "./CreativeCard";
import PremiumNationalPromo from "./PremiumNationalPromo";
import {formatoHueco,type Creativo} from "./creative-types";
import MedirImpresion from "@/components/MedirImpresion";
import { registrar } from "@/lib/metricas";
export default function AdSlot({slot,format="horizontal",className=""}:{slot:string;format?:AdFormat;className?:string}){
 const [ruta]=useLocation();const [filas,setFilas]=useState<Patrocinio[]>([]);const [cargado,setCargado]=useState(false);
 const ctx=ubicacionPublicidad(ruta);const card=format==="card";
 useEffect(()=>{let mounted=true;leerPatrocinios().then(v=>{if(mounted){setFilas(v);setCargado(true)}}).catch(()=>{});return()=>{mounted=false}},[ruta]);
 const candidatos=filas.filter(p=>activo(p)&&p.modalidad===ctx.modalidad&&(!ctx.sector||p.sector===ctx.sector)&&(ctx.modalidad==="nacional"|| (!!ctx.comunidad&&p.comunidad===ctx.comunidad))).sort((a,b)=>a.plaza-b.plaza);
 const hash=[...ruta+slot].reduce((s,c)=>(s*31+c.charCodeAt(0))>>>0,0);
 const patrocinador=candidatos.length?candidatos[hash%candidatos.length]:undefined;
 const libre=plazasLibres(filas,ctx.modalidad);const agotado=cargado&&libre<=0;
 const label=ctx.modalidad==="regional"?"Comunidad autónoma":"España";
 const tipo=formatoHueco(slot,card);
 const house:Creativo={tipo,tema:tipo==="promo"?"naranja":tipo==="doble"?"verde":tipo==="grande"?"claro":"marino",titular:agotado?"Oferta de lanzamiento agotada":tipo==="animada"?"Haz que te encuentren.":tipo==="doble"?"Tu sector. Tu escaparate.":tipo==="grande"?"Destaca donde te buscan.":"Tu negocio podría aparecer aquí",cta:agotado?"Consultar futuras tarifas":"Ver huecos y precios",gancho:agotado?"":precio(ctx.modalidad)+" €/año"};
 useEffect(()=>{if(window.location.hash==="#publicidad-"+slot){const timer=window.setTimeout(()=>document.getElementById("publicidad-"+slot)?.scrollIntoView({block:"start"}),500);return()=>window.clearTimeout(timer)}},[slot,ruta]);
 const rutaAnuncio=ruta||"/";
 return <aside id={"publicidad-"+slot} aria-label="Publicidad" className={"scroll-mt-40 min-w-0 "+className} onClick={()=>registrar("clic_anuncio",rutaAnuncio,slot)}>
 <MedirImpresion tipo="impresion_anuncio" ruta={rutaAnuncio} slot={slot}/>
 {patrocinador?<CreativeCard creativo={patrocinador.creativo} nombre={patrocinador.anunciante} mensaje={patrocinador.mensaje||"Patrocinador exclusivo de "+(categorias.find(c=>c.slug===patrocinador.sector)?.nombre||patrocinador.sector)} etiqueta={"Publicidad · "+label} href={patrocinador.url} patrocinado compacto={card}/>:slot==="home-principal"&&ctx.modalidad==="nacional"&&!card?<PremiumNationalPromo href={enlacePublicidad(ruta)} libre={cargado?Math.max(0,libre):null} agotado={agotado}/>:<CreativeCard creativo={house} nombre="Visto en Maps" mensaje={agotado?"Próximamente, contratación por días, semanas o meses.":"Un año de exclusividad. Ahorra un "+ahorro(ctx.modalidad)+" % frente a 12 meses a la futura tarifa mensual. "+(cargado?libre+" de 10 plazas de lanzamiento disponibles.":"Primeras 10 plazas de lanzamiento.")} etiqueta={"Publicidad · "+label} href={enlacePublicidad(ruta)} compacto={card} precio={agotado?undefined:precio(ctx.modalidad)+" €/año"}/>}
 </aside>
}
