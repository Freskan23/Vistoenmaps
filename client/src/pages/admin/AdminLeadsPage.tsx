import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  Calendar,
  ExternalLink,
  Inbox,
  Info,
  Mail,
  MapPin,
  Phone,
  RefreshCw,
  Search,
  Tag,
  X,
} from "lucide-react";
import AdminLayout from "@/components/AdminLayout";
import { supabase } from "@/lib/supabase";

type Lead = {
  id: string;
  creado_at: string;
  ruta: string;
  categoria?: string | null;
  ciudad?: string | null;
  negocio_slug?: string | null;
  nombre: string;
  email: string;
  telefono: string;
  mensaje: string;
  estado: string;
};

const ESTADOS = ["nuevo", "enviado", "respondido", "ganado", "perdido"] as const;

const ESTADO_META: Record<string, { label: string; badge: string }> = {
  nuevo: {
    label: "Nuevo",
    badge: "border-sky-400/30 bg-sky-500/15 text-sky-200",
  },
  enviado: {
    label: "Enviado",
    badge: "border-violet-400/30 bg-violet-500/15 text-violet-200",
  },
  respondido: {
    label: "Respondido",
    badge: "border-amber-400/30 bg-amber-500/15 text-amber-200",
  },
  ganado: {
    label: "Ganado",
    badge: "border-emerald-400/30 bg-emerald-500/15 text-emerald-200",
  },
  perdido: {
    label: "Perdido",
    badge: "border-rose-400/30 bg-rose-500/15 text-rose-200",
  },
};

