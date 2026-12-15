import {Link,useLocation,useParams} from "wouter";
import {categorias,ciudades} from "@/data";
import resumen from "@/data/resumen.json";
import {comunidades,provincias,slugTerritorio} from "@/lib/patrocinios";
import Header from "@/components/Header";import Footer from "@/components/Footer";import AdSlot from "@/components/ads/AdSlot";import SEOHead from "@/components/SEOHead";
export default function TerritorioPage(){
 const [ruta]=useLocation();const {territorio,sector}=useParams<{territorio?:string;sector?:string}>();const provincial=ruta.startsWith("/provincias");const base=provincial?"/provincias":"/comunidades";const nombres=provincial?provincias:comunidades;const nombre=nombres.find(n=>slugTerritorio(n)===territorio);const cat=categorias.find(c=>c.slug===sector);
 const lista=nombre?ciudades.filter(c=>(provincial?c.provincia:c.comunidad_autonoma)===nombre):[];
 const conteos=resumen.porCategoriaCiudad as Record<string,Record<string,number>>;
 const disponibles=cat?lista.filter(c=>(conteos[cat.slug]?.[c.slug]||0)>0):lista;
 const sectores=categorias.filter(c=>lista.some(ciu=>(conteos[c.slug]?.[ciu.slug]||0)>0));
 const titulo=territorio?(nombre?((cat?cat.nombre+" en ":"")+nombre):"Territorio no encontrado"):(provincial?"Provincias de España":"Comunidades autónomas");
 return <div className="min-h-screen flex flex-col bg-slate-50"><SEOHead title={titulo+" | Visto en Maps"} description="Explora negocios y servicios por territorio." canonical={"https://vistoenmaps.com"+ruta}/><Header/><main className="container py-8 space-y-5"><Link href={base} className="text-sm underline text-[#1B4965]">Ver todos los territorios</Link><h1 className="text-3xl font-extrabold text-[#102d43]">{titulo}</h1><AdSlot slot="territorio-principal"/>{!territorio?<div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">{nombres.map(n=><Link className="rounded-xl bg-white border p-4 font-bold" key={n} href={base+"/"+slugTerritorio(n)}>{n}</Link>)}</div>:nombre?<>{!cat?<div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">{sectores.map(c=><Link key={c.slug} className="rounded-xl bg-white border p-4 font-semibold" href={base+"/"+territorio+"/"+c.slug}>{c.nombre}</Link>)}</div>:<div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">{disponibles.map(c=><Link key={c.slug} className="rounded-xl bg-white border p-4 font-semibold" href={"/"+cat.slug+"/"+c.slug}>{cat.nombre} en {c.nombre}</Link>)}</div>}</>:<p>No encontramos esta zona.</p>}</main><Footer/></div>
}
