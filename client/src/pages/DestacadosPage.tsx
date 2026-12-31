import { useEffect, useState } from "react";
import { Link } from "wouter";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import SEOHead from "@/components/SEOHead";
import { TEXTO_IVA, TITULAR, PRECIOS_SEMANALES, FIN_TARIFA_FUNDADOR_MS } from "@/lib/destacadosContrato";

function useTarifaFundadorTerminada(): boolean {
  const [terminada, setTerminada] = useState(() => Date.now() >= FIN_TARIFA_FUNDADOR_MS);
  useEffect(() => {
    if (terminada) return;
    const t = window.setInterval(() => {
      if (Date.now() >= FIN_TARIFA_FUNDADOR_MS) setTerminada(true);
    }, 1000);
    return () => window.clearInterval(t);
  }, [terminada]);
  return terminada;
}

const botonPrimario =
  "inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-[#1B4965] px-5 py-3 text-center text-base font-semibold text-white transition-colors hover:bg-[#143950] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B4965] sm:w-auto";
const botonSecundario =
  "inline-flex min-h-12 w-full items-center justify-center rounded-xl border border-[#1B4965] bg-white px-5 py-3 text-center text-base font-semibold text-[#1B4965] transition-colors hover:bg-[#eef3f7] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B4965] sm:w-auto";

export default function DestacadosPage() {
  const terminada = useTarifaFundadorTerminada();

  return (
    <div className="min-h-screen flex flex-col bg-[#fafaf7]">
      <SEOHead
        title="Destaca tu negocio | Visto en Maps"
        description={
          terminada
            ? "Destacados por semanas: 8 € por código postal, 15 € por ciudad, 25 € por comunidad autónoma y 80 € en toda España. Precios sin IVA."
            : "Tarifa Fundador del Destacado regional: 50 €/año por 1 ficha o Pack Agencias de 5 fichas por 199 €/año, hasta el 31 de diciembre de 2026. Después, Destacados por semanas. Sin IVA."
        }
        canonical="https://vistoenmaps.com/destacados"
      />
      <Header />
      <main className="container py-10 md:py-14 flex-1">
        <div className="max-w-3xl mx-auto">
          <h1 className="text-3xl md:text-5xl font-semibold tracking-tight text-[#102e45]">Destaca tu ficha</h1>
          <p className="mt-4 text-lg leading-relaxed text-slate-700">
            Tu negocio sale el primero y marcado como destacado en su categoría, con enlace directo a tu web.
          </p>

          {terminada ? (
            <section className="mt-8" aria-labelledby="tarifas-semanales">
              <h2 id="tarifas-semanales" className="text-xl font-semibold text-[#102e45]">Destacados por semanas</h2>
              <p className="mt-3 font-medium text-[#102e45]">Los Destacados semanales tienen 1 sola plaza exclusiva por categoría y zona, en cada nivel: código postal, ciudad, comunidad autónoma y toda España.</p>
              <p className="mt-2 text-slate-700">Elige el alcance del destacado. Precios sin IVA. Los Destacados semanales se renuevan automáticamente cada semana. Para detener las siguientes renovaciones, escribe a hola@vistoenmaps.com.</p>
              <ul className="mt-4 divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white">
                {PRECIOS_SEMANALES.map((p) => (
                  <li key={p.id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:gap-6">
                    <div className="flex flex-1 items-baseline justify-between gap-4">
                      <span className="text-slate-700">{p.ambito}</span>
                      <span className="whitespace-nowrap text-xl font-semibold text-[#102e45]">{p.precio}</span>
                    </div>
                    <div className="sm:w-72 sm:shrink-0">
                      <a href={p.urlPago} target="_blank" rel="noopener noreferrer" className={botonPrimario.replace("whitespace-nowrap", "whitespace-normal").replace("sm:w-auto", "sm:w-full")}>{p.accion}</a>
                    </div>
                  </li>
                ))}
              </ul>
              <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                <Link href="/contacto" className={botonSecundario}>Solicitar un destacado</Link>
              </div>
              <p className="mt-3 text-sm text-slate-600">
                También puedes escribirnos a{" "}
                <a href="mailto:hola@vistoenmaps.com" className="font-medium text-[#1B4965] underline underline-offset-2">hola@vistoenmaps.com</a>{" "}
                y te confirmamos la disponibilidad en tu categoría y zona.
              </p>
            </section>
          ) : (
            <section className="mt-8" aria-labelledby="tarifa-fundador">
              <h2 id="tarifa-fundador" className="text-xl font-semibold text-[#102e45]">Tarifa Fundador, hasta el 31 de diciembre a las 23:59</h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div className="rounded-2xl border-2 border-[#1B4965] bg-white p-5">
                  <p className="font-semibold text-[#102e45]">Tarifa Fundador</p>
                  <p className="mt-1 text-sm text-slate-600">1 ficha destacada regional</p>
                  <p className="mt-3 text-3xl font-semibold text-[#102e45]">50 €<span className="text-base font-medium">/año</span> <span className="text-sm font-normal text-slate-500">sin IVA</span></p>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-white p-5">
                  <p className="font-semibold text-[#102e45]">Pack Agencias</p>
                  <p className="mt-1 text-sm text-slate-600">5 fichas destacadas regionales</p>
                  <p className="mt-3 text-3xl font-semibold text-[#102e45]">199 €<span className="text-base font-medium">/año</span> <span className="text-sm font-normal text-slate-500">sin IVA</span></p>
                </div>
              </div>
              <p className="mt-3 text-sm text-slate-600">Pago único anual, sin renovación automática. Hora de Madrid.</p>
              <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                <Link href="/oferta-fundador" className={botonPrimario}>Ver la Tarifa Fundador</Link>
              </div>

              <div className="mt-10">
                <h2 className="text-xl font-semibold text-[#102e45]">Desde el 1 de enero de 2027, por semanas</h2>
                <dl className="mt-4 divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white">
                  {PRECIOS_SEMANALES.map((p) => (
                    <div key={p.id} className="flex items-baseline justify-between gap-4 px-5 py-4">
                      <dt className="text-slate-700">{p.ambito}</dt>
                      <dd className="text-xl font-semibold text-[#102e45] whitespace-nowrap">{p.precio}</dd>
                    </div>
                  ))}
                </dl>
                <p className="mt-2 text-sm text-slate-600">Precios sin IVA. Los Destacados semanales tienen 1 sola plaza exclusiva por categoría y zona, en cada nivel: código postal, ciudad, comunidad autónoma y toda España.</p>
              </div>
            </section>
          )}

          <p className="mt-8 text-sm text-slate-600">{TEXTO_IVA}</p>
          <p className="mt-2 text-xs text-slate-500">{TITULAR.nombre} · EIN {TITULAR.ein} · {TITULAR.direccion} · {TITULAR.email}</p>
          <p className="mt-3 text-sm"><Link href="/condiciones-contratacion" className="underline">Condiciones de contratación</Link> · <Link href="/cancelaciones" className="underline">Cancelaciones</Link></p>
        </div>
      </main>
      <Footer />
    </div>
  );
}
