import { useEffect, useState } from "react";
import { Link } from "wouter";
import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from "framer-motion";
import { Crown, Globe, Lock, MapPin, Phone, Search } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import SEOHead from "@/components/SEOHead";
import { TEXTO_IVA, TITULAR, PRECIOS_SEMANALES, FIN_TARIFA_FUNDADOR_MS } from "@/lib/destacadosContrato";

const STRIPE_FUNDADOR = "https://buy.stripe.com/3cI3cu4X37Mb98D9nq6g80v";
const STRIPE_AGENCIAS = "https://buy.stripe.com/dRm5kC89f6I770v2Z26g80w";

// Fin de la Tarifa Fundador: 1 de enero de 2027 a las 00:00, hora de Madrid (UTC+1).
const FIN_TARIFA_FUNDADOR = FIN_TARIFA_FUNDADOR_MS;
const TEXTO_FIN_TARIFA = "La Tarifa Fundador termina el 31 de diciembre a las 23:59";
const RUTA_SOLICITUD = "/contacto";

function useTarifaFundadorTerminada(): boolean {
  const [terminada, setTerminada] = useState(() => Date.now() >= FIN_TARIFA_FUNDADOR);
  useEffect(() => {
    if (terminada) return;
    // Comprobación periódica: cambia sola al pasar la fecha aunque la pestaña siga abierta.
    const t = window.setInterval(() => {
      if (Date.now() >= FIN_TARIFA_FUNDADOR) setTerminada(true);
    }, 1000);
    return () => window.clearInterval(t);
  }, [terminada]);
  return terminada;
}

function partesRestantes(ms: number) {
  const total = Math.max(0, Math.floor(ms / 1000));
  return {
    dias: Math.floor(total / 86400),
    horas: Math.floor((total % 86400) / 3600),
    min: Math.floor((total % 3600) / 60),
    seg: total % 60,
  };
}

