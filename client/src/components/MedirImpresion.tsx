import { useEffect, useRef } from "react";
import { registrar } from "@/lib/metricas";

export default function MedirImpresion({ tipo, ruta, slot = "" }: { tipo: string; ruta: string; slot?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const nodo = ref.current;
    if (!nodo || typeof IntersectionObserver === "undefined") return;
    const obs = new IntersectionObserver((entradas) => {
      if (entradas.some((e) => e.isIntersecting)) {
        registrar(tipo, ruta, slot);
        obs.disconnect();
      }
    }, { threshold: 0.5 });
    obs.observe(nodo);
    return () => obs.disconnect();
  }, [tipo, ruta, slot]);
  return <span ref={ref} className="sr-only" aria-hidden="true" />;
}
