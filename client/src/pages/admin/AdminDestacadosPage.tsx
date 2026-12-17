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
      <div className="text-white space-y-4">
        <h1 className="text-2xl font-extrabold">Destacados contratados</h1>
        {aviso && <p className="text-amber-200">{aviso}</p>}
        <div className="flex gap-2">
          <select className="bg-white/10 rounded-lg px-3 py-2" value={estado} onChange={(e) => setEstado(e.target.value)}>
            <option value="">Todos los estados</option>
            {["reservado", "pagado", "activo", "expirado", "cancelado"].map((op) => <option key={op} value={op}>{op}</option>)}
          </select>
          <select className="bg-white/10 rounded-lg px-3 py-2" value={tipo} onChange={(e) => setTipo(e.target.value)}>
            <option value="">Regional y nacional</option>
            <option value="regional">Regional</option>
            <option value="nacional">Nacional</option>
          </select>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr className="text-left text-white/60"><th className="py-2">Negocio</th><th>Tipo</th><th>Ámbito</th><th>Estado</th><th>Importe</th><th>Fin</th></tr></thead>
            <tbody>
              {filas.map((fila) => (
                <tr key={fila.id} className="border-t border-white/10">
                  <td className="py-2">{nombreDe(fila)}<br /><span className="text-white/50">{fila.email}</span></td>
                  <td>{fila.tipo}</td>
                  <td>{fila.tipo === "nacional" ? "España" : fila.comunidad}<br /><span className="text-white/50">{fila.categoria}</span></td>
                  <td>{fila.estado}{fila.error ? <span className="block text-amber-200">{fila.error}</span> : null}</td>
                  <td>{etiquetaPrecio(fila.importe)}</td>
                  <td>{fila.fin ? fila.fin.slice(0, 10) : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {!filas.length && !aviso && <p className="text-white/70 mt-3">Todavía no hay contrataciones.</p>}
        </div>
      </div>
    </AdminLayout>
  );
}
