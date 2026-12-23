import { useState } from "react";
import { Link, useLocation } from "wouter";
import { ArrowRight, ChevronDown, ChevronRight, Store, Layers, MapPin, Megaphone, ShieldCheck, Building2 } from "lucide-react";
import AdSlot from "@/components/ads/AdSlot";
import { DestacadoProvincialEdu } from "@/components/ads/DestacadosEdu";
import resumen from "@/data/resumen.json";
import "./footer.css";

type FooterLink = { href: string; label: string };
const formato = new Intl.NumberFormat("es-ES", {useGrouping:"always"} as Intl.NumberFormatOptions);
const sectores: FooterLink[] = resumen.topCategorias.slice(0,6).map(c=>({href:"/"+c.slug,label:c.nombre}));
const conteos=resumen.porCategoriaCiudad as Record<string,Record<string,number>>;
const ciudades: FooterLink[]=resumen.topCiudades.slice(0,6).flatMap(c=>{
  const mejor=Object.entries(conteos).map(([sector,porCiudad])=>({sector,n:porCiudad[c.slug]||0})).filter(x=>x.n>0).sort((a,b)=>b.n-a.n)[0];
  const cat=resumen.topCategorias.find(x=>x.slug===mejor?.sector);
  return mejor?[{href:"/"+mejor.sector+"/"+c.slug,label:(cat?.nombre||mejor.sector.replace(/-/g," "))+" en "+c.nombre}]:[];
});
const recursos:FooterLink[]=[
  {href:"/criterios",label:"Cómo elegimos"},
  {href:"/blog",label:"Blog y guías locales"},
  {href:"/herramientas",label:"Herramientas"},
  {href:"/eventos",label:"Eventos"},
  {href:"/contacto",label:"Contacto"},
];
const profesionales:FooterLink[]=[
  {href:"/alta",label:"Registrar negocio"},
  {href:"/alta",label:"Reclamar ficha"},
  {href:"/destacados",label:"Destacar mi ficha"},
  {href:"/publicidad",label:"Contratar publicidad"},
  {href:"/para-negocios",label:"Soluciones para negocios"},
  {href:"/agencias",label:"Panel agencias (CSV)"},
  {href:"/dashboard",label:"Panel privado"},
];
const legales:FooterLink[]=[
  {href:"/aviso-legal",label:"Aviso legal"},
  {href:"/privacidad",label:"Privacidad"},
  {href:"/cookies",label:"Cookies"},
  {href:"/condiciones-contratacion",label:"Condiciones"},
  {href:"/cancelaciones",label:"Cancelaciones"},
];
function Enlaces({items}:{items:FooterLink[]}){
  return <ul className="vem-footer-links">{items.map((item)=><li key={item.label}><Link href={item.href}><ChevronRight size={14} aria-hidden="true"/><span>{item.label}</span></Link></li>)}</ul>;
}
function Columna({titulo,items,extra}:{titulo:string;items:FooterLink[];extra?:FooterLink[]}){
  const [abierto,setAbierto]=useState(false);
  return <section className="vem-footer-column">
    <h3 className="vem-footer-desktop-heading">{titulo}</h3>
    <button type="button" className="vem-footer-mobile-heading" aria-expanded={abierto} onClick={()=>setAbierto(x=>!x)}>{titulo}<ChevronDown size={18} className={abierto?"vem-footer-open-chevron":""} aria-hidden="true"/></button>
    <div className={"vem-footer-column-content"+(abierto?" is-open":"")}><Enlaces items={items}/>{extra&&<div className="vem-footer-more"><Enlaces items={extra}/></div>}</div>
  </section>;
}
export default function Footer(){
  const [ruta]=useLocation();
  const excluir=/^\/(publicidad|destacados|aviso-legal|privacidad|cookies|condiciones-contratacion|cancelaciones|404|admin|dashboard|login|register|panel)(\/|$)/.test(ruta);
  const stats=[
    {label:"Negocios",n:resumen.totalNegocios,Icon:Store},
    {label:"Sectores",n:resumen.totalCategorias,Icon:Layers},
    {label:"Ciudades",n:resumen.totalCiudades,Icon:MapPin},
  ];
  return <>
    {!excluir&&<DestacadoProvincialEdu className="pb-2"/>}
    {!excluir&&<div className="container pt-6 pb-8"><AdSlot slot="footer"/></div>}
    <footer className="vem-footer" aria-label="Pie de página">
      <div className="container vem-footer-inner">
        {!excluir&&<section className="vem-footer-commercial" aria-labelledby="vem-footer-cta-title">
          <div className="vem-footer-cta-copy">
            <span className="vem-footer-eyebrow"><Megaphone size={15} aria-hidden="true"/> VISIBILIDAD PARA PROFESIONALES</span>
            <h2 id="vem-footer-cta-title">Haz que tu negocio destaque <span>en Visto en Maps</span></h2>
            <p>Da a conocer tus servicios, llega a nuevos clientes y gana presencia en el directorio.</p>
            <div className="vem-footer-actions">
              <Link href="/publicidad" className="vem-footer-primary"><Megaphone size={19} aria-hidden="true"/> Contratar publicidad <ArrowRight size={17} aria-hidden="true"/></Link>
              <Link href="/alta" className="vem-footer-secondary"><Store size={19} aria-hidden="true"/> Reclamar mi negocio</Link>
            </div>
          </div>
          <dl className="vem-footer-stats">{stats.map(({label,n,Icon})=><div key={label} className="vem-footer-stat"><dt><span className="vem-footer-stat-icon"><Icon size={25} aria-hidden="true"/></span><span>{label}</span></dt><dd>{formato.format(n)}</dd></div>)}</dl>
        </section>}
        <div className="vem-footer-nav">
          <div className="vem-footer-brand">
            <Link href="/" className="vem-footer-logo" aria-label="Visto en Maps, inicio"><img src="/logo-pin.png" width={39} height={48} alt="" loading="lazy"/><span>Visto en <b>Maps</b></span></Link>
            <p>El directorio de negocios locales de España. Descubre, compara y contacta con empresas de tu zona.</p>
            <Enlaces items={recursos}/>
          </div>
          <Columna titulo="Sectores populares" items={sectores} extra={[{href:"/directorios",label:"Explorar sectores"},{href:"/precios",label:"Guías de precios"}]}/>
          <Columna titulo="Ciudades y servicios" items={ciudades} extra={[{href:"/comunidades",label:"Comunidades autónomas"},{href:"/provincias",label:"Todas las provincias"}]}/>
          <Columna titulo="Para negocios" items={profesionales}/>
        </div>
        <div className="vem-footer-bottom">
          <div><p>© {new Date().getFullYear()} Visto en Maps · España</p><p className="vem-footer-source">Datos de negocios locales · Mapas de OpenStreetMap</p></div>
          <nav aria-label="Información legal" className="vem-footer-legal">{legales.map(item=><Link key={item.href} href={item.href}>{item.label}</Link>)}</nav>
        </div>
      </div>
    </footer>
  </>;
}
