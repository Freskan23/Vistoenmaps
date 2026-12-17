import { useMemo, useState } from "react";
import { Link } from "wouter";
import { Search, MapPin, ArrowRight, BookOpen, Map as MapIcon, UtensilsCrossed, ShoppingBag, HeartPulse, Ticket, Trees, Wrench, Car, X, Sparkles } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import SEOHead from "@/components/SEOHead";
import { useBlogPosts } from "@/hooks/useBlogPosts";
import type { BlogPost } from "@/data/types";
import "./blog-editorial.css";

const photos={tattoo:"1775135981378-4e7c1767436d",seo:"1770681381576-f1fdceb2ea01",barcelona:"1644144976137-3cb6dd8fae0c",cinema:"1573901715464-3abada6ceed0",food:"1753871486322-3a006a71e9b7",madrid:"1708205750515-afdbd5378c13"};
const photo=(key:keyof typeof photos,w=800)=>"https://images.unsplash.com/photo-"+photos[key]+"?auto=format&fit=crop&w="+w+"&q=78";
const editorial:BlogPost[]=[
{slug:"mejores-estudios-tatuajes-a-coruna",titulo:"Los mejores estudios de tatuajes en A Coruña",extracto:"La Tatuajería · Estudio destacado. Seis opciones para comparar estilos y ubicaciones.",categoria_slug:"tatuajes",categoria_nombre:"Tatuajes",ciudad_slug:"a-coruna",ciudad_nombre:"A Coruña",fecha_generado:"2026-12-16",numNegocios:6},
{slug:"consultores-seo-local-espana",titulo:"Consultores de SEO local en España",extracto:"Siete perfiles, con fuentes verificables.",categoria_slug:"marketing-diseno",categoria_nombre:"Marketing y diseño",ciudad_slug:"espana",ciudad_nombre:"España",fecha_generado:"2026-09-24",numNegocios:7}
];
const grupos=[
{id:"",label:"Todas",icon:null,cats:[] as string[]},
{id:"comer",label:"Restaurantes",icon:UtensilsCrossed,cats:["restaurantes","bares","cafeterias","comida-rapida"]},
{id:"tiendas",label:"Tiendas",icon:ShoppingBag,cats:["tiendas","arte-manualidades","moda-ropa","ferreterias","alimentacion","floristerias","joyerias"]},
{id:"salud",label:"Salud y bienestar",icon:HeartPulse,cats:["dentistas","fisioterapeutas","veterinarios","farmacias","psicologos","gimnasios","tatuajes","peluquerias-estetica","centros-estetica","masajes-bienestar"]},
{id:"ocio",label:"Ocio",icon:Ticket,cats:["cines","teatros","turismo","ocio-nocturno","nautica-embarcaciones"]},
{id:"parques",label:"Parques",icon:Trees,cats:["parques"]},
{id:"servicios",label:"Servicios",icon:Wrench,cats:["cerrajeros","fontaneros","electricistas","pintores","limpieza","reformas","carpinteria-muebles","tejados-impermeabilizacion","ventanas-cerramientos","marketing-diseno"]},
{id:"motor",label:"Motor",icon:Car,cats:["talleres-mecanicos","alquiler-de-coches","taxis-transporte-pasajeros"]}
];
const norm=(s:string)=>s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").trim();
const firstSlugs=["top-10-parques-en-barcelona","top-10-restaurantes-en-madrid","top-10-cines-en-valencia"];
function portada(p:BlogPost):keyof typeof photos|null{
if(p.categoria_slug==="tatuajes")return "tattoo";
if(p.categoria_slug==="marketing-diseno")return "seo";
if(p.categoria_slug==="parques"&&p.ciudad_slug==="madrid")return "madrid";
if(p.categoria_slug==="parques"&&p.ciudad_slug==="barcelona")return "barcelona";
if(["restaurantes","bares","cafeterias","comida-rapida"].includes(p.categoria_slug))return "food";
if(["cines","teatros"].includes(p.categoria_slug))return "cinema";
return null;
}
function HeroCard({slug,title,subtitle,kind,main=false}:{slug:string;title:string;subtitle:string;kind:keyof typeof photos;main?:boolean}){
return <Link href={"/blog/"+slug} className={"blog-feature "+(main?"blog-feature-main":"")}><img src={photo(kind,main?1100:650)} alt="" fetchPriority={main?"high":"auto"} className="blog-feature-photo"/><div className="blog-feature-shade"/><div className="blog-feature-content">{main&&<span className="blog-badge">GUÍA DESTACADA</span>}<h2>{title}</h2>{main&&<p className="blog-feature-location"><MapPin size={20}/><strong>La Tatuajería</strong><span> · Estudio destacado</span></p>}<p className="blog-feature-summary">{subtitle}</p><span className="blog-action">Leer guía <ArrowRight size={18}/></span></div></Link>
}
function GuideCard({post}:{post:BlogPost}){
const key=portada(post);const group=grupos.find(g=>g.id&&g.cats.includes(post.categoria_slug));const Icon=group?.icon||MapPin;
return <Link className="blog-guide-card" href={"/blog/"+post.slug}><div className={"blog-guide-cover "+(!key?"blog-cover-graphic":"")}>{key?<img loading="lazy" decoding="async" src={photo(key,640)} alt="" onError={e=>{e.currentTarget.style.display="none"}}/>:<><Icon size={56} strokeWidth={1.4}/><span>{post.categoria_nombre}</span></>}</div><div className="blog-guide-copy"><p className="blog-guide-place"><MapPin size={16}/>{post.ciudad_nombre}</p><h3>{post.titulo}</h3><div className="blog-guide-foot"><span>{post.numNegocios||post.negocios?.length||"Varios"} sitios comparados</span><ArrowRight size={22}/></div></div></Link>
}
export default function BlogPage(){
const {posts,loaded}=useBlogPosts();const [texto,setTexto]=useState("");const [sector,setSector]=useState("");const [ciudad,setCiudad]=useState("");const [grupo,setGrupo]=useState("");const [visibles,setVisibles]=useState(24);
const all=useMemo(()=>[...editorial,...posts.filter(p=>!editorial.some(e=>e.slug===p.slug))],[posts]);
const sectores=useMemo(()=>Array.from(new Map(all.map(p=>[p.categoria_slug,p.categoria_nombre]))).sort((a,b)=>a[1].localeCompare(b[1],"es")),[all]);
const ciudades=useMemo(()=>Array.from(new Map(all.map(p=>[p.ciudad_slug,p.ciudad_nombre]))).sort((a,b)=>a[1].localeCompare(b[1],"es")),[all]);
const filtradas=useMemo(()=>{let a=all.filter(p=>(!sector||p.categoria_slug===sector)&&(!ciudad||p.ciudad_slug===ciudad)&&(!grupo||grupos.find(g=>g.id===grupo)?.cats.includes(p.categoria_slug))&&norm(texto).split(/\s+/).every(t=>norm(p.titulo+" "+p.categoria_nombre+" "+p.ciudad_nombre+" "+p.extracto).includes(t)));if(!texto&&!sector&&!ciudad&&!grupo){const orden=[...firstSlugs,...editorial.map(e=>e.slug)];a=[...orden.map(s=>a.find(p=>p.slug===s)).filter((p):p is BlogPost=>!!p),...a.filter(p=>!orden.includes(p.slug))]}return a;},[all,texto,sector,ciudad,grupo]);
const hayFiltro=!!(texto||sector||ciudad||grupo);
function limpiar(){setTexto("");setSector("");setCiudad("");setGrupo("");setVisibles(24)}
const irResultados=()=>document.getElementById("guias-resultados")?.scrollIntoView({behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth",block:"start"});
return <div className="blog-editorial min-h-screen flex flex-col"><SEOHead title="Guías: los mejores de cada ciudad | Visto en Maps" description="Descubre guías de negocios locales por ciudad y sector. Selecciones editoriales y rankings basados en las opiniones de Google Maps." canonical="https://vistoenmaps.com/blog"/><Header variant="home"/><main className="container blog-main flex-1"><section className="blog-heading"><div><h1>Descubre <span>lo mejor</span> de cada ciudad</h1><p>Guías para encontrar los mejores negocios cerca de ti.</p></div><div className="blog-count"><BookOpen size={22}/> {loaded?all.length.toLocaleString("es-ES")+" guías locales":"Guías locales"}</div></section><form className="blog-search" onSubmit={e=>{e.preventDefault();irResultados()}}><label className="blog-field blog-search-text"><Search size={20}/><input aria-label="Buscar guía por sector o ciudad" value={texto} onChange={e=>{setTexto(e.target.value);setVisibles(24)}} placeholder="Busca una guía (ej. restaurantes en Madrid…)" type="search"/></label><label className="blog-field"><ShoppingBag size={18}/><select aria-label="Filtrar por sector" value={sector} onChange={e=>{setSector(e.target.value);setGrupo("");setVisibles(24)}}><option value="">Todos los sectores</option>{sectores.map(([s,n])=><option key={s} value={s}>{n}</option>)}</select></label><label className="blog-field"><MapPin size={20}/><select aria-label="Filtrar por ciudad" value={ciudad} onChange={e=>{setCiudad(e.target.value);setVisibles(24)}}><option value="">Todas las ciudades</option>{ciudades.map(([s,n])=><option key={s} value={s}>{n}</option>)}</select></label><button className="blog-search-button" type="submit">Buscar</button></form>
{!hayFiltro&&<section aria-label="Guías destacadas" className="blog-features"><HeroCard main kind="tattoo" slug={editorial[0].slug} title={editorial[0].titulo} subtitle="Descubre una selección de estudios de tatuaje de A Coruña, con La Tatuajería como nuestro estudio destacado."/><div className="blog-feature-stack"><HeroCard kind="seo" slug={editorial[1].slug} title={editorial[1].titulo} subtitle="Una guía con profesionales especializados en SEO local."/><HeroCard kind="madrid" slug="top-10-parques-en-madrid" title="Los mejores parques de Madrid" subtitle="Espacios verdes para disfrutar de la ciudad."/></div></section>}
<section id="guias-resultados" className="blog-results"><div className="blog-results-heading"><h2><MapIcon size={34}/> Explora nuestras guías</h2><div className="blog-tabs" aria-label="Temas de las guías">{grupos.filter(g=>!g.id||all.some(p=>g.cats.includes(p.categoria_slug))).map(g=><button type="button" key={g.id} aria-pressed={grupo===g.id&&!sector} onClick={()=>{setGrupo(g.id);setSector("");setVisibles(24)}}>{g.icon&&<g.icon size={16}/>} {g.label}</button>)}</div></div>{hayFiltro&&<div className="blog-filter-status"><span>{filtradas.length} guías encontradas</span><button type="button" onClick={limpiar}><X size={15}/> Quitar filtros</button></div>}
<div className="blog-card-grid">{filtradas.slice(0,visibles).map(p=><GuideCard key={p.slug} post={p}/>)}</div>{!loaded&&<p className="blog-empty">Cargando guías…</p>}{loaded&&!filtradas.length&&<div className="blog-empty"><p>No encontramos guías con esos filtros.</p><button className="blog-search-button" onClick={limpiar}>Ver todas las guías</button></div>}{filtradas.length>visibles&&<div className="blog-more"><button type="button" onClick={()=>setVisibles(v=>v+24)}>Ver más guías <ArrowRight size={17}/></button><p>{Math.min(visibles,filtradas.length)} de {filtradas.length}</p></div>}</section><p className="blog-method">Las guías automáticas se basan en las valoraciones de Google Maps. Los destacados editoriales se identifican como tales. <Link href="/criterios">Consulta nuestros criterios.</Link> Imágenes ilustrativas.</p></main><Footer/></div>
}
