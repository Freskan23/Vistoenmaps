import { Link } from "wouter";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import SEOHead from "@/components/SEOHead";
import { TEXTO_IVA, TITULAR } from "@/lib/destacadosContrato";

const STRIPE_FUNDADOR = "https://buy.stripe.com/3cI3cu4X37Mb98D9nq6g80v";
const STRIPE_AGENCIAS = "https://buy.stripe.com/dRm5kC89f6I770v2Z26g80w";

const botonPrimario =
  "inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-[#1B4965] px-4 py-3 text-center text-base font-semibold text-white transition-colors hover:bg-[#143950] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B4965] sm:w-auto";
const botonSecundario =
  "inline-flex min-h-12 w-full items-center justify-center rounded-xl border border-[#1B4965] bg-white px-4 py-3 text-center text-base font-semibold text-[#1B4965] transition-colors hover:bg-[#eef3f7] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B4965] sm:w-auto";

const incluye = [
  ["Posición prioritaria", "Tu ficha queda fijada la primera en los listados de tu categoría dentro de tu comunidad autónoma."],
  ["Distintivo de Negocio Destacado", "La ficha aparece marcada como destacada, así que se distingue del resto del listado."],
  ["Enlace directo a tu web", "El enlace a tu web se puede seguir, sin pasar por intermediarios."],
  ["Acceso directo a tu contacto", "Quien te encuentra puede llamar o escribirte desde la propia ficha."],
  ["Presencia donde rastrean Google y la IA", "Tu ficha va primero en páginas que rastrean Google y los buscadores de IA como ChatGPT, Perplexity y Gemini."],
];

const pasos = [
  ["Pagas una vez en Stripe", "Pago único anual con tarjeta o Bizum, en una página de pago segura de Stripe. No hay suscripción ni cargos automáticos."],
  ["Te confirmamos por correo", "Te escribimos desde hola@vistoenmaps.com para verificar tu ficha (o las 5 fichas del Pack Agencias) y comprobar que la plaza sigue libre en tu comunidad y categoría."],
  ["Activamos tu destacado", "Tu ficha queda destacada durante 12 meses completos desde la activación."],
];

const preguntas: [string, string][] = [
  [
    "¿Qué pasa cuando termina el año?",
    "El destacado caduca y tu ficha vuelve a su posición normal en el listado. No se te cobra nada más. Si quieres seguir otro año, lo contratas de nuevo al precio vigente en ese momento.",
  ],
  [
    "¿Cómo funciona la factura sin IVA?",
    "La factura la emite PANOJITO LLC, una entidad de Estados Unidos que no repercute el IVA español. Pagas exactamente 50 € o 199 €, sin impuestos añadidos. En el pago se piden tus datos de facturación (empresa, NIF y dirección) y Stripe emite la factura con ellos.",
  ],
  [
    "¿La plaza cubre toda mi comunidad autónoma?",
    "Sí. El destacado regional fija tu ficha la primera en tu categoría en toda tu comunidad autónoma, no solo en tu ciudad o barrio.",
  ],
  [
    "¿Y si todavía no tengo ficha publicada?",
    "Puedes darla de alta gratis en vistoenmaps.com/alta o escribirnos a hola@vistoenmaps.com. La ficha tiene que estar aprobada antes de activar el destacado, y lo resolvemos contigo en el correo de confirmación.",
  ],
  [
    "¿Cómo indico las 5 fichas del Pack Agencias?",
    "Después del pago te escribimos desde hola@vistoenmaps.com. Respóndenos con las 5 fichas (nombre y enlace de cada una) y comprobamos que cada plaza esté libre en su categoría y comunidad.",
  ],
  [
    "¿Puedo pedir la devolución?",
    "Antes de pagar puedes abandonar el proceso sin ningún cargo. Una vez activado el destacado no hay devolución, y el año contratado sigue hasta su fecha de fin. Lo tienes detallado en la política de cancelaciones.",
  ],
];

