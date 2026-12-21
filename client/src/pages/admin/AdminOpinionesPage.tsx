import { useState, useEffect, useCallback } from "react";
import { Star, QrCode, Search, RefreshCw, ExternalLink, CheckCircle2, XCircle } from "lucide-react";
import AdminLayout from "@/components/AdminLayout";
import KitResenasQr from "@/components/KitResenasQr";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/context/AuthContext";
import { columnasOpinion, type OpinionVem } from "@/components/OpinionesVem";
import { normalizarRutaFicha } from "../../../../shared/opiniones.mjs";
import { toast } from "sonner";

type NegocioBuscado = {
  id: string;
  nombre: string;
  slug: string;
  categoria_slug: string;
  ciudad_slug: string;
  barrio_slug?: string | null;
  ciudad_nombre?: string | null;
};

const ORIGEN_LABELS: Record<string, string> = {
  qr: "QR",
  whatsapp: "WhatsApp",
  ganareviews: "Ganareviews",
  email: "Email",
  enlace: "Enlace directo",
  ficha: "Ficha web",
};

export default function AdminOpinionesPage() {
  const { session, isAdmin } = useAuth();
  const autorizado =
    session?.user.app_metadata?.vem_review_moderator === true ||
    isAdmin;

  const [estado, setEstado] = useState<OpinionVem["estado"]>("pendiente");
  const [filas, setFilas] = useState<OpinionVem[]>([]);
  const [cargando, setCargando] = useState(true);
  const [ocupado, setOcupado] = useState("");
  const [limite, setLimite] = useState(50);

  // Generador rápido de QR y enlace para cualquier ficha
  const [mostrarKit, setMostrarKit] = useState(false);
  const [busqueda, setBusqueda] = useState("");
  const [resultados, setResultados] = useState<NegocioBuscado[]>([]);
  const [buscando, setBuscando] = useState(false);
  const [rutaManual, setRutaManual] = useState("");
  const [nombreManual, setNombreManual] = useState("");
  const [fichaSeleccionada, setFichaSeleccionada] = useState<{
    ruta: string;
    nombre: string;
    ciudad?: string;
  } | null>(null);

  const cargar = useCallback(async () => {
    if (!autorizado) return;
    setCargando(true);
    const { data, error } = await supabase
      .from("opiniones_vem")
      .select(columnasOpinion)
      .eq("estado", estado)
      .order("creado_en", { ascending: false })
      .limit(limite);
    if (error) {
      toast.error("No se pudieron cargar las reseñas.");
      setFilas([]);
    } else {
      setFilas((data || []) as OpinionVem[]);
    }
    setCargando(false);
  }, [autorizado, estado, limite]);

  useEffect(() => {
    void cargar();
  }, [cargar]);

  async function cambiar(id: string, nuevo: OpinionVem["estado"]) {
    setOcupado(id);
    try {
      const { data, error } = await supabase
        .from("opiniones_vem")
        .update({ estado: nuevo })
        .eq("id", id)
        .select("id,estado")
        .single();
      if (error || data?.estado !== nuevo) {
        toast.error("No se pudo actualizar la reseña.");
        return;
      }
      toast.success(
        nuevo === "aprobada"
          ? "Reseña aprobada y publicada"
          : "Reseña movida a rechazadas"
      );
      await cargar();
    } finally {
      setOcupado("");
    }
  }

  async function buscarNegocios(e: React.FormEvent) {
    e.preventDefault();
    const q = busqueda.trim();
    if (q.length < 2) return;
    setBuscando(true);
    try {
      const { data, error } = await supabase
        .from("negocios")
        .select("id,nombre,slug,categoria_slug,ciudad_slug,barrio_slug,ciudad_nombre")
        .or(`nombre.ilike.%${q}%,slug.ilike.%${q}%`)
        .eq("estado", "aprobado")
        .limit(8);
      if (error) {
        toast.error("Error buscando negocios.");
        setResultados([]);
      } else {
        setResultados((data || []) as NegocioBuscado[]);
      }
    } finally {
      setBuscando(false);
    }
  }

  function aplicarRutaManual(e: React.FormEvent) {
    e.preventDefault();
    const norm = normalizarRutaFicha(rutaManual);
    if (!norm) {
      toast.error("Introduce una URL o ruta válida (/categoria/ciudad/barrio/slug).");
      return;
    }
    setFichaSeleccionada({
      ruta: norm,
      nombre: nombreManual.trim() || norm.split("/").pop()?.replace(/-/g, " ") || "Negocio",
    });
  }

  return (
    <AdminLayout>
      <div className="space-y-6 text-slate-100">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-white">Moderación de reseñas y QR</h1>
            <p className="text-slate-300 text-sm mt-1">
              Aprueba experiencias reales independientemente de su puntuación. Saca el enlace y el QR de cualquier ficha en 1 clic.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setMostrarKit((v) => !v)}
            className="inline-flex items-center gap-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 px-4 py-2.5 text-sm font-bold transition-colors"
          >
            <QrCode className="w-4 h-4" />
            {mostrarKit ? "Ocultar generador QR" : "Sacar enlace / QR de ficha"}
          </button>
        </div>

        {/* Generador rápido de enlace y QR para cualquier ficha */}
        {mostrarKit && (
          <section className="rounded-2xl border border-slate-700 bg-slate-900/80 p-4 sm:p-5 space-y-4">
            <h2 className="text-base font-bold text-white">
              Generador rápido de enlace de reseña y QR descargable
            </h2>
            <div className="grid md:grid-cols-2 gap-4">
              {/* Buscar en Supabase */}
              <form onSubmit={buscarNegocios} className="space-y-2">
                <label className="block text-xs font-semibold uppercase tracking-wide text-slate-300">
                  Buscar ficha aprobada por nombre
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={busqueda}
                    onChange={(e) => setBusqueda(e.target.value)}
                    placeholder="Ej.: Círculo24, Mudanzas Luna…"
                    className="flex-1 min-w-0 rounded-xl border border-slate-600 bg-slate-950 px-3 py-2 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-400"
                  />
                  <button
                    type="submit"
                    disabled={buscando}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-slate-700 hover:bg-slate-600 px-3.5 py-2 text-sm font-bold text-white"
                  >
                    <Search className="w-4 h-4" /> {buscando ? "…" : "Buscar"}
                  </button>
                </div>
                {resultados.length > 0 && (
                  <div className="mt-2 divide-y divide-slate-800 rounded-xl border border-slate-700 bg-slate-950 overflow-hidden">
                    {resultados.map((n) => {
                      const r = `/${n.categoria_slug}/${n.ciudad_slug}/${n.barrio_slug || "centro"}/${n.slug}`;
                      return (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() =>
                            setFichaSeleccionada({
                              ruta: r,
                              nombre: n.nombre,
                              ciudad: n.ciudad_nombre || n.ciudad_slug,
                            })
                          }
                          className="w-full text-left px-3 py-2.5 hover:bg-slate-800 transition-colors flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <p className="text-sm font-bold text-white truncate">{n.nombre}</p>
                            <p className="text-xs text-slate-400 truncate">{r}</p>
                          </div>
                          <span className="text-xs font-bold text-amber-400 shrink-0">Elegir QR →</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </form>

              {/* Pegar URL de cualquier ficha (incluso catálogo estático) */}
              <form onSubmit={aplicarRutaManual} className="space-y-2">
                <label className="block text-xs font-semibold uppercase tracking-wide text-slate-300">
                  O pega cualquier URL o ruta de ficha
                </label>
                <input
                  type="text"
                  value={rutaManual}
                  onChange={(e) => setRutaManual(e.target.value)}
                  placeholder="https://vistoenmaps.com/cerrajeros/madrid/centro/..."
                  className="w-full rounded-xl border border-slate-600 bg-slate-950 px-3 py-2 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-400"
                />
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={nombreManual}
                    onChange={(e) => setNombreManual(e.target.value)}
                    placeholder="Nombre visible del negocio (para el cartel)"
                    className="flex-1 min-w-0 rounded-xl border border-slate-600 bg-slate-950 px-3 py-2 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-400"
                  />
                  <button
                    type="submit"
                    className="rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 px-3.5 py-2 text-sm font-bold shrink-0"
                  >
                    Generar QR
                  </button>
                </div>
              </form>
            </div>

            {fichaSeleccionada && (
              <div className="pt-2">
                <KitResenasQr
                  rutaFicha={fichaSeleccionada.ruta}
                  nombreNegocio={fichaSeleccionada.nombre}
                  ciudadNombre={fichaSeleccionada.ciudad}
                  variant="dark"
                />
              </div>
            )}
          </section>
        )}

        {!autorizado ? (
          <div className="rounded-xl border border-amber-500/40 bg-amber-950/30 p-4 text-amber-100">
            <p>Se requiere permiso de moderador o administrador. Si ya lo tienes asignado, actualiza tu sesión.</p>
            <button
              className="mt-3 rounded-lg bg-amber-500 hover:bg-amber-400 px-3 py-2 text-slate-950 font-bold text-sm"
              onClick={async () => {
                const { error } = await supabase.auth.refreshSession();
                if (error) toast.error("Vuelve a iniciar sesión.");
                else toast.success("Sesión actualizada.");
              }}
            >
              Actualizar sesión
            </button>
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-center gap-2">
              {(["pendiente", "aprobada", "rechazada"] as const).map((s) => (
                <button
                  key={s}
                  onClick={() => {
                    setEstado(s);
                    setLimite(50);
                  }}
                  className={
                    "rounded-xl px-4 py-2 text-sm font-bold transition-colors " +
                    (estado === s
                      ? "bg-amber-500 text-slate-950"
                      : "bg-slate-800 text-slate-200 hover:bg-slate-700 border border-slate-700")
                  }
                >
                  {s === "pendiente" ? "Pendientes" : s === "aprobada" ? "Publicadas" : "Rechazadas"}
                </button>
              ))}
              <button
                onClick={cargar}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 hover:bg-slate-700 px-3 py-2 text-sm text-slate-200"
              >
                <RefreshCw className="w-3.5 h-3.5" /> Actualizar
              </button>
            </div>

            {cargando ? (
              <p className="text-slate-300 text-sm">Cargando reseñas…</p>
            ) : !filas.length ? (
              <div className="p-6 rounded-2xl border border-slate-800 bg-slate-900/60 text-slate-300 text-sm">
                No hay reseñas en este estado.
              </div>
            ) : (
              <div className="space-y-3">
                {filas.map((r) => (
                  <article
                    key={r.id}
                    className="rounded-2xl border border-slate-700/90 bg-slate-900/80 p-4 sm:p-5 space-y-3"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <strong className="text-white text-base break-all">{r.alias}</strong>
                          <span className="inline-flex items-center gap-0.5 text-amber-400">
                            {[1, 2, 3, 4, 5].map((i) => (
                              <Star
                                key={i}
                                className={
                                  "w-4 h-4 " +
                                  (i <= r.estrellas ? "fill-amber-400 text-amber-400" : "text-slate-600")
                                }
                              />
                            ))}
                            <span className="ml-1 text-xs font-bold text-amber-300">{r.estrellas}/5</span>
                          </span>
                          {r.origen && (
                            <span className="rounded-full bg-slate-800 border border-slate-600 px-2.5 py-0.5 text-xs font-semibold text-slate-200">
                              {ORIGEN_LABELS[r.origen] || r.origen}
                            </span>
                          )}
                          {r.servicio && (
                            <span className="rounded-full bg-sky-950 border border-sky-700/60 px-2.5 py-0.5 text-xs font-medium text-sky-200">
                              {r.servicio}
                            </span>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          {r.negocio_nombre && (
                            <span className="font-semibold text-slate-200">{r.negocio_nombre} ·</span>
                          )}
                          <a
                            href={r.ficha_ruta}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 underline break-all text-sky-300 hover:text-sky-200"
                          >
                            {r.ficha_ruta} <ExternalLink className="w-3 h-3 shrink-0" />
                          </a>
                        </div>
                      </div>
                      <span className="text-xs text-slate-400 shrink-0">
                        {new Date(r.creado_en).toLocaleString("es-ES")}
                      </span>
                    </div>

                    <p className="whitespace-pre-wrap break-words text-sm text-slate-100 leading-relaxed bg-slate-950/60 rounded-xl p-3 border border-slate-800">
                      {r.comentario}
                    </p>

                    <div className="flex flex-wrap items-center gap-2">
                      {r.estado !== "aprobada" && (
                        <button
                          disabled={ocupado === r.id}
                          onClick={() => cambiar(r.id, "aprobada")}
                          className="inline-flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white rounded-xl px-3.5 py-2 text-sm font-bold transition-colors"
                        >
                          <CheckCircle2 className="w-4 h-4" /> Aprobar y publicar
                        </button>
                      )}
                      {r.estado !== "rechazada" && (
                        <button
                          disabled={ocupado === r.id}
                          onClick={() => cambiar(r.id, "rechazada")}
                          className="inline-flex items-center gap-1.5 bg-red-700 hover:bg-red-600 disabled:opacity-50 text-white rounded-xl px-3.5 py-2 text-sm font-bold transition-colors"
                        >
                          <XCircle className="w-4 h-4" />
                          {r.estado === "aprobada" ? "Retirar" : "Rechazar"}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setMostrarKit(true);
                          setFichaSeleccionada({
                            ruta: r.ficha_ruta,
                            nombre: r.negocio_nombre || r.ficha_ruta.split("/").pop()?.replace(/-/g, " ") || "Negocio",
                          });
                          window.scrollTo({ top: 0, behavior: "smooth" });
                        }}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-600 bg-slate-800 hover:bg-slate-700 text-slate-200 px-3 py-2 text-xs font-semibold transition-colors"
                      >
                        <QrCode className="w-3.5 h-3.5" /> Ver QR de esta ficha
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}

            {filas.length === limite && (
              <button
                className="rounded-xl border border-slate-700 bg-slate-800 hover:bg-slate-700 px-4 py-2 text-sm font-semibold text-white"
                onClick={() => setLimite((n) => n + 50)}
              >
                Ver más reseñas
              </button>
            )}
          </>
        )}
      </div>
    </AdminLayout>
  );
}
