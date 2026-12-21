import { useEffect, useState } from "react";
import { Link } from "wouter";
import { CheckCircle2, Loader2, MapPin, Phone, Globe, Clock, ClipboardCheck, AlertCircle, Pencil } from "lucide-react";
import { etiquetaFrescura } from "../../../shared/frescura.mjs";

type Ficha = { id: string; nombre: string; ruta: string; ciudad?: string; direccion: string | null; telefono: string | null; web: string | null; horario: string | null; servicios: string[]; datos_confirmados_at: string | null };

export default function ConfirmarDatosPage() {
  const token = typeof window !== "undefined" ? new URLSearchParams(window.location.search).get("token") || "" : "";
  const [ficha, setFicha] = useState<Ficha | null>(null);
  const [error, setError] = useState("");
  const [cargando, setCargando] = useState(true);
  const [enviando, setEnviando] = useState(false);
  const [hecho, setHecho] = useState(false);

  useEffect(() => {
    document.title = "Confirmar datos de tu ficha | Visto en Maps";
    let meta = document.querySelector<HTMLMetaElement>('meta[name="robots"]');
    const previo = meta?.content;
    if (!meta) { meta = document.createElement("meta"); meta.name = "robots"; document.head.appendChild(meta); }
    meta.content = "noindex, nofollow";
    return () => { if (meta) { if (previo) meta.content = previo; else meta.remove(); } };
  }, []);

  useEffect(() => {
    if (!token) { setError("Falta el enlace de confirmación."); setCargando(false); return; }
    fetch("/api/frescura?token=" + encodeURIComponent(token))
      .then(async (r) => { const j = await r.json(); if (!r.ok) throw new Error(j.error || "Enlace no válido."); setFicha(j.ficha); })
      .catch((e) => setError(e.message))
      .finally(() => setCargando(false));
  }, [token]);

  const confirmar = async () => {
    setEnviando(true);
    try {
      const r = await fetch("/api/frescura", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ accion: "confirmar", token }) });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || "No se pudo confirmar.");
      setFicha(j.ficha); setHecho(true);
    } catch (e: any) { setError(e.message); } finally { setEnviando(false); }
  };

  const filas = ficha ? [
    { icon: Phone, label: "Teléfono", v: ficha.telefono },
    { icon: MapPin, label: "Dirección", v: ficha.direccion },
    { icon: Globe, label: "Web", v: ficha.web },
    { icon: Clock, label: "Horario", v: ficha.horario },
    { icon: ClipboardCheck, label: "Servicios", v: ficha.servicios.length ? ficha.servicios.slice(0, 8).join(", ") : null },
  ] : [];

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8 sm:py-14 text-[#102e45]">
      <div className="mx-auto max-w-lg">
        <p className="text-xs font-bold uppercase tracking-wider text-orange-600">Visto en Maps · Datos de tu ficha</p>
        {cargando && <div className="mt-8 flex items-center gap-2 text-slate-600"><Loader2 className="w-5 h-5 animate-spin" /> Cargando tu ficha…</div>}
        {!cargando && error && !ficha && (
          <div className="mt-6 rounded-2xl border border-red-200 bg-white p-5">
            <AlertCircle className="w-6 h-6 text-red-600" />
            <h1 className="mt-2 text-xl font-extrabold">{error}</h1>
            <p className="mt-2 text-sm text-slate-600">Puedes confirmar o editar tus datos entrando en tu panel.</p>
            <Link href="/dashboard" className="mt-4 inline-flex min-h-11 items-center rounded-xl bg-[#102e45] px-4 text-sm font-bold text-white">Ir a mi panel</Link>
          </div>
        )}
        {ficha && (
          <div className="mt-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h1 className="text-2xl font-black break-words">{ficha.nombre}</h1>
            {ficha.ciudad && <p className="text-sm text-slate-600">{ficha.ciudad}</p>}
            <p className={"mt-3 inline-flex rounded-full px-3 py-1 text-xs font-semibold " + (hecho ? "bg-emerald-50 text-emerald-800" : "bg-slate-100 text-slate-700")}>{etiquetaFrescura(ficha.datos_confirmados_at)}</p>
            <p className="mt-4 text-sm text-slate-700">¿Siguen siendo correctos estos datos? Si todo está bien, confírmalo con un clic.</p>
            <dl className="mt-4 divide-y divide-slate-100">
              {filas.map((f) => (
                <div key={f.label} className="flex gap-3 py-3">
                  <f.icon className="mt-0.5 w-4 h-4 shrink-0 text-orange-600" />
                  <div className="min-w-0"><dt className="text-xs font-semibold text-slate-500">{f.label}</dt><dd className="text-sm break-words whitespace-pre-line">{f.v || <span className="text-slate-400">Sin indicar</span>}</dd></div>
                </div>
              ))}
            </dl>
            {error && <p className="mt-3 text-sm text-red-700">{error}</p>}
            {hecho ? (
              <div className="mt-5 rounded-xl bg-emerald-50 p-4 text-emerald-900">
                <CheckCircle2 className="w-6 h-6" />
                <p className="mt-1 font-bold">¡Gracias! Tus datos quedan confirmados.</p>
                <p className="text-sm">Te volveremos a preguntar dentro de unos meses.</p>
                <a href={ficha.ruta} className="mt-2 inline-block text-sm font-bold underline">Ver mi ficha</a>
              </div>
            ) : (
              <div className="mt-5 grid gap-2">
                <button type="button" onClick={confirmar} disabled={enviando} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-orange-500 px-4 text-base font-extrabold text-white disabled:opacity-60">
                  {enviando ? <Loader2 className="w-5 h-5 animate-spin" /> : <CheckCircle2 className="w-5 h-5" />} Confirmar datos en 1 clic
                </button>
                <Link href={"/dashboard/mi-negocio?id=" + encodeURIComponent(ficha.id)} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 text-sm font-bold"><Pencil className="w-4 h-4" /> Algo ha cambiado: editar en mi panel</Link>
              </div>
            )}
          </div>
        )}
      </div>
    </main>
  );
}
