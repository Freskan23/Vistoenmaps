import { useEffect, useMemo, useState } from "react";
import { useSearch } from "wouter";
import {
  Activity,
  BarChart3,
  Eye,
  Filter,
  Globe,
  Info,
  Layers,
  MousePointerClick,
  Percent,
  RefreshCw,
  Search,
  X,
} from "lucide-react";
import AdminLayout from "@/components/AdminLayout";
import SEOHead from "@/components/SEOHead";
import { useAuth } from "@/context/AuthContext";
import { cn } from "@/lib/utils";

type Serie = {
  periodo: string;
  impresiones: number;
  clics: number;
  visitas: number;
  totalEventos?: number;
  ctr: number | null;
  porTipo: Record<string, number>;
};

type Resumen = {
  impresiones: number;
  clics: number;
  visitas: number;
  ctr: number | null;
  totalEventos: number;
  rutasConActividad: number;
  porTipo: Record<string, number>;
};

type TopRuta = {
  ruta: string;
  impresiones: number;
  clics: number;
  visitas: number;
  totalEventos: number;
  ctr: number | null;
  porTipo: Record<string, number>;
};

type Datos = {
  desde?: string;
  rutaActiva?: string | null;
  rutas: string[];
  resumen: Resumen;
  topRutas?: TopRuta[];
  dia: Serie[];
  semana: Serie[];
  mes: Serie[];
  informes?: {
    nota: string;
    informe_negocio: boolean;
    informe_publicidad: boolean;
  };
};

type FiltroTipoRuta = "todas" | "fichas" | "paginas";

const ETIQUETAS_TIPO: Record<string, string> = {
  visita_ficha: "Visitas ficha",
  impresion_anuncio: "Imp. anuncio",
  impresion_destacado: "Imp. destacado",
  clic_anuncio: "Clics anuncio",
  clic_telefono: "Clics teléfono",
  clic_whatsapp: "Clics WhatsApp",
  clic_web: "Clics web",
  alta_vista: "Vistas /alta",
  alta_busqueda: "Búsquedas /alta",
  alta_enviada: "Altas enviadas",
  reclamacion_enviada: "Reclamaciones",
  lead_solicitud: "Leads",
};

function esRutaFicha(ruta: string): boolean {
  const segmentos = ruta.split("/").filter(Boolean);
  return segmentos.length >= 4;
}

function formatoCtr(valor: number | null): string {
  if (valor == null) return "—";
  return `${String(valor).replace(".", ",")} %`;
}

function formatoNum(n: number): string {
  return n.toLocaleString("es-ES");
}

function KpiCard({
  label,
  value,
  sub,
  icon: Icon,
  accentClass,
}: {
  label: string;
  value: string;
  sub?: string;
  icon: typeof Eye;
  accentClass: string;
}) {
  return (
    <div className="rounded-2xl border border-white/[0.06] bg-white/[0.04] p-4 backdrop-blur-sm">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-white/50">{label}</span>
        <div className={cn("flex h-8 w-8 items-center justify-center rounded-xl", accentClass)}>
          <Icon className="h-4 w-4" />
        </div>
      </div>
      <p className="mt-2 text-2xl font-bold tracking-tight text-white">{value}</p>
      {sub && <p className="mt-0.5 text-[11px] text-white/40">{sub}</p>}
    </div>
  );
}

