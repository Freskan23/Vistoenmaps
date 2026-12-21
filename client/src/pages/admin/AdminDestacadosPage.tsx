import { useEffect, useState } from "react";
import AdminLayout from "@/components/AdminLayout";
import { useAuth } from "@/context/AuthContext";
import { etiquetaPrecio } from "@/lib/destacadosContrato";

interface Fila {
  id: string;
  tipo: string;
  categoria: string;
  comunidad: string | null;
  estado: string;
  importe: number;
  email: string | null;
  inicio: string | null;
  fin: string | null;
  created_at: string;
  error: string | null;
  negocios: { nombre?: string; slug?: string } | { nombre?: string; slug?: string }[] | null;
}

function nombreDe(fila: Fila) {
  const rel = Array.isArray(fila.negocios) ? fila.negocios[0] : fila.negocios;
  return rel?.nombre || fila.id.slice(0, 8);
}

export default function AdminDestacadosPage() {
  const { session } = useAuth();
  const [filas, setFilas] = useState<Fila[]>([]);
  const [estado, setEstado] = useState("");
  const [tipo, setTipo] = useState("");
  const [aviso, setAviso] = useState("");

  useEffect(() => {
    if (!session?.access_token) return;
    const q = new URLSearchParams();
    if (estado) q.set("estado", estado);
    if (tipo) q.set("tipo", tipo);
    fetch(`/api/destacados/admin?${q}`, { headers: { Authorization: `Bearer ${session.access_token}` } })
      .then((r) => r.json())
      .then((json) => {
        setFilas(json.filas || []);
        setAviso(json.proximamente ? "Falta la clave de servicio: el historial no se puede leer." : "");
      })
      .catch(() => setAviso("No se ha podido cargar el historial."));
  }, [session?.access_token, estado, tipo]);

  return (
    <AdminLayout>
      <div className="text-white space-y-5">
        <div>
          <h1 className="text-2xl font-extrabold text-white">Destacados contratados</h1>
          <p className="mt-1 text-sm text-white/60">
            Historial de plazas regionales y nacionales reservadas o activas.
          </p>
        </div>

        {aviso && (
          <div className="rounded-2xl border border-amber-400/25 bg-amber-500/10 px-4 py-3 text-sm text-amber-200">
            {aviso}
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          <select
            className="min-h-11 rounded-xl border border-white/15 bg-[#111827] px-3 py-2 text-sm text-white outline-none focus:border-accent/60"
            value={estado}
            onChange={(e) => setEstado(e.target.value)}
          >
            <option value="" className="bg-[#111827] text-white">Todos los estados</option>
            {["reservado", "pagado", "activo", "expirado", "cancelado"].map((op) => (
              <option key={op} value={op} className="bg-[#111827] text-white">{op}</option>
            ))}
          </select>
          <select
            className="min-h-11 rounded-xl border border-white/15 bg-[#111827] px-3 py-2 text-sm text-white outline-none focus:border-accent/60"
            value={tipo}
            onChange={(e) => setTipo(e.target.value)}
          >
            <option value="" className="bg-[#111827] text-white">Regional y nacional</option>
            <option value="regional" className="bg-[#111827] text-white">Regional</option>
            <option value="nacional" className="bg-[#111827] text-white">Nacional</option>
          </select>
        </div>

        <div className="overflow-x-auto rounded-2xl border border-white/10 bg-white/[0.04] p-4">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-white/60">
                <th className="py-2 pr-4">Negocio</th>
                <th className="py-2 pr-4">Tipo</th>
                <th className="py-2 pr-4">Ámbito</th>
                <th className="py-2 pr-4">Estado</th>
                <th className="py-2 pr-4">Importe</th>
                <th className="py-2">Fin</th>
              </tr>
            </thead>
            <tbody>
              {filas.map((fila) => (
                <tr key={fila.id} className="border-t border-white/10 text-white/90">
                  <td className="py-2.5 pr-4">
                    {nombreDe(fila)}
                    <br />
                    <span className="text-xs text-white/55">{fila.email}</span>
                  </td>
                  <td className="py-2.5 pr-4 capitalize">{fila.tipo}</td>
                  <td className="py-2.5 pr-4">
                    {fila.tipo === "nacional" ? "España" : fila.comunidad}
                    <br />
                    <span className="text-xs text-white/55">{fila.categoria}</span>
                  </td>
                  <td className="py-2.5 pr-4">
                    {fila.estado}
                    {fila.error ? <span className="block text-xs text-amber-200">{fila.error}</span> : null}
                  </td>
                  <td className="py-2.5 pr-4">{etiquetaPrecio(fila.importe)}</td>
                  <td className="py-2.5">{fila.fin ? fila.fin.slice(0, 10) : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {!filas.length && !aviso && (
            <p className="py-6 text-center text-sm text-white/65">Todavía no hay contrataciones.</p>
          )}
        </div>
      </div>
    </AdminLayout>
  );
}
