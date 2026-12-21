import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import AdminLayout from '@/components/AdminLayout';
import { toast } from 'sonner';
import {
  Store,
  CheckCircle2,
  XCircle,
  Clock,
  Search,
  Eye,
  MapPin,
  Mail,
  Phone,
  Globe,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  RefreshCw,
  QrCode,
  X,
} from 'lucide-react';
import KitResenasQr from '@/components/KitResenasQr';
import { cn } from '@/lib/utils';
import { estadoFrescura, etiquetaFrescura } from '../../../../shared/frescura.mjs';
import { cargarCategoria } from '@/data/negociosPorCategoria';
import { ciudades as staticCiudades } from '@/data';

interface Negocio {
  id: string;
  nombre: string;
  descripcion: string;
  categoria_slug: string;
  ciudad: string;
  provincia: string;
  comunidad: string;
  ciudad_nombre: string;
  barrio_nombre: string;
  direccion: string;
  email: string;
  telefono: string;
  web: string;
  horario: string;
  google_maps_url: string;
  url_google_maps?: string | null;
  estado: 'pendiente' | 'aprobado' | 'rechazado' | 'aprobada' | 'rechazada';
  created_at: string;
  user_id: string;
  origen?: string | null;
  tipo?: string | null;
  verificacion_dominio?: string | null;
  kind?: 'negocio' | 'reclamacion';
  ficha_nombre?: string | null;
  ficha_slug?: string | null;
  ficha_categoria_slug?: string | null;
  ficha_ciudad_slug?: string | null;
  ficha_barrio_slug?: string | null;
  slug?: string | null;
  ciudad_slug?: string | null;
  barrio_slug?: string | null;
  datos_confirmados_at?: string | null;
}

type FilterEstado = 'todos' | 'pendiente' | 'aprobado' | 'rechazado' | 'altas' | 'agencia_csv' | 'reclamaciones';

