import { useEffect, useState } from "react";
import { Link, useSearch } from "wouter";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import SEOHead from "@/components/SEOHead";
import { useAuth } from "@/context/AuthContext";
import { supabase } from "@/lib/supabase";
import { comunidadDeCiudad } from "@/lib/comunidades";
import { Check } from "lucide-react";
import { TEXTO_IVA, TITULAR, etiquetaPrecio, type TipoDestacado } from "@/lib/destacadosContrato";

interface Dispo {
  proximamente?: boolean;
  precios?: { regional: string; nacional: string };
  libres?: { regional: number | null; nacional: number | null };
  cupos?: { regional: number; nacional: number };
  hueco?: {
    nacional: { libre: boolean; motivo: string | null };
    regional: { libre: boolean; motivo: string | null } | null;
  } | null;
}

interface Ficha {
  id: string;
  nombre: string;
  slug: string;
  categoria_slug: string;
  ciudad_slug: string;
  email: string | null;
}

export default function DestacadosPage() {
  const busca = useSearch();
  const params = new URLSearchParams(busca);
  const { user, session, isAuthenticated } = useAuth();
  const [dispo, setDispo] = useState<Dispo | null>(null);
  const [fichas, setFichas] = useState<Ficha[]>([]);
  const [negocioId, setNegocioId] = useState("");
  const [tipo, setTipo] = useState<TipoDestacado>(params.get("plan") === "nacional" ? "nacional" : "regional");
  const [aviso, setAviso] = useState(params.get("pago") === "ok" ? "Pago recibido. El destacado se activa en cuanto Stripe confirma el cobro, sin esperar a un nuevo despliegue." : params.get("pago") === "cancelado" ? "El pago no se ha completado. La reserva se libera sola." : "");
  const [error, setError] = useState("");
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    fetch("/api/destacados/disponibilidad").then((r) => r.json()).then(setDispo).catch(() => setDispo({ proximamente: true }));
  }, []);

  useEffect(() => {
    if (!user) return;
    const correo = user.email.replace(/,/g, "");
    Promise.all([
      supabase.from("negocios").select("id,nombre,slug,categoria_slug,ciudad_slug,email,estado,tipo").eq("user_id", user.id).eq("estado", "aprobado"),
      correo ? supabase.from("negocios").select("id,nombre,slug,categoria_slug,ciudad_slug,email,estado,tipo").eq("email", correo).eq("estado", "aprobado") : Promise.resolve({ data: [] }),
    ]).then(([porCuenta, porCorreo]) => {
      const mapa = new Map<string, Ficha>();
      for (const fila of [...(porCuenta.data || []), ...(porCorreo.data || [])]) {
        if (fila.tipo && fila.tipo !== "alta") continue;
        mapa.set(fila.id, fila as Ficha);
      }
      const lista = [...mapa.values()];
      setFichas(lista);
      const pedido = params.get("negocio");
      const inicial = lista.find((f) => f.slug === pedido) || lista[0];
      if (inicial) setNegocioId(inicial.id);
    });
  }, [user]);

  const ficha = fichas.find((f) => f.id === negocioId);
  const comunidad = ficha ? comunidadDeCiudad(ficha.ciudad_slug) : undefined;

  useEffect(() => {
    if (!ficha) return;
    const q = new URLSearchParams({ categoria: ficha.categoria_slug });
    if (comunidad) q.set("comunidad", comunidad);
    fetch(`/api/destacados/disponibilidad?${q}`).then((r) => r.json()).then(setDispo).catch(() => undefined);
  }, [ficha?.id, comunidad]);

  const hueco = tipo === "nacional" ? dispo?.hueco?.nacional : dispo?.hueco?.regional;
  const precio = tipo === "nacional" ? dispo?.precios?.nacional || etiquetaPrecio(110000) : dispo?.precios?.regional || etiquetaPrecio(10000);
  const bloqueado = Boolean(dispo?.proximamente || (hueco && !hueco.libre) || (tipo === "regional" && ficha && !comunidad));

  async function pagar() {
    if (!session?.access_token || !ficha) return;
    setEnviando(true);
    setError("");
    try {
      const respuesta = await fetch("/api/destacados/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify({ negocioId: ficha.id, tipo }),
      });
      const json = await respuesta.json().catch(() => ({}));
      if (json.url) {
        window.location.href = json.url;
        return;
      }
      if (json.proximamente || dispo?.proximamente) setAviso("Próximamente. El pago se abrirá cuando estén las claves de Stripe.");
      else setError(json.error || "No se ha podido abrir el pago.");
    } catch {
      setError("No se ha podido abrir el pago.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#fafaf7]">
      <SEOHead title="Destaca tu negocio | Visto en Maps" description="Destacado regional a 100 €/año (sin IVA) o nacional a 1.100 €/año (sin IVA). Pago único, sin renovación automática." canonical="https://vistoenmaps.com/destacados" />
      <Header />
      <main className="container py-10 md:py-14 flex-1">
        <div className="max-w-3xl mx-auto">
          <p className="text-xs font-bold uppercase tracking-widest text-amber-700">Pago único · sin renovación automática</p>
          <h1 className="mt-2 text-3xl md:text-5xl font-black text-[#102e45]">Destaca tu ficha</h1>
          <p className="mt-4 text-slate-700">Tu negocio sale el primero y marcado en su categoría, con enlace a tu web que se puede seguir. Un regional cubre una comunidad. Un nacional cubre toda España y, mientras esté vigente, esa categoría no admite regionales, ni al revés.</p>
          {aviso && <p className="mt-4 rounded-xl bg-emerald-50 text-emerald-900 px-4 py-3 text-sm">{aviso}</p>}
          <div className="mt-6 grid sm:grid-cols-2 gap-3" role="radiogroup" aria-label="Elige el plan destacado">
            {([
              { id: "regional" as TipoDestacado, ambito: "Regional · una comunidad", precio: dispo?.precios?.regional || "100 €/año (sin IVA)", libres: dispo?.libres?.regional, cupo: dispo?.cupos?.regional ?? 10, detalle: "Sales el primero en tu categoría dentro de tu comunidad autónoma." },
              { id: "nacional" as TipoDestacado, ambito: "Nacional · toda España", precio: dispo?.precios?.nacional || "1.100 €/año (sin IVA)", libres: dispo?.libres?.nacional, cupo: dispo?.cupos?.nacional ?? 10, detalle: "Sales el primero en tu categoría en toda España, con exclusividad nacional." },
            ]).map((plan) => {
              const activo = tipo === plan.id;
              return (
                <button key={plan.id} type="button" role="radio" aria-checked={activo} onClick={() => setTipo(plan.id)} className={`relative rounded-2xl border-2 p-4 text-left transition-colors ${activo ? "border-amber-500 bg-amber-50 shadow-sm" : "border-slate-200 bg-white hover:border-slate-300"}`}>
                  <span className="flex items-center justify-between gap-2">
                    <span className={`text-xs font-bold uppercase tracking-wide ${activo ? "text-amber-800" : "text-slate-500"}`}>{plan.ambito}</span>
                    <span aria-hidden="true" className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 ${activo ? "border-amber-500 bg-amber-500 text-white" : "border-slate-300 bg-white"}`}>{activo && <Check className="h-3.5 w-3.5" strokeWidth={3} />}</span>
                  </span>
                  <span className="mt-1.5 block text-2xl font-black text-[#102e45]">{plan.precio}</span>
                  <span className="mt-1 block text-sm text-slate-700">{plan.detalle}</span>
                  <span className="mt-2 block text-xs font-semibold text-slate-500">{plan.libres == null ? "Plazas de lanzamiento: 10" : `${plan.libres} de ${plan.cupo} plazas libres`}</span>
                </button>
              );
            })}
          </div>
          <section className="mt-6 rounded-2xl bg-white border border-slate-200 p-5 space-y-4">
            <p className="text-sm text-slate-600">Plan elegido: <strong className="text-[#102e45]">{tipo === "nacional" ? "Nacional · toda España" : "Regional · una comunidad"}</strong> · {precio}</p>
            {!isAuthenticated && (
              <div className="space-y-2">
                <Link href={`/login?volver=${encodeURIComponent(`/destacados?plan=${tipo}`)}`} className="flex min-h-12 w-full items-center justify-center rounded-xl bg-[#1B4965] px-5 py-3 text-center font-extrabold text-white hover:bg-[#143950] transition-colors sm:w-auto sm:inline-flex">
                  Entrar con la cuenta del negocio
                </Link>
                <p className="text-sm text-slate-600">Después podrás pagar el plan elegido con tarjeta o Bizum.</p>
              </div>
            )}
            {isAuthenticated && !fichas.length && <p>No hay ninguna ficha aprobada en esta cuenta. Primero dala de alta o reclámala.</p>}
            {fichas.length > 0 && (
              <label className="block text-sm font-bold">Tu negocio
                <select className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-normal" value={negocioId} onChange={(e) => setNegocioId(e.target.value)}>
                  {fichas.map((f) => <option key={f.id} value={f.id}>{f.nombre} · {f.categoria_slug}</option>)}
                </select>
              </label>
            )}
            {ficha && <p className="text-sm text-slate-600">{tipo === "regional" ? `Comunidad: ${comunidad || "no consta en la ficha"}` : "Ámbito: toda España"} · Categoría: {ficha.categoria_slug}</p>}
            {hueco && !hueco.libre && <p className="text-sm text-red-800">{hueco.motivo}</p>}
            {error && <p className="text-sm text-red-800">{error}</p>}
            {isAuthenticated && (
              <button type="button" disabled={!ficha || bloqueado || enviando || !session} onClick={pagar} className="min-h-12 w-full rounded-xl bg-amber-400 px-5 py-3 font-extrabold text-[#102e45] hover:bg-amber-500 disabled:opacity-50 sm:w-auto">
                {dispo?.proximamente ? "Próximamente" : enviando ? "Abriendo el pago…" : `Pagar ${precio}`}
              </button>
            )}
            <p className="text-xs text-slate-500">Tarjeta o Bizum, en euros. Reservamos la plaza 30 minutos. {TITULAR.nombre} · EIN {TITULAR.ein} · {TITULAR.direccion} · {TITULAR.email}</p>
          </section>
          <p className="mt-6 text-sm text-slate-600">{TEXTO_IVA}</p>
          <p className="mt-3 text-sm"><Link href="/condiciones-contratacion" className="underline">Condiciones de contratación</Link> · <Link href="/cancelaciones" className="underline">Cancelaciones</Link></p>
        </div>
      </main>
      <Footer />
    </div>
  );
}
