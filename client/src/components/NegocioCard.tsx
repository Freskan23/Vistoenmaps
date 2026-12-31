import { Star, Phone, Clock, MapPin, ExternalLink, BadgeCheck } from "lucide-react";
import { Link } from "wouter";
import type { Negocio } from "@/data/types";
import { textoHorario } from "@/lib/destacados";
import { valoracionVisible } from "@/lib/seo";
import { getCiudad } from "@/data";
import { esNegocioSab, textoAreaServicio } from "@/lib/sab";
import MedirImpresion from "@/components/MedirImpresion";
import { alternarComparar, leerComparar } from "@/lib/comparar";
import { useEffect, useState } from "react";

interface NegocioCardProps {
  negocio: Negocio;
}

export default function NegocioCard({ negocio }: NegocioCardProps) {
  const negocioUrl = `/${negocio.categoria_slug}/${negocio.ciudad_slug}/${negocio.barrio_slug}/${negocio.slug}`;
  const [enComparar, setEnComparar] = useState(false);
  useEffect(() => {
    const sync = () => setEnComparar(leerComparar().includes(negocio.slug));
    sync();
    window.addEventListener("vem-comparar", sync);
    return () => window.removeEventListener("vem-comparar", sync);
  }, [negocio.slug]);
  const superDestacado = negocio.super_destacado === true;
  const destacado = negocio.destacado === true || superDestacado;

  return (
    <article
      className={
        superDestacado
          ? "relative bg-white shadow-lg hover:shadow-2xl rounded-xl p-5 transition-all duration-300 hover:scale-[1.01] group overflow-hidden ring-2 ring-[#1B4965] hover:bg-gradient-to-br hover:from-white hover:to-[#1B4965]/[0.04]"
          : destacado
            ? "relative bg-white shadow-md hover:shadow-2xl rounded-xl p-5 transition-all duration-300 hover:scale-[1.01] group overflow-hidden ring-2 ring-amber-400/60 hover:bg-gradient-to-br hover:from-white hover:to-amber-50/40"
            : "relative bg-white shadow-sm hover:shadow-xl rounded-xl p-5 transition-all duration-300 hover:scale-[1.01] group overflow-hidden hover:bg-gradient-to-br hover:from-white hover:to-primary/[0.03]"
      }
    >
      {/* Top gradient accent line */}
      <div
        className={
          superDestacado
            ? "absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-[#1B4965] via-[#2a6d94] to-[#1B4965] rounded-t-xl"
            : destacado
              ? "absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-amber-400 via-amber-500 to-amber-400 rounded-t-xl"
              : "absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-accent via-primary to-accent/60 rounded-t-xl"
        }
      />

      {/* Distintivo */}
      {destacado && (
        <MedirImpresion tipo="impresion_destacado" ruta={negocioUrl} slot={superDestacado ? "super" : "destacado"} />
      )}
      {superDestacado ? (
        <div className="flex items-center gap-1.5 mb-2 mt-1">
          <span className="inline-flex items-center gap-1 bg-[#1B4965] text-white text-[11px] font-bold uppercase tracking-wide px-2.5 py-1 rounded-full">
            <BadgeCheck className="w-3.5 h-3.5" />
            Recomendado
          </span>
          <button type="button" aria-pressed={enComparar} className={`-my-1 ml-auto inline-flex min-h-8 shrink-0 items-center gap-1 rounded-md px-1.5 text-xs font-semibold ${enComparar ? "text-amber-700" : "text-[#1B4965]"}`} onClick={() => alternarComparar(negocio.slug)}>{enComparar ? "✓ En la comparación" : "+ Comparar"}</button>
        </div>
      ) : destacado ? (
        <div className="flex items-center gap-1.5 mb-2 mt-1">
          <BadgeCheck className="w-4 h-4 text-amber-500" />
          <span className="text-[11px] font-bold uppercase tracking-wide text-amber-600">
            Ficha verificada
          </span>
          <button type="button" aria-pressed={enComparar} className={`-my-1 ml-auto inline-flex min-h-8 shrink-0 items-center gap-1 rounded-md px-1.5 text-xs font-semibold ${enComparar ? "text-amber-700" : "text-[#1B4965]"}`} onClick={() => alternarComparar(negocio.slug)}>{enComparar ? "✓ En la comparación" : "+ Comparar"}</button>
        </div>
      ) : (
        <div className="mb-1 mt-1 flex items-center justify-end"><button type="button" aria-pressed={enComparar} className={`-my-1 ml-auto inline-flex min-h-8 shrink-0 items-center gap-1 rounded-md px-1.5 text-xs font-semibold ${enComparar ? "text-amber-700" : "text-[#1B4965]"}`} onClick={() => alternarComparar(negocio.slug)}>{enComparar ? "✓ En la comparación" : "+ Comparar"}</button></div>
      )}

      {/* Header */}
      <div className="flex items-start justify-between gap-3 mb-3">
        <Link href={negocioUrl}>
          <h3 className="font-bold text-foreground text-lg leading-tight text-balance break-words group-hover:text-primary transition-colors cursor-pointer hover:underline">
            {negocio.nombre}
          </h3>
        </Link>
        {valoracionVisible(negocio.valoracion_media, negocio.num_resenas) ? (
          <div className="flex items-center gap-1 bg-gradient-to-r from-amber-400 to-amber-500 text-white px-2.5 py-1 rounded-full shrink-0 shadow-sm">
            <Star className="w-3.5 h-3.5 fill-white" />
            <span className="text-sm font-bold">{negocio.valoracion_media}</span>
          </div>
        ) : null}
      </div>

      {/* Rating details */}
      {valoracionVisible(negocio.valoracion_media, negocio.num_resenas) ? (
        <p className="text-xs text-muted-foreground mb-3">
          {negocio.num_resenas} opiniones en Google
        </p>
      ) : null}

      {/* Info */}
      <div className="space-y-2 mb-4">
        {esNegocioSab(negocio) ? (
          <div className="flex items-start gap-2 text-sm text-muted-foreground">
            <MapPin className="w-4 h-4 shrink-0 mt-0.5 text-primary" />
            <span>{textoAreaServicio(negocio, getCiudad(negocio.ciudad_slug)?.nombre || negocio.ciudad_slug)}</span>
          </div>
        ) : negocio.direccion ? (
          <div className="flex items-start gap-2 text-sm text-muted-foreground">
            <MapPin className="w-4 h-4 shrink-0 mt-0.5 text-primary" />
            <span>{negocio.direccion}</span>
          </div>
        ) : null}
        {negocio.telefono ? (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Phone className="w-4 h-4 shrink-0 text-primary" />
            <span>{negocio.telefono}</span>
          </div>
        ) : null}
        {negocio.horario ? (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Clock className="w-4 h-4 shrink-0 text-accent" />
            <span className="whitespace-pre-line">{textoHorario(negocio.horario)}</span>
          </div>
        ) : null}
      </div>

      {/* Servicios */}
      {(negocio.servicios_destacados || []).length > 0 && (
        <div className="flex flex-wrap gap-1.5 mb-4">
          {(negocio.servicios_destacados || []).slice(0, 3).map((servicio, index) => (
            <span
              key={servicio}
              className={`text-xs px-2.5 py-0.5 rounded-full font-medium ${
                index === 0
                  ? "bg-primary/10 text-primary"
                  : index === 1
                    ? "bg-accent/10 text-accent"
                    : "bg-amber-50 text-amber-700"
              }`}
            >
              {servicio}
            </span>
          ))}
          {(negocio.servicios_destacados || []).length > 3 && (
            <span className="text-xs text-muted-foreground px-1">
              +{(negocio.servicios_destacados || []).length - 3} mas
            </span>
          )}
        </div>
      )}

      {/* CTAs */}
      {(negocio.telefono || negocio.url_google_maps) && (
        <div className="flex gap-2 pt-3 border-t border-border/40">
          {negocio.telefono ? (
            <a
              href={`tel:${negocio.telefono.replace(/\s/g, "")}`}
              className="flex-1 flex items-center justify-center gap-2 bg-[#1B4965] text-white font-semibold text-sm py-2.5 rounded-xl hover:bg-[#143950] transition-colors shadow-sm"
            >
              <Phone className="w-4 h-4" />
              Llamar
            </a>
          ) : null}
          {negocio.url_google_maps ? (
            <a
              href={negocio.url_google_maps}
              target="_blank"
              rel="noopener noreferrer"
              className={`flex-1 flex items-center justify-center gap-2 font-semibold text-sm py-2.5 rounded-xl transition-colors ${
                negocio.telefono
                  ? "border border-slate-300 bg-white text-[#1B4965] hover:bg-slate-50"
                  : "bg-[#1B4965] text-white hover:bg-[#143950] shadow-sm"
              }`}
            >
              <ExternalLink className="w-4 h-4" />
              Ver en Maps
            </a>
          ) : null}
        </div>
      )}
    </article>
  );
}
