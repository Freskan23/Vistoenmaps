import { BadgeCheck } from "lucide-react";
import { Link } from "wouter";
export default function PlanDestacado(){
 return <aside className="rounded-2xl bg-[#102e45] p-6 text-white shadow-sm border border-amber-400"><span className="inline-flex items-center gap-1 text-xs font-bold uppercase text-amber-300"><BadgeCheck className="w-4 h-4"/> Publicidad exclusiva</span><h2 className="mt-2 text-xl font-extrabold">Tu negocio, sin otro anunciante de tu sector</h2><p className="mt-2 text-sm text-white/80">Diez plazas de lanzamiento en cada modalidad. Elige sector y territorio. La ficha básica sigue siendo gratuita.</p><div className="grid sm:grid-cols-2 gap-3 mt-4"><Link href="/publicidad?plan=regional" className="rounded-xl bg-amber-400 p-3 text-center font-bold text-slate-950">Comunidad · 100 €/año</Link><Link href="/publicidad?plan=nacional" className="rounded-xl bg-white p-3 text-center font-bold text-slate-950">España · 1.100 €/año</Link></div></aside>
}
