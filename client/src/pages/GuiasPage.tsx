import { useEffect, useState } from "react";
import { Link } from "wouter";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import SEOHead from "@/components/SEOHead";

type Guia = { slug: string; titulo: string; entradilla: string; sector: string; ciudad: string };

export default function GuiasPage() {
  const [guias, setGuias] = useState<Guia[]>([]);
  useEffect(() => {
    void fetch("/api/guias").then((r) => r.json()).then((j) => setGuias(j.guias || [])).catch(() => setGuias([]));
  }, []);
  return (
    <div className="min-h-screen bg-[#fafaf7] flex flex-col">
      <SEOHead title="Guías locales" description="Guías locales publicadas a partir de fichas reales de Visto en Maps." canonical="https://vistoenmaps.com/guias" />
      <Header />
      <main className="container py-8 flex-1 max-w-3xl">
        <h1 className="text-2xl font-extrabold">Guías locales</h1>
        <p className="text-sm text-slate-600 mt-1">Solo aparecen las guías aprobadas y publicadas.</p>
        <ul className="mt-6 space-y-4">
          {guias.map((g) => (
            <li key={g.slug} className="rounded-2xl bg-white p-4 shadow-sm">
              <a className="font-bold text-[#1B4965]" href={`/guias/${g.slug}`}>{g.titulo}</a>
              <p className="text-sm mt-1">{g.entradilla}</p>
              <p className="text-xs text-slate-500 mt-2"><Link href={`/${g.sector}/${g.ciudad}`}>{g.sector} en {g.ciudad}</Link></p>
            </li>
          ))}
          {!guias.length && <li>Todavía no hay guías publicadas.</li>}
        </ul>
      </main>
      <Footer />
    </div>
  );
}
