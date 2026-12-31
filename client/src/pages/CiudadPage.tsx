/*
  DESIGN: Cartografia Urbana -- Ciudad Hub (Vibrant Edition)
  - Lists barrios/districts with business counts
  - Dramatic gradient hero with ambient orbs + dot grid + wave separator
  - Vibrant barrio cards with rotating color accents
*/
import { DestacadoNacionalEdu } from "@/components/ads/DestacadosEdu";

import { Link, useParams } from "wouter";
import { MapPin, ArrowRight, Users } from "lucide-react";
import {
  getCategoria,
} from "@/data";
import { useNegociosCategoria, useAllBarrios, useAllCiudades } from "@/hooks/useSupabaseNegocios";
import { esDestacado, listadoEnCiudad } from "@/lib/destacados";
import { cubreCiudad, distanciaEfectivaKm, esNegocioSab } from "@/lib/sab";
import NegocioCard from "@/components/NegocioCard";
import CompararBarra from "@/components/CompararBarra";
import LeadForm from "@/components/LeadForm";
import CategoryIcon from "@/components/CategoryIcon";
import Breadcrumb from "@/components/Breadcrumb";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import ParaAgencias from "@/components/ParaAgencias";
import EventosCiudad from "@/components/EventosCiudad";
import AdSlot from "@/components/ads/AdSlot";
import AnuncioCiudad from "@/components/ads/AnuncioCiudad";
import NotFound from "./NotFound";
import { motion } from "framer-motion";
import SEOHead from "@/components/SEOHead";
import { robotsDeCiudad } from "@shared/indexacion.mjs";

const CARD_ACCENTS = [
  { border: "hover:border-blue-400", bg: "group-hover:bg-blue-500/10", text: "text-blue-500", icon: "group-hover:text-blue-500", ring: "hover:ring-blue-400/20" },
  { border: "hover:border-emerald-400", bg: "group-hover:bg-emerald-500/10", text: "text-emerald-500", icon: "group-hover:text-emerald-500", ring: "hover:ring-emerald-400/20" },
  { border: "hover:border-violet-400", bg: "group-hover:bg-violet-500/10", text: "text-violet-500", icon: "group-hover:text-violet-500", ring: "hover:ring-violet-400/20" },
  { border: "hover:border-amber-400", bg: "group-hover:bg-amber-500/10", text: "text-amber-500", icon: "group-hover:text-amber-500", ring: "hover:ring-amber-400/20" },
  { border: "hover:border-rose-400", bg: "group-hover:bg-rose-500/10", text: "text-rose-500", icon: "group-hover:text-rose-500", ring: "hover:ring-rose-400/20" },
  { border: "hover:border-cyan-400", bg: "group-hover:bg-cyan-500/10", text: "text-cyan-500", icon: "group-hover:text-cyan-500", ring: "hover:ring-cyan-400/20" },
];

