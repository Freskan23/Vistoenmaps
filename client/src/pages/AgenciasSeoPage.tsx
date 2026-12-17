import Header from "@/components/Header";
import Footer from "@/components/Footer";
import SEOHead from "@/components/SEOHead";

export default function AgenciasSeoPage() {
  return (
    <div className="min-h-screen bg-[#fafaf7] flex flex-col">
      <SEOHead title="Para agencias SEO" description="Exclusividad, enlace hacia la web del cliente y reventa para agencias." canonical="https://vistoenmaps.com/agencias-seo" />
      <Header />
      <main className="container py-10 max-w-3xl flex-1">
        <h1 className="text-3xl font-extrabold text-[#12303f]">Visto en Maps para agencias</h1>
        <p className="mt-3 text-slate-700">Una ficha destacada puede enlazar a la web del cliente. La exclusividad por sector y zona se contrata en Destacados. La reventa a cuentas de agencia está en preparación.</p>
        <p className="mt-4 rounded-xl bg-amber-50 border border-amber-200 p-4 text-sm">Condiciones para agencias: [PENDIENTE]</p>
        <a href="/destacados" className="mt-6 inline-block rounded-full bg-[#1B4965] text-white px-5 py-2 font-semibold">Ver Destacados</a>
      </main>
      <Footer />
    </div>
  );
}
