import { useEffect, useState } from "react";
import { useSearch } from "wouter";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import SEOHead from "@/components/SEOHead";
import { useAuth } from "@/context/AuthContext";
import { supabase } from "@/lib/supabase";

type Serie = { periodo: string; impresiones: number; clics: number; visitas: number; ctr: number | null; porTipo: Record<string, number> };
type Datos = { rutas: string[]; dia: Serie[]; semana: Serie[]; mes: Serie[]; informes?: { nota: string; informe_negocio: boolean; informe_publicidad: boolean } };

function Tabla({ filas }: { filas: Serie[] }) {
  if (!filas.length) return <p className="text-sm text-slate-500">Todavía no hay eventos en este periodo.</p>;
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead><tr className="text-left text-slate-500"><th className="py-2">Periodo</th><th>Impresiones</th><th>Clics</th><th>Visitas</th><th>CTR</th></tr></thead>
        <tbody>
          {filas.map((f) => (
            <tr key={f.periodo} className="border-t border-slate-100">
              <td className="py-2">{f.periodo}</td>
              <td>{f.impresiones}</td>
              <td>{f.clics}</td>
              <td>{f.visitas}</td>
              <td>{f.ctr == null ? "—" : `${String(f.ctr).replace(".", ",")} %`}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function EstadisticasPage({ admin = false }: { admin?: boolean }) {
  const busca = new URLSearchParams(useSearch());
  const { user, session, loading } = useAuth();
  const [datos, setDatos] = useState<Datos | null>(null);
  const [error, setError] = useState("");
  const [vista, setVista] = useState<"dia" | "semana" | "mes">("dia");
  const [ruta, setRuta] = useState(busca.get("ruta") || "");
  const [email, setEmail] = useState("");
  const [aviso, setAviso] = useState("");
  const token = busca.get("t") || "";

  useEffect(() => {
    if (loading && !token) return;
    const cargar = async () => {
      const cabeceras: Record<string, string> = {};
      if (session?.access_token) cabeceras.Authorization = `Bearer ${session.access_token}`;
      const q = new URLSearchParams();
      if (ruta) q.set("ruta", ruta);
      if (token) q.set("t", token);
      const res = await fetch(`/api/estadisticas?${q}`, { headers: cabeceras });
      if (res.status === 401) { setError("Entra con tu cuenta o pide un enlace."); setDatos(null); return; }
      if (!res.ok) { setError("No se han podido leer las estadísticas."); return; }
      const json = await res.json();
      setDatos(json);
      setError("");
      if (!admin && !ruta && json.rutas?.length === 1) setRuta(json.rutas[0]);
    };
    void cargar();
  }, [loading, session?.access_token, token, ruta, user?.id]);

  async function pedirEnlace(e: React.FormEvent) {
    e.preventDefault();
    setAviso("");
    const res = await fetch("/api/estadisticas", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email, ruta }) });
    const json = await res.json().catch(() => ({}));
    setAviso(json.enviado ? "Te hemos enviado el enlace." : (json.motivo || json.error || "No se ha enviado."));
  }

  const serie = datos ? datos[vista] : [];
  return (
    <div className="min-h-screen bg-[#fafaf7] flex flex-col">
      <SEOHead title={admin ? "Estadísticas globales" : "Estadísticas de tu ficha"} description="Impresiones, visitas y clics de tu ficha en Visto en Maps." canonical="https://vistoenmaps.com/panel/estadisticas" />
      {!admin && <Header />}
      <main className="container py-8 flex-1 max-w-4xl">
        <h1 className="text-2xl font-extrabold text-[#12303f]">{admin ? "Estadísticas del directorio" : "Estadísticas de tu ficha"}</h1>
        <p className="text-sm text-slate-600 mt-1">El CTR es clics dividido entre impresiones de anuncios y destacados. No usamos cookies de terceros.</p>
        {datos?.rutas?.length ? (
          <label className="block mt-4 text-sm">Ficha
            <select className="mt-1 block w-full rounded-lg border border-slate-200 p-2" value={ruta} onChange={(e) => setRuta(e.target.value)}>
              {admin && <option value="">Todas</option>}
              {datos.rutas.map((r) => <option key={r} value={r}>{r}</option>)}
            </select>
          </label>
        ) : null}
        <div className="flex gap-2 mt-4">
          {(["dia", "semana", "mes"] as const).map((p) => (
            <button key={p} type="button" onClick={() => setVista(p)} className={`rounded-full px-3 py-1 text-sm ${vista === p ? "bg-[#1B4965] text-white" : "bg-white border"}`}>{p === "dia" ? "Diario" : p === "semana" ? "Semanal" : "Mensual"}</button>
          ))}
        </div>
        <div className="mt-4 rounded-2xl bg-white p-4 shadow-sm">{error ? <p>{error}</p> : <Tabla filas={serie} />}</div>
        {!admin && !user && (
          <form onSubmit={pedirEnlace} className="mt-6 rounded-2xl bg-white p-4 shadow-sm space-y-3">
            <h2 className="font-bold">Pedir un enlace por email</h2>
            <p className="text-sm text-slate-600">Solo se envía si el flag ESTADISTICAS_EMAIL_ACTIVO está activo. Si no, entra en tu cuenta.</p>
            <input className="w-full rounded-lg border p-2" type="email" required placeholder="tu@correo.com" value={email} onChange={(e) => setEmail(e.target.value)} />
            <input className="w-full rounded-lg border p-2" required placeholder="/categoria/ciudad/barrio/slug" value={ruta} onChange={(e) => setRuta(e.target.value)} />
            <button className="rounded-full bg-[#1B4965] text-white px-4 py-2 text-sm" type="submit">Pedir enlace</button>
            {aviso && <p className="text-sm">{aviso}</p>}
          </form>
        )}
        {datos?.informes && <p className="mt-4 text-xs text-slate-500">{datos.informes.nota} informe_negocio: {datos.informes.informe_negocio ? "activa" : "inactiva"}. informe_publicidad: {datos.informes.informe_publicidad ? "activa" : "inactiva"}.</p>}
      </main>
      {!admin && <Footer />}
    </div>
  );
}