export default function AdminNegociosPage() {
  const [negocios, setNegocios] = useState<Negocio[]>([]);
  const [qrModal, setQrModal] = useState<{ ruta: string; nombre: string; ciudad?: string } | null>(null);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<FilterEstado>('pendiente');
  const [search, setSearch] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [frescuraFiltro, setFrescuraFiltro] = useState<'todas' | 'al_dia' | 'revisar'>('todas');
  const [copiandoId, setCopiandoId] = useState<string | null>(null);
  const [emailEstados,setEmailEstados]=useState<Record<string,string>>({});

  useEffect(() => {
    loadNegocios();
  }, [filter]);

  const loadNegocios = async () => {
    setLoading(true);
    try {
      if (filter === 'reclamaciones') {
        const { data, error } = await supabase
          .from('reclamaciones')
          .select('*')
          .order('created_at', { ascending: false });
        if (error) throw error;
        setNegocios((data || []).map((r) => ({
          ...r,
          kind: 'reclamacion' as const,
          ciudad: r.ciudad_nombre,
          google_maps_url: r.url_google_maps,
        })));
        setLoading(false);
        return;
      }

      let query = supabase
        .from('negocios')
        .select('*')
        .order('created_at', { ascending: false });

      if (filter === 'altas') {
        query = query.eq('origen', 'alta');
      } else if (filter === 'agencia_csv') {
        query = query.eq('origen', 'agencia_csv');
      } else if (filter !== 'todos') {
        query = query.eq('estado', filter);
      }

      const { data, error } = await query;

      if (error) throw error;
      setNegocios(data || []);
      const {data:mailRows,error:mailError}=await supabase.from('emails_enviados').select('negocio_id,estado').eq('tipo','aprobacion');
      if(!mailError)setEmailEstados(Object.fromEntries((mailRows||[]).map(r=>[r.negocio_id,r.estado])));
    } catch (err) {
      console.error('Error cargando negocios:', err);
      toast.error('Error cargando negocios');
    } finally {
      setLoading(false);
    }
  };

  const { session } = useAuth();

  async function enviarAprobacion(id:string){
    if(!session?.access_token){toast.error('Inicia sesión de nuevo para enviar el correo');return;}
    try{const r=await fetch('/api/aprobacion-email',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+session.access_token},body:JSON.stringify({id})});const j=await r.json();if(j.estado)setEmailEstados(v=>({...v,[id]:j.estado}));if(r.ok&&j.estado==='enviado')toast.success('Correo de bienvenida aceptado por Resend');else toast.warning(j.error||'El correo sigue pendiente. Revisa el estado.');}catch{toast.warning('No se pudo confirmar el correo. Actualiza el listado antes de reintentar.');}
  }
  async function reintentarCorreo(id:string){setActionLoading(id);try{await enviarAprobacion(id);}finally{setActionLoading(null)}}
  const updateEstado = async (id: string, nuevoEstado: 'aprobado' | 'rechazado', kind?: string) => {
    const motivo=nuevoEstado==='rechazado'?window.prompt('Motivo del rechazo (se incluirá en el correo):',''):null;
    if(nuevoEstado==='rechazado'&&motivo===null)return;
    setActionLoading(id);
    try {
      const esReclamacion = kind === 'reclamacion';
      const valor = esReclamacion
        ? (nuevoEstado === 'aprobado' ? 'aprobada' : 'rechazada')
        : nuevoEstado;

      if (esReclamacion && nuevoEstado === 'aprobado') {
        if (!session?.access_token) throw new Error('Inicia sesión de nuevo para aprobar y vincular');
        const claimRow = negocios.find((n) => n.id === id);
        let datosEstaticos: Record<string, any> | undefined;
        const catSlug = claimRow?.ficha_categoria_slug || claimRow?.categoria_slug || '';
        const fichaSlug = claimRow?.ficha_slug || claimRow?.slug || '';
        const ciuSlug = claimRow?.ficha_ciudad_slug || claimRow?.ciudad_slug || '';
        if (catSlug && fichaSlug) {
          try {
            const listaCat = await cargarCategoria(catSlug);
            const encontrado = listaCat.find((f) => f.slug === fichaSlug);
            const ciuInfo = staticCiudades.find((c) => c.slug === ciuSlug);
            if (encontrado || ciuInfo) {
              datosEstaticos = {
                ...(encontrado || {}),
                ciudad_nombre: ciuInfo?.nombre || claimRow?.ciudad_nombre || undefined,
                provincia: ciuInfo?.provincia || undefined,
                comunidad: ciuInfo?.comunidad_autonoma || undefined,
              };
            }
          } catch { /* el servidor tiene respaldo remoto */ }
        }

        const resp = await fetch('/api/reclamaciones-aprobadas', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: 'Bearer ' + session.access_token,
          },
          body: JSON.stringify({
            accion: 'aprobar',
            reclamacion_id: id,
            datos_estaticos: datosEstaticos,
          }),
        });
        const body = await resp.json().catch(() => ({}));
        if (!resp.ok || !body.ok) {
          throw new Error(body.error || 'No se pudo aprobar y vincular la reclamación');
        }

        setNegocios((prev) =>
          prev.map((n) => (n.id === id ? { ...n, estado: 'aprobada' } : n))
        );
        toast.success('Reclamación aprobada y vinculada al panel del propietario sin duplicar la ficha.');
      } else {
        const { data:actualizado,error } = await supabase
          .from(esReclamacion ? 'reclamaciones' : 'negocios')
          .update({ estado: valor,motivo_rechazo:nuevoEstado==='rechazado'?(motivo||'').trim().slice(0,500):null })
          .eq('id', id).select('id').single();

        if (error||!actualizado) throw error||new Error('No se confirmó la actualización');

        setNegocios((prev) =>
          prev.map((n) => (n.id === id ? { ...n, estado: valor } : n))
        );

        if (!esReclamacion && nuevoEstado === 'aprobado') {
          setEmailEstados(v=>({...v,[id]:"pendiente"}));
          await enviarAprobacion(id);
        }

        toast.success(
          esReclamacion
            ? 'Reclamación rechazada'
            : (nuevoEstado === 'aprobado'
              ? 'Negocio aprobado. Ya se ve en el directorio.'
              : 'Negocio rechazado')
        );
      }
    } catch (err) {
      console.error('Error actualizando estado:', err);
      toast.error('Error al actualizar el estado');
    } finally {
      setActionLoading(null);
    }
  };

  const esFichaAprobada = (n: Negocio) => n.kind !== 'reclamacion' && n.estado === 'aprobado';
  const aprobadasFrescura = negocios.filter(esFichaAprobada);
  const nAlDia = aprobadasFrescura.filter((n) => estadoFrescura(n.datos_confirmados_at).estado === 'al_dia').length;
  const nRevisar = aprobadasFrescura.length - nAlDia;
  const copiarEnlaceFrescura = async (id: string) => {
    if (!session?.access_token) { toast.error('Inicia sesión de nuevo'); return; }
    setCopiandoId(id);
    try {
      const r = await fetch('/api/frescura', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + session.access_token }, body: JSON.stringify({ accion: 'generar_enlace', negocio_id: id }) });
      const j = await r.json();
      if (!r.ok || !j.url) throw new Error(j.error || 'No se pudo generar el enlace');
      try { await navigator.clipboard.writeText(j.url); toast.success('Enlace de confirmación copiado (caduca en 30 días)'); }
      catch { window.prompt('Copia el enlace de confirmación 1 clic:', j.url); }
    } catch (e: any) { toast.error(e.message); } finally { setCopiandoId(null); }
  };

  const filteredNegocios = negocios.filter((n) => {
    if (frescuraFiltro !== 'todas') {
      if (!esFichaAprobada(n)) return false;
      const al = estadoFrescura(n.datos_confirmados_at).estado === 'al_dia';
      if ((frescuraFiltro === 'al_dia') !== al) return false;
    }
    if (!search) return true;
    const s = search.toLowerCase();
    return (
      n.nombre?.toLowerCase().includes(s) ||
      n.ciudad?.toLowerCase().includes(s) ||
      n.provincia?.toLowerCase().includes(s) ||
      n.email?.toLowerCase().includes(s) ||
      n.categoria_slug?.toLowerCase().includes(s)
    );
  });

  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr);
    return d.toLocaleDateString('es-ES', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const estadoBadge = (estado: string) => {
    switch (estado) {
      case 'pendiente':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium bg-amber-500/15 text-amber-400">
            <Clock className="w-3 h-3" />
            Pendiente
          </span>
        );
      case 'aprobado':
      case 'aprobada':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium bg-emerald-500/15 text-emerald-400">
            <CheckCircle2 className="w-3 h-3" />
            Aprobado
          </span>
        );
      case 'rechazado':
      case 'rechazada':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium bg-red-500/15 text-red-400">
            <XCircle className="w-3 h-3" />
            Rechazado
          </span>
        );
      default:
        return null;
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-white">Negocios</h1>
            <p className="text-sm text-white/40 mt-1">
              Gestiona los negocios registrados en la plataforma
            </p>
          </div>
          <button
            onClick={loadNegocios}
            className="inline-flex items-center gap-2 px-4 py-2 bg-white/[0.06] border border-white/[0.08] rounded-xl text-sm font-medium text-white/70 hover:bg-white/[0.1] hover:text-white/90 transition-all backdrop-blur-sm"
          >
            <RefreshCw className={cn('w-4 h-4', loading && 'animate-spin')} />
            Actualizar
          </button>
        </div>

        {/* Filtros */}
        <div className="flex flex-col sm:flex-row gap-3">
          {/* Search */}
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30" />
            <input
              type="text"
              placeholder="Buscar por nombre, ciudad, email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-white/[0.04] border border-white/[0.08] rounded-xl text-sm text-white/90 placeholder:text-white/30 focus:ring-2 focus:ring-accent/30 focus:border-accent/30 outline-none transition-all backdrop-blur-sm"
            />
          </div>

          {/* Filter tabs */}
          <div className="flex bg-white/[0.04] border border-white/[0.08] rounded-xl p-1 gap-1 backdrop-blur-sm">
            {(['pendiente', 'altas', 'agencia_csv', 'reclamaciones', 'aprobado', 'rechazado', 'todos'] as FilterEstado[]).map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={cn(
                  'px-3 py-1.5 rounded-lg text-xs font-medium transition-all',
                  filter === f
                    ? 'bg-accent text-white shadow-lg shadow-accent/20'
                    : 'text-white/40 hover:text-white/70 hover:bg-white/[0.06]'
                )}
              >
                {f === 'todos' ? 'Todos' : f === 'pendiente' ? 'Pendientes' : f === 'altas' ? 'Altas nuevas' : f === 'agencia_csv' ? 'Agencias CSV' : f === 'reclamaciones' ? 'Reclamaciones' : f === 'aprobado' ? 'Aprobados' : 'Rechazados'}
              </button>
            ))}
          </div>
        </div>

        {aprobadasFrescura.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 mb-4 text-xs">
            <span className="text-white/50 font-medium">Frescura de fichas aprobadas:</span>
            {([['todas', 'Todas (' + aprobadasFrescura.length + ')'], ['al_dia', 'Al día (<90d) · ' + nAlDia], ['revisar', 'Sin confirmar o >90d · ' + nRevisar]] as const).map(([k, label]) => (
              <button key={k} type="button" onClick={() => setFrescuraFiltro(k)} className={cn('px-3 py-1.5 rounded-lg font-semibold border transition-colors', frescuraFiltro === k ? (k === 'revisar' ? 'bg-amber-500/25 border-amber-400/40 text-amber-200' : 'bg-emerald-500/25 border-emerald-400/40 text-emerald-200') : 'bg-white/[0.04] border-white/[0.08] text-white/60 hover:text-white/90')}>{label}</button>
            ))}
          </div>
        )}

        {/* Lista */}
        {loading ? (
          <div className="space-y-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="bg-white/[0.04] backdrop-blur-sm rounded-2xl border border-white/[0.06] p-5 animate-pulse">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-white/[0.08] rounded-xl" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 bg-white/[0.08] rounded w-48" />
                    <div className="h-3 bg-white/[0.06] rounded w-32" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : filteredNegocios.length === 0 ? (
          <div className="bg-white/[0.04] backdrop-blur-sm rounded-2xl border border-white/[0.06] p-10 text-center">
            <Store className="w-12 h-12 text-white/20 mx-auto mb-3" />
            <p className="text-white/50 font-medium">No hay negocios {filter !== 'todos' ? filter + 's' : ''}</p>
            <p className="text-sm text-white/30 mt-1">
              {search ? 'Prueba con otros terminos de busqueda' : 'Aun no hay registros con este filtro'}
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredNegocios.map((neg) => {
              const isExpanded = expandedId === neg.id;
              return (
                <div
                  key={neg.id}
                  className="bg-white/[0.04] backdrop-blur-sm rounded-2xl border border-white/[0.06] overflow-hidden transition-all hover:border-white/[0.12]"
                >
                  {/* Row principal */}
                  <div
                    className="px-5 py-4 flex items-center gap-4 cursor-pointer"
                    onClick={() => setExpandedId(isExpanded ? null : neg.id)}
                  >
                    <div
                      className={cn(
                        'w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0',
                        neg.estado === 'pendiente' && 'bg-amber-500/15',
                        (neg.estado === 'aprobado' || neg.estado === 'aprobada') && 'bg-emerald-500/15',
                        (neg.estado === 'rechazado' || neg.estado === 'rechazada') && 'bg-red-500/15'
                      )}
                    >
                      <Store
                        className={cn(
                          'w-5 h-5',
                          neg.estado === 'pendiente' && 'text-amber-400',
                          (neg.estado === 'aprobado' || neg.estado === 'aprobada') && 'text-emerald-400',
                          (neg.estado === 'rechazado' || neg.estado === 'rechazada') && 'text-red-400'
                        )}
                      />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="font-semibold text-white/90 truncate">{neg.nombre}{neg.origen === 'agencia_csv' && <span className="ml-2 inline-flex items-center rounded-full bg-sky-500/20 border border-sky-400/30 px-2 py-0.5 text-[10px] font-semibold text-sky-300 align-middle">Agencia CSV</span>}{neg.origen === 'mcp' && <span className="ml-2 inline-flex items-center rounded-full bg-purple-500/20 border border-purple-400/30 px-2 py-0.5 text-[10px] font-semibold text-purple-300 align-middle">MCP</span>}{neg.origen === 'reclamacion' && <span className="ml-2 inline-flex items-center rounded-full bg-emerald-500/20 border border-emerald-400/30 px-2 py-0.5 text-[10px] font-semibold text-emerald-300 align-middle">Reclamada</span>}</p>
                        {estadoBadge(neg.estado)}
                        {esFichaAprobada(neg) && (
                          <span title="Última confirmación de datos por el propietario" className={cn('inline-flex px-2 py-0.5 rounded-full text-[10px] font-semibold', estadoFrescura(neg.datos_confirmados_at).estado === 'al_dia' ? 'bg-emerald-500/15 text-emerald-300' : estadoFrescura(neg.datos_confirmados_at).estado === 'revisar' ? 'bg-red-500/15 text-red-300' : 'bg-amber-500/15 text-amber-300')}>{etiquetaFrescura(neg.datos_confirmados_at)}</span>
                        )}
                        {neg.kind === 'reclamacion' ? (
                          <span className="inline-flex px-2 py-0.5 rounded-full text-[10px] font-semibold bg-sky-500/15 text-sky-300">Reclamación</span>
                        ) : neg.origen === 'alta' ? (
                          <span className="inline-flex px-2 py-0.5 rounded-full text-[10px] font-semibold bg-fuchsia-500/15 text-fuchsia-300">Alta nueva</span>
                        ) : null}
                      </div>
                      <p className="text-sm text-white/40 mt-0.5 truncate">
                        {[neg.categoria_slug, neg.ciudad_nombre || neg.ciudad, neg.provincia]
                          .filter(Boolean)
                          .join(' · ')}
                        {' · '}
                        {formatDate(neg.created_at)}
                      </p>
                    </div>

                    {/* Acciones rapidas (solo pendientes) */}
                    {neg.estado === 'pendiente' && (
                      <div className="hidden sm:flex items-center gap-2">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            updateEstado(neg.id, 'aprobado', neg.kind);
                          }}
                          disabled={actionLoading === neg.id}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-500/20 text-emerald-400 text-xs font-medium rounded-lg hover:bg-emerald-500/30 transition-colors disabled:opacity-50 border border-emerald-500/20"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Aprobar
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            updateEstado(neg.id, 'rechazado', neg.kind);
                          }}
                          disabled={actionLoading === neg.id}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-red-500/10 border border-red-500/20 text-red-400 text-xs font-medium rounded-lg hover:bg-red-500/20 transition-colors disabled:opacity-50"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          Rechazar
                        </button>
                      </div>
                    )}

                    {/* Cambiar estado si ya fue aprobado/rechazado */}
                    {(neg.estado === 'aprobado' || neg.estado === 'aprobada') && (
                      <div className="hidden sm:flex items-center gap-2">
                        {esFichaAprobada(neg) && (
                          <button
                            type="button"
                            onClick={(e) => { e.stopPropagation(); void copiarEnlaceFrescura(neg.id); }}
                            disabled={copiandoId === neg.id}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-500/20 border border-emerald-500/30 text-emerald-300 text-xs font-semibold rounded-lg hover:bg-emerald-500/30 transition-colors disabled:opacity-50"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            {copiandoId === neg.id ? 'Generando…' : 'Copiar enlace 1 clic'}
                          </button>
                        )}
                        {neg.slug && neg.categoria_slug && neg.ciudad_slug && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              const r = '/' + [
                                neg.ficha_categoria_slug || neg.categoria_slug,
                                neg.ficha_ciudad_slug || neg.ciudad_slug,
                                neg.ficha_barrio_slug || neg.barrio_slug || 'centro',
                                neg.ficha_slug || neg.slug,
                              ].join('/');
                              setQrModal({
                                ruta: r,
                                nombre: neg.nombre,
                                ciudad: neg.ciudad_nombre || neg.ciudad,
                              });
                            }}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-amber-500/20 border border-amber-500/30 text-amber-300 text-xs font-semibold rounded-lg hover:bg-amber-500/30 transition-colors"
                          >
                            <QrCode className="w-3.5 h-3.5" />
                            QR Reseñas
                          </button>
                        )}
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          updateEstado(neg.id, 'rechazado', neg.kind);
                        }}
                        disabled={actionLoading === neg.id}
                        className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 bg-white/[0.06] border border-white/[0.08] text-white/50 text-xs font-medium rounded-lg hover:bg-white/[0.1] hover:text-white/70 transition-colors disabled:opacity-50"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        Rechazar
                      </button>
                      </div>
                    )}

                    {(neg.estado === 'rechazado' || neg.estado === 'rechazada') && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          updateEstado(neg.id, 'aprobado', neg.kind);
                        }}
                        disabled={actionLoading === neg.id}
                        className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 bg-white/[0.06] border border-white/[0.08] text-white/50 text-xs font-medium rounded-lg hover:bg-white/[0.1] hover:text-white/70 transition-colors disabled:opacity-50"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Aprobar
                      </button>
                    )}

                    <button className="p-1 text-white/30">
                      {isExpanded ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                    </button>
                  </div>

                  {/* Detalle expandido */}
                  {isExpanded && (
                    <div className="px-5 pb-5 border-t border-white/[0.06] pt-4">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {/* Info del negocio */}
                        <div className="space-y-3">
                          <h3 className="text-[11px] font-semibold text-white/30 uppercase tracking-widest">
                            Datos del negocio
                          </h3>
                          {neg.kind === 'reclamacion' && neg.ficha_slug && (
                            <p className="text-sm text-sky-200">
                              Ficha reclamada:{" "}
                              <a
                                className="underline"
                                href={`/${neg.ficha_categoria_slug}/${neg.ficha_ciudad_slug}/${neg.ficha_barrio_slug || "centro"}/${neg.ficha_slug}`}
                                target="_blank"
                                rel="noreferrer"
                              >
                                {neg.ficha_nombre || neg.ficha_slug}
                              </a>
                            </p>
                          )}
                          {neg.verificacion_dominio && (
                            <p className="text-sm text-white/60">
                              Email y web: {neg.verificacion_dominio === "coincide" ? "el dominio coincide" : neg.verificacion_dominio === "no_coincide" ? "el dominio no coincide" : "sin web"}
                            </p>
                          )}
                          {neg.descripcion && (
                            <p className="text-sm text-white/60">{neg.descripcion}</p>
                          )}
                          <div className="space-y-2">
                            {neg.categoria_slug && (
                              <DetailRow label="Categoria" value={neg.categoria_slug} />
                            )}
                            {neg.comunidad && (
                              <DetailRow label="Comunidad" value={neg.comunidad} />
                            )}
                            {neg.provincia && (
                              <DetailRow label="Provincia" value={neg.provincia} />
                            )}
                            {(neg.ciudad_nombre || neg.ciudad) && (
                              <DetailRow
                                label="Ciudad"
                                value={neg.ciudad_nombre || neg.ciudad}
                                icon={MapPin}
                              />
                            )}
                            {neg.barrio_nombre && (
                              <DetailRow label="Barrio" value={neg.barrio_nombre} />
                            )}
                            {neg.direccion && (
                              <DetailRow label="Direccion" value={neg.direccion} icon={MapPin} />
                            )}
                          </div>
                        </div>

                        {/* Contacto */}
                        <div className="space-y-3">
                          <h3 className="text-[11px] font-semibold text-white/30 uppercase tracking-widest">
                            Contacto
                          </h3>
                          <div className="space-y-2">
                            {neg.email && (
                              <DetailRow label="Email" value={neg.email} icon={Mail} />
                            )}
                            {neg.telefono && (
                              <DetailRow label="Telefono" value={neg.telefono} icon={Phone} />
                            )}
                            {neg.web && (
                              <DetailRow
                                label="Web"
                                value={neg.web}
                                icon={Globe}
                                isLink
                              />
                            )}
                            {neg.horario && (
                              <DetailRow label="Horario" value={neg.horario} icon={Clock} />
                            )}
                            {neg.google_maps_url && (
                              <DetailRow
                                label="Google Maps"
                                value="Ver en mapa"
                                icon={ExternalLink}
                                isLink
                                href={neg.google_maps_url}
                              />
                            )}
                          </div>

                          <div className="text-[11px] text-white/20 mt-4 font-mono">
                            ID: {neg.id}
                            <br />
                            User: {neg.user_id}
                            <br />
                            Creado: {formatDate(neg.created_at)}
                          </div>
                        </div>
                      </div>

                      {neg.kind!=='reclamacion'&&neg.estado==='aprobado'&&<div className="mt-4 rounded-xl border border-white/10 bg-white/5 p-3 flex flex-wrap items-center justify-between gap-3"><div><p className="flex items-center gap-2 text-sm font-bold text-white"><Mail size={16}/> Correo de bienvenida</p><p className="mt-1 text-xs text-white/60">{({enviado:'Aceptado por el proveedor de correo',pendiente:'Pendiente de envío',error:'Error de envío · puede reintentarse',enviando:'En proceso · comprueba el registro antes de reenviar',incierto:'Envío sin confirmar · comprobar en Resend',sin_email:'Sin dirección válida',historico:'Alta histórica · sin envío programado'} as Record<string,string>)[emailEstados[neg.id]||'historico']||'Estado no disponible'}</p></div>{['pendiente','error'].includes(emailEstados[neg.id])&&<button type="button" disabled={actionLoading===neg.id} onClick={()=>reintentarCorreo(neg.id)} className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-white/10 text-white text-sm font-semibold"><RefreshCw size={15}/> Reintentar envío</button>}</div>}
                      {/* Acciones mobile */}
                      {neg.estado === 'pendiente' && (
                        <div className="flex items-center gap-2 mt-4 pt-4 border-t border-white/[0.06] sm:hidden">
                          <button
                            onClick={() => updateEstado(neg.id, 'aprobado', neg.kind)}
                            disabled={actionLoading === neg.id}
                            className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-emerald-500/20 text-emerald-400 text-sm font-medium rounded-xl hover:bg-emerald-500/30 transition-colors disabled:opacity-50 border border-emerald-500/20"
                          >
                            <CheckCircle2 className="w-4 h-4" />
                            Aprobar
                          </button>
                          <button
                            onClick={() => updateEstado(neg.id, 'rechazado', neg.kind)}
                            disabled={actionLoading === neg.id}
                            className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-red-500/10 border border-red-500/20 text-red-400 text-sm font-medium rounded-xl hover:bg-red-500/20 transition-colors disabled:opacity-50"
                          >
                            <XCircle className="w-4 h-4" />
                            Rechazar
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    
      {qrModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 overflow-y-auto"
          onClick={() => setQrModal(null)}
        >
          <div
            className="relative w-full max-w-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setQrModal(null)}
              aria-label="Cerrar modal QR"
              className="absolute -top-3 -right-3 z-10 rounded-full bg-slate-800 border border-slate-600 p-2 text-white hover:bg-slate-700"
            >
              <X className="w-4 h-4" />
            </button>
            <KitResenasQr
              rutaFicha={qrModal.ruta}
              nombreNegocio={qrModal.nombre}
              ciudadNombre={qrModal.ciudad}
              variant="dark"
            />
          </div>
        </div>
      )}
    </AdminLayout>
  );
}

// --- Detail Row ---
function DetailRow({
  label,
  value,
  icon: Icon,
  isLink,
  href,
}: {
  label: string;
  value: string;
  icon?: React.ElementType;
  isLink?: boolean;
  href?: string;
}) {
  return (
    <div className="flex items-start gap-2 text-sm">
      {Icon && <Icon className="w-4 h-4 text-white/25 mt-0.5 flex-shrink-0" />}
      <span className="text-white/40 min-w-[80px]">{label}:</span>
      {isLink ? (
        <a
          href={href || value}
          target="_blank"
          rel="noopener noreferrer"
          className="text-accent hover:text-accent/80 truncate transition-colors"
        >
          {value}
        </a>
      ) : (
        <span className="text-white/80 truncate">{value}</span>
      )}
    </div>
  );
}
