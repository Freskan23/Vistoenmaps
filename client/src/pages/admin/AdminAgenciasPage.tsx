import { useCallback, useEffect, useState } from "react";
import {
  Building2,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  FileSpreadsheet,
  Loader2,
  RefreshCw,
  ShieldCheck,
  ShieldOff,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import AdminLayout from "@/components/AdminLayout";
import { supabase } from "@/lib/supabase";

type AgenciaRow = {
  id: string;
  user_id: string;
  nombre: string;
  email: string;
  web: string | null;
  telefono: string | null;
  activa: boolean;
  auto_aprobar: boolean;
  total_lotes: number;
  total_creadas: number;
  total_actualizadas: number;
  ultimo_lote_at: string | null;
  creado_at: string;
};

type LoteRow = {
  id: string;
  agencia_id: string;
  agencia_nombre: string;
  archivo_nombre: string;
  total_filas: number;
  creadas: number;
  actualizadas: number;
  omitidas: number;
  errores: number;
  estado_publicacion: string;
  pendientes_actuales: number;
  detalle: Array<{
    fila: number;
    nombre: string;
    slug: string | null;
    accion: string;
    motivo?: string;
    url_publica?: string;
  }>;
  creado_at: string;
};

const botonSec =
  "inline-flex min-h-9 items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.06] px-3 text-xs font-semibold text-white/85 hover:bg-white/10 disabled:opacity-50 transition-colors cursor-pointer";

function fechaCorta(iso: string | null): string {
  if (!iso) return "Nunca";
  try {
    return new Intl.DateTimeFormat("es-ES", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export default function AdminAgenciasPage() {
  const [agencias, setAgencias] = useState<AgenciaRow[]>([]);
  const [lotes, setLotes] = useState<LoteRow[]>([]);
  const [cargando, setCargando] = useState(true);
  const [ocupadoId, setOcupadoId] = useState<string | null>(null);
  const [loteAbierto, setLoteAbierto] = useState<string | null>(null);

  const cargar = useCallback(async () => {
    setCargando(true);
    try {
      const { data: sess } = await supabase.auth.getSession();
      const token = sess.session?.access_token;
      if (!token) return;
      const r = await fetch("/api/admin/agencias", {
        headers: { Authorization: "Bearer " + token },
      });
      const data = await r.json();
      if (!r.ok) {
        toast.error(data.error || "No se pudieron cargar las agencias.");
        return;
      }
      setAgencias(data.agencias || []);
      setLotes(data.lotes || []);
    } catch {
      toast.error("Error de red cargando agencias.");
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    void cargar();
  }, [cargar]);

  async function patchAgencia(id: string, patch: { activa?: boolean; auto_aprobar?: boolean }) {
    setOcupadoId(id);
    try {
      const { data: sess } = await supabase.auth.getSession();
      const token = sess.session?.access_token;
      if (!token) return;
      const r = await fetch("/api/admin/agencias", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + token,
        },
        body: JSON.stringify({ id, ...patch }),
      });
      const data = await r.json();
      if (!r.ok) {
        toast.error(data.error || "Error al actualizar la agencia.");
        return;
      }
      setAgencias((prev) => prev.map((a) => (a.id === id ? data.agencia : a)));
      toast.success("Agencia actualizada.");
    } finally {
      setOcupadoId(null);
    }
  }

  async function aprobarLote(loteId: string) {
    setOcupadoId(loteId);
    try {
      const { data: sess } = await supabase.auth.getSession();
      const token = sess.session?.access_token;
      if (!token) return;
      const r = await fetch("/api/admin/agencias", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + token,
        },
        body: JSON.stringify({ accion: "aprobar_lote", lote_id: loteId }),
      });
      const data = await r.json();
      if (!r.ok) {
        toast.error(data.error || "No se pudo aprobar el lote.");
        return;
      }
      toast.success("Lote aprobado: " + data.aprobadas + " fichas publicadas.");
      void cargar();
    } finally {
      setOcupadoId(null);
    }
  }

  const totalCreadas = agencias.reduce((s, a) => s + (a.total_creadas || 0), 0);
  const totalActualizadas = agencias.reduce((s, a) => s + (a.total_actualizadas || 0), 0);
  const totalPendientes = lotes.reduce((s, l) => s + (l.pendientes_actuales || 0), 0);

  return (
    <AdminLayout>
      <div className="space-y-6 text-white">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-white flex items-center gap-2.5">
              <FileSpreadsheet className="w-6 h-6 text-accent" />
              Agencias CSV / Excel
            </h1>
            <p className="text-sm text-white/60 mt-1">
              Control de agencias registradas, lotes de subida masiva y aprobación en bloque.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <a href="/agencias" target="_blank" rel="noopener noreferrer" className={botonSec}>
              Ver panel público <ExternalLink className="w-3.5 h-3.5" />
            </a>
            <button type="button" onClick={() => void cargar()} className={botonSec}>
              <RefreshCw className="w-3.5 h-3.5" /> Actualizar
            </button>
          </div>
        </div>

        {/* KPIs */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4">
            <p className="text-xs text-white/55">Agencias activas</p>
            <p className="mt-1 text-2xl font-extrabold text-white">
              {agencias.filter((a) => a.activa).length}{" "}
              <span className="text-xs font-normal text-white/45">/ {agencias.length}</span>
            </p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4">
            <p className="text-xs text-white/55">Lotes recibidos</p>
            <p className="mt-1 text-2xl font-extrabold text-white">{lotes.length}</p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4">
            <p className="text-xs text-white/55">Fichas creadas / act.</p>
            <p className="mt-1 text-2xl font-extrabold text-emerald-400">
              {totalCreadas} <span className="text-sm text-sky-400">/ {totalActualizadas}</span>
            </p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4">
            <p className="text-xs text-white/55">Pendientes de aprobar</p>
            <p className="mt-1 text-2xl font-extrabold text-amber-400">{totalPendientes}</p>
          </div>
        </div>

        {cargando ? (
          <div className="flex items-center justify-center py-12 text-white/60 gap-2">
            <Loader2 className="w-5 h-5 animate-spin" /> Cargando agencias y lotes...
          </div>
        ) : (
          <>
            {/* Lista de agencias */}
            <section className="rounded-2xl border border-white/10 bg-white/[0.04] p-5 space-y-4">
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <Building2 className="w-4 h-4 text-accent" />
                Agencias registradas ({agencias.length})
              </h2>
              {agencias.length === 0 ? (
                <p className="text-sm text-white/50">Aún no se ha activado ninguna agencia.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="text-white/50 border-b border-white/10">
                      <tr>
                        <th className="py-2 pr-3">Agencia</th>
                        <th className="py-2 pr-3">Contacto</th>
                        <th className="py-2 pr-3">Lotes</th>
                        <th className="py-2 pr-3">Creadas / Act.</th>
                        <th className="py-2 pr-3">Último lote</th>
                        <th className="py-2">Controles</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/10">
                      {agencias.map((a) => (
                        <tr key={a.id}>
                          <td className="py-3 pr-3">
                            <div className="font-semibold text-white">{a.nombre}</div>
                            {a.web && (
                              <a
                                href={a.web}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-[11px] text-sky-400 hover:underline"
                              >
                                {a.web}
                              </a>
                            )}
                          </td>
                          <td className="py-3 pr-3 text-white/75">
                            <div>{a.email}</div>
                            {a.telefono && <div className="text-[11px] text-white/50">{a.telefono}</div>}
                          </td>
                          <td className="py-3 pr-3 font-semibold">{a.total_lotes}</td>
                          <td className="py-3 pr-3">
                            <span className="text-emerald-400 font-bold">{a.total_creadas}</span> /{" "}
                            <span className="text-sky-400 font-bold">{a.total_actualizadas}</span>
                          </td>
                          <td className="py-3 pr-3 text-white/60 whitespace-nowrap">
                            {fechaCorta(a.ultimo_lote_at)}
                          </td>
                          <td className="py-3">
                            <div className="flex flex-wrap gap-1.5">
                              <button
                                type="button"
                                disabled={ocupadoId === a.id}
                                onClick={() => void patchAgencia(a.id, { activa: !a.activa })}
                                className={
                                  "inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold cursor-pointer " +
                                  (a.activa
                                    ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
                                    : "bg-rose-500/20 text-rose-300 border border-rose-500/30")
                                }
                              >
                                {a.activa ? <ShieldCheck className="w-3 h-3" /> : <ShieldOff className="w-3 h-3" />}
                                {a.activa ? "Activa" : "Pausada"}
                              </button>
                              <button
                                type="button"
                                disabled={ocupadoId === a.id}
                                onClick={() => void patchAgencia(a.id, { auto_aprobar: !a.auto_aprobar })}
                                className={
                                  "inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold cursor-pointer " +
                                  (a.auto_aprobar
                                    ? "bg-amber-500/20 text-amber-300 border border-amber-500/30"
                                    : "bg-white/10 text-white/65 border border-white/10")
                                }
                                title="Si está activo, sus lotes se publican sin esperar revisión manual"
                              >
                                <Zap className="w-3 h-3" />
                                {a.auto_aprobar ? "Auto-aprobar ON" : "Moderación"}
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            {/* Lotes recientes */}
            <section className="rounded-2xl border border-white/10 bg-white/[0.04] p-5 space-y-4">
              <h2 className="text-base font-bold text-white">Lotes recientes ({lotes.length})</h2>
              {lotes.length === 0 ? (
                <p className="text-sm text-white/50">Todavía no se ha recibido ningún lote CSV/Excel.</p>
              ) : (
                <div className="space-y-3">
                  {lotes.map((l) => {
                    const abierto = loteAbierto === l.id;
                    return (
                      <div key={l.id} className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                          <div className="space-y-0.5">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-bold text-white">{l.agencia_nombre}</span>
                              <span className="text-xs text-white/50">·</span>
                              <span className="text-xs font-mono text-white/75">{l.archivo_nombre}</span>
                              <span
                                className={
                                  "rounded-full px-2 py-0.5 text-[11px] font-semibold " +
                                  (l.pendientes_actuales > 0
                                    ? "bg-amber-500/20 text-amber-300"
                                    : "bg-emerald-500/20 text-emerald-300")
                                }
                              >
                                {l.pendientes_actuales > 0
                                  ? l.pendientes_actuales + " pendientes"
                                  : "Aprobado"}
                              </span>
                            </div>
                            <p className="text-xs text-white/55">
                              {fechaCorta(l.creado_at)} · {l.total_filas} filas:{" "}
                              <strong className="text-emerald-400">{l.creadas} creadas</strong>,{" "}
                              <strong className="text-sky-400">{l.actualizadas} actualizadas</strong>,{" "}
                              {l.omitidas} omitidas, {l.errores} errores
                            </p>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            {l.pendientes_actuales > 0 && (
                              <button
                                type="button"
                                disabled={ocupadoId === l.id}
                                onClick={() => void aprobarLote(l.id)}
                                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white px-3 py-2 text-xs font-bold disabled:opacity-50 cursor-pointer"
                              >
                                {ocupadoId === l.id ? (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                ) : (
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                )}
                                Aprobar lote ({l.pendientes_actuales})
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => setLoteAbierto(abierto ? null : l.id)}
                              className={botonSec}
                            >
                              Detalle {abierto ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                            </button>
                          </div>
                        </div>

                        {abierto && Array.isArray(l.detalle) && l.detalle.length > 0 && (
                          <div className="mt-3 pt-3 border-t border-white/10 max-h-60 overflow-y-auto">
                            <table className="w-full text-left text-xs">
                              <thead className="text-white/45">
                                <tr>
                                  <th className="py-1 pr-2">Fila</th>
                                  <th className="py-1 pr-2">Negocio</th>
                                  <th className="py-1 pr-2">Acción</th>
                                  <th className="py-1">Detalle</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-white/5">
                                {l.detalle.map((d, idx) => (
                                  <tr key={idx}>
                                    <td className="py-1.5 pr-2 font-mono text-white/45">{d.fila}</td>
                                    <td className="py-1.5 pr-2 text-white/85">{d.nombre}</td>
                                    <td className="py-1.5 pr-2 text-white/70">{d.accion}</td>
                                    <td className="py-1.5 text-white/55">
                                      {d.motivo ||
                                        (d.url_publica ? (
                                          <a
                                            href={d.url_publica}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="text-sky-400 hover:underline"
                                          >
                                            {d.slug}
                                          </a>
                                        ) : (
                                          "—"
                                        ))}
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </>
        )}
      </div>
    </AdminLayout>
  );
}
