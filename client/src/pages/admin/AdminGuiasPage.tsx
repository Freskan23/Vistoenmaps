import { useEffect, useMemo, useState } from "react";
import AdminLayout from "@/components/AdminLayout";
import { categorias } from "@/data";
import { supabase } from "@/lib/supabase";
import type { Negocio } from "@/data/types";

type Guia = { id: string; slug: string; titulo: string; entradilla: string; cuerpo: string; estado: string; sector?: string; ciudad?: string };

export default function AdminGuiasPage() {
  const [sector, setSector] = useState("cerrajeros");
  const [ciudad, setCiudad] = useState("");
  const [lista, setLista] = useState<Negocio[]>([]);
  const [elegidos, setElegidos] = useState<string[]>([]);
  const [guia, setGuia] = useState<Guia | null>(null);
  const [archivo, setArchivo] = useState<Guia[]>([]);
  const [aviso, setAviso] = useState("");

  const ciudades = useMemo(() => [...new Set(lista.map((n) => n.ciudad_slug))].sort(), [lista]);
  const delLugar = lista.filter((n) => n.ciudad_slug === ciudad).sort((a, b) => Number(b.destacado || b.super_destacado) - Number(a.destacado || a.super_destacado));

  async function token() {
    const { data } = await supabase.auth.getSession();
    return data.session?.access_token || "";
  }
  async function pedir(body: Record<string, unknown>) {
    const res = await fetch("/api/guias", { method: "POST", headers: { "content-type": "application/json", Authorization: `Bearer ${await token()}` }, body: JSON.stringify(body) });
    return res.json();
  }

  useEffect(() => {
    void fetch(`/datos/${sector}.json`).then((r) => r.json()).then((j) => setLista(Array.isArray(j) ? j : [])).catch(() => setLista([]));
  }, [sector]);
  useEffect(() => { void pedir({ accion: "listar" }).then((j) => setArchivo(j.guias || [])); }, []);

  return (
    <AdminLayout>
      <div className="max-w-3xl space-y-4">
        <h1 className="text-2xl font-extrabold">Guías locales</h1>
        <p className="text-sm text-slate-600">El borrador solo usa datos de las fichas. No se publica hasta que pulses Publicar. Si falta la clave de OpenAI, el botón lo dice.</p>
        <label className="block text-sm">Sector
          <select className="mt-1 w-full border rounded-lg p-2" value={sector} onChange={(e) => { setSector(e.target.value); setCiudad(""); setElegidos([]); }}>
            {categorias.map((c) => <option key={c.slug} value={c.slug}>{c.nombre}</option>)}
          </select>
        </label>
        <label className="block text-sm">Ciudad
          <select className="mt-1 w-full border rounded-lg p-2" value={ciudad} onChange={(e) => { setCiudad(e.target.value); setElegidos([]); }}>
            <option value="">Elige</option>
            {ciudades.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </label>
        <ul className="max-h-64 overflow-auto rounded-xl border bg-white p-2 text-sm">
          {delLugar.map((n) => (
            <li key={n.slug}>
              <label className="flex gap-2 py-1"><input type="checkbox" checked={elegidos.includes(n.slug)} onChange={() => setElegidos((v) => v.includes(n.slug) ? v.filter((s) => s !== n.slug) : [...v, n.slug].slice(0, 8))} />{n.nombre}{n.destacado || n.super_destacado ? " · destacado" : ""}</label>
            </li>
          ))}
        </ul>
        <button type="button" className="rounded-full bg-[#1B4965] text-white px-4 py-2 text-sm" onClick={async () => {
          setAviso("Generando…");
          const json = await pedir({ accion: "generar", sector, ciudad, slugs: elegidos });
          if (json.error === "falta OPENAI_API_KEY") setAviso("Falta OPENAI_API_KEY en Vercel.");
          else if (json.guia) { setGuia(json.guia); setAviso("Borrador creado."); }
          else setAviso(json.error || "No se ha podido generar.");
        }}>Generar borrador</button>
        {aviso && <p className="text-sm">{aviso}</p>}
        {guia && (
          <form className="space-y-2 rounded-2xl bg-white p-4" onSubmit={(e) => e.preventDefault()}>
            <input className="w-full border rounded-lg p-2" value={guia.titulo} onChange={(e) => setGuia({ ...guia, titulo: e.target.value })} />
            <textarea className="w-full border rounded-lg p-2" rows={3} value={guia.entradilla} onChange={(e) => setGuia({ ...guia, entradilla: e.target.value })} />
            <textarea className="w-full border rounded-lg p-2" rows={12} value={guia.cuerpo} onChange={(e) => setGuia({ ...guia, cuerpo: e.target.value })} />
            <div className="flex gap-2">
              {(["borrador", "aprobado", "publicado"] as const).map((estado) => (
                <button key={estado} type="button" className="rounded-full border px-3 py-1 text-sm" onClick={async () => {
                  const json = await pedir({ accion: "guardar", id: guia.id, titulo: guia.titulo, entradilla: guia.entradilla, cuerpo: guia.cuerpo, estado });
                  if (json.guia) { setGuia({ ...guia, ...json.guia }); setAviso(estado === "publicado" ? `Publicada en /guias/${json.guia.slug}` : `Estado: ${estado}`); }
                }}>{estado === "publicado" ? "Publicar" : estado === "aprobado" ? "Aprobar" : "Guardar borrador"}</button>
              ))}
            </div>
          </form>
        )}
        <ul className="text-sm space-y-1">
          {archivo.map((g) => <li key={g.id}>{g.estado}: {g.estado === "publicado" ? <a href={`/guias/${g.slug}`}>{g.titulo}</a> : g.titulo}</li>)}
        </ul>
      </div>
    </AdminLayout>
  );
}
