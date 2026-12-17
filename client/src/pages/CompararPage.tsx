import { useEffect, useState } from "react";
import { Link, useSearch } from "wouter";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import SEOHead from "@/components/SEOHead";
import { valoracionVisible } from "@/lib/seo";
import { textoHorario } from "@/lib/destacados";
import type { Negocio } from "@/data/types";

type Indice = { n: string; s: string; c: string; i: string; b: string };

function celda(valor: string | null | undefined) {
  return valor && valor.trim() ? valor : "—";
}

export default function CompararPage() {
  const ids = [...new Set((new URLSearchParams(useSearch()).get("ids") || "").split(",").map((s) => s.trim()).filter(Boolean))].slice(0, 4);
  const [negocios, setNegocios] = useState<Negocio[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    let live = true;
    if (ids.length < 2) { setError("Elige entre 2 y 4 negocios."); return; }
    void (async () => {
      const indice = await fetch("/datos/indice-alta.json").then((r) => r.json()) as Indice[];
      const elegidos = ids.map((slug) => indice.find((f) => f.s === slug)).filter(Boolean) as Indice[];
      if (elegidos.length < 2) { if (live) setError("No hemos encontrado esas fichas."); return; }
      const categorias = [...new Set(elegidos.map((f) => f.c))];
      const listas = await Promise.all(categorias.map((c) => fetch(`/datos/${c}.json`).then((r) => r.json()).catch(() => []))) as Negocio[][];
      const todos = listas.flat();
      const fichas = elegidos.map((f) => todos.find((n) => n.slug === f.s && n.categoria_slug === f.c)).filter(Boolean) as Negocio[];
      if (live) setNegocios(fichas);
    })().catch(() => { if (live) setError("No se ha podido cargar la comparación."); });
    return () => { live = false; };
  }, [ids.join(",")]);

  const filas: { etiqueta: string; valor: (n: Negocio) => string }[] = [
    { etiqueta: "Valoración", valor: (n) => { const v = valoracionVisible(n.valoracion_media, n.num_resenas); return v ? `${String(v.nota).replace(".", ",")} / 5` : "Sin valoración publicada"; } },
    { etiqueta: "Reseñas", valor: (n) => { const v = valoracionVisible(n.valoracion_media, n.num_resenas); return v ? String(v.opiniones) : "—"; } },
    { etiqueta: "Servicios", valor: (n) => (n.servicios_destacados || []).slice(0, 8).join(", ") },
    { etiqueta: "Dirección", valor: (n) => n.direccion || "" },
    { etiqueta: "Horario", valor: (n) => textoHorario(n.horario) || (typeof n.horario === "string" ? n.horario : "") },
    { etiqueta: "Teléfono", valor: (n) => n.telefono || "" },
    { etiqueta: "Web", valor: (n) => n.web || "" },
  ];

  return (
    <div className="min-h-screen bg-[#fafaf7] flex flex-col">
      <SEOHead title="Comparar negocios" description="Comparación de fichas reales de Visto en Maps." canonical="https://vistoenmaps.com/comparar" />
      <Header />
      <main className="container py-8 flex-1">
        <h1 className="text-2xl font-extrabold text-[#12303f]">Comparar negocios</h1>
        <p className="text-sm text-slate-600 mt-1">Solo se muestran datos que ya están en la ficha. Si no hay valoración publicada, no se inventa.</p>
        {error && <p className="mt-4">{error}</p>}
        {negocios.length >= 2 && (
          <div className="mt-4 overflow-x-auto rounded-2xl bg-white shadow-sm">
            <table className="w-full text-sm">
              <thead>
                <tr>
                  <th className="p-3 text-left" />
                  {negocios.map((n) => (
                    <th key={n.slug} className="p-3 text-left min-w-48 align-bottom">
                      <Link className="text-[#1B4965] underline" href={`/${n.categoria_slug}/${n.ciudad_slug}/${n.barrio_slug}/${n.slug}`}>{n.nombre}</Link>
                      {n.destacado || n.super_destacado ? <span className="block text-[11px] uppercase text-amber-700">Destacado</span> : null}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filas.map((fila) => (
                  <tr key={fila.etiqueta} className="border-t border-slate-100">
                    <th className="p-3 text-left font-semibold text-slate-500">{fila.etiqueta}</th>
                    {negocios.map((n) => <td key={n.slug} className="p-3 whitespace-pre-wrap">{celda(fila.valor(n))}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
