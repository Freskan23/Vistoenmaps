import { ArrowRight, CalendarDays, Crown, Globe2, MapPin, Newspaper, Rocket, Sparkles, Store } from "lucide-react";
import { tarifas, precio } from "@/lib/patrocinios";
import "./premium-national-promo.css";
export default function PremiumNationalPromo({href,libre,agotado}:{href:string;libre:number|null;agotado:boolean}){
 const daily=(tarifas.nacional.lanzamiento/365).toLocaleString("es-ES",{minimumFractionDigits:2,maximumFractionDigits:2});
 return <div className="vem-premium-promo">
   <div className="vem-premium-main">
     <div className="vem-premium-copy">
       <div className="vem-premium-label"><Crown aria-hidden="true"/><span>Exclusividad nacional · {agotado?"Lanzamiento agotado":"10 plazas"}</span></div>
       <h2>Haz que tu negocio destaque en <span>Visto en Maps</span></h2>
       <p>Un año de visibilidad nacional y exclusividad en tu sector.</p>
       <div className="vem-premium-benefits">
        {[{Icon:Globe2,text:"Presencia nacional"},{Icon:Crown,text:"Exclusividad sectorial"},{Icon:CalendarDays,text:"365 días de publicidad"},{Icon:Newspaper,text:"Portada, fichas y blog"}].map(({Icon,text})=><div key={text}><Icon aria-hidden="true"/><span>{text}</span></div>)}
       </div>
     </div>
     <div className="vem-premium-art" aria-hidden="true">
       <svg viewBox="0 0 300 180" className="vem-premium-map"><path d="M25 35L65 18 105 27 134 16 181 34 219 27 279 48 261 78 235 98 206 130 170 150 113 141 88 159 56 140 42 110 20 78Z" fill="#5184a33a" stroke="#7199b1" strokeWidth="1.5"/><g stroke="#ffb041" fill="none" strokeOpacity=".75"><path d="M55 54Q130 16 222 62M55 54Q110 58 147 91M147 91Q189 43 222 62M147 91Q103 107 83 126M147 91Q224 86 244 112M83 126Q160 164 244 112"/></g>{[[55,54],[147,91],[222,62],[83,126],[244,112]].map(([x,y])=><g key={x}><circle cx={x} cy={y} r="9" fill="#ffb041" opacity=".18"/><circle cx={x} cy={y} r="3" fill="#ffe5a6"/></g>)}</svg>
       <div className="vem-premium-phone">
        <div className="vem-premium-phone-header"><img src="/logo-pin.png" width={18} height={22} alt=""/><b>Visto en <i>Maps</i></b><span>•••</span></div>
        <div className="vem-premium-example">
          <div className="vem-premium-example-photo"><Store/><span>Publicidad destacada</span><img src="https://images.unsplash.com/photo-1783687265912-2e9fdfd2cac6?auto=format&fit=crop&w=480&q=75" alt="" width={480} height={270} loading="lazy" decoding="async" onError={e=>{e.currentTarget.style.display="none"}}/></div>
          <div className="vem-premium-example-info"><strong>Tu negocio aquí</strong><small>Tu sector · España</small><span><MapPin size={11}/> Ver negocio <ArrowRight size={11}/></span></div>
        </div>
        <div className="vem-premium-ghost"><span/><div><i/><i/></div></div><div className="vem-premium-ghost"><span/><div><i/><i/></div></div>
       </div>
       <div className="vem-premium-crown"><Crown/></div>
       <span className="vem-premium-spark vem-premium-spark-one">✦</span><span className="vem-premium-spark vem-premium-spark-two">✧</span>
       <span className="vem-premium-preview">Ejemplo ilustrativo</span>
     </div>
   </div>
   <div className="vem-premium-bottom">
    <div className="vem-premium-price">{agotado?<><strong>Próximas tarifas</strong><span>Por días, semanas o meses</span></>:<><span>Tarifa de lanzamiento</span><strong>{precio("nacional")} €<small>/año</small></strong><span>{daily} €/día · pago anual</span></>}</div>
    <div className="vem-premium-action"><a href={href}>{agotado?"Ver tarifas":"Ver disponibilidad"}<ArrowRight aria-hidden="true"/></a><span><Rocket aria-hidden="true"/>{agotado?"Consulta las condiciones":libre===null?"Consulta las plazas de lanzamiento":libre+" de 10 plazas disponibles"}</span></div>
   </div>
 </div>;
}