function formatoFecha(iso?: string) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString("es-ES", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function AdminLeadsPage() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [nota, setNota] = useState("");
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [filtroEstado, setFiltroEstado] = useState<string>("todos");
  const [busqueda, setBusqueda] = useState("");
  const [guardandoId, setGuardandoId] = useState<string | null>(null);

  const cargar = useCallback(async () => {
    setCargando(true);
    setError("");
    try {
      const { data } = await supabase.auth.getSession();
      const res = await fetch("/api/leads", {
        headers: { Authorization: `Bearer ${data.session?.access_token || ""}` },
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(json.error || "No se han podido cargar las solicitudes.");
      }
      setLeads(Array.isArray(json.leads) ? json.leads : []);
      setNota(typeof json.nota === "string" ? json.nota : "");
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se han podido cargar las solicitudes.");
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    void cargar();
  }, [cargar]);

  async function cambiar(id: string, estado: string) {
    setGuardandoId(id);
    setError("");
    try {
      const { data } = await supabase.auth.getSession();
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          Authorization: `Bearer ${data.session?.access_token || ""}`,
        },
        body: JSON.stringify({ accion: "estado", id, estado }),
      });
      if (!res.ok) {
        throw new Error("No se ha podido actualizar el estado de la solicitud.");
      }
      setLeads((v) => v.map((l) => (l.id === id ? { ...l, estado } : l)));
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se ha podido actualizar el estado.");
    } finally {
      setGuardandoId(null);
    }
  }

  const conteos = useMemo(() => {
    const map: Record<string, number> = { todos: leads.length };
    for (const e of ESTADOS) map[e] = 0;
    for (const l of leads) {
      map[l.estado] = (map[l.estado] || 0) + 1;
    }
    return map;
  }, [leads]);

  const leadsFiltrados = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return leads.filter((l) => {
      if (filtroEstado !== "todos" && l.estado !== filtroEstado) return false;
      if (!q) return true;
      return [l.nombre, l.email, l.telefono, l.mensaje, l.ruta, l.categoria, l.ciudad]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q));
    });
  }, [leads, filtroEstado, busqueda]);

  return (
    <AdminLayout>
      <div className="space-y-6 text-white">
        {/* Cabecera */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="flex items-center gap-2.5 text-2xl font-extrabold tracking-tight text-white">
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-accent/15 text-accent">
                <Inbox className="h-5 w-5" />
              </span>
              Solicitudes de presupuesto
            </h1>
            <p className="mt-1 text-sm text-white/60">
              {cargando
                ? "Cargando solicitudes…"
                : `${leads.length} ${leads.length === 1 ? "solicitud registrada" : "solicitudes registradas"}`}
            </p>
          </div>
          <button
            type="button"
            onClick={() => void cargar()}
            disabled={cargando}
            className="inline-flex min-h-11 items-center justify-center gap-2 self-start rounded-xl border border-white/10 bg-white/[0.06] px-4 py-2 text-sm font-semibold text-white/85 transition hover:bg-white/10 hover:text-white disabled:opacity-50 sm:self-auto"
          >
            <RefreshCw className={`h-4 w-4 ${cargando ? "animate-spin" : ""}`} />
            Actualizar
          </button>
        </div>

        {/* Nota de estado de reglas */}
        {nota && (
          <div className="flex items-start gap-3 rounded-2xl border border-amber-400/25 bg-amber-500/10 px-4 py-3 text-sm text-amber-100/90">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
            <p className="leading-relaxed">{nota}</p>
          </div>
        )}

        {/* Error */}
        {error && (
          <div
            role="alert"
            className="flex items-start gap-3 rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-300" />
            <p>{error}</p>
          </div>
        )}

        {/* Filtros y búsqueda (si hay solicitudes) */}
        {leads.length > 0 && (
          <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4 space-y-3">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setFiltroEstado("todos")}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                  filtroEstado === "todos"
                    ? "bg-accent text-white shadow-sm shadow-accent/30"
                    : "border border-white/10 bg-white/[0.05] text-white/70 hover:bg-white/10 hover:text-white"
                }`}
              >
                Todos ({conteos.todos})
              </button>
              {ESTADOS.map((estado) => (
                <button
                  key={estado}
                  type="button"
                  onClick={() => setFiltroEstado(estado)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                    filtroEstado === estado
                      ? "bg-accent text-white shadow-sm shadow-accent/30"
                      : "border border-white/10 bg-white/[0.05] text-white/70 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  {ESTADO_META[estado]?.label || estado} ({conteos[estado] || 0})
                </button>
              ))}
            </div>

            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/40" />
              <input
                type="text"
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                placeholder="Buscar por nombre, correo, teléfono, mensaje o ruta…"
                className="min-h-11 w-full rounded-xl border border-white/10 bg-white/[0.06] pl-9 pr-9 text-sm text-white placeholder:text-white/35 outline-none focus:border-accent/60"
              />
              {busqueda && (
                <button
                  type="button"
                  onClick={() => setBusqueda("")}
                  aria-label="Limpiar búsqueda"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-white/40 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>
        )}

        {/* Listado o estados vacío / carga */}
        {cargando ? (
          <div className="space-y-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <div
                key={i}
                className="h-28 animate-pulse rounded-2xl border border-white/[0.06] bg-white/[0.04]"
              />
            ))}
          </div>
        ) : leadsFiltrados.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-white/10 bg-white/[0.04] px-6 py-12 text-center">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-white/[0.06] text-white/50">
              <Inbox className="h-6 w-6" />
            </div>
            <p className="text-base font-semibold text-white">
              {leads.length === 0 ? "No hay solicitudes todavía." : "Ninguna solicitud coincide con el filtro."}
            </p>
            <p className="mt-1 max-w-md text-sm text-white/60">
              {leads.length === 0
                ? "Cuando un usuario pida presupuesto desde una ficha o categoría, aparecerá aquí con sus datos de contacto."
                : "Prueba a cambiar el estado seleccionado o limpiar el texto de búsqueda."}
            </p>
          </div>
        ) : (
          <ul className="space-y-3">
            {leadsFiltrados.map((l) => {
              const meta = ESTADO_META[l.estado] || {
                label: l.estado,
                badge: "border-white/15 bg-white/10 text-white/80",
              };
              return (
                <li
                  key={l.id}
                  className="rounded-2xl border border-white/10 bg-white/[0.04] p-4 sm:p-5 transition hover:border-white/15"
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-base font-bold text-white">{l.nombre}</h2>
                        <span
                          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${meta.badge}`}
                        >
                          {meta.label}
                        </span>
                        {l.creado_at && (
                          <span className="inline-flex items-center gap-1 text-xs text-white/50">
                            <Calendar className="h-3.5 w-3.5" />
                            {formatoFecha(l.creado_at)}
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-white/75">
                        {l.email && (
                          <a
                            href={`mailto:${l.email}`}
                            className="inline-flex items-center gap-1.5 hover:text-white hover:underline break-all"
                          >
                            <Mail className="h-3.5 w-3.5 shrink-0 text-white/45" />
                            {l.email}
                          </a>
                        )}
                        {l.telefono && (
                          <a
                            href={`tel:${l.telefono}`}
                            className="inline-flex items-center gap-1.5 hover:text-white hover:underline"
                          >
                            <Phone className="h-3.5 w-3.5 shrink-0 text-white/45" />
                            {l.telefono}
                          </a>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 sm:shrink-0">
                      <label className="sr-only" htmlFor={`estado-${l.id}`}>
                        Estado de la solicitud
                      </label>
                      <select
                        id={`estado-${l.id}`}
                        disabled={guardandoId === l.id}
                        className="min-h-10 rounded-xl border border-white/15 bg-[#111827] px-3 py-1.5 text-sm font-medium text-white outline-none focus:border-accent/60 disabled:opacity-50"
                        value={l.estado}
                        onChange={(e) => void cambiar(l.id, e.target.value)}
                      >
                        {ESTADOS.map((e) => (
                          <option key={e} value={e} className="bg-[#111827] text-white">
                            {ESTADO_META[e]?.label || e}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {l.mensaje && (
                    <p className="mt-3 whitespace-pre-wrap break-words rounded-xl border border-white/[0.06] bg-white/[0.03] px-3.5 py-2.5 text-sm leading-relaxed text-white/85">
                      {l.mensaje}
                    </p>
                  )}

                  <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-white/55">
                    {l.ruta && (
                      <a
                        href={l.ruta}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-sky-300 hover:text-sky-200 hover:underline break-all"
                      >
                        <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                        {l.ruta}
                      </a>
                    )}
                    {l.categoria && (
                      <span className="inline-flex items-center gap-1">
                        <Tag className="h-3.5 w-3.5 text-white/40" />
                        {l.categoria}
                      </span>
                    )}
                    {l.ciudad && (
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 text-white/40" />
                        {l.ciudad}
                      </span>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </AdminLayout>
  );
}
