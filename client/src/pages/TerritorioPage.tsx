import { useMemo, useState, useEffect } from "react";
import { DestacadoNacionalEdu } from "@/components/ads/DestacadosEdu";
import { NEGOCIOS_EDU, fichaDe as fichaEdu, seleccionarDestacados, esZonaBarcelonaTexto } from "@/data/destacadosEdu";
import { Link,useLocation,useParams } from "wouter";
import { ArrowRight,ArrowUpRight,MapPin,Map as MapIcon,Store,Search,Building2,ChevronDown,KeyRound,Droplets,Hammer,HeartPulse,Utensils,BookOpen,Scale,CalendarDays,Sparkles,Star,Megaphone,Globe,Layers,Navigation } from "lucide-react";
import { categorias,ciudades } from "@/data";
import resumen from "@/data/resumen.json";
import mapa from "@/data/mapa-comunidades.json";
import { comunidades,provincias,slugTerritorio,activo,leerPatrocinios,type Patrocinio } from "@/lib/patrocinios";
import { cityPhotos } from "./home-city-illustrations";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import SEOHead from "@/components/SEOHead";
import AdSlot from "@/components/ads/AdSlot";
import MedirImpresion from "@/components/MedirImpresion";
import { registrar } from "@/lib/metricas";
import { useBlogDestacado } from "@/hooks/useBlogPosts";
import "./territorio-explorer.css";

