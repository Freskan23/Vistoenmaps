import { useState } from "react";
import { Link } from "wouter";
import { CheckCircle2, Loader2, Phone, MapPin, Globe, Clock, ShieldCheck, Pencil } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";
import { estadoFrescura, etiquetaFrescura } from "../../../shared/frescura.mjs";

type FichaFrescura = { id: string; telefono?: string; direccion?: string; web?: string; horario?: string; datos_confirmados_at?: string | null };

export default function FrescuraCard({ ficha, onConfirmada }: { ficha: FichaFrescura; onConfirmada: (fecha: string) => void }) {
  const { session } = useAuth();
  const [enviando, setEnviando] = useState(false);
  const { estado } = estadoFrescura(ficha.datos_confirmados_at);
  const color = estado === "al_dia" ? "bg-emerald-50 text-emerald-800" : estado === "revisar" ? "bg-red-50 text-red-800" : "bg-amber-50 text-amber-900";
  const confirmar = async () => {
    if (!session?.access_token) { toast.error("Inicia sesión de nuevo"); return; }
    setEnviando(true);
    try {
      const r = await fetch("/api/frescura", { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + session.access_token }, body: JSON.stringify({ accion: "confirmar", negocio_id: ficha.id }) });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || "No se pudo confirmar");
      onConfirmada(j.ficha.datos_confirmados_at);
      toast.success("Datos confirmados. ¡Gracias!");
    } catch (e: any) { toast.error(e.message); } finally { setEnviando(false); }
  };
  const filas = [
    { icon: Phone, label: "Teléfono", v: ficha.telefono },
    { icon: MapPin, label: "Dirección", v: ficha.direccion },
    { icon: Globe, label: "Web", v: ficha.web },
    { icon: Clock, label: "Horario", v: ficha.horario },
  ];
  return (
    <div className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-5 shadow-sm min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-extrabold text-lg flex items-center gap-2"><ShieldCheck size={20} className="text-orange-600" /> ¿Tus datos siguen al día?</h3>
        <span className={"inline-flex text-xs font-semibold rounded-full px-2 py-1 " + color}>{etiquetaFrescura(ficha.datos_confirmados_at)}</span>
      </div>
      <p className="text-sm text-slate-600 mt-1">Confirmar cada pocos meses que tu horario, teléfono, dirección y servicios están bien demuestra a Google y a tus clientes que la ficha está viva.</p>
      <dl className="mt-3 grid gap-2 sm:grid-cols-2">
        {filas.map((f) => <div key={f.label} className="flex gap-2 min-w-0"><f.icon size={16} className="mt-0.5 shrink-0 text-slate-500" /><div className="min-w-0"><dt className="text-xs text-slate-500">{f.label}</dt><dd className="text-sm break-words whitespace-pre-line">{f.v?.trim() || <span className="text-slate-400">Sin indicar</span>}</dd></div></div>)}
      </dl>
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" onClick={confirmar} disabled={enviando} className="inline-flex items-center justify-center gap-2 min-h-11 rounded-xl bg-orange-500 text-white px-4 py-2 text-sm font-extrabold disabled:opacity-60">{enviando ? <Loader2 size={17} className="animate-spin" /> : <CheckCircle2 size={17} />} Confirmar datos en 1 clic</button>
        <Link href={"/dashboard/mi-negocio?id=" + encodeURIComponent(ficha.id)} className="inline-flex items-center justify-center gap-2 min-h-11 rounded-xl border border-slate-200 bg-white text-[#102e45] px-4 py-2 text-sm font-bold"><Pencil size={16} /> Algo ha cambiado: editar</Link>
      </div>
    </div>
  );
}
