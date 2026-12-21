import { useState, useEffect, useCallback, useRef } from "react";
import { Link } from "wouter";
import { Star, MessageSquare, ShieldCheck, ExternalLink, Send, Loader2 } from "lucide-react";
import { supabase } from "@/lib/supabase";
import {
  MIN_ALIAS,
  MAX_ALIAS,
  MIN_COMENTARIO,
  MAX_COMENTARIO,
  MAX_SERVICIO,
} from "../../../shared/opiniones.mjs";

export const columnasOpinion =
  "id,ficha_ruta,alias,estrellas,comentario,servicio,origen,negocio_nombre,estado,creado_en";

export type OpinionVem = {
  id: string;
  ficha_ruta: string;
  alias: string;
  estrellas: number;
  comentario: string;
  servicio?: string | null;
  origen?: string | null;
  negocio_nombre?: string | null;
  estado: "pendiente" | "aprobada" | "rechazada";
  creado_en: string;
};

export interface ResumenOpinionesVem {
  total: number;
  media: number;
  opiniones: OpinionVem[];
}

export default function OpinionesVem({
  ruta,
  nombre,
  onOpinionesCargadas,
}: {
  ruta: string;
  nombre: string;
  onOpinionesCargadas?: (resumen: ResumenOpinionesVem) => void;
}) {
  const [opiniones, setOpiniones] = useState<OpinionVem[]>([]);
  const [total, setTotal] = useState(0);
  const [media, setMedia] = useState(0);
  const [cargando, setCargando] = useState(true);
  const [errorLista, setErrorLista] = useState(false);
  const [abierto, setAbierto] = useState(false);
  const [alias, setAlias] = useState("");
  const [servicio, setServicio] = useState("");
  const [estrellas, setEstrellas] = useState(0);
  const [comentario, setComentario] = useState("");
  const [website, setWebsite] = useState("");
  const [acepta, setAcepta] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [mensaje, setMensaje] = useState("");
  const [exito, setExito] = useState(false);
  const [limite, setLimite] = useState(10);
  const loadedAtRef = useRef<number>(Date.now());

  const cargar = useCallback(async () => {
    setCargando(true);
    setErrorLista(false);
    const [list, ...counts] = await Promise.all([
      supabase
        .from("opiniones_vem")
        .select(columnasOpinion)
        .eq("ficha_ruta", ruta)
        .eq("estado", "aprobada")
        .order("creado_en", { ascending: false })
        .limit(limite),
      ...[1, 2, 3, 4, 5].map((n) =>
        supabase
          .from("opiniones_vem")
          .select("id", { count: "exact", head: true })
          .eq("ficha_ruta", ruta)
          .eq("estado", "aprobada")
          .eq("estrellas", n)
      ),
    ]);
    if (list.error || counts.some((v) => v.error)) {
      setErrorLista(true);
      onOpinionesCargadas?.({ total: 0, media: 0, opiniones: [] });
    } else {
      const rows = (list.data || []) as OpinionVem[];
      const t = counts.reduce((s, v) => s + (v.count || 0), 0);
      const m = t ? counts.reduce((s, v, i) => s + (v.count || 0) * (i + 1), 0) / t : 0;
      setOpiniones(rows);
      setTotal(t);
      setMedia(m);
      onOpinionesCargadas?.({ total: t, media: m, opiniones: rows });
    }
    setCargando(false);
  }, [ruta, limite, onOpinionesCargadas]);

  useEffect(() => {
    void cargar();
  }, [cargar]);

  useEffect(() => {
    if (
      window.location.hash === "#opiniones-vem" ||
      new URLSearchParams(window.location.search).get("opinar") === "1"
    ) {
      setAbierto(true);
      requestAnimationFrame(() =>
        document.getElementById("opiniones-vem")?.scrollIntoView({ block: "start" })
      );
    }
  }, []);

  async function publicar(e: React.FormEvent) {
    e.preventDefault();
    if (
      ocupado ||
      !acepta ||
      estrellas < 1 ||
      alias.trim().length < MIN_ALIAS ||
      comentario.trim().length < MIN_COMENTARIO
    ) {
      return;
    }
    setOcupado(true);
    setMensaje("");
    try {
      const resp = await fetch("/api/opiniones", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ficha_ruta: ruta,
          negocio_nombre: nombre,
          alias: alias.trim(),
          servicio: servicio.trim() || undefined,
          estrellas,
          comentario: comentario.trim(),
          experiencia_propia: true,
          origen: "ficha",
          website,
          form_loaded_at: loadedAtRef.current,
        }),
      });
      const json = await resp.json().catch(() => ({}));
      if (!resp.ok) {
        setMensaje(json?.error || "No se pudo enviar la reseña. Inténtalo más tarde.");
        return;
      }
      setExito(true);
      setAbierto(false);
      setComentario("");
      setServicio("");
      setEstrellas(0);
      setAcepta(false);
    } catch {
      setMensaje("No se pudo conectar. Inténtalo de nuevo.");
    } finally {
      setOcupado(false);
    }
  }

  const rutaOpinar = "/opinar" + ruta;
  const input =
    "w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-400";
  const btn =
    "inline-flex justify-center items-center gap-2 rounded-xl bg-[#1B4965] hover:bg-[#143950] px-4 py-2.5 text-sm font-bold text-white disabled:opacity-50 transition-colors";
  const btnOutline =
    "inline-flex justify-center items-center gap-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 px-3.5 py-2.5 text-sm font-semibold text-slate-800 transition-colors";

  return (
    <section
      id="opiniones-vem"
      className="scroll-mt-24 mt-6 rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 shadow-sm text-slate-900"
    >
      <div className="flex flex-wrap justify-between items-start gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-xl font-extrabold">
            <MessageSquare className="w-5 h-5 text-[#1B4965]" /> Reseñas en Visto en Maps
          </h2>
          <p className="text-sm text-slate-500 mt-1">
            Opiniones directas de nuestra comunidad, independientes de Google Maps.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link href={rutaOpinar} className={btn}>
            <Star className="w-4 h-4" /> Escribir reseña
          </Link>
          <button
            type="button"
            className={btnOutline}
            onClick={() => {
              setAbierto((v) => !v);
              setMensaje("");
              loadedAtRef.current = Date.now();
            }}
          >
            {abierto ? "Cerrar formulario" : "Opinar aquí"}
          </button>
        </div>
      </div>

      {exito && (
        <p role="status" className="mt-4 rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-sm text-emerald-800">
          ¡Gracias! Tu reseña está pendiente de moderación. Se publicará en cuanto pase el filtro anti-spam.
        </p>
      )}

      {abierto && (
        <div className="mt-4 rounded-xl border border-orange-200 bg-orange-50/50 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <h3 className="font-bold">Tu experiencia con {nombre}</h3>
            <Link
              href={rutaOpinar}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#1B4965] underline"
            >
              Abrir pantalla completa <ExternalLink className="w-3.5 h-3.5" />
            </Link>
          </div>
          <form className="space-y-3" onSubmit={publicar}>
            <fieldset>
              <legend className="text-sm font-bold">Tu valoración</legend>
              <div className="flex gap-2 my-2" role="group" aria-label="Puntuación">
                {[1, 2, 3, 4, 5].map((i) => (
                  <button
                    type="button"
                    key={i}
                    aria-label={i + " de 5 estrellas"}
                    aria-pressed={estrellas === i}
                    onClick={() => setEstrellas(i)}
                    className="rounded-lg p-1.5 focus-visible:ring-2 focus-visible:ring-orange-400"
                  >
                    <Star
                      className={
                        "w-8 h-8 " +
                        (i <= estrellas ? "fill-amber-400 text-amber-500" : "text-slate-300")
                      }
                    />
                  </button>
                ))}
              </div>
            </fieldset>
            <div className="grid sm:grid-cols-2 gap-3">
              <label className="block text-sm font-semibold">
                Nombre público o alias
                <input
                  required
                  minLength={MIN_ALIAS}
                  maxLength={MAX_ALIAS}
                  className={input + " mt-1"}
                  value={alias}
                  onChange={(e) => setAlias(e.target.value)}
                  placeholder="Ej.: María"
                />
              </label>
              <label className="block text-sm font-semibold">
                Servicio recibido (opcional)
                <input
                  maxLength={MAX_SERVICIO}
                  className={input + " mt-1"}
                  value={servicio}
                  onChange={(e) => setServicio(e.target.value)}
                  placeholder="Ej.: Urgencia 24h, revisión…"
                />
              </label>
            </div>
            <label className="block text-sm font-semibold">
              Cuéntanos tu experiencia
              <textarea
                required
                minLength={MIN_COMENTARIO}
                maxLength={MAX_COMENTARIO}
                rows={4}
                className={input + " mt-1"}
                value={comentario}
                onChange={(e) => setComentario(e.target.value)}
                placeholder="¿Qué servicio recibiste? ¿Cómo fue la atención?"
              />
            </label>
            <div aria-hidden="true" className="sr-only">
              <input
                type="text"
                name="website"
                tabIndex={-1}
                autoComplete="off"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
              />
            </div>
            <p className="text-xs text-slate-600">
              Solo experiencias reales, positivas o negativas. No publiques datos personales de terceros, insultos ni publicidad.
            </p>
            <label className="flex items-start gap-2 text-sm">
              <input
                type="checkbox"
                className="mt-1"
                checked={acepta}
                onChange={(e) => setAcepta(e.target.checked)}
                required
              />
              <span>
                Confirmo que es mi experiencia personal y acepto que mi alias y opinión se publiquen tras moderación. He leído la{" "}
                <a className="underline" href="/privacidad" target="_blank" rel="noopener noreferrer">
                  política de privacidad
                </a>
                .
              </span>
            </label>
            <button
              className={btn}
              disabled={
                ocupado ||
                !acepta ||
                !estrellas ||
                alias.trim().length < MIN_ALIAS ||
                comentario.trim().length < MIN_COMENTARIO
              }
            >
              {ocupado ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" /> Enviando…
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" /> Enviar reseña
                </>
              )}
            </button>
          </form>
          {mensaje && (
            <p role="status" className="mt-3 text-sm text-red-700 font-medium">
              {mensaje}
            </p>
          )}
        </div>
      )}

      {cargando ? (
        <p className="mt-4 text-sm text-slate-500">Cargando opiniones…</p>
      ) : errorLista ? (
        <p className="mt-4 text-sm">
          No se pudieron cargar las reseñas.{" "}
          <button onClick={cargar} className="underline">
            Reintentar
          </button>
        </p>
      ) : total === 0 ? (
        <div className="mt-4 rounded-xl bg-slate-50 border border-slate-100 p-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="font-semibold">Todavía no hay reseñas propias.</p>
            <p className="text-sm text-slate-600 mt-0.5">
              Sé la primera persona en compartir tu experiencia con {nombre}.
            </p>
          </div>
          <Link
            href={rutaOpinar}
            className="text-sm font-bold text-[#1B4965] underline shrink-0"
          >
            Dejar la primera reseña →
          </Link>
        </div>
      ) : (
        <>
          <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl bg-amber-50/70 border border-amber-200/70 px-4 py-3">
            <div className="flex items-center gap-2">
              <Star className="w-6 h-6 fill-amber-400 text-amber-500" />
              <strong className="text-2xl text-slate-900">
                {media.toLocaleString("es-ES", {
                  minimumFractionDigits: 1,
                  maximumFractionDigits: 1,
                })}
              </strong>
              <span className="text-sm text-slate-600">/ 5</span>
            </div>
            <span className="text-sm font-semibold text-slate-700">
              {total} {total === 1 ? "reseña verificada en Visto en Maps" : "reseñas verificadas en Visto en Maps"}
            </span>
          </div>
          <div className="mt-3 divide-y divide-slate-100">
            {opiniones.map((r) => (
              <article key={r.id} className="py-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <strong className="text-sm break-all">{r.alias}</strong>
                    {r.servicio && (
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                        {r.servicio}
                      </span>
                    )}
                  </div>
                  <time className="text-xs text-slate-500" dateTime={r.creado_en}>
                    {new Date(r.creado_en).toLocaleDateString("es-ES")}
                  </time>
                </div>
                <div className="flex gap-0.5 mt-1" aria-label={r.estrellas + " de 5 estrellas"}>
                  {[1, 2, 3, 4, 5].map((i) => (
                    <Star
                      key={i}
                      className={
                        "w-4 h-4 " +
                        (i <= r.estrellas ? "fill-amber-400 text-amber-500" : "text-slate-300")
                      }
                    />
                  ))}
                </div>
                <p className="mt-2 text-sm whitespace-pre-wrap break-words text-slate-800">
                  {r.comentario}
                </p>
                <a className="inline-block mt-1.5 text-xs underline text-slate-500" href="/contacto">
                  Informar de esta reseña
                </a>
              </article>
            ))}
          </div>
          {opiniones.length < total && (
            <button type="button" onClick={() => setLimite((n) => n + 10)} className={btn + " mt-2"}>
              Ver más reseñas
            </button>
          )}
        </>
      )}
      <p className="flex items-start gap-1.5 text-xs text-slate-500 mt-4">
        <ShieldCheck className="w-4 h-4 shrink-0" /> Filtro anti-spam y moderación manual en todas las reseñas publicadas.
      </p>
    </section>
  );
}
