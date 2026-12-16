import {useEffect,useState} from "react";
import {Link,useLocation} from "wouter";
import {Megaphone,ArrowRight,ShieldCheck} from "lucide-react";
import {activo,leerPatrocinios,ubicacionPublicidad,precio,ahorro,enlacePublicidad,plazasLibres,type Patrocinio} from "@/lib/patrocinios";
import {categorias} from "@/data";
import type {AdFormat} from "@/lib/adConfig";
export default function AdSlot({slot,format="horizontal",className=""}:{slot:string;format?:AdFormat;className?:string}){
 const [ruta]=useLocation();const [filas,setFilas]=useState<Patrocinio[]>([]);const [cargado,setCargado]=useState(false);
 const ctx=ubicacionPublicidad(ruta);
 useEffect(()=>{let mounted=true;leerPatrocinios().then(v=>{if(mounted){setFilas(v);setCargado(true)}}).catch(()=>{});return()=>{mounted=false}},[ruta]);
 const candidatos=filas.filter(p=>activo(p)&&p.modalidad===ctx.modalidad&&(!ctx.sector||p.sector===ctx.sector)&&(ctx.modalidad==="nacional"|| (!!ctx.comunidad&&p.comunidad===ctx.comunidad))).sort((a,b)=>a.plaza-b.plaza);
 const hash=[...ruta+slot].reduce((s,c)=>(s*31+c.charCodeAt(0))>>>0,0);
 const patrocinador=candidatos.length?candidatos[hash%candidatos.length]:undefined;
 const libre=plazasLibres(filas,ctx.modalidad);
 const label=ctx.modalidad==="regional"?"Comunidad autónoma":"España";
 const card=format==="card";
 useEffect(()=>{if(window.location.hash==="#publicidad-"+slot){const timer=window.setTimeout(()=>document.getElementById("publicidad-"+slot)?.scrollIntoView({block:"start"}),500);return()=>window.clearTimeout(timer)}},[slot,ruta]);
 return <aside id={"publicidad-"+slot} aria-label="Publicidad" className={"scroll-mt-40 rounded-2xl overflow-hidden border "+(patrocinador?"border-slate-200 bg-white":"border-dashed border-orange-300 bg-gradient-to-br from-orange-50 to-white")+" "+className}>
 <div className={"p-4 sm:p-5 flex gap-3 "+(card?"flex-col":"flex-col sm:flex-row sm:items-center")}>
 <span className="shrink-0 rounded-xl bg-[#123b55] p-3 text-orange-300 self-start"><Megaphone className="w-5 h-5"/></span>
 <div className="flex-1 min-w-0"><p className="text-[10px] uppercase tracking-widest font-bold text-slate-500">Publicidad · {label}</p>
 {patrocinador?<><p className="font-extrabold text-lg text-slate-950 break-words">{patrocinador.anunciante}</p><p className="text-sm text-slate-700">{patrocinador.mensaje||"Patrocinador exclusivo de "+(categorias.find(c=>c.slug===patrocinador.sector)?.nombre||patrocinador.sector)}</p></>:<><p className="font-extrabold text-lg text-[#102d43]">{cargado&&libre<=0?"Oferta de lanzamiento agotada":"Tu negocio podría aparecer aquí"}</p><p className="text-sm text-slate-700">{cargado&&libre<=0?"Próximamente, contratación por días, semanas o meses.":<>Obtén este espacio por solo <strong className="text-orange-700">{precio(ctx.modalidad)} €/año</strong>. Exclusivo para tu sector. <strong className="text-emerald-800">Ahorras un {ahorro(ctx.modalidad)} %</strong> frente a 12 meses a la futura tarifa mensual.</>}</p><p className="mt-1 flex items-center gap-1 text-xs text-slate-600"><ShieldCheck className="w-4 h-4"/>{cargado?libre+" de 10 plazas de lanzamiento disponibles":"Primeras 10 plazas de lanzamiento"}</p></>}
 </div>
 {patrocinador?<a href={patrocinador.url} rel="sponsored nofollow noopener noreferrer" target="_blank" className="inline-flex justify-center items-center gap-2 rounded-xl bg-[#1B4965] px-4 py-3 text-white font-bold text-sm">Visitar negocio <ArrowRight className="w-4 h-4"/></a>:<Link href={enlacePublicidad(ruta)} className="inline-flex justify-center items-center gap-2 rounded-xl bg-orange-600 px-4 py-3 text-white font-bold text-sm hover:bg-orange-700">Ver huecos y precios <ArrowRight className="w-4 h-4"/></Link>}
 </div></aside>
}
