import { useState,useEffect,useCallback } from "react";
import AdminLayout from "@/components/AdminLayout";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/context/AuthContext";
import { columnasOpinion,type OpinionVem } from "@/components/OpinionesVem";
import { toast } from "sonner";
export default function AdminOpinionesPage(){
 const {session}=useAuth();
 const autorizado=session?.user.app_metadata?.vem_review_moderator===true;
 const [estado,setEstado]=useState<OpinionVem["estado"]>("pendiente");
 const [filas,setFilas]=useState<OpinionVem[]>([]);
 const [cargando,setCargando]=useState(true);
 const [ocupado,setOcupado]=useState("");
 const [limite,setLimite]=useState(50);
 const cargar=useCallback(async()=>{if(!autorizado)return;setCargando(true);const {data,error}=await supabase.from("opiniones_vem").select(columnasOpinion).eq("estado",estado).order("creado_en",{ascending:false}).limit(limite);if(error){toast.error("No se pudieron cargar las reseñas.");setFilas([]);}else setFilas((data||[]) as OpinionVem[]);setCargando(false);},[autorizado,estado,limite]);
 useEffect(()=>{void cargar()},[cargar]);
 async function cambiar(id:string,nuevo:OpinionVem["estado"]){setOcupado(id);try{const {data,error}=await supabase.from("opiniones_vem").update({estado:nuevo}).eq("id",id).select("id,estado").single();if(error||data?.estado!==nuevo){toast.error("No se pudo actualizar la reseña.");return;}toast.success("Reseña actualizada");await cargar();}finally{setOcupado("");}}
 return <AdminLayout><div className="space-y-5 text-white"><div><h1 className="text-2xl font-bold">Moderación de reseñas</h1><p className="text-slate-300 text-sm mt-1">Aprueba experiencias reales independientemente de su puntuación. Rechaza spam, datos sensibles o contenido abusivo.</p></div>
 {!autorizado?<div className="rounded-xl border border-amber-500/30 p-4"><p>Se requiere permiso de moderador. Si ya lo tienes asignado, actualiza tu sesión.</p><button className="mt-3 rounded-lg bg-amber-500 px-3 py-2 text-slate-900 font-bold" onClick={async()=>{const {error}=await supabase.auth.refreshSession();if(error)toast.error("Vuelve a iniciar sesión.");else toast.success("Sesión actualizada.");}}>Actualizar sesión</button></div>:<>
 <div className="flex flex-wrap gap-2">{(["pendiente","aprobada","rechazada"] as const).map(s=><button key={s} onClick={()=>{setEstado(s);setLimite(50)}} className={"rounded-lg px-4 py-2 text-sm font-bold capitalize "+(estado===s?"bg-amber-500 text-slate-900":"bg-white/10")}>{s==="pendiente"?"Pendientes":s==="aprobada"?"Publicadas":"Rechazadas"}</button>)}<button onClick={cargar} className="px-3 py-2 text-sm underline">Actualizar</button></div>
 {cargando?<p>Cargando…</p>:!filas.length?<p className="p-5 rounded-xl bg-white/5">No hay reseñas en este estado.</p>:filas.map(r=><article key={r.id} className="rounded-xl border border-white/10 bg-white/5 p-4 space-y-3"><div className="flex flex-wrap justify-between gap-2"><strong className="break-all">{r.alias} · {r.estrellas}/5</strong><span className="text-xs text-slate-300">{new Date(r.creado_en).toLocaleString("es-ES")}</span></div><a href={r.ficha_ruta} target="_blank" rel="noopener noreferrer" className="text-sm underline break-all text-sky-300">{r.ficha_ruta}</a><p className="whitespace-pre-wrap break-words">{r.comentario}</p><div className="flex flex-wrap gap-2">{r.estado!=="aprobada"&&<button disabled={ocupado===r.id} onClick={()=>cambiar(r.id,"aprobada")} className="bg-emerald-600 rounded-lg px-3 py-2 text-sm font-bold">Aprobar y publicar</button>}{r.estado!=="rechazada"&&<button disabled={ocupado===r.id} onClick={()=>cambiar(r.id,"rechazada")} className="bg-red-700 rounded-lg px-3 py-2 text-sm font-bold">{r.estado==="aprobada"?"Retirar":"Rechazar"}</button>}</div></article>)}
 {filas.length===limite&&<button className="underline" onClick={()=>setLimite(n=>n+50)}>Ver más</button>}</>}
 </div></AdminLayout>;
}
