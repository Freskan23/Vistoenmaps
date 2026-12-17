import { useState, useEffect, useCallback } from "react";
import { Star, MessageSquare, ShieldCheck, Mail } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/context/AuthContext";

export const columnasOpinion = "id,ficha_ruta,alias,estrellas,comentario,estado,creado_en";
export type OpinionVem = {id:string;ficha_ruta:string;alias:string;estrellas:number;comentario:string;estado:"pendiente"|"aprobada"|"rechazada";creado_en:string};
export default function OpinionesVem({ruta,nombre}:{ruta:string;nombre:string}) {
  const {session,loading:authLoading}=useAuth();
  const [opiniones,setOpiniones]=useState<OpinionVem[]>([]);
  const [total,setTotal]=useState(0);
  const [media,setMedia]=useState(0);
  const [cargando,setCargando]=useState(true);
  const [errorLista,setErrorLista]=useState(false);
  const [abierto,setAbierto]=useState(false);
  const [email,setEmail]=useState("");
  const [codigo,setCodigo]=useState("");
  const [enviado,setEnviado]=useState(false);
  const [alias,setAlias]=useState("");
  const [estrellas,setEstrellas]=useState(0);
  const [comentario,setComentario]=useState("");
  const [acepta,setAcepta]=useState(false);
  const [ocupado,setOcupado]=useState(false);
  const [mensaje,setMensaje]=useState("");
  const [exito,setExito]=useState(false);
  const [limite,setLimite]=useState(10);
  const cargar=useCallback(async()=>{
    setCargando(true);setErrorLista(false);
    const [list,...counts]=await Promise.all([
      supabase.from("opiniones_vem").select(columnasOpinion).eq("ficha_ruta",ruta).eq("estado","aprobada").order("creado_en",{ascending:false}).limit(limite),
      ...[1,2,3,4,5].map(n=>supabase.from("opiniones_vem").select("id",{count:"exact",head:true}).eq("ficha_ruta",ruta).eq("estado","aprobada").eq("estrellas",n))
    ]);
    if(list.error||counts.some(v=>v.error)){setErrorLista(true);}else{
      setOpiniones((list.data||[]) as OpinionVem[]);
      const t=counts.reduce((s,v)=>s+(v.count||0),0);
      setTotal(t);setMedia(t?counts.reduce((s,v,i)=>s+(v.count||0)*(i+1),0)/t:0);
    }
    setCargando(false);
  },[ruta,limite]);
  useEffect(()=>{void cargar()},[cargar]);
  useEffect(()=>{if(window.location.hash==="#opiniones-vem"||new URLSearchParams(window.location.search).get("opinar")==="1"){setAbierto(true);requestAnimationFrame(()=>document.getElementById("opiniones-vem")?.scrollIntoView({block:"start"}));}},[]);
  async function enviarEmail(e:React.FormEvent){e.preventDefault();if(ocupado)return;setOcupado(true);setMensaje("");
    try{
      const {error}=await supabase.auth.signInWithOtp({email:email.trim(),options:{shouldCreateUser:true,emailRedirectTo:window.location.origin+ruta+"?opinar=1"}});
      if(error){setMensaje("No se pudo enviar el correo. Comprueba la dirección o inténtalo más tarde.");return;}
      setEnviado(true);setMensaje("Consulta tu correo y pulsa el enlace de acceso. Si recibes un código, introdúcelo aquí.");
    }catch{setMensaje("No se pudo conectar. Inténtalo de nuevo.");}finally{setOcupado(false)}
  }
  async function verificar(e:React.FormEvent){e.preventDefault();if(ocupado)return;setOcupado(true);setMensaje("");
    try{const {error}=await supabase.auth.verifyOtp({email:email.trim(),token:codigo.trim(),type:"email"});if(error)setMensaje("Código no válido o caducado.");else setMensaje("");}catch{setMensaje("No se pudo verificar el código.");}finally{setOcupado(false)}
  }
  async function publicar(e:React.FormEvent){e.preventDefault();if(ocupado||!session?.user||!acepta||estrellas<1||alias.trim().length<2||comentario.trim().length<20)return;
    setOcupado(true);setMensaje("");
    try{const {error}=await supabase.from("opiniones_vem").insert({ficha_ruta:ruta,alias:alias.trim(),estrellas,comentario:comentario.trim(),experiencia_propia:true});
      if(error){setMensaje(error.code==="23505"?"Ya has enviado una reseña para este negocio. Contacta con nosotros si quieres modificarla.":"No se pudo enviar la reseña. Inténtalo más tarde.");return;}
      setExito(true);setAbierto(false);setComentario("");setEstrellas(0);setAcepta(false);
    }catch{setMensaje("No se pudo conectar. Inténtalo de nuevo.");}finally{setOcupado(false)}
  }
  const input="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-400";
  const btn="inline-flex justify-center items-center gap-2 rounded-xl bg-[#1B4965] px-4 py-2.5 text-sm font-bold text-white disabled:opacity-50";
  return <section id="opiniones-vem" className="scroll-mt-24 mt-6 rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 shadow-sm text-slate-900">
    <div className="flex flex-wrap justify-between items-start gap-3"><div><h2 className="flex items-center gap-2 text-xl font-extrabold"><MessageSquare className="w-5 h-5 text-[#1B4965]"/> Reseñas en Visto en Maps</h2><p className="text-sm text-slate-500 mt-1">Opiniones de nuestra comunidad, independientes de Google Maps.</p></div><button type="button" className={btn} onClick={()=>{setAbierto(v=>!v);setMensaje("");}}><Star className="w-4 h-4"/> Escribir una reseña</button></div>
    {exito&&<p role="status" className="mt-4 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">¡Gracias! Tu reseña está pendiente de moderación. Se publicará si cumple las normas.</p>}
    {abierto&&<div className="mt-4 rounded-xl border border-orange-200 bg-orange-50/50 p-4">
      <h3 className="font-bold mb-2">Tu experiencia con {nombre}</h3>
      {authLoading?<p className="text-sm">Comprobando sesión...</p>:!session?<><p className="text-sm mb-3">Identifícate por correo para evitar duplicados. Tu email nunca se publica.</p>
      <form className="space-y-2" onSubmit={enviarEmail}><label className="block text-sm font-semibold">Correo electrónico<input className={input+" mt-1"} type="email" required autoComplete="email" value={email} onChange={e=>{setEmail(e.target.value);setEnviado(false);}}/></label><button className={btn} disabled={ocupado}><Mail className="w-4 h-4"/>{enviado?"Reenviar enlace":"Enviar enlace de acceso"}</button></form>
      {enviado&&<form className="space-y-2 mt-3" onSubmit={verificar}><label className="block text-sm">¿Has recibido un código?<input className={input+" mt-1"} inputMode="numeric" autoComplete="one-time-code" value={codigo} onChange={e=>setCodigo(e.target.value)} required minLength={6} maxLength={10}/></label><button className={btn} disabled={ocupado}>Verificar código</button></form>}</>:<form className="space-y-3" onSubmit={publicar}>
      <fieldset><legend className="text-sm font-bold">Tu valoración</legend><div className="flex gap-2 my-2" role="group" aria-label="Puntuación">{[1,2,3,4,5].map(i=><button type="button" key={i} aria-label={i+" de 5 estrellas"} aria-pressed={estrellas===i} onClick={()=>setEstrellas(i)} className="rounded-lg p-1.5 focus-visible:ring-2 focus-visible:ring-orange-400"><Star className={"w-8 h-8 "+(i<=estrellas?"fill-amber-400 text-amber-500":"text-slate-300")}/></button>)}</div></fieldset>
      <label className="block text-sm font-semibold">Nombre público o alias<input required minLength={2} maxLength={40} className={input+" mt-1"} value={alias} onChange={e=>setAlias(e.target.value)} placeholder="Ej.: María"/></label>
      <label className="block text-sm font-semibold">Cuéntanos tu experiencia<textarea required minLength={20} maxLength={2000} rows={4} className={input+" mt-1"} value={comentario} onChange={e=>setComentario(e.target.value)} placeholder="¿Qué servicio recibiste? ¿Cómo fue la atención?"/></label>
      <p className="text-xs text-slate-600">Solo experiencias reales, positivas o negativas. No publiques datos personales de terceros, información médica, insultos, publicidad ni contenido incentivado.</p>
      <label className="flex items-start gap-2 text-sm"><input type="checkbox" className="mt-1" checked={acepta} onChange={e=>setAcepta(e.target.checked)} required/><span>Confirmo que es mi experiencia personal y acepto que mi alias y opinión se publiquen tras moderación. He leído la <a className="underline" href="/privacidad" target="_blank" rel="noopener noreferrer">política de privacidad</a>.</span></label>
      <button className={btn} disabled={ocupado||!acepta||!estrellas||alias.trim().length<2||comentario.trim().length<20}>{ocupado?"Enviando…":"Enviar reseña"}</button>
      </form>}
      {mensaje&&<p role="status" className="mt-3 text-sm text-slate-800">{mensaje}</p>}
    </div>}
    {cargando?<p className="mt-4 text-sm text-slate-500">Cargando opiniones…</p>:errorLista?<p className="mt-4 text-sm">No se pudieron cargar las reseñas. <button onClick={cargar} className="underline">Reintentar</button></p>:total===0?<div className="mt-4 rounded-xl bg-slate-50 p-4"><p className="font-semibold">Todavía no hay reseñas propias.</p><p className="text-sm text-slate-600 mt-1">Sé la primera persona en compartir tu experiencia.</p></div>:<><div className="mt-4 flex items-center gap-2"><Star className="w-6 h-6 fill-amber-400 text-amber-500"/><strong className="text-2xl">{media.toLocaleString("es-ES",{minimumFractionDigits:1,maximumFractionDigits:1})}</strong><span className="text-sm text-slate-600">{total} {total===1?"reseña":"reseñas"}</span></div><div className="mt-3 divide-y divide-slate-100">{opiniones.map(r=><article key={r.id} className="py-4"><div className="flex flex-wrap items-center justify-between gap-2"><strong className="text-sm break-all">{r.alias}</strong><time className="text-xs text-slate-500" dateTime={r.creado_en}>{new Date(r.creado_en).toLocaleDateString("es-ES")}</time></div><div className="flex gap-0.5 mt-1" aria-label={r.estrellas+" de 5 estrellas"}>{[1,2,3,4,5].map(i=><Star key={i} className={"w-4 h-4 "+(i<=r.estrellas?"fill-amber-400 text-amber-500":"text-slate-300")}/>)}</div><p className="mt-2 text-sm whitespace-pre-wrap break-words">{r.comentario}</p><a className="text-xs underline text-slate-500" href="/contacto">Informar de esta reseña</a></article>)}</div>{opiniones.length<total&&<button type="button" onClick={()=>setLimite(n=>n+10)} className={btn}>Ver más reseñas</button>}</>}
    <p className="flex items-start gap-1.5 text-xs text-slate-500 mt-4"><ShieldCheck className="w-4 h-4 shrink-0"/> Identificación por email y moderación. No verificamos la compra o contratación del servicio.</p>
  </section>;
}
