import { Link } from "wouter";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import SEOHead from "@/components/SEOHead";

export default function ParaNegociosPage() {
  return (
    <div className="min-h-screen bg-[#fafaf7] flex flex-col">
      <SEOHead title="Para negocios" description="Da de alta tu ficha gratis o destaca tu negocio en Visto en Maps." canonical="https://vistoenmaps.com/para-negocios" />
      <Header />
      <main className="container py-10 max-w-3xl flex-1">
        <h1 className="text-3xl font-extrabold text-[#12303f]">Tu ficha, gratis. El destacado, si quieres más visibilidad.</h1>
        <p className="mt-3 text-slate-700">Reclamamos o creamos la ficha con los datos que nos das. No se publica hasta revisarla. Si quieres aparecer delante en tu sector, mira el plan Destacados.</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/alta" className="rounded-full bg-[#1B4965] text-white px-5 py-2 font-semibold">Alta gratuita</Link>
          <Link href="/destacados" className="rounded-full border border-[#1B4965] text-[#1B4965] px-5 py-2 font-semibold">Ver Destacados</Link>
        </div>
      </main>
      <Footer />
    </div>
  );
}
