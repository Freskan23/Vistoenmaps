import { BadgeCheck } from "lucide-react";

const STRIPE_COMUNIDAD = "https://buy.stripe.com/9B63cucpv9UjbgLgPS6g80t";
const STRIPE_ESPANA = "https://buy.stripe.com/5kQ28qdtz7MbdoTgPS6g80u";

const TEXTO =
  "Destacado: 100 €/año en tu comunidad autónoma (precio de lanzamiento el primer año, en todas las categorías). Incluye ficha supercompleta con galería de fotos, descripción, servicios, horario, WhatsApp y redes, enlace a tu web y aparecer el primero y marcado en tu categoría.";

/** Oferta opcional. El alta básica sigue siendo gratis. */
export default function PlanDestacado() {
  return (
    <aside className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#0a1628] via-[#123044] to-[#1B4965] p-6 text-white shadow-lg ring-2 ring-amber-400/80">
      <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-amber-300 via-[#FCC44E] to-amber-500" />
      <span className="inline-flex items-center gap-1 rounded-full bg-[#1B4965] px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-white ring-1 ring-white/20">
        <BadgeCheck className="h-3.5 w-3.5 text-[#FCC44E]" />
        Recomendado
      </span>
      <h2 className="mt-3 text-xl font-extrabold tracking-tight">Plan Destacado</h2>
      <p className="mt-2 text-sm leading-relaxed text-white/80">{TEXTO}</p>
      <div className="mt-4 flex flex-col sm:flex-row gap-2">
        <a
          href={STRIPE_COMUNIDAD}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center rounded-full bg-[#FCC44E] px-5 py-2.5 text-sm font-bold text-[#0a1628] shadow-md transition hover:bg-amber-300"
        >
          Destacado en mi comunidad · 100 €/año
        </a>
        <a
          href={STRIPE_ESPANA}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center rounded-full bg-white px-5 py-2.5 text-sm font-bold text-[#0a1628] shadow-md transition hover:bg-slate-100"
        >
          Destacado en toda España · 1.100 €/año
        </a>
      </div>
      <p className="mt-3 text-xs text-white/60">Es opcional. El alta básica es gratis.</p>
    </aside>
  );
}