export default function CiudadPage() {
  const { categoria, ciudad } = useParams<{ categoria: string; ciudad: string }>();
  const cat = getCategoria(categoria);
  // Solo los negocios de ESTA categoria (~120 KB), no los 20.253.
  const { negocios: allNegocios, loaded } = useNegociosCategoria(categoria);
  const { allBarrios } = useAllBarrios();
  const { allCiudades } = useAllCiudades();

  const ciu = allCiudades.find((c) => c.slug === ciudad);

  if (!cat || !ciu) return <NotFound />;

  const destacadosCiudad = listadoEnCiudad(
    allNegocios.filter((n) => n.categoria_slug === cat.slug),
    ciu.slug,
  ).filter(esDestacado);

  // Solo barrios con negocios de esta categoria: nada de tarjetas con
  // "0 profesionales", que quedan rarisimas.
  const conteoPorBarrio: Record<string, number> = {};
  let totalNegocios = 0;
  for (const neg of allNegocios) {
    if (neg.categoria_slug === cat.slug && neg.ciudad_slug === ciu.slug) {
      conteoPorBarrio[neg.barrio_slug] = (conteoPorBarrio[neg.barrio_slug] || 0) + 1;
      totalNegocios++;
    }
  }
  const barriosData = allBarrios
    .filter((b) => b.ciudad_slug === ciu.slug && (conteoPorBarrio[b.slug] || 0) > 0)
    .sort((a, b) => (conteoPorBarrio[b.slug] || 0) - (conteoPorBarrio[a.slug] || 0));

  const sabsCobertura = allNegocios
    .filter(
      (n) =>
        n.categoria_slug === cat.slug &&
        esNegocioSab(n) &&
        n.ciudad_slug !== ciu.slug &&
        cubreCiudad(n, ciu),
    )
    .sort((a, b) =>
      ciu.coordenadas
        ? distanciaEfectivaKm(ciu.coordenadas, a) - distanciaEfectivaKm(ciu.coordenadas, b)
        : 0,
    );

  return (
    <div className="min-h-screen flex flex-col bg-[#fafaf7]">
      <SEOHead
        title={`${cat.nombre} en ${ciu.nombre} | Visto en Maps`}
        description={`Encuentra ${cat.nombre.toLowerCase()} en ${ciu.nombre}. ${totalNegocios} profesionales en ${barriosData.length} barrios. Directorio verificado en Google Maps.`}
        canonical={`https://vistoenmaps.com/${cat.slug}/${ciu.slug}`}
        robots={loaded ? robotsDeCiudad(totalNegocios) : null}
      />
      <Header />

      {/* Schema.org JSON-LD */}
      
      

      {/* City Hero -- dramatic gradient with ambient orbs + dot grid */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#0a1628] via-[#0f2035] to-[#142d45]">
        {/* City background image (faint) */}
        {ciu.imagen && (
          <>
            <div
              className="absolute inset-0 bg-cover bg-center opacity-10"
              style={{ backgroundImage: `url(${ciu.imagen})` }}
            />
            <div className="absolute inset-0 bg-gradient-to-br from-[#0a1628]/80 via-[#0f2035]/70 to-[#142d45]/60" />
          </>
        )}

        {/* Ambient light orbs */}
        <div className="absolute -top-24 -left-24 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-32 -right-32 w-[30rem] h-[30rem] bg-cyan-500/8 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-72 h-72 bg-violet-500/5 rounded-full blur-3xl pointer-events-none" />

        {/* Dot grid pattern overlay */}
        <div
          className="absolute inset-0 pointer-events-none opacity-[0.04]"
          style={{
            backgroundImage:
              "radial-gradient(circle, #ffffff 1px, transparent 1px)",
            backgroundSize: "24px 24px",
          }}
        />

        <div className="relative container py-14 md:py-20">
          <Breadcrumb
            items={[
              { label: cat.nombre, href: `/${cat.slug}` },
              { label: ciu.nombre },
            ]}
            variant="dark"
          />
          <div className="mt-3">
            <div className="flex items-center gap-2 mb-3">
              <div className="w-8 h-8 bg-white/[0.06] backdrop-blur-sm border border-white/10 rounded-lg flex items-center justify-center">
                <CategoryIcon iconName={cat.icono} className="w-4 h-4 text-blue-300/80" />
              </div>
              <span className="text-sm font-medium text-blue-200/70 tracking-wide uppercase">
                {cat.nombre}
              </span>
            </div>
            <h1 className="text-3xl md:text-5xl font-extrabold text-white leading-tight">
              {cat.nombre} en{" "}
              <span className="bg-gradient-to-r from-blue-300 via-cyan-200 to-blue-300 bg-clip-text text-transparent">
                {ciu.nombre}
              </span>
            </h1>
            <p className="text-blue-100/50 mt-3 text-base md:text-lg max-w-xl">
              {totalNegocios} {totalNegocios === 1 ? "profesional" : "profesionales"} en{" "}
              {barriosData.length} {barriosData.length === 1 ? "barrio" : "barrios"} de {ciu.nombre}
            </p>
          </div>
        </div>

        {/* Wave SVG separator */}
        <svg
          viewBox="0 0 1440 60"
          fill="none"
          className="w-full h-auto"
          preserveAspectRatio="none"
        >
          <path
            d="M0 60V20C240 45 480 0 720 20C960 40 1200 10 1440 30V60H0Z"
            fill="#fafaf7"
          />
        </svg>
      </section>

      <DestacadoNacionalEdu />

      <AnuncioCiudad categoria={cat.slug} ciudad={ciu.slug} />

      {destacadosCiudad.length > 0 && (
        <section className="container pt-8">
          <h2 className="text-xl font-extrabold text-foreground mb-4">Recomendados</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {destacadosCiudad.map((negocio) => (
              <NegocioCard key={negocio.slug} negocio={negocio} />
            ))}
          </div>
        </section>
      )}

      {/* Barrios Grid */}
      <section className="container py-10 md:py-14">
        <AdSlot slot="ciudad-principal" className="mb-6" />
        <h2 className="text-xl font-bold text-foreground mb-6">
          Barrios de {ciu.nombre}
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {barriosData.map((barrio, index) => {
            const count = conteoPorBarrio[barrio.slug] || 0;
            const accent = CARD_ACCENTS[index % CARD_ACCENTS.length];
            return (
              <motion.div
                key={barrio.slug}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-50px" }}
                transition={{ duration: 0.4, delay: index * 0.06 }}
              >
                <Link href={`/${cat.slug}/${ciu.slug}/${barrio.slug}`}>
                  <div
                    className={`group relative bg-white border border-gray-200/80 shadow-sm rounded-xl p-5 transition-all duration-300 hover:shadow-xl hover:scale-[1.03] hover:ring-2 cursor-pointer ${accent.border} ${accent.ring}`}
                  >
                    {/* Colored top accent bar */}
                    <div
                      className={`absolute top-0 left-4 right-4 h-[2px] rounded-b-full bg-current opacity-0 group-hover:opacity-100 transition-opacity duration-300 ${accent.text}`}
                    />

                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div
                          className={`w-10 h-10 bg-gray-100 rounded-xl flex items-center justify-center transition-colors duration-300 ${accent.bg}`}
                        >
                          <MapPin className={`w-5 h-5 text-gray-400 transition-colors duration-300 ${accent.icon}`} />
                        </div>
                        <div>
                          <h3 className="font-bold text-foreground group-hover:text-gray-900 transition-colors">
                            {barrio.nombre}
                          </h3>
                          <div className="flex items-center gap-1 text-xs text-muted-foreground mt-0.5">
                            <Users className="w-3 h-3" />
                            <span>
                              {count} {count === 1 ? "profesional" : "profesionales"}
                            </span>
                          </div>
                        </div>
                      </div>
                      <div className="flex flex-col items-end gap-1">
                        <ArrowRight className={`w-4 h-4 opacity-0 group-hover:opacity-100 transition-all duration-300 group-hover:translate-x-0.5 ${accent.text}`} />
                        <span className={`text-[11px] font-medium opacity-0 group-hover:opacity-100 transition-opacity duration-300 whitespace-nowrap ${accent.text}`}>
                          Ver profesionales
                        </span>
                      </div>
                    </div>
                  </div>
                </Link>
              </motion.div>
            );
          })}
        </div>

        {sabsCobertura.length > 0 && (
          <div className="mt-10">
            <h2 className="text-xl font-bold text-foreground mb-2">
              Profesionales a domicilio que dan servicio en {ciu.nombre}
            </h2>
            <p className="text-sm text-muted-foreground mb-5">
              Negocios sin local abierto al público que se desplazan a {ciu.nombre} dentro de su zona de servicio.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {sabsCobertura.map((negocio) => (
                <NegocioCard key={negocio.slug} negocio={negocio} />
              ))}
            </div>
          </div>
        )}

        {barriosData.length === 0 && sabsCobertura.length === 0 && (
          <div className="text-center py-16">
            <MapPin className="w-12 h-12 text-muted-foreground/30 mx-auto mb-3" />
            <p className="text-muted-foreground">
              Aun no hay barrios registrados para {cat.nombre} en {ciu.nombre}.
            </p>
          </div>
        )}

        <ParaAgencias
          ciudadNombre={ciu.nombre}
          categoriaNombre={cat.nombre}
          totalNegocios={totalNegocios}
        />
      </section>

      {/* Eventos de la ciudad. Solo se pinta donde tiene sentido: en
          restaurantes, bares u hoteles el visitante esta haciendo planes; en
          cerrajeros o fontaneros esta resolviendo una urgencia y ahi sobra. */}
      <EventosCiudad
        ciudadSlug={ciu.slug}
        ciudadNombre={ciu.nombre}
        categoriaSlug={cat.slug}
      />

      <section className="container pb-10 max-w-xl">
        <LeadForm ruta={`/${cat.slug}/${ciu.slug}`} categoria={cat.slug} ciudad={ciu.slug} />
      </section>
      <CompararBarra />
      <Footer />
    </div>
  );
}
