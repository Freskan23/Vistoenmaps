import { useId } from "react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import "./VerifiedBadge.css";

type VerifiedBadgeProps = {
  /** Texto visible del sello. */
  label?: string;
  /** Texto del tooltip al pasar el ratón o enfocar. */
  tooltip?: string;
  /** Tamaño: "md" junto al título de la ficha, "sm" para listados/tarjetas. */
  size?: "sm" | "md";
  className?: string;
};

/**
 * Sello «Verificado» de Visto en Maps.
 * Roseta con check trazado + píldora con degradado azul mediterráneo → esmeralda.
 * Entrada: pop elástico + trazado del check. En reposo: destello diagonal cada ~3,5 s.
 * Hover/focus: halo suave. Respeta prefers-reduced-motion.
 */
export default function VerifiedBadge({
  label = "Verificado",
  tooltip = "Negocio verificado en Visto en Maps",
  size = "md",
  className = "",
}: VerifiedBadgeProps) {
  const gid = useId().replace(/:/g, "");
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span
          className={`vem-verified vem-verified--${size} ${className}`.trim()}
          tabIndex={0}
          role="img"
          aria-label={`${label}: ${tooltip}`}
          data-testid="verified-badge"
        >
          <span className="vem-verified__seal" aria-hidden="true">
            <svg viewBox="0 0 24 24" className="vem-verified__svg" focusable="false">
              <defs>
                <linearGradient id={`vem-seal-${gid}`} x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#2f7fb8" />
                  <stop offset="55%" stopColor="#1B7F8E" />
                  <stop offset="100%" stopColor="#0f9d7a" />
                </linearGradient>
              </defs>
              {/* Roseta de 12 lóbulos */}
              <path
                className="vem-verified__rosette"
                fill={`url(#vem-seal-${gid})`}
                d="M12 1.2l2.05 1.62 2.6-.36 1.2 2.33 2.4 1.06-.22 2.63 1.62 2.05-1.62 2.05.22 2.63-2.4 1.06-1.2 2.33-2.6-.36L12 22.8l-2.05-1.62-2.6.36-1.2-2.33-2.4-1.06.22-2.63L1.35 12l1.62-2.05-.22-2.63 2.4-1.06 1.2-2.33 2.6.36z"
              />
              <circle cx="12" cy="12" r="8.1" fill="none" stroke="rgba(255,255,255,.35)" strokeWidth="0.7" />
              <path
                className="vem-verified__check"
                d="M7.6 12.3l2.9 2.9 5.9-6.1"
                fill="none"
                stroke="#fff"
                strokeWidth="2.3"
                strokeLinecap="round"
                strokeLinejoin="round"
                pathLength={1}
              />
            </svg>
          </span>
          <span className="vem-verified__label">{label}</span>
          <span className="vem-verified__shine" aria-hidden="true" />
        </span>
      </TooltipTrigger>
      <TooltipContent side="top" sideOffset={6} className="bg-[#102e45] text-white text-xs font-medium">
        {tooltip}
      </TooltipContent>
    </Tooltip>
  );
}
