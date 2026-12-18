import { useCallback, useEffect, useState } from "react";
import {
  Check,
  Copy,
  ExternalLink,
  KeyRound,
  Loader2,
  Plus,
  RefreshCw,
  ShieldCheck,
  ShieldOff,
  Terminal,
} from "lucide-react";
import { toast } from "sonner";
import AdminLayout from "@/components/AdminLayout";
import { supabase } from "@/lib/supabase";
import { cn } from "@/lib/utils";

type Colaborador = {
  id: string;
  nombre: string;
  email: string | null;
  notas: string | null;
  token_prefix: string;
  activo: boolean;
  total_altas: number;
  ultimo_uso_at: string | null;
  creado_at: string;
};

type AltaLog = {
  id: string;
  colaborador_id: string;
  colaborador_nombre: string;
  accion: "crear" | "actualizar";
  negocio_id: string | null;
  negocio_slug: string;
  negocio_nombre: string;
  categoria_slug: string;
  ciudad_slug: string;
  barrio_slug: string;
  url_publica: string;
  creado_at: string;
};

const MCP_ENDPOINT = "https://vistoenmaps.com/api/mcp";

const campo =
  "min-h-11 w-full rounded-xl border border-white/10 bg-white/[0.06] px-3 text-sm text-white outline-none placeholder:text-white/35 focus:border-accent/60";
const botonSec =
  "inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.06] px-3 text-xs font-semibold text-white/85 hover:bg-white/10 disabled:opacity-50 transition-colors";
const botonPri =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-accent px-4 text-sm font-bold text-white shadow-lg shadow-accent/20 hover:brightness-110 disabled:opacity-50 transition-all";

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

