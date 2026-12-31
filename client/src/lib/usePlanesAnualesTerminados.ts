import { useEffect, useState } from "react";
import { FIN_TARIFA_FUNDADOR_MS } from "@/lib/destacadosContrato";

export default function usePlanesAnualesTerminados(): boolean {
  const [terminados, setTerminados] = useState(() => Date.now() >= FIN_TARIFA_FUNDADOR_MS);
  useEffect(() => {
    if (terminados) return;
    const t = window.setInterval(() => {
      if (Date.now() >= FIN_TARIFA_FUNDADOR_MS) setTerminados(true);
    }, 1000);
    return () => window.clearInterval(t);
  }, [terminados]);
  return terminados;
}
