import { useState } from "react";
import { BadgeCheck, Clock, ExternalLink, MessageCircle } from "lucide-react";
import type { Negocio } from "@/data/types";
import { esDestacado, relWeb, textoHorario } from "@/lib/destacados";

const REDES: { clave: keyof NonNullable<Negocio["redes"]>; label: string }[] = [
  { clave: "instagram", label: "Instagram" },
  { clave: "facebook", label: "Facebook" },
  { clave: "tiktok", label: "TikTok" },
  { clave: "youtube", label: "YouTube" },
  { clave: "linkedin", label: "LinkedIn" },
];

function digitos(valor: string): string {
  return valor.replace(/\D/g, "");
}

/** Bloques de la ficha supercompleta. Cada uno solo se pinta si hay datos. */
export default function FichaAmpliada({ negocio, mostrarServicios = true }: { negocio: Negocio; mostrarServicios?: boolean }) {
  const [foto, setFoto] = useState<number | null>(null);
  const galeria = (negocio.galeria || []).filter((item) => item?.url);
  const servicios = mostrarServicios ? negocio.servicios || [] : [];
  const redes = REDES.filter((red) => negocio.redes?.[red.clave]);
  const horario = typeof negocio.horario === "object" ? textoHorario(negocio.horario) : "";
  const destacado = esDestacado(negocio);
  const whatsapp = negocio.whatsapp ? digitos(negocio.whatsapp) : "";

  if (
    !galeria.length &&
    !negocio.descripcion_larga &&
    !servicios.length &&
    !horario &&
    !whatsapp &&
    !redes.length &&
    !negocio.video &&
    !negocio.logo &&
    !(destacado && negocio.web)
  ) {
    return null;
  }

  return (
    <div className="space-y-6">
      {negocio.logo && (
        <img src={negocio.logo} alt={`Logo de ${negocio.nombre}`} width={64} height={64} className="h-16 w-auto object-contain" />
      )}

      {galeria.length > 0 && (
        <section>
          <h2 className="text-xl font-bold text-slate-950 mb-3">Galería</h2>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
            {galeria.map((item, i) => (
              <button
                key={item.url}
                type="button"
                onClick={() => setFoto(i)}
                className="relative aspect-square overflow-hidden rounded-xl border border-slate-200"
              >
                <img src={item.url} alt={item.alt || negocio.nombre} width={400} height={400} className="h-full w-full object-cover" />
              </button>
            ))}
          </div>
          {foto !== null && (
            <div className="fixed inset-0 z-[80] bg-black/80 flex items-center justify-center p-4" onClick={() => setFoto(null)}>
              <figure className="max-w-4xl" onClick={(e) => e.stopPropagation()}>
                <img src={galeria[foto].url} alt={galeria[foto].alt || negocio.nombre} width={1200} height={800} className="max-h-[80vh] w-auto rounded-lg" />
                <figcaption className="mt-2 text-center text-sm text-white">{galeria[foto].alt}</figcaption>
              </figure>
            </div>
          )}
        </section>
      )}

      {negocio.descripcion_larga && (
        <section>
          <h2 className="text-xl font-bold text-slate-950 mb-3">Descripción</h2>
          <p className="whitespace-pre-line text-slate-700 leading-relaxed">{negocio.descripcion_larga}</p>
        </section>
      )}

      {servicios.length > 0 && (
        <section>
          <h2 className="text-xl font-bold text-slate-950 mb-3">Servicios</h2>
          <ul className="space-y-2">
            {servicios.map((servicio) => (
              <li key={servicio.nombre} className="rounded-xl border border-slate-200 bg-white px-4 py-3">
                <p className="font-semibold text-slate-900">{servicio.nombre}</p>
                {servicio.descripcion && <p className="text-sm text-slate-600">{servicio.descripcion}</p>}
                {servicio.precio && <p className="text-sm font-medium text-slate-800">{servicio.precio}</p>}
              </li>
            ))}
          </ul>
        </section>
      )}

      {horario && (
        <section>
          <h2 className="text-xl font-bold text-slate-950 mb-3 flex items-center gap-2">
            <Clock className="w-5 h-5" /> Horario
          </h2>
          <p className="whitespace-pre-line text-slate-700">{horario}</p>
        </section>
      )}

      {(whatsapp || (destacado && negocio.web) || redes.length > 0) && (
        <div className="flex flex-wrap gap-2">
          {whatsapp && (
            <a
              href={`https://wa.me/${whatsapp}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full bg-emerald-600 px-4 py-2 text-sm font-semibold text-white"
            >
              <MessageCircle className="w-4 h-4" /> WhatsApp
            </a>
          )}
          {destacado && negocio.web && (
            <a
              href={negocio.web}
              target="_blank"
              rel={relWeb(negocio)}
              className="inline-flex items-center gap-2 rounded-full bg-[#1B4965] px-4 py-2 text-sm font-semibold text-white"
            >
              <ExternalLink className="w-4 h-4" /> Visitar web
            </a>
          )}
          {redes.map((red) => (
            <a
              key={red.clave}
              href={negocio.redes?.[red.clave]}
              target="_blank"
              rel={relWeb(negocio)}
              className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-800"
            >
              {red.label}
            </a>
          ))}
        </div>
      )}

      {negocio.video && (
        <p>
          <a href={negocio.video} target="_blank" rel={relWeb(negocio)} className="font-semibold text-[#1B4965]">
            Ver vídeo
          </a>
        </p>
      )}

      {destacado && (
        <p className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wide text-[#1B4965]">
          <BadgeCheck className="w-4 h-4" /> Recomendado
        </p>
      )}
    </div>
  );
}
