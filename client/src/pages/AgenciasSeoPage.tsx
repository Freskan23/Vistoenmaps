import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "wouter";
import {
  AlertCircle,
  AlertTriangle,
  Building2,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  ExternalLink,
  FileSpreadsheet,
  History,
  Layers,
  Loader2,
  LogIn,
  RefreshCw,
  Search,
  Sparkles,
  Store,
  Upload,
  UserPlus,
  X,
} from "lucide-react";
import { toast } from "sonner";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import SEOHead from "@/components/SEOHead";
import { useAuth } from "@/context/AuthContext";
import { leerXlsxBuffer } from "@/lib/xlsxReader";
import {
  MAX_FILAS_LOTE,
  PLANTILLA_COLUMNAS,
  analizarLoteFilas,
  filasDesdeMatriz,
  generarPlantillaCsv,
  parsearCsvTexto,
} from "../../../shared/agencias-csv.mjs";
import { CATEGORIAS_MCP } from "../../../shared/categorias-mcp.mjs";

type AgenciaPerfil = {
  id: string;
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

type LoteResumen = {
  id: string;
  archivo_nombre: string;
  total_filas: number;
  creadas: number;
  actualizadas: number;
  omitidas: number;
  errores: number;
  estado_publicacion: string;
  creado_at: string;
};

type NegocioPropio = {
  id: string;
  slug: string;
  nombre: string;
  categoria_slug: string;
  ciudad_slug: string;
  ciudad_nombre: string | null;
  direccion: string | null;
  telefono: string | null;
  web: string | null;
  estado: string | null;
  origen: string | null;
  url_publica: string;
  updated_at: string | null;
};

type FilaPreview = {
  fila: number;
  accion: "crear" | "actualizar" | "duplicado" | "error";
  data: {
    slug: string;
    nombre: string;
    categoria_slug: string;
    ciudad_nombre: string;
    ciudad_slug: string;
    direccion: string;
    telefono: string | null;
    web: string | null;
  } | null;
  errores: string[];
  avisos: string[];
  existente: {
    id?: string | null;
    slug: string;
    nombre: string;
    estado?: string | null;
    url_publica: string;
  } | null;
  motivo: string | null;
};

type PreviewData = {
  truncado: boolean;
  totalOriginal: number;
  resumen: {
    total: number;
    crear: number;
    actualizar: number;
    duplicados: number;
    errores: number;
    conAvisos: number;
  };
  filas: FilaPreview[];
};

type ResultadoImportacion = {
  ok: boolean;
  lote_id: string;
  estado_publicacion: string;
  resumen: {
    total: number;
    creadas: number;
    actualizadas: number;
    omitidas: number;
    errores: number;
  };
  detalle: Array<{
    fila: number;
    nombre: string;
    slug: string | null;
    accion: "creada" | "actualizada" | "omitida" | "error";
    motivo?: string;
    url_publica?: string;
  }>;
};

function fechaCorta(iso: string | null | undefined): string {
  if (!iso) return "—";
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

export default function AgenciasSeoPage() {
  const { user, session, loading: authLoading } = useAuth();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [cargandoPanel, setCargandoPanel] = useState(false);
  const [agencia, setAgencia] = useState<AgenciaPerfil | null>(null);
  const [lotes, setLotes] = useState<LoteResumen[]>([]);
  const [negocios, setNegocios] = useState<NegocioPropio[]>([]);

  // Formulario activación agencia
  const [nombreAgencia, setNombreAgencia] = useState("");
  const [webAgencia, setWebAgencia] = useState("");
  const [telAgencia, setTelAgencia] = useState("");
  const [activando, setActivando] = useState(false);

  // Guía de columnas y categorías
  const [mostrarGuia, setMostrarGuia] = useState(false);
  const [filtroCat, setFiltroCat] = useState("");

  // Archivo & preview
  const [archivoNombre, setArchivoNombre] = useState<string>("");
  const [filasCrudas, setFilasCrudas] = useState<Record<string, string>[]>([]);
  const [preview, setPreview] = useState<PreviewData | null>(null);
  const [analizando, setAnalizando] = useState(false);
  const [arrastrando, setArrastrando] = useState(false);
  const [actualizarExistentes, setActualizarExistentes] = useState(true);
  const [filtroPreview, setFiltroPreview] = useState<"todas" | "crear" | "actualizar" | "duplicado" | "error">("todas");

  // Importación
  const [importando, setImportando] = useState(false);
  const [resultadoImport, setResultadoImport] = useState<ResultadoImportacion | null>(null);

  // Pestaña inferior
  const [tabHistorial, setTabHistorial] = useState<"lotes" | "fichas">("lotes");

  const cargarPanel = useCallback(async () => {
    if (!session?.access_token) return;
    setCargandoPanel(true);
    try {
      const r = await fetch("/api/agencias", {
        headers: { Authorization: "Bearer " + session.access_token },
      });
      if (!r.ok) return;
      const data = await r.json();
      setAgencia(data.agencia || null);
      setLotes(data.lotes || []);
      setNegocios(data.negocios || []);
    } catch {
      // Silencioso en carga inicial
    } finally {
      setCargandoPanel(false);
    }
  }, [session?.access_token]);

  useEffect(() => {
    if (session?.access_token) {
      void cargarPanel();
    } else {
      setAgencia(null);
      setLotes([]);
      setNegocios([]);
    }
  }, [session?.access_token, cargarPanel]);

  useEffect(() => {
    if (user && !nombreAgencia) {
      setNombreAgencia(user.nombre_negocio || (user.email ? user.email.split("@")[0] : ""));
      if (user.web) setWebAgencia(user.web);
      if (user.telefono) setTelAgencia(user.telefono);
    }
  }, [user, nombreAgencia]);

  const categoriasFiltradas = useMemo(() => {
    const q = filtroCat.trim().toLowerCase();
    if (!q) return CATEGORIAS_MCP;
    return CATEGORIAS_MCP.filter(
      (c) => c.slug.includes(q) || c.nombre.toLowerCase().includes(q),
    );
  }, [filtroCat]);

  function descargarPlantilla() {
    const csv = generarPlantillaCsv();
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "plantilla-vistoenmaps-agencias.csv";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success("Plantilla CSV descargada (compatible con Excel en español).");
  }

  async function activarAgencia(e: React.FormEvent) {
    e.preventDefault();
    if (!session?.access_token) return;
    if (nombreAgencia.trim().length < 2) {
      toast.error("Indica el nombre de tu agencia o consultora.");
      return;
    }
    setActivando(true);
    try {
      const r = await fetch("/api/agencias", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + session.access_token,
        },
        body: JSON.stringify({
          accion: "activar",
          nombre: nombreAgencia.trim(),
          web: webAgencia.trim(),
          telefono: telAgencia.trim(),
        }),
      });
      const data = await r.json();
      if (!r.ok) {
        toast.error(data.error || "No se pudo activar el espacio de agencia.");
        return;
      }
      setAgencia(data.agencia);
      toast.success("Espacio de agencia activado. Ya puedes subir tus archivos CSV o Excel.");
    } catch {
      toast.error("Error de conexión al activar el espacio de agencia.");
    } finally {
      setActivando(false);
    }
  }

  async function procesarArchivo(file: File) {
    setResultadoImport(null);
    setFiltroPreview("todas");
    const lower = file.name.toLowerCase();
    if (!lower.endsWith(".csv") && !lower.endsWith(".xlsx") && !lower.endsWith(".txt")) {
      toast.error("Formato no soportado. Sube un archivo .csv o .xlsx.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error("El archivo supera el máximo de 5 MB.");
      return;
    }

    setAnalizando(true);
    try {
      let matriz: string[][];
      if (lower.endsWith(".xlsx")) {
        const buf = await file.arrayBuffer();
        matriz = await leerXlsxBuffer(buf);
      } else {
        const texto = await file.text();
        matriz = parsearCsvTexto(texto);
      }

      const parsed = filasDesdeMatriz(matriz);
      if (!parsed.ok) {
        toast.error(parsed.error || "No se pudo leer el archivo.");
        setAnalizando(false);
        return;
      }

      setArchivoNombre(file.name);
      setFilasCrudas(parsed.filas);

      // Si hay sesión, pedimos previsualización completa al servidor (con detección de duplicados/actualizaciones reales)
      if (session?.access_token) {
        const r = await fetch("/api/agencias", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: "Bearer " + session.access_token,
          },
          body: JSON.stringify({
            accion: "previsualizar",
            filas: parsed.filas.slice(0, MAX_FILAS_LOTE),
          }),
        });
        const data = await r.json();
        if (!r.ok) {
          toast.error(data.error || "Error al validar el archivo.");
          setAnalizando(false);
          return;
        }
        setPreview({
          ...data,
          truncado: parsed.filas.length > MAX_FILAS_LOTE,
          totalOriginal: parsed.filas.length,
        });
      } else {
        // Sin sesión: validación local instantánea para que pueda probar el archivo antes de registrarse
        const local = analizarLoteFilas(parsed.filas, MAX_FILAS_LOTE);
        setPreview({
          truncado: local.truncado,
          totalOriginal: local.totalOriginal,
          resumen: {
            total: local.resumen.total,
            crear: local.resumen.validas,
            actualizar: 0,
            duplicados: local.resumen.duplicadosArchivo,
            errores: local.resumen.conErrores,
            conAvisos: local.resumen.conAvisos,
          },
          filas: local.filas.map((f) => ({
            fila: f.fila,
            accion:
              f.estado === "duplicado_archivo"
                ? "duplicado"
                : f.ok
                  ? "crear"
                  : "error",
            data: f.data,
            errores: f.errores,
            avisos: f.avisos,
            existente: null,
            motivo: f.estado === "duplicado_archivo" ? "Duplicado dentro del mismo archivo" : null,
          })),
        });
      }
    } catch (err: any) {
      toast.error(err?.message || "No se pudo leer el archivo.");
    } finally {
      setAnalizando(false);
    }
  }

  function limpiarArchivo() {
    setArchivoNombre("");
    setFilasCrudas([]);
    setPreview(null);
    setResultadoImport(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  async function ejecutarImportacion() {
    if (!session?.access_token || !agencia || filasCrudas.length === 0) return;
    setImportando(true);
    try {
      const r = await fetch("/api/agencias", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + session.access_token,
        },
        body: JSON.stringify({
          accion: "importar",
          archivo_nombre: archivoNombre || "subida-agencia.csv",
          actualizar_existentes: actualizarExistentes,
          filas: filasCrudas.slice(0, MAX_FILAS_LOTE),
        }),
      });
      const data = await r.json();
      if (!r.ok) {
        toast.error(data.error || "No se pudo completar la importación.");
        return;
      }
      setResultadoImport(data);
      setPreview(null);
      setFilasCrudas([]);
      setArchivoNombre("");
      if (fileInputRef.current) fileInputRef.current.value = "";
      toast.success(
        "Lote procesado: " +
          data.resumen.creadas +
          " creadas, " +
          data.resumen.actualizadas +
          " actualizadas.",
      );
      void cargarPanel();
    } catch {
      toast.error("Error de red durante la importación.");
    } finally {
      setImportando(false);
    }
  }

  const filasVisibles = useMemo(() => {
    if (!preview) return [];
    if (filtroPreview === "todas") return preview.filas;
    return preview.filas.filter((f) => f.accion === filtroPreview);
  }, [preview, filtroPreview]);

  const totalAccionables = preview
    ? preview.resumen.crear + (actualizarExistentes ? preview.resumen.actualizar : 0)
    : 0;

  return (
    <div className="min-h-screen bg-[#fafaf7] flex flex-col">
      <SEOHead
        title="Panel de agencias SEO — Subida masiva CSV y Excel | Visto en Maps"
        description="Sube y actualiza en lote hasta 300 fichas de tus clientes gratis en Visto en Maps mediante CSV o Excel, con validación previa y detección de duplicados."
        canonical="https://vistoenmaps.com/agencias"
      />
      <Header />

      <main className="container py-8 md:py-12 max-w-6xl flex-1 space-y-8">
        {/* Hero */}
        <section className="rounded-2xl bg-gradient-to-br from-[#0f2537] via-[#15364d] to-[#1B4965] text-white p-6 md:p-10 shadow-sm">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
            <div className="max-w-2xl space-y-3">
              <div className="inline-flex items-center gap-2 rounded-full bg-white/10 border border-white/15 px-3 py-1 text-xs font-semibold text-white/90">
                <Building2 className="w-3.5 h-3.5" />
                Gratis para agencias y consultores SEO local
              </div>
              <h1 className="text-2xl md:text-4xl font-extrabold tracking-tight leading-tight">
                Panel de agencias: subida masiva de fichas por CSV o Excel
              </h1>
              <p className="text-sm md:text-base text-white/80 leading-relaxed">
                Publica y mantén al día las fichas de tus clientes en Visto en Maps desde un solo
                panel: hasta <strong>{MAX_FILAS_LOTE} negocios por lote</strong>, validación fila a
                fila, detección automática de duplicados y actualización en bloque de tus fichas
                gestionadas.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row lg:flex-col gap-3 shrink-0">
              <button
                type="button"
                onClick={descargarPlantilla}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-white text-[#12303f] px-5 py-3 text-sm font-bold shadow hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <Download className="w-4 h-4" />
                Descargar plantilla CSV
              </button>
              <button
                type="button"
                onClick={() => setMostrarGuia((v) => !v)}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/25 bg-white/10 text-white px-5 py-2.5 text-sm font-semibold hover:bg-white/15 transition-colors cursor-pointer"
              >
                <FileSpreadsheet className="w-4 h-4" />
                {mostrarGuia ? "Ocultar guía y categorías" : "Ver columnas y categorías"}
                {mostrarGuia ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div className="mt-6 pt-5 border-t border-white/15 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs text-white/80">
            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0 mt-0.5" />
              <span>
                <strong>Excel España sin problemas:</strong> plantilla UTF-8 con BOM y detección
                automática de coma (<code>,</code>), punto y coma (<code>;</code>) y <code>.xlsx</code>.
              </span>
            </div>
            <div className="flex items-start gap-2.5">
              <RefreshCw className="w-4 h-4 text-sky-300 shrink-0 mt-0.5" />
              <span>
                <strong>Altas y actualizaciones:</strong> si vuelves a subir un cliente tuyo con
                nuevo horario o teléfono, actualizamos su ficha sin duplicarla.
              </span>
            </div>
            <div className="flex items-start gap-2.5">
              <Sparkles className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
              <span>
                <strong>¿Automatizas con IA?</strong> Este panel complementa nuestro servidor MCP
                para agencias colaboradoras.{" "}
                <Link href="/destacados" className="underline text-white font-semibold">
                  Ver Destacados
                </Link>
              </span>
            </div>
          </div>
        </section>

        {/* Guía de columnas y categorías */}
        {mostrarGuia && (
          <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-6">
            <div>
              <h2 className="text-lg font-bold text-[#12303f]">Columnas de la plantilla</h2>
              <p className="text-sm text-slate-600 mt-1">
                Las 4 columnas obligatorias son <code>nombre</code>, <code>categoria_slug</code>,{" "}
                <code>ciudad</code> y <code>direccion</code>. La primera fila de la plantilla es un
                ejemplo: sustitúyela por tus clientes.
              </p>
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="py-2 pr-3 font-semibold">Columna</th>
                      <th className="py-2 pr-3 font-semibold">Requisito</th>
                      <th className="py-2 pr-3 font-semibold">Ejemplo</th>
                      <th className="py-2 font-semibold">Descripción</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {PLANTILLA_COLUMNAS.map((col) => (
                      <tr key={col.key}>
                        <td className="py-2 pr-3 font-mono font-semibold text-[#12303f]">{col.label}</td>
                        <td className="py-2 pr-3">
                          {col.obligatorio ? (
                            <span className="inline-block rounded-full bg-rose-50 text-rose-700 border border-rose-200 px-2 py-0.5 text-[11px] font-semibold">
                              Obligatoria
                            </span>
                          ) : (
                            <span className="inline-block rounded-full bg-slate-100 text-slate-600 px-2 py-0.5 text-[11px]">
                              Opcional
                            </span>
                          )}
                        </td>
                        <td className="py-2 pr-3 text-slate-600 max-w-[220px] truncate">{col.ejemplo || "—"}</td>
                        <td className="py-2 text-slate-600">{col.descripcion}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-200">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="text-base font-bold text-[#12303f]">
                    Categorías admitidas ({CATEGORIAS_MCP.length})
                  </h3>
                  <p className="text-xs text-slate-600">
                    Puedes escribir el slug (ej. <code>control-plagas</code>) o el nombre exacto (ej.{" "}
                    <code>Control de plagas</code>). Haz clic en cualquier slug para copiarlo.
                  </p>
                </div>
                <div className="relative w-full sm:w-64">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={filtroCat}
                    onChange={(e) => setFiltroCat(e.target.value)}
                    placeholder="Buscar categoría..."
                    className="w-full rounded-xl border border-slate-200 pl-9 pr-3 py-2 text-xs text-slate-800 outline-none focus:border-[#1B4965]"
                  />
                </div>
              </div>
              <div className="mt-3 flex flex-wrap gap-1.5 max-h-48 overflow-y-auto p-1">
                {categoriasFiltradas.map((c) => (
                  <button
                    key={c.slug}
                    type="button"
                    onClick={() => {
                      void navigator.clipboard?.writeText(c.slug);
                      toast.success("Slug copiado: " + c.slug);
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 px-2.5 py-1 text-xs text-slate-700 cursor-pointer"
                    title={"Copiar " + c.slug}
                  >
                    <span className="font-mono font-semibold text-[#12303f]">{c.slug}</span>
                    <span className="text-slate-400">·</span>
                    <span>{c.nombre}</span>
                    <Copy className="w-3 h-3 text-slate-400 ml-0.5" />
                  </button>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* Estado de sesión / Activación de agencia */}
        {!authLoading && !user && (
          <section className="rounded-2xl border border-amber-200 bg-amber-50/70 p-5 md:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-bold text-[#12303f]">
                Inicia sesión o crea tu cuenta gratis para importar lotes
              </h2>
              <p className="text-sm text-slate-700 mt-1">
                Puedes previsualizar y validar tu archivo aquí debajo ahora mismo. Para guardar las
                fichas y gestionar actualizaciones futuras, entra con tu cuenta.
              </p>
            </div>
            <div className="flex flex-wrap gap-2.5 shrink-0">
              <Link
                href="/login"
                className="inline-flex items-center gap-2 rounded-xl bg-[#1B4965] text-white px-4 py-2.5 text-sm font-semibold hover:bg-[#14374d] transition-colors"
              >
                <LogIn className="w-4 h-4" />
                Iniciar sesión
              </Link>
              <Link
                href="/register"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white text-[#12303f] px-4 py-2.5 text-sm font-semibold hover:bg-slate-50 transition-colors"
              >
                <UserPlus className="w-4 h-4" />
                Crear cuenta gratis
              </Link>
            </div>
          </section>
        )}

        {user && !cargandoPanel && !agencia && (
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-bold text-[#12303f]">Activa tu espacio de agencia gratis</h2>
            <p className="text-sm text-slate-600 mt-1">
              Solo necesitamos el nombre de tu agencia o consultora para asociar tus lotes y
              permitirte actualizar tus fichas en bloque cuando quieras.
            </p>
            <form onSubmit={activarAgencia} className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nombre de agencia / consultor *
                </label>
                <input
                  type="text"
                  required
                  value={nombreAgencia}
                  onChange={(e) => setNombreAgencia(e.target.value)}
                  placeholder="Ej. Agencia Local Pro"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-[#1B4965]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Web de la agencia (opcional)
                </label>
                <input
                  type="text"
                  value={webAgencia}
                  onChange={(e) => setWebAgencia(e.target.value)}
                  placeholder="https://tuagencia.es"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-[#1B4965]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Teléfono (opcional)
                </label>
                <input
                  type="text"
                  value={telAgencia}
                  onChange={(e) => setTelAgencia(e.target.value)}
                  placeholder="600 000 000"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-[#1B4965]"
                />
              </div>
              <div className="md:col-span-3 flex items-center gap-3">
                <button
                  type="submit"
                  disabled={activando}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#1B4965] text-white px-5 py-2.5 text-sm font-bold hover:bg-[#14374d] disabled:opacity-50 cursor-pointer"
                >
                  {activando ? <Loader2 className="w-4 h-4 animate-spin" /> : <Building2 className="w-4 h-4" />}
                  Activar panel de agencia
                </button>
                <span className="text-xs text-slate-500">Sin coste ni permanencia.</span>
              </div>
            </form>
          </section>
        )}

        {/* Resumen del espacio de agencia activo */}
        {agencia && (
          <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="rounded-2xl border border-slate-200 bg-white p-4">
              <p className="text-xs text-slate-500">Espacio activo</p>
              <p className="mt-1 text-base font-bold text-[#12303f] truncate">{agencia.nombre}</p>
              <p className="mt-0.5 text-[11px] text-slate-500">
                {agencia.auto_aprobar ? "Publicación directa activa" : "Revisión rápida tras subida"}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-4">
              <p className="text-xs text-slate-500">Lotes subidos</p>
              <p className="mt-1 text-2xl font-extrabold text-[#12303f]">{agencia.total_lotes}</p>
              <p className="mt-0.5 text-[11px] text-slate-500">Último: {fechaCorta(agencia.ultimo_lote_at)}</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-4">
              <p className="text-xs text-slate-500">Fichas creadas</p>
              <p className="mt-1 text-2xl font-extrabold text-emerald-700">{agencia.total_creadas}</p>
              <p className="mt-0.5 text-[11px] text-slate-500">Nuevas altas por lote</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-4">
              <p className="text-xs text-slate-500">Fichas actualizadas</p>
              <p className="mt-1 text-2xl font-extrabold text-sky-700">{agencia.total_actualizadas}</p>
              <p className="mt-0.5 text-[11px] text-slate-500">Mantenidas desde tus CSV</p>
            </div>
          </section>
        )}

        {/* Zona de subida y previsualización */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-bold text-[#12303f]">Subir archivo CSV o Excel (.xlsx)</h2>
              <p className="text-sm text-slate-600">
                Antes de importar verás una vista previa fila a fila con errores, avisos y
                coincidencias en el directorio.
              </p>
            </div>
            {archivoNombre && (
              <button
                type="button"
                onClick={limpiarArchivo}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" /> Quitar archivo
              </button>
            )}
          </div>

          <div
            onDragOver={(e) => {
              e.preventDefault();
              setArrastrando(true);
            }}
            onDragLeave={() => setArrastrando(false)}
            onDrop={(e) => {
              e.preventDefault();
              setArrastrando(false);
              const f = e.dataTransfer.files?.[0];
              if (f) void procesarArchivo(f);
            }}
            onClick={() => fileInputRef.current?.click()}
            className={
              "rounded-2xl border-2 border-dashed p-8 text-center transition-colors cursor-pointer " +
              (arrastrando
                ? "border-[#1B4965] bg-sky-50/70"
                : "border-slate-300 bg-slate-50/60 hover:border-[#1B4965]/60 hover:bg-slate-50")
            }
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,.xlsx,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void procesarArchivo(f);
              }}
            />
            {analizando ? (
              <div className="flex flex-col items-center gap-2 py-2">
                <Loader2 className="w-8 h-8 animate-spin text-[#1B4965]" />
                <p className="text-sm font-semibold text-[#12303f]">
                  Validando filas y comprobando duplicados en el directorio...
                </p>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-2">
                <div className="w-12 h-12 rounded-2xl bg-[#1B4965]/10 flex items-center justify-center text-[#1B4965]">
                  <Upload className="w-6 h-6" />
                </div>
                <p className="text-sm font-bold text-[#12303f]">
                  {archivoNombre
                    ? "Archivo cargado: " + archivoNombre + " (clic para elegir otro)"
                    : "Arrastra aquí tu archivo .csv o .xlsx, o haz clic para seleccionarlo"}
                </p>
                <p className="text-xs text-slate-500">
                  Máximo {MAX_FILAS_LOTE} filas por lote · 5 MB · Acepta coma (,), punto y coma (;) y Excel (.xlsx)
                </p>
              </div>
            )}
          </div>

          {/* Resultado de importación recién completada */}
          {resultadoImport && (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                  <div>
                    <h3 className="text-base font-bold text-emerald-950">Importación completada</h3>
                    <p className="text-xs text-emerald-900/80">
                      {resultadoImport.estado_publicacion === "aprobado"
                        ? "Tus fichas nuevas se han publicado directamente en el directorio."
                        : "Tus fichas nuevas han entrado en la cola de revisión y se publicarán en cuanto se aprueben."}
                    </p>
                  </div>
                </div>
                <span className="text-xs font-mono text-emerald-800 bg-white/80 border border-emerald-200 px-2.5 py-1 rounded-lg">
                  Lote {resultadoImport.lote_id.slice(0, 8)}
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                <div className="rounded-xl bg-white border border-emerald-200/80 p-3">
                  <p className="text-xs text-slate-500">Creadas</p>
                  <p className="text-xl font-extrabold text-emerald-700">{resultadoImport.resumen.creadas}</p>
                </div>
                <div className="rounded-xl bg-white border border-sky-200/80 p-3">
                  <p className="text-xs text-slate-500">Actualizadas</p>
                  <p className="text-xl font-extrabold text-sky-700">{resultadoImport.resumen.actualizadas}</p>
                </div>
                <div className="rounded-xl bg-white border border-amber-200/80 p-3">
                  <p className="text-xs text-slate-500">Omitidas</p>
                  <p className="text-xl font-extrabold text-amber-700">{resultadoImport.resumen.omitidas}</p>
                </div>
                <div className="rounded-xl bg-white border border-rose-200/80 p-3">
                  <p className="text-xs text-slate-500">Errores</p>
                  <p className="text-xl font-extrabold text-rose-700">{resultadoImport.resumen.errores}</p>
                </div>
              </div>
              {resultadoImport.detalle.length > 0 && (
                <div className="max-h-56 overflow-y-auto rounded-xl border border-emerald-200/80 bg-white">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 sticky top-0">
                      <tr>
                        <th className="py-2 px-3">Fila</th>
                        <th className="py-2 px-3">Negocio</th>
                        <th className="py-2 px-3">Resultado</th>
                        <th className="py-2 px-3">Detalle</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {resultadoImport.detalle.map((d) => (
                        <tr key={d.fila + "-" + d.nombre}>
                          <td className="py-2 px-3 font-mono text-slate-500">{d.fila}</td>
                          <td className="py-2 px-3 font-semibold text-slate-800">{d.nombre}</td>
                          <td className="py-2 px-3">
                            <span
                              className={
                                "inline-block rounded-full px-2 py-0.5 text-[11px] font-semibold " +
                                (d.accion === "creada"
                                  ? "bg-emerald-100 text-emerald-800"
                                  : d.accion === "actualizada"
                                    ? "bg-sky-100 text-sky-800"
                                    : d.accion === "omitida"
                                      ? "bg-amber-100 text-amber-800"
                                      : "bg-rose-100 text-rose-800")
                              }
                            >
                              {d.accion}
                            </span>
                          </td>
                          <td className="py-2 px-3 text-slate-600">
                            {d.motivo ||
                              (d.url_publica ? (
                                <a
                                  href={d.url_publica}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 text-[#1B4965] hover:underline"
                                >
                                  Ver URL <ExternalLink className="w-3 h-3" />
                                </a>
                              ) : (
                                "OK"
                              ))}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* Previsualización interactiva */}
          {preview && (
            <div className="space-y-4 pt-2 border-t border-slate-200">
              {preview.truncado && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600" />
                  <span>
                    Tu archivo tiene <strong>{preview.totalOriginal} filas</strong>. Solo se
                    previsualizarán e importarán las primeras <strong>{MAX_FILAS_LOTE}</strong> por
                    lote; divide el resto en un segundo archivo.
                  </span>
                </div>
              )}

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                <button
                  type="button"
                  onClick={() => setFiltroPreview("todas")}
                  className={
                    "rounded-xl border p-3 text-left transition-colors cursor-pointer " +
                    (filtroPreview === "todas"
                      ? "border-[#1B4965] bg-[#1B4965]/5"
                      : "border-slate-200 bg-white hover:bg-slate-50")
                  }
                >
                  <p className="text-[11px] text-slate-500">Total filas</p>
                  <p className="text-xl font-extrabold text-[#12303f]">{preview.resumen.total}</p>
                </button>
                <button
                  type="button"
                  onClick={() => setFiltroPreview("crear")}
                  className={
                    "rounded-xl border p-3 text-left transition-colors cursor-pointer " +
                    (filtroPreview === "crear"
                      ? "border-emerald-500 bg-emerald-50"
                      : "border-slate-200 bg-white hover:bg-slate-50")
                  }
                >
                  <p className="text-[11px] text-slate-500">Nuevas a crear</p>
                  <p className="text-xl font-extrabold text-emerald-700">{preview.resumen.crear}</p>
                </button>
                <button
                  type="button"
                  onClick={() => setFiltroPreview("actualizar")}
                  className={
                    "rounded-xl border p-3 text-left transition-colors cursor-pointer " +
                    (filtroPreview === "actualizar"
                      ? "border-sky-500 bg-sky-50"
                      : "border-slate-200 bg-white hover:bg-slate-50")
                  }
                >
                  <p className="text-[11px] text-slate-500">Propias a actualizar</p>
                  <p className="text-xl font-extrabold text-sky-700">{preview.resumen.actualizar}</p>
                </button>
                <button
                  type="button"
                  onClick={() => setFiltroPreview("duplicado")}
                  className={
                    "rounded-xl border p-3 text-left transition-colors cursor-pointer " +
                    (filtroPreview === "duplicado"
                      ? "border-amber-500 bg-amber-50"
                      : "border-slate-200 bg-white hover:bg-slate-50")
                  }
                >
                  <p className="text-[11px] text-slate-500">Duplicadas (omitir)</p>
                  <p className="text-xl font-extrabold text-amber-700">{preview.resumen.duplicados}</p>
                </button>
                <button
                  type="button"
                  onClick={() => setFiltroPreview("error")}
                  className={
                    "rounded-xl border p-3 text-left transition-colors cursor-pointer " +
                    (filtroPreview === "error"
                      ? "border-rose-500 bg-rose-50"
                      : "border-slate-200 bg-white hover:bg-slate-50")
                  }
                >
                  <p className="text-[11px] text-slate-500">Errores bloqueantes</p>
                  <p className="text-xl font-extrabold text-rose-700">{preview.resumen.errores}</p>
                </button>
              </div>

              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 rounded-xl bg-slate-50 border border-slate-200 p-4">
                <label className="inline-flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={actualizarExistentes}
                    onChange={(e) => setActualizarExistentes(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-[#1B4965]"
                  />
                  <span>
                    Actualizar automáticamente mis fichas existentes si coinciden (
                    <strong>{preview.resumen.actualizar}</strong>)
                  </span>
                </label>

                {agencia ? (
                  <button
                    type="button"
                    disabled={importando || totalAccionables === 0}
                    onClick={ejecutarImportacion}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#1B4965] text-white px-5 py-2.5 text-sm font-bold shadow hover:bg-[#14374d] disabled:opacity-50 cursor-pointer"
                  >
                    {importando ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Importando lote...
                      </>
                    ) : (
                      <>
                        <Layers className="w-4 h-4" />
                        Importar {totalAccionables} {totalAccionables === 1 ? "ficha" : "fichas"}
                      </>
                    )}
                  </button>
                ) : (
                  <span className="text-xs font-semibold text-amber-800">
                    {user
                      ? "Activa tu espacio de agencia arriba para importar este lote."
                      : "Inicia sesión o regístrate arriba para importar este lote."}
                  </span>
                )}
              </div>

              <div className="overflow-x-auto rounded-xl border border-slate-200 max-h-[420px] overflow-y-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 sticky top-0 z-10">
                    <tr>
                      <th className="py-2.5 px-3 font-semibold">Fila</th>
                      <th className="py-2.5 px-3 font-semibold">Estado</th>
                      <th className="py-2.5 px-3 font-semibold">Negocio</th>
                      <th className="py-2.5 px-3 font-semibold">Categoría y ciudad</th>
                      <th className="py-2.5 px-3 font-semibold">Validación / Detalle</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filasVisibles.map((f) => (
                      <tr key={f.fila} className="hover:bg-slate-50/70">
                        <td className="py-2.5 px-3 font-mono text-slate-500">{f.fila}</td>
                        <td className="py-2.5 px-3 whitespace-nowrap">
                          {f.accion === "crear" && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 text-emerald-800 px-2.5 py-0.5 font-semibold">
                              Crear
                            </span>
                          )}
                          {f.accion === "actualizar" && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-sky-100 text-sky-800 px-2.5 py-0.5 font-semibold">
                              Actualizar
                            </span>
                          )}
                          {f.accion === "duplicado" && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 text-amber-800 px-2.5 py-0.5 font-semibold">
                              Duplicado
                            </span>
                          )}
                          {f.accion === "error" && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 text-rose-800 px-2.5 py-0.5 font-semibold">
                              Error
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-3">
                          <div className="font-semibold text-slate-900">
                            {f.data?.nombre || "—"}
                          </div>
                          {f.data?.direccion && (
                            <div className="text-[11px] text-slate-500 truncate max-w-[240px]">
                              {f.data.direccion}
                            </div>
                          )}
                        </td>
                        <td className="py-2.5 px-3">
                          {f.data ? (
                            <div>
                              <span className="font-mono text-[#12303f]">{f.data.categoria_slug}</span>
                              <div className="text-[11px] text-slate-500">{f.data.ciudad_nombre}</div>
                            </div>
                          ) : (
                            "—"
                          )}
                        </td>
                        <td className="py-2.5 px-3 space-y-1 max-w-[340px]">
                          {f.errores.map((e, i) => (
                            <div key={i} className="flex items-start gap-1 text-rose-700">
                              <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                              <span>{e}</span>
                            </div>
                          ))}
                          {f.motivo && (
                            <div className="text-slate-600">
                              {f.motivo}
                              {f.existente?.url_publica && (
                                <>
                                  {" · "}
                                  <a
                                    href={f.existente.url_publica}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-[#1B4965] underline"
                                  >
                                    ver ficha
                                  </a>
                                </>
                              )}
                            </div>
                          )}
                          {f.avisos.map((a, i) => (
                            <div key={i} className="flex items-start gap-1 text-amber-700">
                              <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                              <span>{a}</span>
                            </div>
                          ))}
                          {f.errores.length === 0 && !f.motivo && f.avisos.length === 0 && (
                            <span className="text-emerald-700">Lista para importar</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </section>

        {/* Historial de lotes y fichas gestionadas */}
        {agencia && (
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setTabHistorial("lotes")}
                  className={
                    "inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold transition-colors cursor-pointer " +
                    (tabHistorial === "lotes"
                      ? "bg-[#1B4965] text-white"
                      : "bg-slate-100 text-slate-700 hover:bg-slate-200")
                  }
                >
                  <History className="w-3.5 h-3.5" />
                  Historial de lotes ({lotes.length})
                </button>
                <button
                  type="button"
                  onClick={() => setTabHistorial("fichas")}
                  className={
                    "inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold transition-colors cursor-pointer " +
                    (tabHistorial === "fichas"
                      ? "bg-[#1B4965] text-white"
                      : "bg-slate-100 text-slate-700 hover:bg-slate-200")
                  }
                >
                  <Store className="w-3.5 h-3.5" />
                  Mis fichas gestionadas ({negocios.length})
                </button>
              </div>
              <button
                type="button"
                onClick={() => void cargarPanel()}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-[#12303f] cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" /> Actualizar
              </button>
            </div>

            {tabHistorial === "lotes" ? (
              lotes.length === 0 ? (
                <p className="text-sm text-slate-500 py-4 text-center">
                  Todavía no has subido ningún lote. Descarga la plantilla CSV y sube tu primer archivo arriba.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="text-slate-500 border-b border-slate-200">
                      <tr>
                        <th className="py-2 pr-3">Fecha</th>
                        <th className="py-2 pr-3">Archivo</th>
                        <th className="py-2 pr-3">Filas</th>
                        <th className="py-2 pr-3">Creadas</th>
                        <th className="py-2 pr-3">Actualizadas</th>
                        <th className="py-2 pr-3">Omitidas / Err.</th>
                        <th className="py-2">Estado</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {lotes.map((l) => (
                        <tr key={l.id}>
                          <td className="py-2.5 pr-3 whitespace-nowrap text-slate-600">{fechaCorta(l.creado_at)}</td>
                          <td className="py-2.5 pr-3 font-semibold text-slate-800">{l.archivo_nombre}</td>
                          <td className="py-2.5 pr-3">{l.total_filas}</td>
                          <td className="py-2.5 pr-3 font-bold text-emerald-700">{l.creadas}</td>
                          <td className="py-2.5 pr-3 font-bold text-sky-700">{l.actualizadas}</td>
                          <td className="py-2.5 pr-3 text-slate-600">
                            {l.omitidas} / <span className={l.errores > 0 ? "text-rose-600 font-semibold" : ""}>{l.errores}</span>
                          </td>
                          <td className="py-2.5">
                            <span
                              className={
                                "inline-block rounded-full px-2.5 py-0.5 text-[11px] font-semibold " +
                                (l.estado_publicacion === "aprobado"
                                  ? "bg-emerald-100 text-emerald-800"
                                  : "bg-amber-100 text-amber-800")
                              }
                            >
                              {l.estado_publicacion === "aprobado" ? "Publicado" : "En revisión"}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )
            ) : negocios.length === 0 ? (
              <p className="text-sm text-slate-500 py-4 text-center">
                Aún no tienes fichas asociadas a tu cuenta.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="text-slate-500 border-b border-slate-200">
                    <tr>
                      <th className="py-2 pr-3">Negocio</th>
                      <th className="py-2 pr-3">Categoría</th>
                      <th className="py-2 pr-3">Ciudad</th>
                      <th className="py-2 pr-3">Estado</th>
                      <th className="py-2 pr-3">Actualizado</th>
                      <th className="py-2">Ficha</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {negocios.map((n) => (
                      <tr key={n.id}>
                        <td className="py-2.5 pr-3 font-semibold text-slate-800">{n.nombre}</td>
                        <td className="py-2.5 pr-3 font-mono text-slate-600">{n.categoria_slug}</td>
                        <td className="py-2.5 pr-3 text-slate-600">{n.ciudad_nombre || n.ciudad_slug}</td>
                        <td className="py-2.5 pr-3">
                          <span
                            className={
                              "inline-block rounded-full px-2 py-0.5 text-[11px] font-semibold " +
                              (n.estado === "aprobado"
                                ? "bg-emerald-100 text-emerald-800"
                                : n.estado === "rechazado"
                                  ? "bg-rose-100 text-rose-800"
                                  : "bg-amber-100 text-amber-800")
                            }
                          >
                            {n.estado || "pendiente"}
                          </span>
                        </td>
                        <td className="py-2.5 pr-3 text-slate-500 whitespace-nowrap">{fechaCorta(n.updated_at)}</td>
                        <td className="py-2.5">
                          <a
                            href={n.url_publica}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[#1B4965] font-semibold hover:underline"
                          >
                            Abrir <ExternalLink className="w-3 h-3" />
                          </a>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}
      </main>

      <Footer />
    </div>
  );
}
