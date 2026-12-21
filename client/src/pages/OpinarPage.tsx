import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useParams } from "wouter";
import {
  Star,
  CheckCircle2,
  MapPin,
  ShieldCheck,
  ArrowLeft,
  Loader2,
  Send,
  Sparkles,
} from "lucide-react";
import SEOHead from "@/components/SEOHead";
import NotFound from "@/pages/NotFound";
import { getCategoria } from "@/data";
import { useFindNegocio, useAllCiudades, useAllBarrios } from "@/hooks/useSupabaseNegocios";
import {
  MIN_ALIAS,
  MAX_ALIAS,
  MIN_COMENTARIO,
  MAX_COMENTARIO,
  MAX_SERVICIO,
  normalizarOrigenOpinion,
} from "../../../shared/opiniones.mjs";

const ETIQUETAS_ESTRELLAS = [
  "",
  "Muy mala",
  "Mejorable",
  "Correcta",
  "Muy buena",
  "Excelente",
];

export default function OpinarPage() {
  const params = useParams<{
    categoria: string;
    ciudad: string;
    barrio: string;
    negocio: string;
  }>();
  const categoria = (params.categoria || "").toLowerCase();
  const ciudad = (params.ciudad || "").toLowerCase();
  const barrio = (params.barrio || "").toLowerCase();
  const negocioSlug = (params.negocio || "").toLowerCase();

  const cat = getCategoria(categoria);
  const { negocio: neg, loaded } = useFindNegocio(categoria, ciudad, barrio, negocioSlug);
  const { allCiudades } = useAllCiudades();
  const { allBarrios } = useAllBarrios();

  const ciu = allCiudades.find((c) => c.slug === ciudad);
  const bar = allBarrios.find((b) => b.slug === barrio && b.ciudad_slug === ciudad);

  const [estrellas, setEstrellas] = useState<number>(0);
  const [hoverEstrella, setHoverEstrella] = useState<number>(0);
  const [alias, setAlias] = useState("");
  const [servicio, setServicio] = useState("");
  const [comentario, setComentario] = useState("");
  const [acepta, setAcepta] = useState(false);
  const [website, setWebsite] = useState(""); // honeypot anti-spam
  const [enviando, setEnviando] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [enviado, setEnviado] = useState(false);
  const loadedAtRef = useRef<number>(Date.now());

  const origen = useMemo(() => {
    const src = new URLSearchParams(window.location.search).get("src");
    return normalizarOrigenOpinion(src || "enlace");
  }, []);

  // Marcar página como noindex, follow (es un formulario de captación, no una landing duplicada)
  useEffect(() => {
    let meta = document.querySelector('meta[name="robots"]');
    const existed = !!meta;
    const prev = meta?.getAttribute("content") || "";
    if (!meta) {
      meta = document.createElement("meta");
      meta.setAttribute("name", "robots");
      document.head.appendChild(meta);
    }
    meta.setAttribute("content", "noindex, follow");
    return () => {
      if (!existed) {
        meta?.remove();
      } else if (prev) {
        meta?.setAttribute("content", prev);
      } else {
        meta?.removeAttribute("content");
      }
    };
  }, []);

  if (!cat) return <NotFound />;

  if (!neg && !loaded) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center px-4">
        <div className="flex flex-col items-center gap-3 text-slate-600">
          <Loader2 className="w-7 h-7 animate-spin text-[#1B4965]" />
          <p className="text-sm font-medium">Cargando ficha del negocio…</p>
        </div>
      </div>
    );
  }

  if (!neg) return <NotFound />;
  const negNombre = neg.nombre;

  const rutaFicha = `/${neg.categoria_slug}/${neg.ciudad_slug}/${neg.barrio_slug || "centro"}/${neg.slug}`;
  const ciudadLabel = ciu?.nombre || neg.ciudad_slug;
  const barrioLabel = bar?.nombre && bar.slug !== "centro" ? `${bar.nombre}, ${ciudadLabel}` : ciudadLabel;
  const estrellaActiva = hoverEstrella || estrellas;
  const caracteresRestantes = MIN_COMENTARIO - comentario.trim().length;

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (enviando) return;
    setErrorMsg("");

    if (estrellas < 1 || estrellas > 5) {
      setErrorMsg("Selecciona una puntuación de 1 a 5 estrellas.");
      return;
    }
    if (alias.trim().length < MIN_ALIAS) {
      setErrorMsg(`Escribe tu nombre o alias (mínimo ${MIN_ALIAS} caracteres).`);
      return;
    }
    if (comentario.trim().length < MIN_COMENTARIO) {
      setErrorMsg(`Cuéntanos un poco más (mínimo ${MIN_COMENTARIO} caracteres).`);
      return;
    }
    if (!acepta) {
      setErrorMsg("Confirma que es tu experiencia personal antes de enviar.");
      return;
    }

    setEnviando(true);
    try {
      const resp = await fetch("/api/opiniones", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ficha_ruta: rutaFicha,
          negocio_nombre: negNombre,
          estrellas,
          alias: alias.trim(),
          servicio: servicio.trim() || undefined,
          comentario: comentario.trim(),
          experiencia_propia: true,
          origen,
          website,
          form_loaded_at: loadedAtRef.current,
        }),
      });
      const json = await resp.json().catch(() => ({}));
      if (!resp.ok) {
        setErrorMsg(json?.error || "No se pudo enviar tu reseña. Inténtalo de nuevo.");
        return;
      }
      setEnviado(true);
    } catch {
      setErrorMsg("Error de conexión. Comprueba tu red e inténtalo de nuevo.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#F1F5F9] to-[#F8FAFC] text-slate-900 flex flex-col">
      <SEOHead
        title={`Dejar reseña a ${neg.nombre} | Visto en Maps`}
        description={`Comparte tu experiencia real con ${neg.nombre} (${cat.nombre} en ${ciudadLabel}) en Visto en Maps.`}
        canonical={`https://vistoenmaps.com${rutaFicha}`}
      />

      {/* Cabecera minimalista sin distracciones */}
      <header className="w-full border-b border-slate-200/80 bg-white/95 backdrop-blur-sm sticky top-0 z-20">
        <div className="max-w-xl mx-auto px-4 h-14 flex items-center justify-between gap-3">
          <Link href="/" className="flex items-center gap-2 font-extrabold text-[#1B4965] text-sm sm:text-base">
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-[#1B4965] text-white text-xs font-black">
              VM
            </span>
            <span>Visto en Maps</span>
          </Link>
          <Link
            href={rutaFicha}
            className="inline-flex items-center gap-1 text-xs sm:text-sm font-semibold text-slate-600 hover:text-[#1B4965]"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Ver ficha
          </Link>
        </div>
      </header>

      <main className="flex-1 w-full max-w-xl mx-auto px-4 py-6 sm:py-10">
        {/* Tarjeta negocio */}
        <div className="rounded-2xl bg-white border border-slate-200/90 shadow-sm p-5 sm:p-6">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-orange-50 border border-orange-200 px-2.5 py-0.5 text-xs font-bold text-orange-800">
              <Sparkles className="w-3 h-3" /> {cat.nombre}
            </span>
            <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
              <MapPin className="w-3.5 h-3.5 text-slate-400" /> {barrioLabel}
            </span>
          </div>
          <h1 className="mt-2.5 text-xl sm:text-2xl font-extrabold text-slate-900 leading-tight">
            {neg.nombre}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Cuéntanos tu experiencia real. No hace falta crear cuenta y ayuda a otros vecinos a elegir.
          </p>
        </div>

        {/* Estado de confirmación */}
        {enviado ? (
          <div
            role="status"
            className="mt-5 rounded-2xl bg-white border border-emerald-200 shadow-sm p-6 sm:p-8 text-center space-y-4"
          >
            <div className="mx-auto w-14 h-14 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <div>
              <h2 className="text-xl font-extrabold text-slate-900">
                ¡Muchas gracias por tu reseña!
              </h2>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Tu opinión sobre <strong>{neg.nombre}</strong> ha quedado registrada correctamente. Tras una breve revisión anti-spam se publicará en su ficha de Visto en Maps.
              </p>
            </div>
            <div className="pt-2 flex flex-col sm:flex-row justify-center gap-2.5">
              <Link
                href={rutaFicha}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#1B4965] hover:bg-[#143950] text-white px-5 py-3 text-sm font-bold transition-colors"
              >
                Ver ficha de {neg.nombre}
              </Link>
              <Link
                href="/"
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 px-5 py-3 text-sm font-semibold transition-colors"
              >
                Ir a Visto en Maps
              </Link>
            </div>
          </div>
        ) : (
          <form
            onSubmit={onSubmit}
            className="mt-5 rounded-2xl bg-white border border-slate-200/90 shadow-sm p-5 sm:p-6 space-y-5"
            noValidate
          >
            {/* Selector táctil 1-5 estrellas */}
            <fieldset>
              <legend className="text-sm font-bold text-slate-900">
                1. ¿Qué nota le das a {neg.nombre}? <span className="text-red-600">*</span>
              </legend>
              <div
                className="mt-3 flex items-center justify-between sm:justify-start sm:gap-3"
                role="radiogroup"
                aria-label="Puntuación de 1 a 5 estrellas"
              >
                {[1, 2, 3, 4, 5].map((n) => {
                  const activa = n <= estrellaActiva;
                  return (
                    <button
                      key={n}
                      type="button"
                      role="radio"
                      aria-checked={estrellas === n}
                      aria-label={`${n} de 5 estrellas - ${ETIQUETAS_ESTRELLAS[n]}`}
                      onClick={() => setEstrellas(n)}
                      onMouseEnter={() => setHoverEstrella(n)}
                      onMouseLeave={() => setHoverEstrella(0)}
                      className={`min-w-[52px] min-h-[52px] rounded-2xl border flex items-center justify-center transition-all active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400 ${
                        activa
                          ? "border-amber-300 bg-amber-50 shadow-sm"
                          : "border-slate-200 bg-slate-50 hover:border-slate-300"
                      }`}
                    >
                      <Star
                        className={`w-8 h-8 transition-colors ${
                          activa ? "fill-amber-400 text-amber-500" : "text-slate-300"
                        }`}
                      />
                    </button>
                  );
                })}
              </div>
              <p className="mt-2 text-xs font-semibold text-amber-700 min-h-[1rem]">
                {estrellaActiva ? `${estrellaActiva}/5 · ${ETIQUETAS_ESTRELLAS[estrellaActiva]}` : "Pulsa una estrella para valorar"}
              </p>
            </fieldset>

            {/* Nombre público */}
            <div>
              <label htmlFor="opinar-alias" className="block text-sm font-bold text-slate-900">
                2. Tu nombre o alias <span className="text-red-600">*</span>
              </label>
              <input
                id="opinar-alias"
                type="text"
                required
                minLength={MIN_ALIAS}
                maxLength={MAX_ALIAS}
                autoComplete="name"
                value={alias}
                onChange={(e) => setAlias(e.target.value)}
                placeholder="Ej.: Laura M."
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-3 text-base sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1B4965]"
              />
            </div>

            {/* Servicio opcional */}
            <div>
              <label htmlFor="opinar-servicio" className="block text-sm font-bold text-slate-900">
                3. Servicio recibido <span className="font-normal text-slate-500">(opcional)</span>
              </label>
              <input
                id="opinar-servicio"
                type="text"
                maxLength={MAX_SERVICIO}
                value={servicio}
                onChange={(e) => setServicio(e.target.value)}
                placeholder="Ej.: Urgencia 24h, revisión anual, presupuesto…"
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-3 text-base sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1B4965]"
              />
            </div>

            {/* Comentario */}
            <div>
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="opinar-comentario" className="block text-sm font-bold text-slate-900">
                  4. Tu experiencia <span className="text-red-600">*</span>
                </label>
                <span className="text-xs text-slate-500">
                  {comentario.trim().length}/{MAX_COMENTARIO}
                </span>
              </div>
              <textarea
                id="opinar-comentario"
                required
                rows={4}
                minLength={MIN_COMENTARIO}
                maxLength={MAX_COMENTARIO}
                value={comentario}
                onChange={(e) => setComentario(e.target.value)}
                placeholder="¿Cómo fue el trato, la puntualidad o el resultado final?"
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-3 text-base sm:text-sm text-slate-900 leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#1B4965]"
              />
              {caracteresRestantes > 0 && comentario.trim().length > 0 && (
                <p className="mt-1 text-xs text-slate-500">
                  Te faltan {caracteresRestantes} {caracteresRestantes === 1 ? "carácter" : "caracteres"} para el mínimo ({MIN_COMENTARIO}).
                </p>
              )}
            </div>

            {/* Honeypot anti-spam oculto para usuarios reales */}
            <div aria-hidden="true" className="sr-only">
              <label htmlFor="opinar-website">Web</label>
              <input
                id="opinar-website"
                name="website"
                type="text"
                tabIndex={-1}
                autoComplete="off"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
              />
            </div>

            {/* Confirmación */}
            <label className="flex items-start gap-2.5 text-xs sm:text-sm text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={acepta}
                onChange={(e) => setAcepta(e.target.checked)}
                required
                className="mt-0.5 h-4 w-4 rounded border-slate-300 text-[#1B4965] focus:ring-[#1B4965]"
              />
              <span>
                Confirmo que es mi experiencia real con este negocio y acepto que mi nombre público y reseña aparezcan tras moderación. He leído la{" "}
                <a href="/privacidad" target="_blank" rel="noopener noreferrer" className="underline font-semibold text-[#1B4965]">
                  política de privacidad
                </a>
                .
              </span>
            </label>

            {errorMsg && (
              <p role="alert" className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-sm text-red-700 font-medium">
                {errorMsg}
              </p>
            )}

            <button
              type="submit"
              disabled={enviando}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#1B4965] hover:bg-[#143950] disabled:opacity-60 text-white px-5 py-3.5 text-base font-extrabold shadow-sm transition-colors"
            >
              {enviando ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" /> Enviando reseña…
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" /> Publicar reseña
                </>
              )}
            </button>

            <p className="flex items-start gap-1.5 text-xs text-slate-500">
              <ShieldCheck className="w-4 h-4 shrink-0 text-slate-400 mt-0.5" />
              Todas las reseñas pasan un filtro anti-spam y moderación manual antes de publicarse.
            </p>
          </form>
        )}
      </main>
    </div>
  );
}
