import { Link, useLocation } from "wouter";
import { Phone, Globe, MapPin, Star, Crown } from "lucide-react";
import { categorias, ciudades } from "@/data";
import { comunidades, provincias, slugTerritorio } from "@/lib/patrocinios";
import {
  seleccionarDestacados,
  esZonaBarcelonaTexto,
  fichaDe,
  type NegocioEdu,
} from "@/data/destacadosEdu";

const slugTxt = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

const sectores = new Set(categorias.map((c) => c.slug));
const EXCLUIR = /^\/(admin|dashboard|login|register|panel|publicidad|destacados|404)(\/|$)/;

/** Deduce si la ruta pertenece a la provincia de Barcelona o a Cataluña. */
export function zonaBarcelonaDeRuta(ruta: string): { barcelona: boolean; provincia?: string } {
  const p = (ruta || "/").split("?")[0].split("#")[0].split("/").filter(Boolean);
  if (p[0] === "provincias" || p[0] === "comunidades") {
    const nombre =
      p[0] === "comunidades"
        ? comunidades.find((c) => slugTerritorio(c) === p[1])
        : provincias.find((c) => slugTerritorio(c) === p[1]);
    return { barcelona: esZonaBarcelonaTexto(nombre), provincia: nombre };
  }
  if (p.length >= 2 && sectores.has(p[0])) {
    const ciudad = ciudades.find((c) => c.slug === p[1]);
    if (ciudad) {
      return {
        barcelona: esZonaBarcelonaTexto(ciudad.provincia) || esZonaBarcelonaTexto(ciudad.comunidad_autonoma),
        provincia: ciudad.provincia || undefined,
      };
    }
  }
  // Municipios del área de Barcelona usados como "ciudad" en algunas fichas.
  return { barcelona: false };
}

function nombreProvincia(provincia?: string): string {
  if (!provincia) return "";
  return provincia.replace(/^Prov[ií]ncia de /i, "").replace(/^Provincia d[ae] /i, "");
}

function Botones({ n, compacto }: { n: NegocioEdu; compacto?: boolean }) {
  const tel = n.telefono?.replace(/\s/g, "");
  const base = compacto
    ? "inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold"
    : "inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold";
  return (
    <div className="flex flex-wrap gap-2">
      {tel && (
        <a href={`tel:${tel}`} className={`${base} bg-[#1B4965] text-white hover:bg-[#163a51]`}>
          <Phone className="h-3.5 w-3.5" /> Llamar {n.telefono}
        </a>
      )}
      {n.web && (
        <a
          href={n.web}
          target="_blank"
          rel="noopener"
          className={`${base} border border-slate-200 bg-white text-slate-800 hover:bg-slate-50`}
        >
          <Globe className="h-3.5 w-3.5" /> Web
        </a>
      )}
      <Link href={fichaDe(n)} className={`${base} border border-[#1B4965] bg-white text-[#1B4965] hover:bg-slate-50`}>
        <MapPin className="h-3.5 w-3.5" /> Ver ficha
      </Link>
    </div>
  );
}

export function DestacadoNacionalEdu({ className = "" }: { className?: string }) {
  const [ruta] = useLocation();
  if (EXCLUIR.test(ruta)) return null;
  const { nacional: n } = seleccionarDestacados(ruta, zonaBarcelonaDeRuta(ruta).barcelona);
  return (
    <section className={`container pt-6 ${className}`} aria-label="Destacado para toda España" data-destacado-edu="nacional">
      <article className="overflow-hidden rounded-2xl border-2 border-[#1B4965]/70 bg-white shadow-md">
        <div className="h-1.5 bg-gradient-to-r from-[#1B4965] via-[#2a6d94] to-[#1B4965]" />
        <div className={`grid gap-4 p-5 md:p-6 ${n.foto ? "md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]" : ""}`}>
          <div className="min-w-0">
            <p className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-[#1B4965] px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-white">
              <Crown className="h-3 w-3" /> Destacado · Toda España
            </p>
            <h2 className="text-xl font-extrabold leading-tight text-slate-950 md:text-2xl">
              <Link href={fichaDe(n)}>{n.nombre}</Link>
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Cerrajeros en {n.ciudadNombre}
              {n.direccion ? ` · ${n.direccion}` : ""}
            </p>
            <div className="mt-4">
              <Botones n={n} />
            </div>
          </div>
          {n.foto && (
            <img
              src={n.foto}
              alt={`${n.nombre}, cerrajeros en ${n.ciudadNombre}`}
              width={960}
              height={540}
              loading="lazy"
              decoding="async"
              className="h-40 w-full rounded-xl object-cover md:h-full"
            />
          )}
        </div>
      </article>
    </section>
  );
}

export function DestacadoProvincialEdu({ className = "" }: { className?: string }) {
  const [ruta] = useLocation();
  if (EXCLUIR.test(ruta)) return null;
  const zona = zonaBarcelonaDeRuta(ruta);
  const { provincial: n } = seleccionarDestacados(ruta, zona.barcelona);
  const prov = nombreProvincia(zona.provincia);
  return (
    <aside
      className={`container pt-6 ${className}`}
      aria-label="Destacado por provincias"
      data-destacado-edu="provincial"
    >
      <div className="flex flex-col gap-3 rounded-xl border border-amber-300/70 bg-amber-50/50 p-4 sm:flex-row sm:items-center">
        {n.foto ? (
          <img
            src={n.foto}
            alt=""
            width={96}
            height={72}
            loading="lazy"
            decoding="async"
            className="h-16 w-24 shrink-0 rounded-lg object-cover"
          />
        ) : (
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-lg bg-amber-100">
            <Star className="h-6 w-6 text-amber-500" />
          </div>
        )}
        <div className="min-w-0 flex-1">
          <p className="mb-1 inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-700">
            <Star className="h-3 w-3" /> Destacado{prov ? ` · ${prov}` : " · Provincias"}
          </p>
          <p className="font-bold text-slate-950">
            <Link href={fichaDe(n)}>{n.nombre}</Link>
          </p>
          <p className="text-xs text-slate-600">Cerrajeros en {n.ciudadNombre}</p>
        </div>
        <Botones n={n} compacto />
      </div>
    </aside>
  );
}
