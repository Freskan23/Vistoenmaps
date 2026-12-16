import type {CSSProperties} from "react";
import {ArrowUpRight,MapPin,ImageIcon,Sparkles,Store,Check,ChartNoAxesCombined} from "lucide-react";
import {supabase} from "@/lib/supabase";
import {normalizarCreativo,temas,type Creativo} from "./creative-types";
import "./creatives.css";
type Props={creativo?:Creativo;nombre:string;mensaje:string;etiqueta?:string;href?:string;patrocinado?:boolean;compacto?:boolean;demo?:boolean;precio?:string;imagenes?:[string?,string?]};
export default function CreativeCard({creativo,nombre,mensaje,etiqueta="Publicidad",href,patrocinado=false,compacto=false,demo=false,precio,imagenes}:Props){
 const c=normalizarCreativo(creativo);const tema=temas.find(t=>t.id===c.tema)!;
 const title=c.titular||nombre;const cta=c.cta||(patrocinado?"Visitar negocio":"Ver huecos y precios");
 const getUrl=(path:string)=>path?supabase.storage.from("vem-creativas").getPublicUrl(path).data.publicUrl:"";
 const url1=imagenes?.[0]||getUrl(c.imagen1),url2=imagenes?.[1]||getUrl(c.imagen2);
 const estilo={"--vem-ad-bg":tema.fondo,"--vem-ad-fg":tema.texto,"--vem-ad-accent":tema.acento,"--vem-ad-btn":tema.boton,"--vem-ad-btn-text":tema.botonTexto} as CSSProperties;
 const arte=(n:1|2)=><div className={"vem-ad-art vem-ad-art-"+n}>{(n===1?url1:url2)?<img src={n===1?url1:url2} alt="" loading="lazy" decoding="async" onError={e=>{e.currentTarget.style.display="none"}}/>:<div aria-hidden="true" className="vem-ad-illustration"><div className="vem-ad-orbit"/>{n===1?<MapPin className="vem-ad-illus-pin"/>:<ChartNoAxesCombined className="vem-ad-illus-pin"/>}<div className="vem-ad-illus-chip">{n===1?<Store/>:<Sparkles/>}</div></div>}</div>;
 return <div style={estilo} className={"vem-ad-creative vem-ad-"+c.tipo+(compacto?" vem-ad-compact":"")} data-formato={c.tipo}>
 <div className="vem-ad-label"><span>{demo?"Ejemplo · No es un anuncio real":etiqueta}</span>{patrocinado&&<span className="vem-ad-sponsor"><Check size={12}/> Patrocinio exclusivo</span>}</div>
 <div className="vem-ad-layout">
 {(c.tipo==="grande"||c.tipo==="doble"||c.tipo==="animada"||(c.tipo==="simple"&&url1))&&<div className="vem-ad-media">{arte(1)}{c.tipo==="doble"&&arte(2)}</div>}
 <div className="vem-ad-copy">{patrocinado&&c.titular&&<span className="vem-ad-name">{nombre}</span>}{(c.tipo==="promo"||precio)&&<span className="vem-ad-hook">{c.gancho||precio||"Tu próximo cliente"}</span>}<p className="vem-ad-title">{title}</p>{mensaje&&<p className="vem-ad-description">{mensaje}</p>}
 {href?<a className="vem-ad-cta" href={href} target={patrocinado?"_blank":undefined} rel={patrocinado?"sponsored nofollow noopener noreferrer":undefined}>{cta}<ArrowUpRight size={17} aria-hidden="true"/></a>:<span className="vem-ad-cta vem-ad-demo-cta">{cta}<ArrowUpRight size={17} aria-hidden="true"/></span>}</div>
 {c.tipo==="promo"&&!compacto&&<div className="vem-ad-promo-decoration" aria-hidden="true"><Sparkles/><span>✦</span></div>}
 </div></div>
}