function CuentaAtrasFundador({ className = "" }: { className?: string }) {
  const [ahora, setAhora] = useState(() => Date.now());
  useEffect(() => {
    const t = window.setInterval(() => setAhora(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, []);
  const r = partesRestantes(FIN_TARIFA_FUNDADOR - ahora);
  const unidades: [number, string][] = [
    [r.dias, r.dias === 1 ? "día" : "días"],
    [r.horas, "horas"],
    [r.min, "min"],
    [r.seg, "seg"],
  ];
  const etiqueta = `Faltan ${r.dias} días, ${r.horas} horas y ${r.min} minutos para que termine la Tarifa Fundador`;
  return (
    <div className={`w-fit max-w-full rounded-xl border border-[#e3b75a]/40 bg-white/[0.04] px-4 py-3 ${className}`} data-cuenta-atras>
      <p className="text-sm font-semibold text-[#f3dca6]">
        {TEXTO_FIN_TARIFA} <span className="font-normal text-slate-300">(hora de Madrid)</span>
      </p>
      <div className="mt-2 flex items-start gap-2" role="timer" aria-label={etiqueta}>
        {unidades.map(([valor, nombre], i) => (
          <div key={nombre} className="flex items-start gap-2" aria-hidden="true">
            {i > 0 && <span className="pt-0.5 text-lg font-semibold leading-7 text-[#e3b75a]/70">:</span>}
            <div className="flex min-w-[3rem] flex-col items-center">
              <span className="text-2xl font-semibold leading-7 tabular-nums text-white">{String(valor).padStart(2, "0")}</span>
              <span className="mt-0.5 text-[11px] leading-4 text-slate-300">{nombre}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

const botonPrimario =
  "inline-flex min-h-12 w-full items-center justify-center whitespace-nowrap rounded-xl bg-[#1B4965] px-4 py-3 text-center text-base font-semibold text-white transition-colors hover:bg-[#143950] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B4965] sm:w-auto";
const botonSecundario =
  "inline-flex min-h-12 w-full items-center justify-center whitespace-nowrap rounded-xl border border-[#1B4965] bg-white px-4 py-3 text-center text-base font-semibold text-[#1B4965] transition-colors hover:bg-[#eef3f7] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B4965] sm:w-auto";
const botonDorado =
  "inline-flex min-h-12 w-full items-center justify-center whitespace-nowrap rounded-xl bg-[#e3b75a] px-5 py-3 text-center text-base font-semibold text-[#102e45] transition-colors hover:bg-[#d4a648] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e3b75a] sm:w-auto";
const botonClaro =
  "inline-flex min-h-12 w-full items-center justify-center whitespace-nowrap rounded-xl border border-white/40 bg-transparent px-5 py-3 text-center text-base font-semibold text-white transition-colors hover:bg-white/10 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:w-auto";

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

function preguntasFrecuentes(terminada: boolean): [string, string][] {
  return [
    terminada
      ? [
          "¿Cuánto cuesta un Destacado?",
          "Los Destacados se contratan por semanas (sin IVA): 8 €/semana por código postal, 15 €/semana por ciudad, 25 €/semana por comunidad autónoma y 80 €/semana en toda España. Los Destacados semanales tienen 1 sola plaza exclusiva por categoría y zona, en cada nivel: código postal, ciudad, comunidad autónoma y toda España. Puedes contratar cada zona en Stripe desde esta página o solicitarla desde la página de contacto.",
        ]
      : [
          "¿Por qué es una Edición Fundador?",
          "Es la tarifa de lanzamiento del destacado regional: 50 €/año por 1 ficha y 199 €/año por el Pack Agencias de 5 fichas. Está disponible hasta el 31 de diciembre de 2026 a las 23:59 (hora de Madrid). Desde el 1 de enero de 2027, los Destacados se contratan por semanas (sin IVA): 8 €/semana por código postal, 15 €/semana por ciudad, 25 €/semana por comunidad autónoma y 80 €/semana en toda España. Desde esa fecha, los Destacados semanales tienen 1 sola plaza exclusiva por categoría y zona, en cada nivel: código postal, ciudad, comunidad autónoma y toda España. El Pack Agencias termina el 31 de diciembre de 2026 a las 23:59 (hora de Madrid).",
        ],
    [
      "¿Qué pasa cuando termina el periodo contratado?",
      terminada
        ? "La suscripción semanal se renueva automáticamente cada semana. Para detener las siguientes renovaciones, escribe a hola@vistoenmaps.com. Cuando termine la suscripción, tu ficha vuelve a su posición normal en el listado."
        : "El destacado caduca y tu ficha vuelve a su posición normal en el listado. No se te cobra nada más. Si quieres seguir, lo contratas de nuevo al precio vigente en ese momento.",
    ],
    [
      "¿Cómo funciona la factura sin IVA?",
      terminada
        ? "La factura la emite PANOJITO LLC, una entidad de Estados Unidos que no repercute el IVA español. El precio se cobra tal cual, sin impuestos añadidos. En el pago se piden tus datos de facturación (empresa, NIF y dirección) y Stripe emite la factura con ellos."
        : "La factura la emite PANOJITO LLC, una entidad de Estados Unidos que no repercute el IVA español. Pagas exactamente 50 € o 199 €, sin impuestos añadidos. En el pago se piden tus datos de facturación (empresa, NIF y dirección) y Stripe emite la factura con ellos.",
    ],
    terminada
      ? [
          "¿Cuántos negocios pueden ser destacados en la misma categoría y zona?",
          "Los Destacados semanales tienen 1 sola plaza exclusiva por categoría y zona, en cada nivel: código postal, ciudad, comunidad autónoma y toda España.",
        ]
      : [
          "¿La plaza cubre toda mi comunidad autónoma?",
          "Sí. El destacado regional fija tu ficha la primera en tu categoría en toda tu comunidad autónoma, no solo en tu ciudad o barrio.",
        ],
    ...(terminada
      ? [[
          "¿Sigue disponible el Pack Agencias?",
          "No. La Tarifa Fundador y el Pack Agencias terminaron el 31 de diciembre de 2026 a las 23:59 (hora de Madrid) y ya no están disponibles.",
        ] as [string, string]]
      : []),
    [
      "¿Y si todavía no tengo ficha publicada?",
      "Puedes darla de alta gratis en vistoenmaps.com/alta o escribirnos a hola@vistoenmaps.com. La ficha tiene que estar aprobada antes de activar el destacado, y lo resolvemos contigo en el correo de confirmación.",
    ],
    ...(terminada
      ? []
      : [[
          "¿Cómo indico las 5 fichas del Pack Agencias?",
          "Después del pago te escribimos desde hola@vistoenmaps.com. Respóndenos con las 5 fichas (nombre y enlace de cada una) y comprobamos que cada plaza esté libre en su categoría y comunidad.",
        ] as [string, string]]),
    [
      "¿Puedo pedir la devolución?",
      "Antes de pagar puedes abandonar el proceso sin ningún cargo. Una vez activado el destacado no hay devolución, y el periodo contratado sigue hasta su fecha de fin. Lo tienes detallado en la política de cancelaciones.",
    ],
  ];
}

/* ---------- Motion graphic del hero ---------- */

const FASES = [
  "Búsqueda en tu comunidad",
  "Tu ficha sube al puesto #1",
  "La plaza queda bloqueada",
  "Señales hacia Google y la IA",
];

const competidores = [
  { id: "c1", nombre: "Competidor de tu categoría" },
  { id: "c2", nombre: "Otro negocio del listado" },
];

function AnimacionPosicion() {
  const reducir = useReducedMotion();
  const [fase, setFase] = useState(3);
  const [manual, setManual] = useState(false);

  useEffect(() => {
    if (reducir || manual) return;
    const t = window.setTimeout(() => setFase((f) => (f + 1) % FASES.length), fase === 3 ? 4200 : 1900);
    return () => window.clearTimeout(t);
  }, [fase, manual, reducir]);

  const arriba = fase >= 1;
  const bloqueada = fase >= 2;
  const senales = fase >= 3;
  const orden = arriba ? ["tu", "c1", "c2"] : ["c1", "c2", "tu"];
  const muelle = reducir ? { duration: 0 } : { type: "spring" as const, stiffness: 260, damping: 28 };

  return (
    <div className="rounded-2xl border border-white/10 bg-[#0b2235] p-4 shadow-[0_24px_60px_-30px_rgba(0,0,0,0.8)] sm:p-5" aria-label="Animación: tu ficha sube al puesto 1 y bloquea la plaza">
      <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.06] px-3 py-2.5 text-sm text-slate-200">
        <Search className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
        <span className="truncate">Cerrajeros · Comunidad de Madrid</span>
      </div>

      <LayoutGroup>
        <ol className="mt-3 space-y-2">
          {orden.map((id, i) =>
            id === "tu" ? (
              <motion.li
                layout
                transition={muelle}
                key="tu"
                className={`relative rounded-xl border-2 bg-white p-3 ${bloqueada ? "border-[#e3b75a]" : "border-white"}`}
              >
                <div className="flex items-start gap-3">
                  <motion.span
                    layout="position"
                    aria-hidden="true"
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-sm font-semibold ${arriba ? "bg-[#102e45] text-[#e3b75a]" : "bg-slate-100 text-slate-500"}`}
                  >
                    #{i + 1}
                  </motion.span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-[#102e45]">Tu negocio</span>
                      <AnimatePresence initial={false}>
                        {arriba && (
                          <motion.span
                            key="badge"
                            initial={{ opacity: 0, scale: 0.85 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.85 }}
                            transition={{ duration: reducir ? 0 : 0.25 }}
                            className="inline-flex items-center gap-1 rounded-full bg-[#1B4965] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white"
                          >
                            <Crown className="h-3 w-3" aria-hidden="true" /> Destacado
                          </motion.span>
                        )}
                      </AnimatePresence>
                    </div>
                    <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px] font-semibold">
                      <span className="inline-flex items-center gap-1 rounded-md bg-[#1B4965] px-2 py-1 text-white"><Phone className="h-3 w-3" aria-hidden="true" /> Llamar</span>
                      <span className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2 py-1 text-slate-700"><Globe className="h-3 w-3" aria-hidden="true" /> Web</span>
                      <span className="inline-flex items-center gap-1 rounded-md border border-[#1B4965] px-2 py-1 text-[#1B4965]"><MapPin className="h-3 w-3" aria-hidden="true" /> Ver ficha</span>
                      <AnimatePresence initial={false}>
                        {bloqueada && (
                          <motion.span
                            key="sello"
                            initial={{ opacity: 0, scale: 1.5, rotate: -10 }}
                            animate={{ opacity: 1, scale: 1, rotate: -3 }}
                            exit={{ opacity: 0, scale: 0.9 }}
                            transition={reducir ? { duration: 0 } : { type: "spring", stiffness: 380, damping: 18 }}
                            className="inline-flex items-center gap-1 rounded-md border-2 border-[#b8862f] bg-[#fbf3df] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#7a5a17] sm:ml-auto"
                          >
                            <Lock className="h-3 w-3" aria-hidden="true" /> Plaza exclusiva · 12 meses
                          </motion.span>
                        )}
                      </AnimatePresence>
                    </div>
                  </div>
                </div>
              </motion.li>
            ) : (
              <motion.li layout transition={muelle} key={id} className="rounded-xl border border-white/10 bg-white/[0.05] p-3">
                <div className="flex items-center gap-3">
                  <motion.span layout="position" aria-hidden="true" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/10 text-sm font-semibold text-slate-300">
                    #{i + 1}
                  </motion.span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm text-slate-300">{competidores.find((c) => c.id === id)?.nombre}</p>
                    <div className="mt-1.5 h-1.5 w-2/3 rounded-full bg-white/10" aria-hidden="true" />
                  </div>
                </div>
              </motion.li>
            ),
          )}
        </ol>
      </LayoutGroup>

      <div className="mt-4 border-t border-white/10 pt-3">
        <p className="text-xs text-slate-400">Tu ficha, la primera, también en las páginas que rastrean:</p>
        <ul className="mt-2 grid grid-cols-2 gap-1.5 sm:grid-cols-4">
          {["Google Maps", "ChatGPT", "Perplexity", "Gemini"].map((nombre, i) => (
            <motion.li
              key={nombre}
              animate={{ opacity: senales ? 1 : 0.45, scale: senales ? 1 : 0.97 }}
              transition={{ duration: reducir ? 0 : 0.3, delay: reducir || !senales ? 0 : i * 0.12 }}
              className={`rounded-lg border px-2 py-1.5 text-center text-xs font-medium ${senales ? "border-[#e3b75a]/60 bg-[#e3b75a]/10 text-[#f3dca6]" : "border-white/10 text-slate-400"}`}
            >
              {nombre}
            </motion.li>
          ))}
        </ul>
      </div>

      <div className="mt-4 flex items-center justify-between gap-3">
        <p className="text-xs text-slate-300" aria-live="polite">{FASES[fase]}</p>
        <div className="flex gap-1.5" role="group" aria-label="Pasos de la animación">
          {FASES.map((f, i) => (
            <button
              key={f}
              type="button"
              aria-label={f}
              aria-pressed={fase === i}
              onClick={() => { setManual(true); setFase(i); }}
              className={`h-2 rounded-full transition-[width,background-color] duration-200 ${fase === i ? "w-5 bg-[#e3b75a]" : "w-2 bg-white/25 hover:bg-white/50"}`}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

/* ---------- Motion graphic de escasez ---------- */

type Plazas = { libres: number; cupos: number } | null;

function usePlazasLanzamiento(): Plazas {
  const [plazas, setPlazas] = useState<Plazas>(null);
  useEffect(() => {
    let vivo = true;
    fetch("/api/destacados/disponibilidad")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!vivo || !d) return;
        const libres = d?.libres?.regional;
        const cupos = d?.cupos?.regional;
        if (typeof libres === "number" && typeof cupos === "number" && cupos > 0 && libres >= 0 && libres <= cupos) {
          setPlazas({ libres, cupos });
        }
      })
      .catch(() => {});
    return () => { vivo = false; };
  }, []);
  return plazas;
}

function AnimacionPlazas({ plazas, terminada }: { plazas: Plazas; terminada: boolean }) {
  const reducir = useReducedMotion();
  const total = plazas?.cupos ?? 10;
  const ocupadas = plazas ? plazas.cupos - plazas.libres : 0;
  // Demostración ilustrativa del cierre del lanzamiento: no representa plazas vendidas.
  const [cerrado, setCerrado] = useState(false);

  useEffect(() => {
    if (reducir) return;
    const t = window.setTimeout(() => setCerrado((c) => !c), cerrado ? 3200 : 5200);
    return () => window.clearTimeout(t);
  }, [cerrado, reducir]);

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
      <p className="font-semibold text-[#102e45]">
        {terminada ? "Tarifas semanales" : plazas ? `Quedan ${plazas.libres} de ${plazas.cupos} plazas de lanzamiento` : "10 plazas de lanzamiento"}
      </p>
      {!terminada && <ol className="mt-4 grid grid-cols-5 gap-2 sm:grid-cols-10" aria-label={`${total} plazas de lanzamiento`}>
        {Array.from({ length: total }, (_, i) => {
          const ocupada = i < ocupadas;
          return (
            <li
              key={i}
              className={`flex aspect-square items-center justify-center rounded-lg border text-xs font-semibold ${ocupada ? "border-slate-200 bg-slate-100 text-slate-400" : "border-[#e3b75a] bg-[#fbf3df] text-[#7a5a17]"}`}
            >
              {ocupada ? <Lock className="h-3.5 w-3.5" aria-hidden="true" /> : i + 1}
              <span className="sr-only">{ocupada ? "Plaza ocupada" : "Plaza de lanzamiento libre"}</span>
            </li>
          );
        })}
      </ol>}
      {ocupadas > 0 && (
        <p className="mt-2 flex items-center gap-1.5 text-xs text-slate-500"><Lock className="h-3 w-3" aria-hidden="true" /> Las plazas con candado ya están ocupadas.</p>
      )}

      <div className="mt-5 border-t border-slate-200 pt-4">
        <p className="text-xs font-medium text-slate-500">{terminada ? "Precios sin IVA, cobro por semanas" : "Desde el 1 de enero de 2027, Destacados por semanas (sin IVA)"}</p>
        <dl className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {PRECIOS_SEMANALES.map((p) => (
            <div key={p.id} className="rounded-xl border border-slate-200 p-3">
              <dt className="text-xs text-slate-600">{p.ambito}</dt>
              <dd className="mt-0.5 text-lg font-semibold text-[#102e45]">{p.precio}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-3 text-xs leading-relaxed text-slate-500">
          {terminada ? "Contrata la zona que quieras en Stripe o solicítala desde la página de contacto." : "La Tarifa Fundador de 50 €/año termina el 31 de diciembre de 2026 a las 23:59 (hora de Madrid)."}
        </p>
      </div>
    </div>
  );
}

/* ---------- Marcos de capturas reales ---------- */

function MarcoNavegador({ src, alt, url, width, height }: { src: string; alt: string; url: string; width: number; height: number }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_18px_40px_-28px_rgba(16,46,69,0.45)]">
      <div className="flex items-center gap-2 border-b border-slate-200 bg-slate-50 px-3 py-2">
        <span className="flex gap-1.5" aria-hidden="true">
          <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
          <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
          <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
        </span>
        <span className="ml-1 min-w-0 flex-1 truncate rounded-md bg-white px-2 py-0.5 text-xs text-slate-500 ring-1 ring-slate-200">{url}</span>
      </div>
      <img src={src} alt={alt} width={width} height={height} loading="lazy" decoding="async" className="block h-auto w-full" />
    </div>
  );
}

function MarcoMovil({ src, alt, width, height }: { src: string; alt: string; width: number; height: number }) {
  return (
    <div className="mx-auto w-full max-w-[280px] overflow-hidden rounded-[28px] border-[6px] border-[#102e45] bg-white shadow-[0_18px_40px_-28px_rgba(16,46,69,0.55)]">
      <img src={src} alt={alt} width={width} height={height} loading="lazy" decoding="async" className="block h-auto w-full" />
    </div>
  );
}

export default function OfertaFundadorPage() {
  const plazas = usePlazasLanzamiento();
  const terminada = useTarifaFundadorTerminada();

  return (
    <div className="min-h-screen flex flex-col bg-[#fafaf7] text-slate-800">
      <SEOHead
        title="Oferta Fundador: Negocio Destacado regional | Visto en Maps"
        description={terminada
          ? "Destacados por semanas en Visto en Maps: 8 € por código postal, 15 € por ciudad, 25 € por comunidad autónoma y 80 € en toda España. Precios sin IVA."
          : "Edición Fundador del Negocio Destacado regional en Visto en Maps: 50 €/año por 1 ficha o Pack Agencias de 5 fichas por 199 €/año, hasta el 31 de diciembre de 2026. Sin IVA y sin renovación automática."}
        canonical="https://vistoenmaps.com/oferta-fundador"
        robots="noindex,follow"
      />
      <Header />
      <main className="flex-1">
        {/* Primer pantallazo */}
        <section className="bg-[#102e45] text-white">
          <div className="container grid gap-8 py-8 md:py-14 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:items-center lg:gap-12">
            <div className="max-w-2xl">
              {!terminada && (
                <p className="inline-flex max-w-full items-center gap-2 rounded-full border border-[#e3b75a]/60 px-3 py-1 text-xs font-semibold uppercase tracking-[0.08em] text-[#e3b75a] sm:tracking-[0.12em]">
                  Edición Fundador · No se vuelve a repetir
                </p>
              )}
              <h1 className="mt-4 text-[2rem] leading-[1.15] font-semibold tracking-tight md:text-5xl md:leading-[1.08] [text-wrap:balance]">
                {terminada ? "Tu negocio, el primero de su categoría en la zona que elijas" : "Tu negocio, el primero de su categoría en toda tu comunidad autónoma"}
              </h1>
              <p className="mt-4 text-lg leading-relaxed text-slate-200 md:mt-5">
                {terminada ? "El Negocio Destacado fija tu ficha la primera y marcada como destacada en su categoría, en el código postal, la ciudad, la comunidad autónoma o toda España, con enlace directo a tu web y acceso inmediato a tu contacto." : "El Negocio Destacado regional fija tu ficha la primera y marcada como destacada en su categoría dentro de toda tu comunidad, con enlace directo a tu web y acceso inmediato a tu contacto."}
              </p>
              {terminada ? (
                <>
                  <p className="mt-5 text-lg font-semibold text-[#f3dca6]">La Tarifa Fundador ha terminado. Ahora los Destacados se contratan por semanas.</p>
                  <ul className="mt-3 grid max-w-xl grid-cols-2 gap-2">
                    {PRECIOS_SEMANALES.map((p) => (
                      <li key={p.id}>
                        <a href={p.urlPago} target="_blank" rel="noopener noreferrer" className="flex h-full min-h-12 flex-col justify-center rounded-xl bg-[#e3b75a] px-3 py-2.5 text-[#102e45] transition-colors hover:bg-[#d4a648] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">
                          <span className="text-sm font-semibold leading-snug">{p.accion}</span>
                          <span className="mt-auto whitespace-nowrap pt-0.5 text-base font-semibold sm:text-lg">{p.precio}</span>
                        </a>
                      </li>
                    ))}
                  </ul>
                  <p className="mt-2 text-sm text-slate-300">Precios sin IVA. Los Destacados semanales tienen 1 sola plaza exclusiva por categoría y zona, en cada nivel: código postal, ciudad, comunidad autónoma y toda España.</p>
                </>
              ) : (
                <>
                  <div className="mt-5 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                    <span className="text-4xl font-semibold text-white md:text-5xl">50 €<span className="text-xl font-medium">/año</span></span>
                    <span className="text-sm text-slate-300">1 ficha · sin IVA</span>
                  </div>
                  <CuentaAtrasFundador className="mt-4" />
                </>
              )}
              <p className="mt-2 text-sm text-slate-300">
                {terminada ? "En Stripe indicas el nombre del negocio y el enlace de tu ficha." : `Pack Agencias: 199 €/año por 5 fichas. ${plazas ? `Quedan ${plazas.libres} de ${plazas.cupos} plazas de lanzamiento.` : "Solo 10 plazas de lanzamiento."}`}
              </p>
              <div className="mt-6 flex flex-col gap-3 sm:flex-row md:mt-7">
                {terminada ? (
                  <Link href={RUTA_SOLICITUD} className={botonClaro}>Solicitar un destacado</Link>
                ) : (
                  <>
                    <a href={STRIPE_FUNDADOR} target="_blank" rel="noopener noreferrer" className={botonDorado}>Activar Tarifa Fundador, 50 €/año</a>
                    <a href="#tarifas" className={botonClaro}>Ver las dos tarifas</a>
                  </>
                )}
              </div>
              <p className="mt-4 text-sm text-slate-300">{terminada ? "Se renueva automáticamente cada semana, sin IVA." : "Pago único anual, sin IVA y sin renovación automática. 1 plaza regional por categoría y comunidad autónoma."}</p>
            </div>
            <AnimacionPosicion />
          </div>
        </section>

        {/* Escasez */}
        <section className="border-b border-slate-200 bg-[#fafaf7]">
          <div className="container grid gap-8 py-10 md:py-14 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:items-center lg:gap-12">
            <div>
              <h2 className="text-2xl font-semibold text-[#102e45] md:text-3xl [text-wrap:balance]">{terminada ? "Destacados por semanas" : "La Tarifa Fundador termina el 31 de diciembre."}</h2>
              <p className="mt-4 leading-relaxed text-slate-700">
                {terminada
                  ? "La Tarifa Fundador y el Pack Agencias terminaron el 31 de diciembre de 2026 a las 23:59 (hora de Madrid) y ya no están disponibles. Los Destacados se contratan por semanas: 8 € por código postal, 15 € por ciudad, 25 € por comunidad autónoma y 80 € en toda España (sin IVA)."
                  : <>La Edición Fundador de 50 €/año está disponible hasta el <strong className="font-semibold text-[#102e45]">31 de diciembre de 2026 a las 23:59</strong> (hora de Madrid). Desde el 1 de enero de 2027, los Destacados se contratan por semanas.</>}
              
              </p>
              <p className="mt-3 leading-relaxed text-slate-700">
                {terminada ? <>Los Destacados semanales tienen 1 sola plaza exclusiva por categoría y zona, en cada nivel: código postal, ciudad, comunidad autónoma y toda España. Cuando entra un competidor, tu zona queda cerrada mientras dure su destacado.</> : <>Además, solo existe <strong className="font-semibold text-[#102e45]">1 plaza regional por categoría y comunidad autónoma</strong>. Cuando entra un competidor, tu zona queda cerrada 12 meses y esta tarifa no vuelve a abrirse para ella.</>}
              </p>
            </div>
            <AnimacionPlazas plazas={plazas} terminada={terminada} />
          </div>
        </section>

        {/* Imágenes reales */}
        <section className="bg-white">
          <div className="container py-10 md:py-16">
            <div className="max-w-3xl">
              <h2 className="text-2xl font-semibold text-[#102e45] md:text-3xl [text-wrap:balance]">Así se ve un Negocio Destacado en Visto en Maps</h2>
              <p className="mt-3 leading-relaxed text-slate-700">Capturas reales del directorio, sin montajes.</p>
            </div>

            <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px] lg:items-start lg:gap-8">
              <figure className="hidden md:block">
                <MarcoNavegador
                  src="/img/oferta-fundador/destacado-listado-escritorio.webp"
                  alt="Listado de cerrajeros en Madrid en Visto en Maps: el Negocio Destacado aparece el primero con su distintivo, botón de llamada, enlace a la web y acceso a la ficha, por delante de los recomendados"
                  url="vistoenmaps.com/cerrajeros/madrid"
                  width={1400}
                  height={1351}
                />
                <figcaption className="mt-3 text-sm leading-relaxed text-slate-600">
                  Listado de cerrajeros en Madrid, en escritorio. El Destacado va fijado el primero, con su distintivo, el botón de llamada y el enlace directo a su web, por delante de los recomendados y las fichas verificadas.
                </figcaption>
              </figure>
              <figure className="md:hidden">
                <MarcoMovil
                  src="/img/oferta-fundador/destacado-listado-movil.webp"
                  alt="Listado de cerrajeros en Madrid en el móvil: el Negocio Destacado aparece el primero con su distintivo, botón de llamada, web y ficha, por delante de los recomendados"
                  width={640}
                  height={2101}
                />
                <figcaption className="mt-3 text-sm leading-relaxed text-slate-600">
                  Listado de cerrajeros en Madrid, en el móvil. El Destacado va fijado el primero, con su distintivo, llamada, web y ficha, por delante del resto.
                </figcaption>
              </figure>
              <figure className="hidden lg:block">
                <MarcoMovil
                  src="/img/oferta-fundador/destacado-listado-movil.webp"
                  alt="El mismo listado de cerrajeros en Madrid visto en el móvil, con el Negocio Destacado en primer lugar"
                  width={640}
                  height={2101}
                />
                <figcaption className="mt-3 text-sm leading-relaxed text-slate-600">El mismo listado en el móvil: el Destacado sigue siendo lo primero que se ve.</figcaption>
              </figure>
            </div>
            <p className="mt-4 max-w-3xl text-sm leading-relaxed text-slate-600">
              En la captura, el distintivo dice «Toda España» porque ese destacado es nacional. El destacado regional usa el mismo formato de tarjeta fijada en primer lugar, y se reserva a una sola ficha por categoría dentro de tu comunidad autónoma.
            </p>

            <div className="mt-12 grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px] lg:items-start lg:gap-8">
              <figure className="hidden md:block">
                <MarcoNavegador
                  src="/img/oferta-fundador/ficha-verificada-escritorio.webp"
                  alt="Ficha verificada de YoteaBro Cerrajeros Chamartín en Visto en Maps, con el sello Verificado, datos del negocio, formulario de presupuesto, botón de llamada y enlace a la web"
                  url="vistoenmaps.com/cerrajeros/madrid/chamartin/yoteabro-cerrajeros-chamartin-madrid"
                  width={1400}
                  height={1045}
                />
                <figcaption className="mt-3 text-sm leading-relaxed text-slate-600">
                  Ficha completa y verificada de YoteaBro Cerrajeros Chamartín: sello de verificación, datos del negocio, formulario de presupuesto, llamada directa y enlace a la web.
                </figcaption>
              </figure>
              <figure className="md:hidden">
                <MarcoMovil
                  src="/img/oferta-fundador/ficha-verificada-movil.webp"
                  alt="Ficha verificada de YoteaBro Cerrajeros Chamartín vista en el móvil, con el sello Verificado"
                  width={640}
                  height={1887}
                />
                <figcaption className="mt-3 text-sm leading-relaxed text-slate-600">
                  Ficha completa y verificada de YoteaBro Cerrajeros Chamartín en el móvil, con su sello de verificación.
                </figcaption>
              </figure>
              <figure className="hidden lg:block">
                <MarcoMovil
                  src="/img/oferta-fundador/ficha-verificada-movil.webp"
                  alt="La ficha verificada de YoteaBro Cerrajeros Chamartín vista en el móvil"
                  width={640}
                  height={1887}
                />
                <figcaption className="mt-3 text-sm leading-relaxed text-slate-600">La misma ficha en el móvil.</figcaption>
              </figure>
            </div>
          </div>
        </section>

        {/* Exclusividad */}
        <section className="border-y border-slate-200 bg-[#fafaf7]">
          <div className="container py-10 md:py-14">
            <div className="max-w-3xl">
              <h2 className="text-2xl font-semibold text-[#102e45] md:text-3xl">{terminada ? "Una sola plaza exclusiva por categoría y zona" : "Una sola plaza por categoría y comunidad"}</h2>
              {terminada ? (
                <>
                  <p className="mt-4 leading-relaxed text-slate-700">Los Destacados semanales tienen 1 sola plaza exclusiva por categoría y zona, en cada nivel: código postal, ciudad, comunidad autónoma y toda España.</p>
                  <p className="mt-3 leading-relaxed text-slate-700">Mientras la plaza esté ocupada, los demás negocios de tu categoría en esa zona siguen en el listado normal y tu ficha sigue la primera.</p>
                </>
              ) : (
                <>
              <p className="mt-4 leading-relaxed text-slate-700">
                Solo existe <strong className="font-semibold text-[#102e45]">1 plaza regional por categoría y comunidad autónoma</strong>. Cuando se ocupa en tu comunidad y tu categoría, queda cerrada para el resto de competidores durante todo el año: ellos siguen en el listado normal y tu ficha sigue la primera.
              </p>
              <p className="mt-3 leading-relaxed text-slate-700">
                Además, si hay un destacado nacional vigente en esa categoría, no se admiten destacados regionales mientras dure, y al revés.
              </p>
                </>
              )}
            </div>
          </div>
        </section>

        {/* Tarifas */}
        <section id="tarifas" className="container scroll-mt-20 py-10 md:py-16">
          {terminada ? (
            <>
              <div className="max-w-3xl">
                <h2 className="text-2xl font-semibold text-[#102e45] md:text-3xl">Destacados por semanas</h2>
                <p className="mt-3 leading-relaxed text-slate-700">
                  La Tarifa Fundador y el Pack Agencias terminaron el 31 de diciembre de 2026 a las 23:59 (hora de Madrid) y ya no están disponibles. Los Destacados semanales tienen 1 sola plaza exclusiva por categoría y zona, en cada nivel: código postal, ciudad, comunidad autónoma y toda España. Elige el alcance del destacado. Precios sin IVA. Los Destacados semanales se renuevan automáticamente cada semana. Para detener las siguientes renovaciones, escribe a hola@vistoenmaps.com.
                </p>
              </div>
              <ul className="mt-6 divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white md:mt-8 lg:max-w-3xl">
                {PRECIOS_SEMANALES.map((p) => (
                  <li key={p.id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:gap-6">
                    <div className="flex flex-1 items-baseline justify-between gap-4">
                      <span className="text-slate-700">{p.ambito}</span>
                      <span className="whitespace-nowrap text-xl font-semibold text-[#102e45]">{p.precio}</span>
                    </div>
                    <div className="sm:w-72 sm:shrink-0">
                      <a href={p.urlPago} target="_blank" rel="noopener noreferrer" className={botonPrimario.replace("whitespace-nowrap", "whitespace-normal").replace("sm:w-auto", "sm:w-full")}>{p.accion}</a>
                    </div>
                  </li>
                ))}
              </ul>
              <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                <Link href={RUTA_SOLICITUD} className={botonSecundario}>Solicitar un destacado</Link>
              </div>
              <p className="mt-3 text-sm text-slate-600">
                También puedes escribirnos a{" "}
                <a href="mailto:hola@vistoenmaps.com" className="font-medium text-[#1B4965] underline underline-offset-2">hola@vistoenmaps.com</a>{" "}
                y te confirmamos la disponibilidad en tu categoría y zona.
              </p>
            </>
          ) : (
            <>
              <div className="max-w-3xl">
                <h2 className="text-2xl font-semibold text-[#102e45] md:text-3xl">Tarifas de la Edición Fundador</h2>
                <p className="mt-3 leading-relaxed text-slate-700">
                  Disponibles hasta el 31 de diciembre de 2026 a las 23:59 (hora de Madrid). Pago único anual, sin IVA y sin renovación automática.
                </p>
              </div>
              <div className="mt-6 grid gap-4 md:mt-8 md:grid-cols-2 md:gap-6 lg:max-w-5xl">
                <article className="relative flex flex-col rounded-2xl border-2 border-[#1B4965] bg-white p-6 md:p-8">
                  <p className="absolute -top-3 left-6 rounded-full bg-[#e3b75a] px-3 py-0.5 text-xs font-semibold text-[#102e45]">Edición Fundador</p>
                  <h3 className="mt-1 text-xl font-semibold text-[#102e45]">Tarifa Fundador</h3>
                  <p className="mt-1 text-slate-600">1 ficha destacada regional</p>
                  <p className="mt-5 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                    <span className="text-4xl font-semibold text-[#102e45]">50 €<span className="text-xl font-medium">/año</span></span>
                    <span className="text-slate-500">sin IVA</span>
                  </p>
                  <p className="mt-1 text-sm font-medium text-[#7a5a17]">{TEXTO_FIN_TARIFA}.</p>
                  <ul className="mt-5 space-y-2 text-slate-700">
                    <li>Para un negocio que quiere la plaza de su categoría en su comunidad.</li>
                    <li>12 meses de destacado desde la activación.</li>
                    <li>Sin permanencia ni renovación automática.</li>
                  </ul>
                  <div className="mt-6 pt-2 md:mt-auto md:pt-8">
                    <a href={STRIPE_FUNDADOR} target="_blank" rel="noopener noreferrer" className={botonPrimario + " sm:w-full"}>
                      Activar Tarifa Fundador, 50 €/año
                    </a>
                    <p className="mt-2 text-center text-xs text-slate-500">Pago seguro en Stripe. Se abre en una pestaña nueva.</p>
                  </div>
                </article>

                <article className="flex flex-col rounded-2xl border border-slate-200 bg-white p-6 md:p-8">
                  <h3 className="text-xl font-semibold text-[#102e45]">Pack Agencias</h3>
                  <p className="mt-1 text-slate-600">5 fichas destacadas regionales</p>
                  <p className="mt-5 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                    <span className="text-4xl font-semibold text-[#102e45]">199 €<span className="text-xl font-medium">/año</span></span>
                    <span className="text-slate-500">sin IVA</span>
                  </p>
                  <p className="mt-1 text-sm text-slate-600">39,80 €/año por ficha. Disponible hasta el 31 de diciembre a las 23:59.</p>
                  <ul className="mt-5 space-y-2 text-slate-700">
                    <li>Para agencias SEO y de marketing que gestionan varios clientes.</li>
                    <li>Cada ficha ocupa su propia plaza, respetando la regla de 1 plaza regional por categoría y comunidad autónoma.</li>
                    <li>Sin permanencia ni renovación automática.</li>
                  </ul>
                  <div className="mt-6 pt-2 md:mt-auto md:pt-8">
                    <a href={STRIPE_AGENCIAS} target="_blank" rel="noopener noreferrer" className={botonSecundario + " sm:w-full"}>
                      Contratar Pack Agencias, 199 €/año
                    </a>
                    <p className="mt-2 text-center text-xs text-slate-500">Pago seguro en Stripe. Se abre en una pestaña nueva.</p>
                  </div>
                </article>
              </div>

              <div className="mt-10 lg:max-w-5xl">
                <h3 className="text-lg font-semibold text-[#102e45]">Desde el 1 de enero de 2027, Destacados por semanas</h3>
                <dl className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {PRECIOS_SEMANALES.map((p) => (
                    <div key={p.id} className="rounded-xl border border-slate-200 bg-white p-4">
                      <dt className="text-sm text-slate-600">{p.ambito}</dt>
                      <dd className="mt-0.5 text-xl font-semibold text-[#102e45]">{p.precio}</dd>
                    </div>
                  ))}
                </dl>
                <p className="mt-2 text-sm text-slate-600">Precios sin IVA.</p>
              </div>
            </>
          )}
        </section>

        {/* Qué incluye */}
        <section className="border-y border-slate-200 bg-white">
          <div className="container py-10 md:py-14">
            <div className="max-w-3xl">
              <h2 className="text-2xl font-semibold text-[#102e45] md:text-3xl">Qué incluye la plaza destacada</h2>
              <dl className="mt-6 divide-y divide-slate-200 border-y border-slate-200">
                {(terminada ? incluye.map(([titulo, texto]) => [titulo, titulo === "Posición prioritaria" ? "Tu ficha queda fijada la primera en los listados de tu categoría dentro de la zona contratada." : texto]) : incluye).map(([titulo, texto]) => (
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
              {(terminada ? [
                ["Contratas en Stripe", "Suscripción semanal, en euros, en una página de pago segura de Stripe."],
                ["Te confirmamos por correo", "Te escribimos desde hola@vistoenmaps.com para verificar tu ficha y comprobar que la plaza sigue libre en tu categoría y zona."],
                ["Activamos tu destacado", "Tu ficha queda destacada mientras esté activa la suscripción semanal."],
              ] : pasos).map(([titulo, texto], i) => (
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
                    La facturación corre a cargo de {TITULAR.nombre}. {terminada ? "El importe final es sin IVA: pagas exactamente el precio indicado, sin impuestos añadidos." : "El importe final es sin IVA: pagas exactamente 50 € o 199 €, sin impuestos añadidos."}
                  </p>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{TEXTO_IVA}</p>
                </div>
                <div>
                  <h3 className="font-semibold text-[#102e45]">{terminada ? "Suscripción semanal" : "Pago único, sin renovación"}</h3>
                  <p className="mt-1 leading-relaxed text-slate-700">{terminada ? "Los Destacados semanales se renuevan automáticamente cada semana. Para detener las siguientes renovaciones, escribe a hola@vistoenmaps.com." : "Pagas una vez por el año. No hay renovación automática ni permanencias."}</p>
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
              {preguntasFrecuentes(terminada).map(([pregunta, respuesta]) => (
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
        <section className="bg-[#102e45] text-white">
          <div className="container py-10 md:py-14">
            <div className="max-w-3xl">
              <p className="text-sm font-semibold uppercase tracking-[0.12em] text-[#e3b75a]">{terminada ? "Destacados por semanas" : "Edición Fundador · No se vuelve a repetir"}</p>
              <h2 className="mt-3 text-2xl font-semibold md:text-3xl">Reserva la plaza de tu categoría antes de que se cierre</h2>
              <p className="mt-3 leading-relaxed text-slate-200">
                {terminada
                  ? "La Tarifa Fundador y el Pack Agencias han terminado. Los Destacados se contratan por semanas: 8 € por código postal, 15 € por ciudad, 25 € por comunidad autónoma y 80 € en toda España (sin IVA)."
                  : `${TEXTO_FIN_TARIFA}: 50 €/año por 1 ficha o 199 €/año el Pack Agencias de 5 fichas.`} {terminada ? "Cuando se ocupa la plaza de tu categoría y zona, queda cerrada mientras dure ese destacado." : "Cuando la plaza de tu categoría en tu comunidad se ocupa, queda cerrada el resto del año."}
              </p>
              {!terminada && <CuentaAtrasFundador className="mt-5" />}
              <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                {terminada ? (
                  <div className="grid w-full grid-cols-1 gap-2 sm:grid-cols-2">
                    {PRECIOS_SEMANALES.map((p) => (
                      <a key={p.id} href={p.urlPago} target="_blank" rel="noopener noreferrer" className={botonDorado.replace("whitespace-nowrap", "whitespace-normal").replace("sm:w-auto", "sm:w-full")}>{p.accion}, {p.precio}</a>
                    ))}
                    <Link href={RUTA_SOLICITUD} className={botonClaro}>Solicitar un destacado</Link>
                  </div>
                ) : (
                  <a href={STRIPE_FUNDADOR} target="_blank" rel="noopener noreferrer" className={botonDorado}>Activar Tarifa Fundador, 50 €/año</a>
                )}
                {!terminada && <a href={STRIPE_AGENCIAS} target="_blank" rel="noopener noreferrer" className={botonClaro}>Contratar Pack Agencias, 199 €/año</a>}
              </div>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
