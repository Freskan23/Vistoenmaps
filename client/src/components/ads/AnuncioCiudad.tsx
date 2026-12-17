import { Link } from "wouter";
import { Phone, Globe, MapPin } from "lucide-react";
import { anuncioCiudadDe } from "@/data/anunciosCiudad";

interface Props {
  categoria: string | undefined;
  ciudad: string | undefined;
}

export default function AnuncioCiudad({ categoria, ciudad }: Props) {
  const anuncio = anuncioCiudadDe(categoria, ciudad);
  if (!anuncio) return null;
  const tel = anuncio.telefono.replace(/\s/g, "");

  return (
    <section className="container pt-8" aria-label={`Anuncio destacado de ${anuncio.nombre}`}>
      <article className="overflow-hidden rounded-2xl border-2 border-amber-400/70 bg-white shadow-md">
        <div className="h-1.5 bg-gradient-to-r from-amber-400 via-amber-500 to-amber-400" />
        <div className="grid gap-5 p-5 md:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] md:p-6">
          <div className="min-w-0">
            <p className="mb-2 inline-flex rounded-full bg-amber-100 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-amber-700">
              Anuncio destacado
            </p>
            <h2 className="text-2xl font-extrabold leading-tight text-slate-950">{anuncio.nombre}</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-700">{anuncio.texto}</p>
            <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
              <a
                href={`tel:${tel}`}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-orange-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-orange-700"
              >
                <Phone className="h-4 w-4" />
                Llamar {anuncio.telefono}
              </a>
              <a
                href={anuncio.web}
                target="_blank"
                rel="sponsored noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50"
              >
                <Globe className="h-4 w-4" />
                Web
              </a>
              <Link
                href={anuncio.ficha}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#1B4965] px-4 py-2.5 text-sm font-semibold text-[#1B4965] hover:bg-slate-50"
              >
                <MapPin className="h-4 w-4" />
                Ver ficha
              </Link>
            </div>
            <ul className="mt-4 flex flex-wrap gap-1.5">
              {anuncio.servicios.map((servicio) => (
                <li key={servicio} className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">
                  {servicio}
                </li>
              ))}
            </ul>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {anuncio.fotos.map((foto) => (
              <img
                key={foto.src}
                src={foto.src}
                alt={foto.alt}
                width={foto.width}
                height={foto.height}
                loading="lazy"
                decoding="async"
                className="h-36 w-full rounded-xl object-cover sm:h-44"
              />
            ))}
          </div>
        </div>
      </article>
    </section>
  );
}