const fmt=(n:number)=>n.toLocaleString("es-ES",{useGrouping:"always"} as Intl.NumberFormatOptions);
const counts=resumen.porCategoriaCiudad as Record<string,Record<string,number>>;
const fotos:Record<string,string>={"Comunidad de Madrid":"madrid","Andalucía":"sevilla","Cataluña":"barcelona","Comunidad Valenciana":"valencia","Aragón":"zaragoza","País Vasco":"bilbao"};
const bilbaoPhoto="https://thumb.wikimedia.org/wikipedia/commons/thumb/7/7d/Vista_de_la_R%C3%ADa_de_Bilbao_y_el_Museo_Guggenheim_desde_el_Puente_de_la_Salve.jpg/960px-Vista_de_la_R%C3%ADa_de_Bilbao_y_el_Museo_Guggenheim_desde_el_Puente_de_la_Salve.jpg";
const services=[{slug:"cerrajeros",icon:KeyRound},{slug:"fontaneros",icon:Droplets},{slug:"reformas",icon:Hammer},{slug:"dentistas",icon:HeartPulse},{slug:"restaurantes",icon:Utensils},{slug:"asesorias",icon:Scale}];
type Stats={name:string;total:number;cities:typeof ciudades;sectors:{slug:string;nombre:string;n:number}[]};
function stats(name:string,provincial=false):Stats{
 const list=ciudades.filter(c=>(provincial?c.provincia:c.comunidad_autonoma)===name);
 const cityTotals=new Map<string,number>();
 const sectors=categorias.map(c=>{let n=0;for(const city of list){const k=counts[c.slug]?.[city.slug]||0;n+=k;cityTotals.set(city.slug,(cityTotals.get(city.slug)||0)+k)}return {slug:c.slug,nombre:c.nombre,n}}).filter(c=>c.n>0).sort((a,b)=>b.n-a.n);
 return {name,total:sectors.reduce((n,c)=>n+c.n,0),cities:list.filter(c=>(cityTotals.get(c.slug)||0)>0).sort((a,b)=>(cityTotals.get(b.slug)||0)-(cityTotals.get(a.slug)||0)),sectors};
}
const regions=comunidades.map(n=>stats(n)).sort((a,b)=>b.total-a.total);
const provinces=provincias.map(n=>stats(n,true)).sort((a,b)=>b.total-a.total);
const regionMap=new Map(regions.map(r=>[r.name,r]));
type Destacado={slug:string;categoria:string;tipo:string;comunidad:string|null;nombre?:string;ciudad_slug?:string;barrio_slug?:string;foto?:string};
function FotoRegion({name}:{name:string}){
 const slug=fotos[name],photo=cityPhotos[slug];
 if(slug==="bilbao")return <img src={bilbaoPhoto} alt="" loading="lazy" decoding="async" onError={e=>e.currentTarget.style.display="none"}/>;
 if(!photo)return <MapIcon aria-hidden="true" className="te-placeholder"/>;
 return <picture><source type="image/avif" srcSet={photo.avif} sizes="(max-width:640px) 100vw,(max-width:1000px) 50vw,420px"/><source type="image/webp" srcSet={photo.webp} sizes="(max-width:640px) 100vw,(max-width:1000px) 50vw,420px"/><img src={photo.src} alt="" loading="lazy" decoding="async" width={640} height={305} onError={e=>e.currentTarget.style.display="none"}/></picture>;
}
function SpainMap({selected,onSelect}:{selected:string;onSelect:(s:string)=>void}){
 return <div className="te-map"><svg viewBox="0 0 620 485" role="group" aria-label="Mapa de comunidades autónomas de España">
 <defs><radialGradient id="teGlow"><stop offset="0" stopColor="#ffb132" stopOpacity=".4"/><stop offset="1" stopColor="#ffb132" stopOpacity="0"/></radialGradient></defs>
 <rect x="17" y="376" width="154" height="102" rx="13" fill="#071d36" stroke="#264660" strokeDasharray="4 3"/><text x="27" y="393" fill="#98b9d1" fontSize="10">Canarias</text>
 {mapa.map(p=>{const active=p.name===selected;return <g key={p.name}><path d={p.d} className={"te-region"+(active?" active":"")} role="button" tabIndex={0} aria-label={p.name+", "+fmt(regionMap.get(p.name)?.total||0)+" negocios"} aria-pressed={active} onClick={()=>onSelect(p.name)} onKeyDown={e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();onSelect(p.name)}}}><title>{p.name} · {fmt(regionMap.get(p.name)?.total||0)} negocios</title></path>{active&&<circle cx={p.xy[0]} cy={p.xy[1]} r="28" fill="url(#teGlow)" pointerEvents="none"/>}<circle cx={p.xy[0]} cy={p.xy[1]} r={active?6:3.4} fill={active?"#fff1c8":"#ffad38"} stroke="#071d36" strokeWidth="1.5" pointerEvents="none"/></g>})}
 </svg><div className="te-map-caption"><span><span className="te-map-dot"/> Selecciona una comunidad</span><a href="/licencia-mapa-comunidades.txt" target="_blank" rel="noopener noreferrer">Cartografía</a></div></div>;
}
function DestacadosTerritorio({nombre,ruta}:{nombre?:string;ruta:string}){
 const [rows,setRows]=useState<Destacado[]>([]),[ads,setAds]=useState<Patrocinio[]>([]),[loaded,setLoaded]=useState(false);
 useEffect(()=>{let live=true;void Promise.all([fetch("/api/destacados/activos").then(r=>r.ok?r.json():{activos:[]}).catch(()=>({activos:[]})),leerPatrocinios().catch(()=>[])]).then(([j,p])=>{if(live){setRows(Array.isArray(j.activos)?j.activos:[]);setAds(p);setLoaded(true)}});return()=>{live=false}},[]);
 const filtered=rows.filter(r=>r.nombre&&r.ciudad_slug&&r.barrio_slug&&(r.tipo==="nacional"||(nombre&&r.comunidad===nombre))).slice(0,8);
 const sponsors=ads.filter(p=>activo(p)&&(p.modalidad==="nacional"||(nombre&&p.comunidad===nombre))).slice(0,8);
 return <section className="te-section"><div className="te-heading"><div><h2><Star/> Negocios destacados {nombre?"de "+nombre:"de España"}</h2><p>Descubre profesionales que han contratado visibilidad en el directorio.</p></div><Link href="/destacados" className="te-textlink">Destacar mi negocio <ArrowRight size={16}/></Link></div>{filtered.length||sponsors.length?<div className="te-sponsor-grid">{filtered.map(p=><Link className="te-sponsor" href={"/"+[p.categoria,p.ciudad_slug,p.barrio_slug,p.slug].join("/")} key={p.categoria+"/"+p.slug} onClick={()=>registrar("clic_anuncio",ruta,"territorio-destacados")}><MedirImpresion tipo="impresion_anuncio" ruta={ruta} slot="territorio-destacados"/>{p.foto&&/^https:\/\//.test(p.foto)?<img src={p.foto} alt="" loading="lazy" onError={e=>e.currentTarget.style.display="none"}/>:<Store className="te-sponsor-icon"/>}<span className="te-ad-label">Publicidad · {p.tipo==="nacional"?"Nacional":"Regional"}</span><strong>{p.nombre}</strong><small>{categorias.find(c=>c.slug===p.categoria)?.nombre||p.categoria}</small><span className="te-textlink">Ver ficha <ArrowRight size={15}/></span></Link>)}{sponsors.map(p=><a className="te-sponsor" key={p.id} href={p.url} rel="sponsored noopener noreferrer" target="_blank" onClick={()=>registrar("clic_anuncio",ruta,"territorio-patrocinios")}><MedirImpresion tipo="impresion_anuncio" ruta={ruta} slot="territorio-patrocinios"/><Megaphone className="te-sponsor-icon"/><span className="te-ad-label">Publicidad · {p.modalidad==="nacional"?"Nacional":"Regional"}</span><strong>{p.anunciante}</strong><small>{categorias.find(c=>c.slug===p.sector)?.nombre||p.sector}</small><span className="te-textlink">Visitar web <ArrowUpRight size={15}/></span></a>)}</div>:loaded?<DestacadosEduTerritorio nombre={nombre} ruta={ruta}/>:<div className="te-empty-sponsor"><p>Consultando los destacados…</p></div>}</section>;
}
function DestacadosEduTerritorio({nombre,ruta}:{nombre?:string;ruta:string}){
 const bcn=esZonaBarcelonaTexto(nombre);
 const sel=seleccionarDestacados(ruta,bcn);
 const base=bcn?NEGOCIOS_EDU.filter(n=>n.zona==="barcelona"):nombre?NEGOCIOS_EDU.filter(n=>n.zona==="madrid"):NEGOCIOS_EDU;
 const inicio=Math.max(0,base.findIndex(n=>n.slug===(nombre?sel.provincial.slug:sel.nacional.slug)));
 const lista=[0,1,2].map(i=>base[(inicio+i)%base.length]).filter((n,i,a)=>a.findIndex(x=>x.slug===n.slug)===i);
 return <div className="te-sponsor-grid" data-destacado-edu="territorio">{lista.map(n=><Link className="te-sponsor" href={fichaEdu(n)} key={n.slug}><MedirImpresion tipo="impresion_destacado" ruta={ruta} slot="territorio-destacados-edu"/>{n.foto?<img src={n.foto} alt="" loading="lazy" onError={e=>e.currentTarget.style.display="none"}/>:<Store className="te-sponsor-icon"/>}<span className="te-ad-label">Destacado · {nombre||"Toda España"}</span><strong>{n.nombre}</strong><small>Cerrajeros en {n.ciudadNombre}</small><span className="te-textlink">Ver ficha <ArrowRight size={15}/></span></Link>)}</div>;
}
export default function TerritorioPage(){
 const [ruta,navigate]=useLocation();
 const {territorio,sector}=useParams<{territorio?:string;sector?:string}>();
 const provincial=ruta.startsWith("/provincias"),base=provincial?"/provincias":"/comunidades",items=provincial?provinces:regions;
 const current=items.find(r=>slugTerritorio(r.name)===territorio);
 const cat=categorias.find(c=>c.slug===sector);
 const [region,setRegion]=useState(""),[city,setCity]=useState(""),[service,setService]=useState(""),[expanded,setExpanded]=useState(false);
 const [mapSelected,setMapSelected]=useState("Comunidad de Madrid");
 const [cityResults,setCityResults]=useState("");
 useEffect(()=>{setRegion(current?.name||"");setCity("");setService(cat?.slug||"");setExpanded(false);setCityResults("");if(current&&!provincial)setMapSelected(current.name)},[ruta]);
 const activeRegion=items.find(r=>r.name===region);
 const mapRegion=regionMap.get(mapSelected);
 const cities=activeRegion?.cities||regions.flatMap(r=>r.cities);
 const cityOptions=cities.filter(c=>!service||(counts[service]?.[c.slug]||0)>0).slice().sort((a,b)=>a.nombre.localeCompare(b.nombre,"es"));
 const availableCats=(activeRegion?activeRegion.sectors:categorias).filter(c=>!city||(counts[c.slug]?.[city]||0)>0);
 const total=items.reduce((n,r)=>n+r.total,0);
 const topCities=current?.cities||regions.flatMap(r=>r.cities).slice().sort((a,b)=>Object.values(counts).reduce((n,x)=>n+(x[b.slug]||0)-(x[a.slug]||0),0));
 const title=current?(cat?cat.nombre+" en "+current.name:"Negocios en "+current.name):provincial?"Encuentra negocios en todas las provincias":"Encuentra los mejores negocios de tu comunidad";
 const {posts}=useBlogDestacado();
 const guides=posts.filter(p=>!current||current.cities.some(c=>c.slug===p.ciudad_slug)).slice(0,3);
 function changeRegion(n:string){setRegion(n);setCity("");setService("");setCityResults("");if(!provincial&&n)setMapSelected(n)}
 function buscar(e:React.FormEvent){e.preventDefault();if(city&&service){navigate("/"+service+"/"+city);return}if(city){setCityResults(city);requestAnimationFrame(()=>document.getElementById("te-city-results")?.scrollIntoView({behavior:"smooth",block:"start"}));return}if(region){navigate(base+"/"+slugTerritorio(region)+(service?"/"+service:""));return}if(service){navigate("/"+service);return}if(city){const c=ciudades.find(c=>c.slug===city);if(c){const target=provincial?c.provincia:c.comunidad_autonoma;if(target)navigate(base+"/"+slugTerritorio(target));return}}document.getElementById("te-territorios")?.scrollIntoView({behavior:"smooth"})}
 const linkForService=(slug:string)=>current?base+"/"+slugTerritorio(current.name)+"/"+slug:"/"+slug;
 
 return <div className="te-root"><SEOHead title={(current?title:provincial?"Provincias de España":"Comunidades autónomas de España")+" | Visto en Maps"} description={current?"Explora los negocios, ciudades y servicios de "+current.name+".":"Encuentra negocios por comunidad autónoma, provincia, ciudad y sector profesional."} canonical={"https://vistoenmaps.com"+ruta}/><Header variant="home"/>
 <main className="te-wrap">
 <section className="te-hero"><div className="te-hero-copy"><nav aria-label="Ruta de navegación" className="te-crumb"><Link href="/">Inicio</Link><span> / </span><Link href={base}>{provincial?"Provincias":"Comunidades"}</Link>{current&&<><span> / </span>{current.name}</>}</nav><div className="te-kicker">EXPLORA POR {provincial?"PROVINCIAS":"COMUNIDADES"}</div><h1>{current||provincial?title:<>Encuentra los mejores negocios de <em>tu comunidad</em></>}</h1><p>Descubre negocios locales, compara servicios y explora España por comunidad, ciudad y sector profesional.</p><div className="te-hero-stats"><span><Store size={17}/> <strong>{fmt(current?.total??total)}</strong> negocios en el catálogo</span><span><MapPin size={17}/> <strong>{fmt(current?.cities.length??new Set(items.flatMap(r=>r.cities.map(c=>c.slug))).size)}</strong> localidades</span></div></div>
 {!provincial?<div className="te-hero-map"><SpainMap selected={mapSelected} onSelect={changeRegion}/>{mapRegion&&<div className="te-map-info"><strong>{mapRegion.name}</strong><span>{fmt(mapRegion.total)} negocios · {mapRegion.cities.length} localidades</span><Link className="te-textlink" href={"/comunidades/"+slugTerritorio(mapRegion.name)}>Explorar <ArrowRight size={15}/></Link></div>}</div>:<div className="te-province-art"><MapIcon size={150}/></div>}
 <form className="te-search" onSubmit={buscar}><label><span><MapPin size={15}/> {provincial?"Provincia":"Comunidad autónoma"}</span><select value={region} onChange={e=>changeRegion(e.target.value)}><option value="">Todas</option>{items.slice().sort((a,b)=>a.name.localeCompare(b.name,"es")).map(r=><option key={r.name}>{r.name}</option>)}</select></label><label><span><Building2 size={15}/> Ciudad</span><select value={city} onChange={e=>{setCity(e.target.value);setCityResults("");if(!region&&e.target.value){const c=ciudades.find(c=>c.slug===e.target.value);if(c)setRegion(provincial?c.provincia:c.comunidad_autonoma)}}}><option value="">Todas las ciudades</option>{cityOptions.map(c=><option key={c.slug} value={c.slug}>{c.nombre}</option>)}</select></label><label><span><Layers size={15}/> Sector profesional</span><select value={service} onChange={e=>setService(e.target.value)}><option value="">Todos los sectores</option>{availableCats.slice().sort((a,b)=>a.nombre.localeCompare(b.nombre,"es")).map(c=><option value={c.slug} key={c.slug}>{c.nombre}</option>)}</select></label><button className="te-primary" type="submit"><Search size={20}/> Buscar</button></form></section>
 <DestacadoNacionalEdu/>
 <section className="te-quick"><div className="te-kicker">SERVICIOS PARA EXPLORAR</div><div className="te-quick-links">{services.filter(s=>categorias.some(c=>c.slug===s.slug)&&(!current||current.sectors.some(c=>c.slug===s.slug))).map(s=><Link key={s.slug} href={linkForService(s.slug)}><s.icon size={22}/>{categorias.find(c=>c.slug===s.slug)?.nombre}</Link>)}<a href="#te-territorios">Ver todos <ArrowRight size={16}/></a></div></section>
 {cityResults&&<section className="te-section" id="te-city-results"><div className="te-heading"><div><h2><MapPin/> Servicios en {ciudades.find(c=>c.slug===cityResults)?.nombre}</h2><p>Elige una actividad para ver los negocios de esta localidad.</p></div><button className="te-textlink" onClick={()=>setCityResults("")}>Cerrar resultados</button></div><div className="te-list-grid">{categorias.filter(c=>(counts[c.slug]?.[cityResults]||0)>0).sort((a,b)=>(counts[b.slug]?.[cityResults]||0)-(counts[a.slug]?.[cityResults]||0)).map(c=><Link key={c.slug} href={"/"+c.slug+"/"+cityResults}><Store size={21}/><span><strong>{c.nombre}</strong><small>{fmt(counts[c.slug]?.[cityResults]||0)} negocios</small></span><ArrowRight size={18}/></Link>)}</div></section>}
 <section className="te-section" id="te-territorios"><div className="te-heading"><div><h2><MapIcon/> {current?(cat?"Localidades con "+cat.nombre.toLowerCase():"Explora los sectores de "+current.name):provincial?"Explora las provincias":"Comunidades destacadas"}</h2><p>{current?"Selecciona un resultado para encontrar negocios de la zona.":"Descubre los negocios y servicios de cada territorio."}</p></div>{!current&&items.length>6&&<button className="te-textlink" onClick={()=>setExpanded(v=>!v)}>{expanded?"Ver destacadas":"Ver todos los territorios"} <ChevronDown size={17} className={expanded?"rotate-180":""}/></button>}</div>
 {!current?<div className="te-region-grid">{items.slice(0,expanded?items.length:6).map(r=><Link key={r.name} href={base+"/"+slugTerritorio(r.name)} className="te-region-card"><FotoRegion name={r.name}/><div className="te-region-content"><h3>{r.name}</h3><div className="te-card-stats"><span><Store size={20}/><span><strong>{fmt(r.total)}</strong><small>negocios</small></span></span><span><MapPin size={20}/><span><strong>{fmt(r.cities.length)}</strong><small>localidades</small></span></span><span className="te-round-arrow"><ArrowRight size={19}/></span></div></div></Link>)}</div>:<div className="te-list-grid">{cat?current.cities.filter(c=>(counts[cat.slug]?.[c.slug]||0)>0).map(c=><Link key={c.slug} href={"/"+cat.slug+"/"+c.slug}><MapPin size={21}/><span><strong>{c.nombre}</strong><small>{fmt(counts[cat.slug]?.[c.slug]||0)} negocios</small></span><ArrowRight size={18}/></Link>):current.sectors.map(c=><Link key={c.slug} href={base+"/"+slugTerritorio(current.name)+"/"+c.slug}><Store size={21}/><span><strong>{c.nombre}</strong><small>{fmt(c.n)} negocios</small></span><ArrowRight size={18}/></Link>)}</div>}
 {territorio&&!current&&<p>No encontramos este territorio. <Link href={base}>Ver todos los territorios</Link>.</p>}</section>
 {current&&<div className="mb-6"><AdSlot slot="territorio-principal"/></div>}
 <DestacadosTerritorio nombre={current?(provincial?current.cities[0]?.comunidad_autonoma:current.name):undefined} ruta={ruta}/>
 <section className="te-section"><div className="te-heading"><div><h2><Sparkles/> Más para descubrir</h2><p>Conoce, compara y encuentra lo que necesitas.</p></div></div><div className="te-discover-grid">{[{icon:BookOpen,title:"Guías de negocios",desc:"Descubre los mejores de cada zona",href:"/blog"},{icon:Scale,title:"Comparador",desc:"Compara negocios y sus valoraciones",href:"/comparar"},{icon:Navigation,title:"Localidades",desc:"Explora el mapa y las ciudades",href:"#te-ciudades"},{icon:CalendarDays,title:"Eventos próximos",desc:"Planes y actividades cerca de ti",href:"/eventos"},{icon:Store,title:"Añade tu negocio",desc:"Forma parte del directorio",href:"/alta"}].map(v=><a key={v.title} href={v.href} className="te-discover"><v.icon size={30}/><strong>{v.title}</strong><p>{v.desc}</p><ArrowRight size={17}/></a>)}</div></section>
 <section id="te-ciudades" className="te-section"><div className="te-heading"><div><h2><MapPin/> Localidades con más negocios {current?"en "+current.name:"del directorio"}</h2><p>Accede a los servicios disponibles en cada localidad.</p></div></div><div className="te-city-links">{topCities.slice(0,12).map(c=>{const top=categorias.filter(k=>(counts[k.slug]?.[c.slug]||0)>0).sort((a,b)=>(counts[b.slug]?.[c.slug]||0)-(counts[a.slug]?.[c.slug]||0))[0];return top?<Link key={c.slug} href={"/"+(cat&&counts[cat.slug]?.[c.slug]?cat.slug:top.slug)+"/"+c.slug}><MapPin size={15}/>{c.nombre}<ArrowRight size={14}/></Link>:null})}</div></section>
 {guides.length>0&&<section className="te-section"><div className="te-heading"><div><h2><BookOpen/> Guías para elegir mejor</h2><p>Selecciones de negocios y valoraciones del directorio.</p></div><Link href="/blog" className="te-textlink">Ver blog <ArrowRight size={16}/></Link></div><div className="te-guide-grid">{guides.map(g=><Link className="te-guide" key={g.slug} href={"/blog/"+g.slug}><BookOpen size={25}/><small>{g.ciudad_nombre}</small><strong>{g.titulo}</strong><span>Leer guía <ArrowRight size={15}/></span></Link>)}</div></section>}
 <section className="te-business-cta"><div className="te-cta-graphic"><Megaphone size={72}/><span><Store size={17}/> {fmt(current?.total??total)} negocios en el catálogo</span></div><div><div className="te-kicker">PARA NEGOCIOS</div><h2>Haz que tu negocio destaque <em>{current?"en "+current.name:"en tu comunidad"}</em></h2><p>Da visibilidad a tu negocio con los planes de destacados regionales y nacionales.</p></div><Link href={"/destacados?plan="+(current?"regional":"nacional")} className="te-primary">Quiero destacar mi negocio <ArrowRight size={18}/></Link></section>
 <details className="te-credits"><summary>Créditos de fotografías y mapa</summary><ul>{Object.values(fotos).filter(s=>cityPhotos[s]).map(s=>{const p=cityPhotos[s];return <li key={s}><a href={p.source}>{s} · {p.author}</a> — <a href={p.licenseUrl}>{p.license}</a>; encuadre adaptado.</li>})}<li><a href="https://commons.wikimedia.org/wiki/File:Vista_de_la_R%C3%ADa_de_Bilbao_y_el_Museo_Guggenheim_desde_el_Puente_de_la_Salve.jpg">Bilbao · Makoki20</a> — CC0 1.0; encuadre adaptado.</li><li><a href="/licencia-mapa-comunidades.txt">Mapa: Click That 'Hood / CartoDB Common Data, geometrías simplificadas.</a></li></ul></details>
 </main><Footer/></div>
}
