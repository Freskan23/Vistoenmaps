import { Link,useLocation } from "wouter";
import { Menu,User,ArrowRight,BookOpen,Mail,Search,Calendar,Newspaper,Store,MapPin,Globe,Megaphone,ChevronDown,LayoutGrid,Home as HomeIcon,Wrench,Building2 } from "lucide-react";
import { useState,useEffect,useRef } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { categorias,superCategorias } from "@/data";
import SearchBar from "@/components/SearchBar";
import CategoryIcon from "@/components/CategoryIcon";
import { cn } from "@/lib/utils";
import { useAuth } from "@/context/AuthContext";
import EyeLogo from "@/components/EyeLogo";
import "./header-comet.css";

interface HeaderProps {variant?:"transparent"|"solid"|"home"}
const explorar=[
 {href:"/comunidades",label:"Comunidades autónomas",icon:MapPin},
 {href:"/provincias",label:"Provincias",icon:Globe},
 {href:"/eventos",label:"Eventos",icon:Calendar},
 {href:"/blog",label:"Blog y guías",icon:Newspaper},
 {href:"/precios",label:"Antes de contratar",icon:BookOpen},
 {href:"/herramientas",label:"Herramientas",icon:Wrench},
 {href:"/agencias",label:"Panel agencias (CSV)",icon:Building2},
 {href:"/directorios",label:"Directorios",icon:LayoutGrid},
 {href:"/contacto",label:"Contacto",icon:Mail},
];
export default function Header({variant="solid"}:HeaderProps){
 const [scrolled,setScrolled]=useState(false);
 const [menuOpen,setMenuOpen]=useState(false);
 const [grupo,setGrupo]=useState<string|null>(null);
 const [filtro,setFiltro]=useState("");
 const {isAuthenticated,user}=useAuth();
 const [location]=useLocation();
 const trigger=useRef<HTMLButtonElement>(null);
 const isHome=variant==="home";
 const isTransparent=variant==="transparent"&&!scrolled;
 const cuenta=isAuthenticated?(user?.role==="admin"?"/admin":"/dashboard"):"/login";
 const cuentaLabel=isAuthenticated?(user?.role==="admin"?"Panel de administración":"Mi cuenta"):"Acceso negocios";
 const close=()=>setMenuOpen(false);
 useEffect(()=>{const onScroll=()=>setScrolled(window.scrollY>50);onScroll();window.addEventListener("scroll",onScroll,{passive:true});return()=>window.removeEventListener("scroll",onScroll)},[]);
 useEffect(()=>{setMenuOpen(false);setGrupo(null);setFiltro("")},[location]);
 useEffect(()=>{const open=()=>setMenuOpen(true);window.addEventListener("openMobileMenu",open);return()=>window.removeEventListener("openMobileMenu",open)},[]);
 const normalizar=(s:string)=>s.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().trim();
 const buscar=normalizar(filtro);
 const resultados=buscar?categorias.filter(c=>normalizar(c.nombre).includes(buscar)):[];
 const agrupadas=new Set(superCategorias.flatMap(g=>g.categorias));
 const otros=categorias.filter(c=>!agrupadas.has(c.slug));
 const navLink=cn("whitespace-nowrap px-2 py-2 rounded-lg text-sm font-semibold transition-colors",isTransparent?"text-white/90 hover:bg-white/10":"text-slate-700 hover:bg-slate-100 hover:text-[#102e45]");
 const drawerLink="flex items-center gap-3 min-h-11 rounded-xl px-3 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100";
 const renderCat=(c:(typeof categorias)[number])=><Link key={c.slug} href={"/"+c.slug} onClick={close} className={drawerLink}><CategoryIcon iconName={c.icono} className="w-4 h-4 shrink-0 text-[#1B4965]"/><span className="flex-1">{c.nombre}</span><ArrowRight className="w-3.5 h-3.5 text-slate-400"/></Link>;
 return <><header className={cn("sticky top-0 z-50",isHome?"bg-white border-b border-slate-100":isTransparent?"bg-transparent border-b border-transparent":"bg-background/95 backdrop-blur-md border-b border-border/50 shadow-sm")}>
 <div className="container"><div className="flex min-h-[64px] items-center justify-between gap-2 py-2 sm:gap-4">
 <Link href="/" className="vem-header-brand flex items-center gap-2 min-w-0 shrink-0" aria-label="Visto en Maps, inicio"><EyeLogo size={40}/><span className={cn("font-black tracking-tight whitespace-nowrap text-[20px] sm:text-[25px]",isTransparent?"text-white":"text-[#0c2b43]")} style={{fontFamily:"Outfit, Inter, sans-serif"}}>Visto en <span className="text-[#ff8705]">Maps</span></span></Link>
 <a href="/#vem-ai-title" className="vem-shooting-star" aria-label="Conoce la visibilidad en IA de Visto en Maps: Gemini, ChatGPT, Claude y Grok" title="Visibilidad en inteligencia artificial">
   {["gemini","chatgpt","claude","grok"].map(brand=><span key={brand} className="vem-star-pass" aria-hidden="true">
     <span className="vem-star-streak"/>
     <span className="vem-star-head">
       <span className="vem-star-spark"><svg viewBox="0 0 32 32" fill="none"><path d="M16 0C18 11 21 14 32 16C21 18 18 21 16 32C14 21 11 18 0 16C11 14 14 11 16 0Z" fill="#ffb04a"/><path d="M16 6C17 12 20 15 26 16C20 17 17 20 16 26C15 20 12 17 6 16C12 15 15 12 16 6Z" fill="#fff6df"/><circle cx="26" cy="5" r="1.5" fill="#53b9f5"/></svg></span>
       <span className="vem-star-brand"><img src={"/marcas/"+brand+".svg"} width={23} height={23} alt=""/></span>
     </span>
   </span>)}
 </a>
 <nav aria-label="Navegación principal" className="hidden xl:flex items-center gap-1">
 <button className={navLink+" inline-flex items-center gap-1"} type="button" onClick={()=>setMenuOpen(true)} aria-expanded={menuOpen}>Sectores <ChevronDown className="w-4 h-4"/></button>
 <Link href="/comunidades" className={navLink}>Comunidades</Link><Link href="/provincias" className={navLink}>Provincias</Link><Link href="/eventos" className={navLink}>Eventos</Link><Link href="/blog" className={navLink}>Blog</Link>
 </nav>
 <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
 <Link href="/publicidad" className="hidden sm:inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#e87500] hover:bg-[#c85f00] text-white text-sm font-bold px-3 py-2.5"><Megaphone className="w-4 h-4"/>Publicidad</Link>
 <Link href="/alta" className={navLink+" hidden xl:inline-flex"}>Añade tu negocio</Link>
 <Link href={cuenta} className={cn("hidden lg:inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2.5 text-sm font-semibold whitespace-nowrap",isTransparent?"text-white hover:bg-white/10":"text-[#1B4965] hover:bg-slate-100")}><User className="w-4 h-4"/><span className="hidden 2xl:inline">{cuentaLabel}</span><span className="sr-only 2xl:hidden">{cuentaLabel}</span></Link>
 <Dialog.Root open={menuOpen} onOpenChange={v=>{setMenuOpen(v);if(!v){setFiltro("");setGrupo(null)}}}>
 <Dialog.Trigger asChild><button ref={trigger} type="button" aria-label="Abrir menú de navegación" className={cn("inline-flex min-w-11 min-h-11 items-center justify-center rounded-xl",isTransparent?"text-white hover:bg-white/10":"text-[#102e45] hover:bg-slate-100")}><Menu className="w-7 h-7"/></button></Dialog.Trigger>
 <Dialog.Portal><Dialog.Overlay className="fixed inset-0 z-[100] bg-slate-950/55 backdrop-blur-sm"/><Dialog.Content onCloseAutoFocus={e=>{e.preventDefault();trigger.current?.focus()}} className="fixed right-0 top-0 bottom-0 z-[101] flex w-full max-w-[420px] flex-col bg-white shadow-2xl outline-none">
 <div className="flex items-center justify-between gap-3 px-5 pt-[max(16px,env(safe-area-inset-top))] pb-4 border-b border-slate-200"><div className="flex items-center gap-2"><EyeLogo size={38}/><Dialog.Title className="font-black text-xl text-[#102e45]">Visto en <span className="text-orange-600">Maps</span></Dialog.Title></div><Dialog.Close className="rounded-lg border border-slate-200 px-3 min-h-11 text-sm font-bold text-slate-700 hover:bg-slate-100">Cerrar</Dialog.Close></div>
 <Dialog.Description className="sr-only">Explora sectores, ubicaciones y opciones para negocios.</Dialog.Description>
 <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-4 py-4">
 <nav aria-label="Menú completo" className="space-y-5">
 <div className="grid gap-2">
 <Link href="/publicidad" onClick={close} className="rounded-xl bg-[#102e45] text-white p-3 flex items-center gap-3"><Megaphone className="w-5 h-5 shrink-0 text-orange-300"/><span className="flex-1"><strong className="block text-sm">Anuncia tu negocio</strong><span className="block text-xs text-orange-200">Publicidad exclusiva desde 100 €/año</span></span><ArrowRight className="w-4 h-4"/></Link>
 <div className="grid grid-cols-2 gap-2"><Link href="/alta" onClick={close} className="flex items-center gap-2 rounded-xl border border-slate-200 p-3 text-xs sm:text-sm font-bold text-[#102e45]"><Store className="w-4 h-4 shrink-0 text-orange-600"/>Añadir o reclamar</Link><Link href={cuenta} onClick={close} className="flex items-center gap-2 rounded-xl border border-slate-200 p-3 text-xs sm:text-sm font-bold text-[#102e45]"><User className="w-4 h-4 shrink-0"/>{cuentaLabel}</Link></div>
 </div>
 <section><p className="text-[11px] uppercase tracking-widest font-bold text-slate-500 px-2 mb-2">Explorar</p><Link href="/" onClick={close} className={drawerLink}><HomeIcon className="w-5 h-5 text-[#1B4965]"/>Inicio</Link><div className="grid grid-cols-2 gap-1">{explorar.map(item=><Link key={item.href} href={item.href} onClick={close} className={drawerLink+" text-xs sm:text-sm"}><item.icon className="w-4 h-4 shrink-0 text-[#1B4965]"/>{item.label}</Link>)}</div></section>
 <section className="border-t border-slate-200 pt-4"><div className="flex items-center justify-between px-2 mb-3"><h2 className="text-[11px] uppercase tracking-widest font-bold text-slate-500">Sectores</h2><span className="text-xs text-slate-500">{categorias.length} actividades</span></div>
 <label className="flex gap-2 items-center rounded-xl bg-slate-100 px-3 min-h-11 mb-3"><Search className="w-4 h-4 text-slate-500"/><input value={filtro} onChange={e=>setFiltro(e.target.value)} placeholder="Buscar categoría..." aria-label="Buscar categoría en el menú" className="w-full min-w-0 bg-transparent outline-none text-sm text-slate-900"/></label>
 {buscar?<div>{resultados.length?resultados.map(renderCat):<p className="p-3 text-sm text-slate-500">No encontramos esa categoría.</p>}</div>:<div className="space-y-2">{[...superCategorias.map(g=>({slug:g.slug,nombre:g.nombre,icono:g.icono,cats:categorias.filter(c=>g.categorias.includes(c.slug))})),...(otros.length?[{slug:"otros",nombre:"Otros servicios",icono:"Store",cats:otros}]:[])].map(g=><div key={g.slug} className="rounded-xl border border-slate-200 overflow-hidden"><button type="button" aria-expanded={grupo===g.slug} onClick={()=>setGrupo(v=>v===g.slug?null:g.slug)} className="flex w-full min-h-12 items-center gap-3 px-3 py-2 text-left text-sm font-bold text-[#102e45] hover:bg-slate-50"><CategoryIcon iconName={g.icono} className="w-5 h-5 text-orange-600 shrink-0"/><span className="flex-1">{g.nombre}</span><span className="text-xs font-normal text-slate-500">{g.cats.length}</span><ChevronDown className={cn("w-4 h-4 transition-transform",grupo===g.slug&&"rotate-180")}/></button>{grupo===g.slug&&<div className="px-2 pb-2 border-t border-slate-100">{g.slug!=="otros"&&<Link href={"/directorio/"+g.slug} onClick={close} className={drawerLink+" text-orange-700"}>Ver todos <ArrowRight className="w-4 h-4"/></Link>}{g.cats.map(renderCat)}</div>}</div>)}</div>}
 </section></nav></div><div className="shrink-0 border-t border-slate-200 px-4 pt-3 pb-[max(12px,env(safe-area-inset-bottom))] text-center text-xs text-slate-500">Directorio de negocios locales de España</div></Dialog.Content></Dialog.Portal></Dialog.Root>
 </div></div>
 {!isHome&&<div className="pb-3 max-w-3xl mx-auto"><SearchBar variant={isTransparent?"hero":"header"}/></div>}
 </div></header></>
}
