import { useEffect, useState } from "react";
import AdminLayout from "@/components/AdminLayout";
import { supabase } from "@/lib/supabase";

type Lead = { id: string; creado_at: string; ruta: string; nombre: string; email: string; telefono: string; mensaje: string; estado: string };
const ESTADOS = ["nuevo", "enviado", "respondido", "ganado", "perdido"];

export default function AdminLeadsPage() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [nota, setNota] = useState("");
  useEffect(() => {
    void (async () => {
      const { data } = await supabase.auth.getSession();
      const res = await fetch("/api/leads", { headers: { Authorization: `Bearer ${data.session?.access_token || ""}` } });
      const json = await res.json();
      setLeads(json.leads || []);
      setNota(json.nota || "");
    })();
  }, []);
  async function cambiar(id: string, estado: string) {
    const { data } = await supabase.auth.getSession();
    await fetch("/api/leads", { method: "POST", headers: { "content-type": "application/json", Authorization: `Bearer ${data.session?.access_token || ""}` }, body: JSON.stringify({ accion: "estado", id, estado }) });
    setLeads((v) => v.map((l) => l.id === id ? { ...l, estado } : l));
  }
  return (
    <AdminLayout>
      <h1 className="text-2xl font-extrabold">Solicitudes de presupuesto</h1>
      <p className="text-sm text-slate-600 mt-1">{nota}</p>
      <ul className="mt-4 space-y-3">
        {leads.map((l) => (
          <li key={l.id} className="rounded-xl bg-white p-3 text-sm shadow-sm">
            <p className="font-bold">{l.nombre} · {l.estado}</p>
            <p>{l.email} · {l.telefono}</p>
            <p className="text-slate-600">{l.mensaje}</p>
            <p className="text-xs">{l.ruta}</p>
            <select className="mt-2 border rounded p-1" value={l.estado} onChange={(e) => cambiar(l.id, e.target.value)}>
              {ESTADOS.map((e) => <option key={e}>{e}</option>)}
            </select>
          </li>
        ))}
        {!leads.length && <li>No hay solicitudes.</li>}
      </ul>
    </AdminLayout>
  );
}