function snippetMcp(token: string): string {
  return JSON.stringify(
    {
      mcpServers: {
        vistoenmaps: {
          url: MCP_ENDPOINT,
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      },
    },
    null,
    2,
  );
}

export default function AdminColaboradoresPage() {
  const [colaboradores, setColaboradores] = useState<Colaborador[]>([]);
  const [altas, setAltas] = useState<AltaLog[]>([]);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [cambiandoId, setCambiandoId] = useState<string | null>(null);

  const [nombre, setNombre] = useState("");
  const [email, setEmail] = useState("");
  const [notas, setNotas] = useState("");

  const [nuevoToken, setNuevoToken] = useState<{ nombre: string; token: string } | null>(null);
  const [copiado, setCopiado] = useState<"token" | "json" | null>(null);

  const authHeader = useCallback(async (): Promise<Record<string, string>> => {
    const { data } = await supabase.auth.getSession();
    const accessToken = data.session?.access_token || "";
    return accessToken ? { Authorization: `Bearer ${accessToken}` } : {};
  }, []);

  const cargar = useCallback(async () => {
    setCargando(true);
    try {
      const headers = await authHeader();
      const res = await fetch("/api/admin/colaboradores", { headers });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Error cargando datos");
      setColaboradores(data.colaboradores || []);
      setAltas(data.altas || []);
    } catch (e: any) {
      toast.error(e?.message || "No se pudieron cargar los colaboradores MCP");
    } finally {
      setCargando(false);
    }
  }, [authHeader]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  async function crearColaborador(e: React.FormEvent) {
    e.preventDefault();
    if (nombre.trim().length < 2) {
      toast.error("Introduce el nombre del colaborador");
      return;
    }
    setGuardando(true);
    try {
      const headers = await authHeader();
      const res = await fetch("/api/admin/colaboradores", {
        method: "POST",
        headers: { ...headers, "Content-Type": "application/json" },
        body: JSON.stringify({
          nombre: nombre.trim(),
          email: email.trim() || undefined,
          notas: notas.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Error creando colaborador");
      setNuevoToken({ nombre: data.colaborador.nombre, token: data.token });
      setColaboradores((prev) => [data.colaborador, ...prev]);
      setNombre("");
      setEmail("");
      setNotas("");
      toast.success("Clave de colaborador creada. Cópiala ahora, solo se muestra una vez.");
    } catch (e: any) {
      toast.error(e?.message || "No se pudo crear la clave");
    } finally {
      setGuardando(false);
    }
  }

  async function toggleActivo(colab: Colaborador) {
    setCambiandoId(colab.id);
    try {
      const headers = await authHeader();
      const res = await fetch("/api/admin/colaboradores", {
        method: "PATCH",
        headers: { ...headers, "Content-Type": "application/json" },
        body: JSON.stringify({ id: colab.id, activo: !colab.activo }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Error actualizando estado");
      setColaboradores((prev) => prev.map((c) => (c.id === colab.id ? data.colaborador : c)));
      toast.success(data.colaborador.activo ? "Clave reactivada" : "Clave revocada");
    } catch (e: any) {
      toast.error(e?.message || "No se pudo actualizar la clave");
    } finally {
      setCambiandoId(null);
    }
  }

  async function copiar(texto: string, tipo: "token" | "json") {
    try {
      await navigator.clipboard.writeText(texto);
      setCopiado(tipo);
      toast.success(tipo === "token" ? "Clave copiada al portapapeles" : "Configuración MCP copiada");
      setTimeout(() => setCopiado(null), 2500);
    } catch {
      toast.error("No se pudo copiar automáticamente");
    }
  }

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="flex items-center gap-2.5 text-2xl font-bold text-white">
              <KeyRound className="h-6 w-6 text-accent" />
              Colaboradores MCP
            </h1>
            <p className="mt-1 text-sm text-white/60">
              Gestiona las claves de acceso para subir negocios directamente en vivo vía{" "}
              <code className="rounded bg-white/10 px-1.5 py-0.5 text-xs text-white/90">{MCP_ENDPOINT}</code>
            </p>
          </div>
          <button onClick={cargar} disabled={cargando} className={botonSec}>
            <RefreshCw className={cn("h-4 w-4", cargando && "animate-spin")} />
            Actualizar
          </button>
        </div>

        {/* Banner de clave recién creada (solo se muestra una vez) */}
        {nuevoToken && (
          <div className="rounded-2xl border border-emerald-400/35 bg-emerald-500/10 p-5 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-sm font-bold text-emerald-300">
                  Clave generada para {nuevoToken.nombre} — guárdala ahora
                </p>
                <p className="text-xs text-white/70 mt-0.5">
                  Por seguridad solo guardamos el hash SHA-256. No podrás volver a ver esta clave al cerrar este aviso.
                </p>
              </div>
              <button
                onClick={() => setNuevoToken(null)}
                className="text-xs font-semibold text-white/60 hover:text-white"
              >
                Cerrar aviso
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2 rounded-xl border border-white/10 bg-black/40 p-3">
              <code className="flex-1 break-all font-mono text-sm text-emerald-200">{nuevoToken.token}</code>
              <button onClick={() => copiar(nuevoToken.token, "token")} className={botonSec}>
                {copiado === "token" ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />}
                Copiar clave
              </button>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-xs font-semibold text-white/80">
                  <Terminal className="h-3.5 w-3.5 text-accent" />
                  Configuración lista para pegar en Claude / Cursor / cliente MCP
                </span>
                <button onClick={() => copiar(snippetMcp(nuevoToken.token), "json")} className={botonSec}>
                  {copiado === "json" ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />}
                  Copiar JSON
                </button>
              </div>
              <pre className="overflow-x-auto rounded-xl border border-white/10 bg-black/40 p-3 font-mono text-xs text-white/80">
                {snippetMcp(nuevoToken.token)}
              </pre>
            </div>
          </div>
        )}

        {/* Formulario nueva clave */}
        <form
          onSubmit={crearColaborador}
          className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 space-y-4"
        >
          <h2 className="text-base font-bold text-white">Crear nueva clave de colaborador</h2>
          <div className="grid gap-3 md:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-white/65">Nombre *</label>
              <input
                type="text"
                required
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
                placeholder="Ej. Agencia Norte / Ana Pérez"
                className={campo}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-white/65">Email (opcional)</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="colaborador@ejemplo.com"
                className={campo}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-white/65">Notas (opcional)</label>
              <input
                type="text"
                value={notas}
                onChange={(e) => setNotas(e.target.value)}
                placeholder="Ej. Equipo SEO local"
                className={campo}
              />
            </div>
          </div>
          <div className="flex justify-end">
            <button type="submit" disabled={guardando} className={botonPri}>
              {guardando ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
              Generar clave MCP
            </button>
          </div>
        </form>

        {/* Lista de colaboradores */}
        <section className="rounded-2xl border border-white/10 bg-white/[0.03] overflow-hidden">
          <div className="border-b border-white/10 px-5 py-4 flex items-center justify-between">
            <h2 className="text-base font-bold text-white">Claves activas y revocadas ({colaboradores.length})</h2>
          </div>

          {cargando ? (
            <div className="flex items-center justify-center py-12 text-white/50">
              <Loader2 className="h-5 w-5 animate-spin mr-2" /> Cargando...
            </div>
          ) : colaboradores.length === 0 ? (
            <div className="py-10 text-center text-sm text-white/50">
              Todavía no has creado ninguna clave de colaborador MCP.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-white/10 bg-white/[0.02] text-xs uppercase text-white/50">
                  <tr>
                    <th className="px-5 py-3">Colaborador</th>
                    <th className="px-4 py-3">Prefijo</th>
                    <th className="px-4 py-3">Estado</th>
                    <th className="px-4 py-3">Altas</th>
                    <th className="px-4 py-3">Último uso</th>
                    <th className="px-5 py-3 text-right">Acción</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {colaboradores.map((c) => (
                    <tr key={c.id} className="hover:bg-white/[0.02]">
                      <td className="px-5 py-3.5">
                        <div className="font-semibold text-white">{c.nombre}</div>
                        {(c.email || c.notas) && (
                          <div className="text-xs text-white/50">
                            {[c.email, c.notas].filter(Boolean).join(" · ")}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        <code className="rounded bg-white/10 px-2 py-0.5 font-mono text-xs text-white/80">
                          {c.token_prefix}…
                        </code>
                      </td>
                      <td className="px-4 py-3.5">
                        {c.activo ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-semibold text-emerald-300">
                            <ShieldCheck className="h-3.5 w-3.5" /> Activa
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-red-500/15 px-2.5 py-0.5 text-xs font-semibold text-red-300">
                            <ShieldOff className="h-3.5 w-3.5" /> Revocada
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 font-semibold text-white">{c.total_altas}</td>
                      <td className="px-4 py-3.5 text-xs text-white/60">{fechaCorta(c.ultimo_uso_at)}</td>
                      <td className="px-5 py-3.5 text-right">
                        <button
                          onClick={() => toggleActivo(c)}
                          disabled={cambiandoId === c.id}
                          className={cn(
                            botonSec,
                            c.activo
                              ? "border-red-400/25 text-red-300 hover:bg-red-500/15"
                              : "border-emerald-400/25 text-emerald-300 hover:bg-emerald-500/15",
                          )}
                        >
                          {cambiandoId === c.id ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : c.activo ? (
                            "Revocar"
                          ) : (
                            "Reactivar"
                          )}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Registro de auditoría */}
        <section className="rounded-2xl border border-white/10 bg-white/[0.03] overflow-hidden">
          <div className="border-b border-white/10 px-5 py-4">
            <h2 className="text-base font-bold text-white">Registro reciente de altas MCP ({altas.length})</h2>
          </div>

          {altas.length === 0 ? (
            <div className="py-10 text-center text-sm text-white/50">
              Aún no se ha publicado ningún negocio desde el servidor MCP.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-white/10 bg-white/[0.02] text-xs uppercase text-white/50">
                  <tr>
                    <th className="px-5 py-3">Fecha</th>
                    <th className="px-4 py-3">Colaborador</th>
                    <th className="px-4 py-3">Acción</th>
                    <th className="px-4 py-3">Negocio</th>
                    <th className="px-4 py-3">Categoría / Ciudad</th>
                    <th className="px-5 py-3 text-right">Ficha</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {altas.map((a) => (
                    <tr key={a.id} className="hover:bg-white/[0.02]">
                      <td className="px-5 py-3 text-xs text-white/60 whitespace-nowrap">
                        {fechaCorta(a.creado_at)}
                      </td>
                      <td className="px-4 py-3 font-medium text-white">{a.colaborador_nombre}</td>
                      <td className="px-4 py-3">
                        <span
                          className={cn(
                            "inline-flex rounded-full px-2 py-0.5 text-xs font-semibold",
                            a.accion === "crear"
                              ? "bg-emerald-500/15 text-emerald-300"
                              : "bg-sky-500/15 text-sky-300",
                          )}
                        >
                          {a.accion === "crear" ? "Alta" : "Edición"}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-semibold text-white">{a.negocio_nombre}</td>
                      <td className="px-4 py-3 text-xs text-white/65">
                        {a.categoria_slug} · {a.ciudad_slug}
                      </td>
                      <td className="px-5 py-3 text-right">
                        <a
                          href={a.url_publica}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-semibold text-accent hover:underline"
                        >
                          Ver ficha <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </AdminLayout>
  );
}
