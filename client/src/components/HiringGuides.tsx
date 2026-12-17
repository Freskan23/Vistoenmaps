import { useState } from "react";
import { Link } from "wouter";
import { ArrowRight, BookOpen, ClipboardCheck, Clock, KeyRound, MapPin, Phone, ShieldCheck, Star, Users, Wrench, Zap } from "lucide-react";
import portada from "@/data/portada.json";
import "./hiring-guides.css";

const photos:Record<string,{id:number;source:string}> = {
  "cerrajeros-en-barcelona":{id:35287856,source:"https://www.pexels.com/photo/close-up-of-a-locksmith-working-with-tools-35287856/"},
  "cerrajeros-en-madrid":{id:30413861,source:"https://www.pexels.com/photo/street-locksmith-working-with-key-machine-30413861/"},
  "cerrajeros-en-valencia":{id:17124735,source:"https://www.pexels.com/photo/filing-a-car-key-blade-17124735/"},
  "fontaneros-en-madrid":{id:32588548,source:"https://www.pexels.com/photo/plumber-repairing-pipe-with-wrench-indoors-32588548/"},
  "fontaneros-en-barcelona":{id:16509869,source:"https://www.pexels.com/photo/close-up-of-man-using-a-spanner-16509869/"},
  "electricistas-en-madrid":{id:27928761,source:"https://www.pexels.com/photo/a-man-is-working-on-an-electrical-panel-27928761/"},
};
const icons:Record<string,typeof Wrench>={Cerrajeros:KeyRound,Fontaneros:Wrench,Electricistas:Zap};
const order=["cerrajeros-en-barcelona","cerrajeros-en-madrid","fontaneros-en-madrid","fontaneros-en-barcelona","cerrajeros-en-valencia","electricistas-en-madrid"];
const guides=[...portada.guias].sort((a,b)=>(order.indexOf(a.slug)<0?999:order.indexOf(a.slug))-(order.indexOf(b.slug)<0?999:order.indexOf(b.slug)));
const sectors=Array.from(new Set(guides.map(g=>g.categoria_nombre)));
const fmt=new Intl.NumberFormat("es-ES",{useGrouping:"always"} as Intl.NumberFormatOptions);

export default function HiringGuides(){
 const [sector,setSector]=useState("");
 const shown=guides.filter(g=>!sector||g.categoria_nombre===sector);
 return <section className="container vem-hiring" aria-labelledby="vem-hiring-title" id="guias-contratacion">
  <div className="vem-hiring-hero">
   <div className="vem-hiring-hero-art" aria-hidden="true"><img src="https://images.pexels.com/photos/16509869/pexels-photo-16509869.jpeg?auto=compress&cs=tinysrgb&w=640" alt="" width={640} height={420} loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={e=>{e.currentTarget.style.display="none"}}/></div>
   <div className="vem-hiring-heading"><h2 id="vem-hiring-title">Guías para contratar <span>con confianza</span></h2><p>Cuántos profesionales hay en tu ciudad, quiénes atienden urgencias, qué preguntar por teléfono y cómo evitar sorpresas.</p></div>
   <ClipboardCheck className="vem-hiring-check" aria-hidden="true"/>
  </div>
  <div className="vem-hiring-filters" role="group" aria-label="Filtrar guías por oficio">
   <button type="button" aria-pressed={!sector} onClick={()=>setSector("")}><Star/>Todas las guías</button>
   {sectors.map(name=>{const Icon=icons[name]||Wrench;return <button key={name} type="button" aria-pressed={sector===name} onClick={()=>setSector(name)}><Icon/>{name}</button>})}
   <Link href="/precios">Más guías <ArrowRight/></Link>
  </div>
  <div className="vem-hiring-grid" aria-live="polite">
   {shown.map(g=>{const photo=photos[g.slug];const Icon=icons[g.categoria_nombre]||Wrench;return <Link key={g.slug} href={"/precios/"+g.slug} className="vem-hiring-card">
    <div className="vem-hiring-photo"><Icon className="vem-hiring-placeholder" aria-hidden="true"/>{photo&&<img src={"https://images.pexels.com/photos/"+photo.id+"/pexels-photo-"+photo.id+".jpeg?auto=compress&cs=tinysrgb&w=640"} alt="" width={640} height={360} loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={e=>{e.currentTarget.style.display="none"}}/>}<span className="vem-hiring-city"><MapPin/>{g.ciudad_nombre}</span></div>
    <div className="vem-hiring-card-body"><h3>{g.categoria_nombre} en {g.ciudad_nombre}</h3>
      <p className="vem-hiring-total"><Users/>{fmt.format(g.total)} profesionales</p>
      {g.urgencias>0&&<span className="vem-hiring-urgent"><Clock/>{fmt.format(g.urgencias)} atienden 24 horas</span>}
      <span className="vem-hiring-cta"><BookOpen/>Consultar guía<ArrowRight/></span>
    </div>
   </Link>})}
  </div>
  <div className="vem-hiring-benefits">
   {[{Icon:Users,text:"Compara profesionales en tu ciudad"},{Icon:Phone,text:"Encuentra quién atiende urgencias"},{Icon:ShieldCheck,text:"Consejos para contratar con confianza"}].map(({Icon,text})=><div key={text}><Icon aria-hidden="true"/><span>{text}</span></div>)}
  </div>
  <div className="vem-hiring-bottom"><Link href="/precios">Ver todas las guías <ArrowRight/></Link><details><summary>Créditos de las fotos</summary><p>Fotografías ilustrativas de oficios, no de negocios concretos.</p><div>{Object.entries(photos).map(([slug,p])=><a key={slug} href={p.source} target="_blank" rel="noopener noreferrer">{slug.replace(/-/g," ")} · Pexels</a>)}</div></details></div>
 </section>;
}
