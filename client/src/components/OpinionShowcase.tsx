import { useState } from "react";
import { Link } from "wouter";
import { ArrowRight, MapPin, Star, UtensilsCrossed, Coffee, Sandwich, Sparkles, Store } from "lucide-react";
import portada from "@/data/portada.json";
import { valoracionVisible } from "@/lib/seo";
import "./opinion-showcase.css";

const photos:Record<string,{id:string;author:string;source:string}> = {
  restaurantes:{id:"1783687265912-2e9fdfd2cac6",author:"Paréj Richárd",source:"https://unsplash.com/photos/yDzIhF8dpGs"},
  cafeterias:{id:"1517640033243-dc06bb716df5",author:"Nathan Dumlao",source:"https://unsplash.com/photos/Ic8RmXGyfNc"},
  "comida-rapida":{id:"1639020715363-c785c1760878",author:"Manu Ros",source:"https://unsplash.com/photos/cMHYgDXDzW4"},
  "peluquerias-estetica":{id:"1675149476008-83dbfa2ee917",author:"Jennie Razumnaya",source:"https://unsplash.com/photos/Q8Acb0NuaW8"},
};
const icons:Record<string,typeof Store>={restaurantes:UtensilsCrossed,cafeterias:Coffee,"comida-rapida":Sandwich,"peluquerias-estetica":Sparkles};
// Exclude known misclassified monuments from this editorial showcase.
const exclude=new Set(["puerta-de-almodovar-cordoba","ciudad-de-las-artes-y-las-ciencias-valencia"]);
const businesses=portada.destacados.filter(n=>!exclude.has(n.slug)&&valoracionVisible(n.valoracion_media,n.num_resenas));
const categories=Array.from(new Map(businesses.map(n=>[n.categoria_slug,n.categoria_nombre])));
const fmt=new Intl.NumberFormat("es-ES",{useGrouping:"always"} as Intl.NumberFormatOptions);

export default function OpinionShowcase(){
  const [sector,setSector]=useState("");
  const shown=businesses.filter(n=>!sector||n.categoria_slug===sector);
  return <section className="vem-opinions container" aria-labelledby="vem-opinions-title">
    <div className="vem-opinions-hero">
      <svg className="vem-opinions-map" viewBox="0 0 300 150" fill="none" aria-hidden="true"><g stroke="#39739a" strokeWidth="2"><path d="M-20 20L65 45 148 15 240 60 320 30M-10 100L80 85 155 115 220 85 310 130M25-10L65 45 80 85 60 160M170-5L148 15 155 115 180 160M245-5L240 60 220 85 260 160M-5 60L80 85 148 15 220 85 315 70"/></g></svg>
      <div className="vem-opinions-copy"><h2 id="vem-opinions-title">Negocios que destacan <span>por sus opiniones</span></h2><p>Valoraciones y opiniones de Google Maps. <Link href="/criterios">Cómo lo hacemos</Link></p></div>
      <div className="vem-opinions-pin" aria-hidden="true"><MapPin/><Star/></div>
    </div>
    <div className="vem-opinions-filters" role="group" aria-label="Filtrar negocios por sector">
      <button type="button" onClick={()=>setSector("")} aria-pressed={!sector}><Star/>Todos</button>
      {categories.map(([slug,label])=>{const Icon=icons[slug]||Store;return <button key={slug} type="button" aria-pressed={sector===slug} onClick={()=>setSector(slug)}><Icon/>{label}</button>})}
    </div>
    <div className="vem-opinions-grid" aria-live="polite">
      {shown.map(n=>{const Icon=icons[n.categoria_slug]||Store;const photo=photos[n.categoria_slug];return <Link key={n.slug} href={"/"+n.categoria_slug+"/"+n.ciudad_slug+"/"+n.barrio_slug+"/"+n.slug} className="vem-opinion-card">
        <div className="vem-opinion-cover">
          <Icon className="vem-opinion-placeholder" aria-hidden="true"/>
          {photo&&<img src={"https://images.unsplash.com/photo-"+photo.id+"?auto=format&fit=crop&w=640&q=75"} width={640} height={360} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={e=>{e.currentTarget.style.display="none"}}/>}
          <span className="vem-opinion-city"><MapPin/>{n.ciudad_nombre}</span>
          {photo&&<span className="vem-opinion-illustration">Imagen ilustrativa</span>}
        </div>
        <div className="vem-opinion-body">
          <h3>{n.nombre}</h3>
          <div className="vem-opinion-rating"><strong><Star/>{n.valoracion_media.toLocaleString("es-ES",{minimumFractionDigits:1,maximumFractionDigits:1})}</strong><span>{fmt.format(n.num_resenas)} opiniones</span></div>
          <div className="vem-opinion-actions"><span className="vem-opinion-category"><Icon/>{n.categoria_nombre}</span><span className="vem-opinion-view">Ver negocio <ArrowRight/></span></div>
        </div>
      </Link>})}
    </div>
    <details className="vem-opinion-credits"><summary>Créditos de las imágenes ilustrativas</summary><p>Imágenes de ambientación, no fotografías de los establecimientos.</p><div>{Object.values(photos).map(p=><a key={p.id} href={p.source} target="_blank" rel="noopener noreferrer">{p.author} · Unsplash</a>)}</div></details>
  </section>;
}