export default function OfertaFundadorPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#fafaf7] text-slate-800">
      <SEOHead
        title="Oferta Fundador: Negocio Destacado regional | Visto en Maps"
        description="Negocio Destacado regional en Visto en Maps con Tarifa Fundador: 50 €/año por 1 ficha o Pack Agencias de 5 fichas por 199 €/año. Sin IVA y sin renovación automática."
        canonical="https://vistoenmaps.com/oferta-fundador"
        robots="noindex,follow"
      />
      <Header />
      <main className="flex-1">
        {/* Primer pantallazo */}
        <section className="container pt-8 pb-10 md:pt-14 md:pb-16">
          <div className="max-w-3xl">
            <h1 className="text-[2rem] leading-[1.15] font-bold tracking-tight text-[#102e45] md:text-5xl md:leading-[1.1] [text-wrap:balance]">
              Tu negocio, el primero de su categoría en toda tu comunidad autónoma
            </h1>
            <p className="mt-4 text-lg leading-relaxed text-slate-700 md:mt-5 md:text-xl">
              Con el Negocio Destacado regional, tu ficha queda fijada la primera y marcada como destacada en su categoría dentro de toda tu comunidad, con enlace directo a tu web y acceso inmediato a tu contacto. Así refuerzas tu visibilidad en Google y en las respuestas de buscadores de IA como ChatGPT, Perplexity y Gemini.
            </p>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row md:mt-8">
              <a href="#tarifas" className={botonPrimario}>Ver tarifas de lanzamiento</a>
              <a href="#como-funciona" className={botonSecundario}>Cómo funciona tras el pago</a>
            </div>
            <p className="mt-4 text-sm text-slate-600">
              Tarifa Fundador: 50 €/año por 1 ficha. Pack Agencias: 199 €/año por 5 fichas. Pago único, sin IVA y sin renovación automática.
            </p>
          </div>
        </section>

        {/* Exclusividad */}
        <section className="border-y border-slate-200 bg-white">
          <div className="container py-10 md:py-14">
            <div className="max-w-3xl">
              <h2 className="text-2xl font-semibold text-[#102e45] md:text-3xl">Una sola plaza por categoría y comunidad</h2>
              <p className="mt-4 leading-relaxed text-slate-700">
                Solo existe <strong className="font-semibold text-[#102e45]">1 plaza regional por categoría y comunidad autónoma</strong>. Cuando se ocupa en tu comunidad y tu categoría, queda cerrada para el resto de competidores durante todo el año: ellos siguen en el listado normal y tu ficha sigue la primera.
              </p>
              <p className="mt-3 leading-relaxed text-slate-700">
                Además, si hay un destacado nacional vigente en esa categoría, no se admiten destacados regionales mientras dure, y al revés.
              </p>
            </div>
          </div>
        </section>

        {/* Tarifas */}
        <section id="tarifas" className="container scroll-mt-20 py-10 md:py-16">
          <div className="max-w-3xl">
            <h2 className="text-2xl font-semibold text-[#102e45] md:text-3xl">Tarifas de lanzamiento</h2>
            <p className="mt-3 leading-relaxed text-slate-700">Pago único anual, sin IVA y sin renovación automática. Eliges la opción que encaja con tu caso y pagas en Stripe.</p>
          </div>
          <div className="mt-6 grid gap-4 md:mt-8 md:grid-cols-2 md:gap-6 lg:max-w-5xl">
            <article className="flex flex-col rounded-2xl border-2 border-[#1B4965] bg-white p-6 md:p-8">
              <h3 className="text-xl font-semibold text-[#102e45]">Tarifa Fundador</h3>
              <p className="mt-1 text-slate-600">1 ficha destacada regional</p>
              <p className="mt-5 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <span className="text-4xl font-bold text-[#102e45]">50 €<span className="text-xl font-semibold">/año</span></span>
                <span className="text-slate-500">sin IVA</span>
              </p>
              <p className="mt-1 text-sm text-slate-600">Tarifa general: <s>100 €/año</s></p>
              <ul className="mt-5 space-y-2 text-slate-700">
                <li>Para un negocio que quiere la plaza de su categoría en su comunidad.</li>
                <li>12 meses de destacado desde la activación.</li>
                <li>Sin permanencia ni renovación automática.</li>
              </ul>
              <div className="mt-6 pt-2 md:mt-auto md:pt-8">
                <a href={STRIPE_FUNDADOR} target="_blank" rel="noopener noreferrer" className={botonPrimario + " whitespace-nowrap sm:w-full"}>
                  Activar Tarifa Fundador, 50 €/año
                </a>
                <p className="mt-2 text-center text-xs text-slate-500">Pago seguro en Stripe. Se abre en una pestaña nueva.</p>
              </div>
            </article>

            <article className="flex flex-col rounded-2xl border border-slate-200 bg-white p-6 md:p-8">
              <h3 className="text-xl font-semibold text-[#102e45]">Pack Agencias</h3>
              <p className="mt-1 text-slate-600">5 fichas destacadas regionales</p>
              <p className="mt-5 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <span className="text-4xl font-bold text-[#102e45]">199 €<span className="text-xl font-semibold">/año</span></span>
                <span className="text-slate-500">sin IVA</span>
              </p>
              <p className="mt-1 text-sm text-slate-600">39,80 €/año por ficha, frente a 500 €/año por 5 fichas en tarifa general</p>
              <ul className="mt-5 space-y-2 text-slate-700">
                <li>Para agencias SEO y de marketing que gestionan varios clientes.</li>
                <li>Cada ficha ocupa su propia plaza, respetando la regla de 1 plaza regional por categoría y comunidad autónoma.</li>
                <li>Sin permanencia ni renovación automática.</li>
              </ul>
              <div className="mt-6 pt-2 md:mt-auto md:pt-8">
                <a href={STRIPE_AGENCIAS} target="_blank" rel="noopener noreferrer" className={botonSecundario + " whitespace-nowrap sm:w-full"}>
                  Contratar Pack Agencias, 199 €/año
                </a>
                <p className="mt-2 text-center text-xs text-slate-500">Pago seguro en Stripe. Se abre en una pestaña nueva.</p>
              </div>
            </article>
          </div>
        </section>

        {/* Qué incluye */}
        <section className="border-y border-slate-200 bg-white">
          <div className="container py-10 md:py-14">
            <div className="max-w-3xl">
              <h2 className="text-2xl font-semibold text-[#102e45] md:text-3xl">Qué incluye la plaza destacada</h2>
              <dl className="mt-6 divide-y divide-slate-200 border-y border-slate-200">
                {incluye.map(([titulo, texto]) => (
                  <div key={titulo} className="grid gap-1 py-4 md:grid-cols-[240px_1fr] md:gap-6">
                    <dt className="font-semibold text-[#102e45]">{titulo}</dt>
                    <dd className="leading-relaxed text-slate-700">{texto}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </section>

        {/* Cómo funciona */}
        <section id="como-funciona" className="container scroll-mt-20 py-10 md:py-14">
          <div className="max-w-3xl">
            <h2 className="text-2xl font-semibold text-[#102e45] md:text-3xl">Qué pasa después del pago</h2>
            <ol className="mt-6 space-y-6">
              {pasos.map(([titulo, texto], i) => (
                <li key={titulo} className="flex gap-4">
                  <span aria-hidden="true" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#1B4965] text-sm font-semibold text-white">{i + 1}</span>
                  <div>
                    <h3 className="font-semibold text-[#102e45]">{titulo}</h3>
                    <p className="mt-1 leading-relaxed text-slate-700">{texto}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Transparencia */}
        <section className="border-y border-slate-200 bg-white">
          <div className="container py-10 md:py-14">
            <div className="max-w-3xl">
              <h2 className="text-2xl font-semibold text-[#102e45] md:text-3xl">Condiciones claras antes de pagar</h2>
              <div className="mt-6 space-y-5">
                <div>
                  <h3 className="font-semibold text-[#102e45]">Quién factura</h3>
                  <p className="mt-1 leading-relaxed text-slate-700">
                    La facturación corre a cargo de {TITULAR.nombre}. El importe final es sin IVA: pagas exactamente 50 € o 199 €, sin impuestos añadidos.
                  </p>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{TEXTO_IVA}</p>
                </div>
                <div>
                  <h3 className="font-semibold text-[#102e45]">Pago único, sin renovación</h3>
                  <p className="mt-1 leading-relaxed text-slate-700">Pagas una vez por el año. No hay renovación automática ni permanencias.</p>
                </div>
                <div>
                  <h3 className="font-semibold text-[#102e45]">Cancelación y devoluciones</h3>
                  <p className="mt-1 leading-relaxed text-slate-700">
                    Una vez activado el destacado no hay devolución. Puedes leer el detalle en las{" "}
                    <Link href="/condiciones-contratacion" className="font-medium text-[#1B4965] underline underline-offset-2">condiciones de contratación</Link>{" "}
                    y en la{" "}
                    <Link href="/cancelaciones" className="font-medium text-[#1B4965] underline underline-offset-2">política de cancelaciones</Link>.
                  </p>
                </div>
                <div>
                  <h3 className="font-semibold text-[#102e45]">Dudas antes de contratar</h3>
                  <p className="mt-1 leading-relaxed text-slate-700">
                    Escríbenos a{" "}
                    <a href="mailto:hola@vistoenmaps.com" className="font-medium text-[#1B4965] underline underline-offset-2">hola@vistoenmaps.com</a>{" "}
                    y te respondemos por correo.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Preguntas frecuentes */}
        <section className="container py-10 md:py-14">
          <div className="max-w-3xl">
            <h2 className="text-2xl font-semibold text-[#102e45] md:text-3xl">Preguntas frecuentes</h2>
            <div className="mt-6 divide-y divide-slate-200 border-y border-slate-200">
              {preguntas.map(([pregunta, respuesta]) => (
                <details key={pregunta} className="group py-4">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold text-[#102e45] [&::-webkit-details-marker]:hidden">
                    {pregunta}
                    <span aria-hidden="true" className="shrink-0 text-xl font-normal leading-none text-slate-500 group-open:hidden">+</span>
                    <span aria-hidden="true" className="hidden shrink-0 text-xl font-normal leading-none text-slate-500 group-open:inline">−</span>
                  </summary>
                  <p className="mt-3 leading-relaxed text-slate-700">{respuesta}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* Cierre */}
        <section className="border-t border-slate-200 bg-white">
          <div className="container py-10 md:py-14">
            <div className="max-w-3xl">
              <h2 className="text-2xl font-semibold text-[#102e45] md:text-3xl">Reserva la plaza de tu categoría</h2>
              <p className="mt-3 leading-relaxed text-slate-700">Cuando la plaza de tu categoría en tu comunidad se ocupa, queda cerrada el resto del año.</p>
              <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                <a href={STRIPE_FUNDADOR} target="_blank" rel="noopener noreferrer" className={botonPrimario}>Activar Tarifa Fundador, 50 €/año</a>
                <a href={STRIPE_AGENCIAS} target="_blank" rel="noopener noreferrer" className={botonSecundario}>Contratar Pack Agencias, 199 €/año</a>
              </div>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