export default function AdminEstadisticasPage() {
  const busca = new URLSearchParams(useSearch());
  const { session, loading: authLoading } = useAuth();
  const [datos, setDatos] = useState<Datos | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [vista, setVista] = useState<"dia" | "semana" | "mes">("dia");
  const [ruta, setRuta] = useState(() => busca.get("ruta") || "");
  const [busquedaRuta, setBusquedaRuta] = useState("");
  const [filtroRanking, setFiltroRanking] = useState<FiltroTipoRuta>("todas");
  const [recargarTick, setRecargarTick] = useState(0);

  useEffect(() => {
    if (authLoading) return;
    let cancelado = false;
    const cargar = async () => {
      setCargando(true);
      try {
        const cabeceras: Record<string, string> = {};
        if (session?.access_token) cabeceras.Authorization = `Bearer ${session.access_token}`;
        const q = new URLSearchParams();
        if (ruta) q.set("ruta", ruta);
        const res = await fetch(`/api/estadisticas?${q}`, { headers: cabeceras });
        if (cancelado) return;
        if (res.status === 401) {
          setError("Sesión sin permisos de administración.");
          setDatos(null);
          return;
        }
        if (!res.ok) {
          setError("No se han podido cargar las estadísticas.");
          return;
        }
        const json: Datos = await res.json();
        if (cancelado) return;
        setDatos(json);
        setError("");
      } catch {
        if (!cancelado) setError("Error de red al cargar las estadísticas.");
      } finally {
        if (!cancelado) setCargando(false);
      }
    };
    void cargar();
    return () => {
      cancelado = true;
    };
  }, [authLoading, session?.access_token, ruta, recargarTick]);

  const rutasFiltradas = useMemo(() => {
    const todas = datos?.rutas || [];
    const q = busquedaRuta.trim().toLowerCase();
    if (!q) return todas;
    return todas.filter((r) => r.toLowerCase().includes(q));
  }, [datos?.rutas, busquedaRuta]);

  const serie = useMemo(() => {
    const lista = datos ? datos[vista] : [];
    return [...lista].reverse();
  }, [datos, vista]);

  const topRutasFiltrado = useMemo(() => {
    const lista = datos?.topRutas || [];
    const q = busquedaRuta.trim().toLowerCase();
    return lista.filter((item) => {
      if (filtroRanking === "fichas" && !esRutaFicha(item.ruta)) return false;
      if (filtroRanking === "paginas" && esRutaFicha(item.ruta)) return false;
      if (q && !item.ruta.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [datos?.topRutas, filtroRanking, busquedaRuta]);

  const desgloseTipos = useMemo(() => {
    const porTipo = datos?.resumen?.porTipo || {};
    return Object.entries(porTipo)
      .filter(([, total]) => total > 0)
      .sort((a, b) => b[1] - a[1]);
  }, [datos?.resumen?.porTipo]);

  const seleccionarRuta = (nuevaRuta: string) => {
    setRuta(nuevaRuta);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <AdminLayout>
      <SEOHead
        title="Estadísticas del directorio · Admin"
        description="Resumen global de visitas, impresiones, clics y CTR en Visto en Maps."
        canonical="https://vistoenmaps.com/admin/estadisticas"
      />

      <div className="space-y-5 pb-6">
        {/* Cabecera */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <h1 className="flex items-center gap-2 text-2xl font-bold text-white">
              <BarChart3 className="h-6 w-6 shrink-0 text-accent" />
              Estadísticas del directorio
            </h1>
            <p className="mt-1 text-sm text-white/45">
              {ruta ? (
                <span>
                  Filtrando por <span className="font-mono text-white/80 break-all">{ruta}</span>
                </span>
              ) : (
                <span>
                  Resumen global · últimos 90 días{datos?.desde ? ` (desde ${datos.desde})` : ""} · sin cookies de terceros
                </span>
              )}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {ruta && (
              <button
                type="button"
                onClick={() => setRuta("")}
                className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-accent/40 bg-accent/15 px-3 text-xs font-semibold text-accent hover:bg-accent/25 transition-colors"
              >
                <Globe className="h-3.5 w-3.5" />
                Ver todas (global)
              </button>
            )}
            <button
              type="button"
              onClick={() => setRecargarTick((n) => n + 1)}
              disabled={cargando}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.06] px-3 text-xs font-semibold text-white/80 hover:bg-white/10 disabled:opacity-50 transition-colors"
            >
              <RefreshCw className={cn("h-3.5 w-3.5", cargando && "animate-spin")} />
              Actualizar
            </button>
          </div>
        </div>

        {/* Selector de ficha + buscador */}
        <div className="rounded-2xl border border-white/[0.06] bg-white/[0.04] p-4 backdrop-blur-sm space-y-3">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <label className="block">
              <span className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-white/60">
                <Filter className="h-3.5 w-3.5 text-white/40" />
                Ficha o página
              </span>
              <select
                value={ruta}
                onChange={(e) => setRuta(e.target.value)}
                className="min-h-11 w-full rounded-xl border border-white/10 bg-[#111827] px-3 text-sm text-white outline-none focus:border-accent/60"
              >
                <option value="" className="bg-[#111827] text-white">
                  Todas las fichas (resumen global{datos?.rutas?.length ? ` · ${datos.rutas.length} rutas` : ""})
                </option>
                {ruta && !rutasFiltradas.includes(ruta) && (
                  <option value={ruta} className="bg-[#111827] text-white">
                    {ruta}
                  </option>
                )}
                {rutasFiltradas.map((r) => (
                  <option key={r} value={r} className="bg-[#111827] text-white">
                    {r}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-white/60">
                <Search className="h-3.5 w-3.5 text-white/40" />
                Buscar ficha o ruta
              </span>
              <div className="relative">
                <input
                  type="text"
                  value={busquedaRuta}
                  onChange={(e) => setBusquedaRuta(e.target.value)}
                  placeholder="Ej: cerrajeros, madrid, /alta..."
                  className="min-h-11 w-full rounded-xl border border-white/10 bg-white/[0.06] pl-3 pr-9 text-sm text-white placeholder:text-white/30 outline-none focus:border-accent/60"
                />
                {busquedaRuta && (
                  <button
                    type="button"
                    onClick={() => setBusquedaRuta("")}
                    aria-label="Limpiar búsqueda"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-white/40 hover:text-white"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
            </label>
          </div>
        </div>

        {/* Error */}
        {error && (
          <div className="rounded-2xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-200">
            {error}
          </div>
        )}

        {/* Tarjetas resumen */}
        {cargando && !datos ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="h-24 animate-pulse rounded-2xl border border-white/[0.06] bg-white/[0.04]" />
            ))}
          </div>
        ) : datos ? (
          <>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
              <KpiCard
                label="Visitas a fichas"
                value={formatoNum(datos.resumen.visitas)}
                sub="visita_ficha"
                icon={Eye}
                accentClass="bg-sky-500/15 text-sky-400"
              />
              <KpiCard
                label="Impresiones"
                value={formatoNum(datos.resumen.impresiones)}
                sub="anuncios + destacados"
                icon={Layers}
                accentClass="bg-violet-500/15 text-violet-400"
              />
              <KpiCard
                label="Clics"
                value={formatoNum(datos.resumen.clics)}
                sub="anuncio, web, tel, WA"
                icon={MousePointerClick}
                accentClass="bg-emerald-500/15 text-emerald-400"
              />
              <KpiCard
                label="CTR"
                value={formatoCtr(datos.resumen.ctr)}
                sub="clics / impresiones"
                icon={Percent}
                accentClass="bg-amber-500/15 text-amber-400"
              />
              <KpiCard
                label={ruta ? "Total eventos" : "Páginas activas"}
                value={formatoNum(ruta ? datos.resumen.totalEventos : datos.resumen.rutasConActividad)}
                sub={ruta ? "en esta ruta" : `${formatoNum(datos.resumen.totalEventos)} eventos totales`}
                icon={Activity}
                accentClass="bg-accent/15 text-accent"
              />
            </div>

            {/* Desglose compacto por tipo de evento */}
            {desgloseTipos.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {desgloseTipos.map(([tipo, total]) => (
                  <span
                    key={tipo}
                    className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.08] bg-white/[0.03] px-3 py-1 text-xs text-white/70"
                  >
                    <span className="text-white/45">{ETIQUETAS_TIPO[tipo] || tipo}:</span>
                    <strong className="font-semibold text-white">{formatoNum(total)}</strong>
                  </span>
                ))}
              </div>
            )}

            {/* Serie por periodo */}
            <div className="rounded-2xl border border-white/[0.06] bg-white/[0.04] backdrop-blur-sm overflow-hidden">
              <div className="flex flex-col gap-3 border-b border-white/[0.06] p-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="font-semibold text-white">Evolución por periodo</h2>
                  <p className="text-xs text-white/40 mt-0.5">
                    CTR = clics / impresiones de anuncios y destacados
                  </p>
                </div>
                <div className="inline-flex rounded-xl border border-white/10 bg-white/[0.03] p-1 self-start">
                  {(["dia", "semana", "mes"] as const).map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setVista(p)}
                      className={cn(
                        "rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors",
                        vista === p
                          ? "bg-accent text-white shadow-sm"
                          : "text-white/60 hover:text-white"
                      )}
                    >
                      {p === "dia" ? "Diario" : p === "semana" ? "Semanal" : "Mensual"}
                    </button>
                  ))}
                </div>
              </div>

              {serie.length === 0 ? (
                <div className="p-8 text-center text-sm text-white/45">
                  Todavía no hay eventos registrados en este periodo.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[460px] text-sm">
                    <thead>
                      <tr className="border-b border-white/[0.06] text-left text-xs font-medium text-white/45">
                        <th className="px-4 py-3">Periodo</th>
                        <th className="px-3 py-3 text-right">Visitas</th>
                        <th className="px-3 py-3 text-right">Impresiones</th>
                        <th className="px-3 py-3 text-right">Clics</th>
                        <th className="px-3 py-3 text-right">CTR</th>
                        <th className="px-4 py-3 text-right">Eventos</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.04]">
                      {serie.map((f) => (
                        <tr key={f.periodo} className="hover:bg-white/[0.03] transition-colors">
                          <td className="px-4 py-3 font-mono text-xs text-white/90">{f.periodo}</td>
                          <td className="px-3 py-3 text-right font-medium text-sky-300">{formatoNum(f.visitas)}</td>
                          <td className="px-3 py-3 text-right text-white/80">{formatoNum(f.impresiones)}</td>
                          <td className="px-3 py-3 text-right text-emerald-300">{formatoNum(f.clics)}</td>
                          <td className="px-3 py-3 text-right text-amber-300">{formatoCtr(f.ctr)}</td>
                          <td className="px-4 py-3 text-right text-white/50">
                            {formatoNum(f.totalEventos ?? f.visitas + f.impresiones + f.clics)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Ranking de fichas y páginas (solo en modo global) */}
            {!ruta && (datos.topRutas?.length ?? 0) > 0 && (
              <div className="rounded-2xl border border-white/[0.06] bg-white/[0.04] backdrop-blur-sm overflow-hidden">
                <div className="flex flex-col gap-3 border-b border-white/[0.06] p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <h2 className="font-semibold text-white">
                      Fichas y páginas con más actividad
                    </h2>
                    <p className="text-xs text-white/40 mt-0.5">
                      Pulsa en cualquier fila para ver su detalle individual ({topRutasFiltrado.length} mostradas)
                    </p>
                  </div>
                  <div className="inline-flex rounded-xl border border-white/10 bg-white/[0.03] p-1 self-start">
                    {(
                      [
                        { id: "todas", label: "Todas" },
                        { id: "fichas", label: "Solo fichas" },
                        { id: "paginas", label: "Otras páginas" },
                      ] as const
                    ).map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setFiltroRanking(tab.id)}
                        className={cn(
                          "rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors",
                          filtroRanking === tab.id
                            ? "bg-white/15 text-white"
                            : "text-white/50 hover:text-white/80"
                        )}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>
                </div>

                {topRutasFiltrado.length === 0 ? (
                  <div className="p-8 text-center text-sm text-white/45">
                    No hay rutas que coincidan con el filtro actual.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[540px] text-sm">
                      <thead>
                        <tr className="border-b border-white/[0.06] text-left text-xs font-medium text-white/45">
                          <th className="px-4 py-3">Ficha / Página</th>
                          <th className="px-3 py-3 text-right">Visitas</th>
                          <th className="px-3 py-3 text-right">Impresiones</th>
                          <th className="px-3 py-3 text-right">Clics</th>
                          <th className="px-3 py-3 text-right">CTR</th>
                          <th className="px-4 py-3 text-right">Total</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/[0.04]">
                        {topRutasFiltrado.map((item) => (
                          <tr
                            key={item.ruta}
                            onClick={() => seleccionarRuta(item.ruta)}
                            className="cursor-pointer hover:bg-white/[0.05] transition-colors"
                          >
                            <td className="px-4 py-3 max-w-[260px] sm:max-w-[380px]">
                              <div className="flex items-center gap-2 min-w-0">
                                <span
                                  className={cn(
                                    "shrink-0 rounded-md px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide",
                                    esRutaFicha(item.ruta)
                                      ? "bg-sky-500/15 text-sky-300"
                                      : "bg-white/10 text-white/60"
                                  )}
                                >
                                  {esRutaFicha(item.ruta) ? "Ficha" : "Web"}
                                </span>
                                <span className="truncate font-mono text-xs text-white/90" title={item.ruta}>
                                  {item.ruta}
                                </span>
                              </div>
                            </td>
                            <td className="px-3 py-3 text-right font-medium text-sky-300">
                              {formatoNum(item.visitas)}
                            </td>
                            <td className="px-3 py-3 text-right text-white/80">
                              {formatoNum(item.impresiones)}
                            </td>
                            <td className="px-3 py-3 text-right text-emerald-300">
                              {formatoNum(item.clics)}
                            </td>
                            <td className="px-3 py-3 text-right text-amber-300">
                              {formatoCtr(item.ctr)}
                            </td>
                            <td className="px-4 py-3 text-right text-white/50">
                              {formatoNum(item.totalEventos)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* Nota discreta sobre reglas de informes */}
            {datos.informes && (
              <div className="flex items-start gap-2.5 rounded-xl border border-white/[0.06] bg-white/[0.02] px-4 py-3 text-xs text-white/45">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-white/35" />
                <p>
                  {datos.informes.nota}{" "}
                  <span className="text-white/60">informe_negocio:</span>{" "}
                  {datos.informes.informe_negocio ? "activa" : "inactiva"} ·{" "}
                  <span className="text-white/60">informe_publicidad:</span>{" "}
                  {datos.informes.informe_publicidad ? "activa" : "inactiva"}.
                </p>
              </div>
            )}
          </>
        ) : null}
      </div>
    </AdminLayout>
  );
}
