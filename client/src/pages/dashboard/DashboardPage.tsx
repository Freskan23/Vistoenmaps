import { useMemo, useState, useEffect, useCallback } from 'react';
import { useAuth, type DirectorioSeguimiento } from '@/context/AuthContext';
import { Link, useLocation } from 'wouter';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { toast } from 'sonner';
import {
  LogOut, Loader2, Crown, ExternalLink, CheckCircle2,
  AlertTriangle, ArrowUpRight, Star, Globe, Shield,
  TrendingUp, Target, Sparkles, Building2, MapPin,
  Circle, Clock, XCircle
} from 'lucide-react';
import Header from '@/components/Header';
import BusinessWorkspace from '@/components/BusinessWorkspace';
import MailPreferences from '@/components/MailPreferences';
import PlanDestacado from '@/components/PlanDestacado';
import { getRecomendaciones, getResumenRecomendaciones, type Recomendacion } from '@/lib/recomendaciones';
import { categorias, ciudades } from '@/data';
import { supabase } from '@/lib/supabase';

function PrioridadBadge({ prioridad }: { prioridad: Recomendacion['prioridad'] }) {
  const config = {
    critica: { label: 'Critico', className: 'bg-red-100 text-red-700 border-red-200' },
    alta: { label: 'Alta', className: 'bg-orange-100 text-orange-700 border-orange-200' },
    media: { label: 'Media', className: 'bg-blue-100 text-blue-700 border-blue-200' },
    baja: { label: 'Baja', className: 'bg-gray-100 text-gray-600 border-gray-200' },
  };
  const c = config[prioridad];
  return <Badge variant="outline" className={c.className}>{c.label}</Badge>;
}

function EstadoBadge({ estado }: { estado: DirectorioSeguimiento['estado'] }) {
  const config = {
    pendiente: { label: 'Pendiente', icon: Clock, className: 'bg-yellow-100 text-yellow-700 border-yellow-200' },
    registrado: { label: 'Registrado', icon: CheckCircle2, className: 'bg-blue-100 text-blue-700 border-blue-200' },
    activo: { label: 'Activo', icon: CheckCircle2, className: 'bg-green-100 text-green-700 border-green-200' },
    rechazado: { label: 'Rechazado', icon: XCircle, className: 'bg-red-100 text-red-700 border-red-200' },
  };
  const c = config[estado];
  const Icon = c.icon;
  return (
    <Badge variant="outline" className={`${c.className} gap-1`}>
      <Icon className="w-3 h-3" /> {c.label}
    </Badge>
  );
}

interface DirectorioCardProps {
  rec: Recomendacion;
  seguimiento?: DirectorioSeguimiento;
  onMarcar: (slug: string, estado: DirectorioSeguimiento['estado']) => void;
  marking: string | null;
}

function DirectorioCard({ rec, seguimiento, onMarcar, marking }: DirectorioCardProps) {
  const dir = rec.directorio;
  const isMarking = marking === dir.slug;
  const completado = seguimiento && (seguimiento.estado === 'registrado' || seguimiento.estado === 'activo');

  return (
    <Card className={`group hover:shadow-md transition-all duration-200 hover:border-primary/30 bg-white ${completado ? 'border-green-200' : ''}`}>
      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              {completado ? (
                <CheckCircle2 className="w-4 h-4 text-green-500 shrink-0" />
              ) : dir.tipo === 'premium' ? (
                <Crown className="w-4 h-4 text-amber-500 shrink-0" />
              ) : (
                <Circle className="w-4 h-4 text-muted-foreground/30 shrink-0" />
              )}
              <h3 className={`font-semibold text-sm truncate ${completado ? 'text-green-700' : ''}`}>{dir.nombre}</h3>
              {seguimiento ? (
                <EstadoBadge estado={seguimiento.estado} />
              ) : (
                <PrioridadBadge prioridad={rec.prioridad} />
              )}
            </div>
            <p className="text-xs text-muted-foreground mb-2 line-clamp-2">{dir.descripcion}</p>
            <div className="flex flex-wrap gap-1.5 mb-2">
              {rec.razones.map((razon, i) => (
                <span key={i} className="text-[10px] px-2 py-0.5 rounded-full bg-secondary text-secondary-foreground">
                  {razon}
                </span>
              ))}
            </div>
            <div className="flex items-center gap-3 text-xs text-muted-foreground">
              {dir.gratis && (
                <span className="flex items-center gap-1 text-green-600">
                  <CheckCircle2 className="w-3 h-3" /> Gratis
                </span>
              )}
              {dir.permiteResenas && (
                <span className="flex items-center gap-1">
                  <Star className="w-3 h-3" /> Resenas
                </span>
              )}
              <span className="flex items-center gap-1">
                <Globe className="w-3 h-3" /> {dir.alcance}
              </span>
            </div>
          </div>
          <div className="flex flex-col items-end gap-2 shrink-0">
            <div className="text-right">
              <div className="text-lg font-bold text-primary">{rec.score}</div>
              <div className="text-[10px] text-muted-foreground">puntos</div>
            </div>
            <div className="flex flex-col gap-1">
              {!completado ? (
                <Button
                  size="sm"
                  variant="default"
                  className="gap-1 text-xs h-7"
                  disabled={isMarking}
                  onClick={() => onMarcar(dir.slug, 'registrado')}
                >
                  {isMarking ? (
                    <Loader2 className="w-3 h-3 animate-spin" />
                  ) : (
                    <CheckCircle2 className="w-3 h-3" />
                  )}
                  Hecho
                </Button>
              ) : (
                <Button
                  size="sm"
                  variant="ghost"
                  className="gap-1 text-xs h-7 text-muted-foreground"
                  disabled={isMarking}
                  onClick={() => onMarcar(dir.slug, 'pendiente')}
                >
                  Desmarcar
                </Button>
              )}
              <Link href={`/directorios/${dir.slug}`}>
                <Button size="sm" variant="outline" className="gap-1 text-xs h-7 w-full">
                  Ver <ArrowUpRight className="w-3 h-3" />
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export default function DashboardPage() {
  const { user, loading: authLoading, logout, isAuthenticated, getDirectoriosSeguimiento, marcarDirectorio } = useAuth();
  const [_, setLocation] = useLocation();
  const [seguimiento, setSeguimiento] = useState<DirectorioSeguimiento[]>([]);
  const [loadingSeg, setLoadingSeg] = useState(true);
  const [marking, setMarking] = useState<string | null>(null);
  const [solicitud, setSolicitud] = useState<string | null>(null);

  // Get business info from user profile
  const categoriaNegocio = user?.categoria_negocio || '';
  const ciudadNegocio = user?.ciudad || '';
  const nombreNegocio = user?.nombre_negocio || '';

  // Get recommendations
  const recomendaciones = useMemo(
    () => getRecomendaciones(categoriaNegocio, ciudadNegocio),
    [categoriaNegocio, ciudadNegocio]
  );

  const resumen = useMemo(
    () => getResumenRecomendaciones(categoriaNegocio, ciudadNegocio),
    [categoriaNegocio, ciudadNegocio]
  );

  const categoriaNombre = categorias.find(c => c.slug === categoriaNegocio)?.nombre || categoriaNegocio;
  const ciudadNombre = ciudades.find(c => c.slug === ciudadNegocio)?.nombre || ciudadNegocio;

  // Load tracking data
  const loadSeguimiento = useCallback(async () => {
    if (!isAuthenticated) return;
    const data = await getDirectoriosSeguimiento();
    setSeguimiento(data);
    setLoadingSeg(false);
  }, [isAuthenticated, user?.id]);

  useEffect(() => {
    if (isAuthenticated && !authLoading) {
      loadSeguimiento();
    }
  }, [isAuthenticated, authLoading, loadSeguimiento]);

  useEffect(() => {
    if (!user?.id) return;
    let vivo = true;
    Promise.all([
      supabase.from('negocios').select('nombre, estado, origen').eq('user_id', user.id).order('created_at', { ascending: false }).limit(1),
      supabase.from('reclamaciones').select('ficha_nombre, estado').eq('user_id', user.id).order('created_at', { ascending: false }).limit(1),
    ]).then(([neg, rec]) => {
      if (!vivo) return;
      const ficha = neg.data?.[0];
      const claim = rec.data?.[0];
      if (claim) {
        const verbo = claim.estado === 'aprobada' ? 'aprobada' : claim.estado === 'rechazada' ? 'rechazada' : 'pendiente de revisión';
        setSolicitud(`Reclamación de «${claim.ficha_nombre}»: ${verbo}. No se crea una ficha duplicada.`);
      } else if (ficha) {
        const verbo = ficha.estado === 'aprobado' ? 'aprobada y visible en el directorio' : ficha.estado === 'rechazado' ? 'rechazada' : 'pendiente de revisión';
        setSolicitud(`Tu ficha «${ficha.nombre}» está ${verbo}.`);
      }
    }).catch(() => {});
    return () => {
      vivo = false;
    };
  }, [user?.id]);

  // Seguimiento map for quick lookup
  const seguimientoMap = useMemo(() => {
    const map: Record<string, DirectorioSeguimiento> = {};
    for (const s of seguimiento) {
      map[s.directorio_slug] = s;
    }
    return map;
  }, [seguimiento]);

  // Count completed
  const completados = seguimiento.filter(s => s.estado === 'registrado' || s.estado === 'activo').length;
  const progressValue = resumen.total > 0 ? Math.round((completados / resumen.total) * 100) : 0;

  const handleMarcar = async (slug: string, estado: DirectorioSeguimiento['estado']) => {
    setMarking(slug);
    const { error } = await marcarDirectorio(slug, estado);
    if (error) {
      toast.error('Error al actualizar: ' + error);
    } else {
      toast.success(estado === 'registrado' ? 'Marcado como registrado' : 'Estado actualizado');
      await loadSeguimiento();
    }
    setMarking(null);
  };

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!isAuthenticated) {
    setLocation('/login');
    return null;
  }

  return (
    <div className="min-h-screen bg-[#fafaf7] flex flex-col">
      <Header />

      {/* Dashboard Hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#0a1628] via-[#0f2035] to-[#142d45]">
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute -top-20 right-[10%] w-[400px] h-[400px] bg-accent/15 rounded-full blur-[100px]" />
          <div className="absolute bottom-0 left-[5%] w-[300px] h-[300px] bg-cyan-500/10 rounded-full blur-[80px]" />
        </div>
        <div className="relative container py-8 md:py-10 max-w-6xl">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <Sparkles className="w-5 h-5 text-accent" />
                <h1 className="text-2xl md:text-3xl font-bold text-white">Mi negocio · Visto en Maps</h1>
                <Link href="/panel/estadisticas" className="mt-2 inline-block text-sm font-semibold text-amber-200 hover:underline">Ver estadísticas de la ficha</Link>
                <button type="button" className="mt-2 block text-sm font-semibold text-amber-200 hover:underline" onClick={async () => { const { data } = await supabase.auth.getSession(); const res = await fetch("/api/leads", { method: "POST", headers: { "content-type": "application/json", Authorization: `Bearer ${data.session?.access_token || ""}` }, body: JSON.stringify({ accion: "optin", acepta: true }) }); toast.success(res.ok ? "Autorizas recibir solicitudes. El correo al negocio sigue apagado." : "No se ha podido guardar."); }}>Autorizar solicitudes de presupuesto</button>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-sm text-white/50">
                <span className="flex items-center gap-1">
                  <Building2 className="w-4 h-4" />
                  {nombreNegocio || user?.email}
                </span>
                {categoriaNombre && (
                  <span className="flex items-center gap-1">
                    &bull; <Target className="w-4 h-4" /> {categoriaNombre}
                  </span>
                )}
                {ciudadNombre && (
                  <span className="flex items-center gap-1">
                    &bull; <MapPin className="w-4 h-4" /> {ciudadNombre}
                  </span>
                )}
              </div>
            </div>
            <div className="flex flex-wrap gap-2 self-start">
              <Link href="/panel/agencias">
                <Button variant="outline" className="gap-2 border-white/20 text-white hover:bg-white/10">
                  <Building2 className="w-4 h-4" /> Subida masiva CSV
                </Button>
              </Link>
              <Link href="/alta">
                <Button variant="default" className="gap-2 bg-accent hover:bg-accent/90 text-white">
                  <Building2 className="w-4 h-4" /> Añadir negocio
                </Button>
              </Link>
              <Button variant="outline" onClick={logout} className="gap-2 border-white/20 text-white/70 hover:bg-white/10 hover:text-white">
                <LogOut className="w-4 h-4" /> Salir
              </Button>
            </div>
          </div>
        </div>
        <div className="absolute bottom-0 left-0 right-0">
          <svg viewBox="0 0 1440 40" fill="none" className="w-full h-auto" preserveAspectRatio="none">
            <path d="M0 40V15C360 30 720 0 1080 15C1260 22 1380 18 1440 20V40H0Z" fill="#fafaf7" />
          </svg>
        </div>
      </section>

      <div className="container py-6 md:py-8 flex-1 max-w-6xl">
        <BusinessWorkspace key={user?.id} />
        <MailPreferences key={user?.id} />
        <details className="mb-8 rounded-2xl border border-slate-200 bg-white p-4 sm:p-6">
          <summary className="cursor-pointer font-extrabold text-lg text-[#102e45]">Informe SEO local · Directorios recomendados</summary>
          <p className="mt-2 mb-6 text-sm text-slate-600">Consulta las recomendaciones de presencia digital y registra tus avances.</p>
        {/* Stats Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4 mb-8">
          <Card className="bg-white border-primary/20 shadow-sm">
            <CardContent className="p-4 text-center">
              <div className="text-3xl font-bold text-primary">{resumen.total}</div>
              <p className="text-xs text-muted-foreground mt-1">Directorios recomendados</p>
            </CardContent>
          </Card>
          <Card className="bg-white border-emerald-200 shadow-sm">
            <CardContent className="p-4 text-center">
              <div className="text-3xl font-bold text-emerald-600">{completados}</div>
              <p className="text-xs text-muted-foreground mt-1">Completados</p>
            </CardContent>
          </Card>
          <Card className="bg-white border-red-200 shadow-sm">
            <CardContent className="p-4 text-center">
              <div className="text-3xl font-bold text-red-600">{resumen.criticas.length}</div>
              <p className="text-xs text-muted-foreground mt-1">Prioridad critica</p>
            </CardContent>
          </Card>
          <Card className="bg-white border-orange-200 shadow-sm">
            <CardContent className="p-4 text-center">
              <div className="text-3xl font-bold text-orange-600">{resumen.altas.length}</div>
              <p className="text-xs text-muted-foreground mt-1">Prioridad alta</p>
            </CardContent>
          </Card>
        </div>

        {/* Progress indicator */}
        <Card className="mb-8">
          <CardContent className="p-4 md:p-6">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-primary" />
                <h3 className="font-semibold">Tu presencia en directorios</h3>
              </div>
              <span className="text-sm font-medium">
                {completados} / {resumen.total} completados
              </span>
            </div>
            <Progress value={progressValue} className="h-2 mb-3" />
            <p className="text-sm text-muted-foreground">
              {completados === 0
                ? <>Mantener datos coherentes en directorios relevantes puede ayudar a tu presencia digital. Empieza por los de <strong>prioridad critica</strong>.</>
                : completados < resumen.total
                ? <>Buen progreso! Te faltan {resumen.total - completados} directorios. Sigue asi.</>
                : <>Felicidades! Estas registrado en todos los directorios recomendados.</>
              }
            </p>
          </CardContent>
        </Card>

        {/* Critical Priority */}
        {resumen.criticas.length > 0 && (
          <section className="mb-8">
            <div className="flex items-center gap-2 mb-4">
              <AlertTriangle className="w-5 h-5 text-red-500" />
              <h2 className="text-lg font-bold">Prioridad Critica - Deberias estar aqui</h2>
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              {resumen.criticas.map((rec) => (
                <DirectorioCard
                  key={rec.directorio.slug}
                  rec={rec}
                  seguimiento={seguimientoMap[rec.directorio.slug]}
                  onMarcar={handleMarcar}
                  marking={marking}
                />
              ))}
            </div>
          </section>
        )}

        {/* High Priority */}
        {resumen.altas.length > 0 && (
          <section className="mb-8">
            <div className="flex items-center gap-2 mb-4">
              <Shield className="w-5 h-5 text-orange-500" />
              <h2 className="text-lg font-bold">Prioridad Alta - Muy recomendados</h2>
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              {resumen.altas.map((rec) => (
                <DirectorioCard
                  key={rec.directorio.slug}
                  rec={rec}
                  seguimiento={seguimientoMap[rec.directorio.slug]}
                  onMarcar={handleMarcar}
                  marking={marking}
                />
              ))}
            </div>
          </section>
        )}

        {/* Medium Priority */}
        {resumen.medias.length > 0 && (
          <section className="mb-8">
            <div className="flex items-center gap-2 mb-4">
              <Target className="w-5 h-5 text-blue-500" />
              <h2 className="text-lg font-bold">Prioridad Media - Complementarios</h2>
            </div>
            <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
              {resumen.medias.map((rec) => (
                <DirectorioCard
                  key={rec.directorio.slug}
                  rec={rec}
                  seguimiento={seguimientoMap[rec.directorio.slug]}
                  onMarcar={handleMarcar}
                  marking={marking}
                />
              ))}
            </div>
          </section>
        )}

        {/* Low Priority */}
        {resumen.bajas.length > 0 && (
          <section className="mb-8">
            <div className="flex items-center gap-2 mb-4">
              <Globe className="w-5 h-5 text-gray-500" />
              <h2 className="text-lg font-bold">Otros directorios</h2>
            </div>
            <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
              {resumen.bajas.slice(0, 12).map((rec) => (
                <DirectorioCard
                  key={rec.directorio.slug}
                  rec={rec}
                  seguimiento={seguimientoMap[rec.directorio.slug]}
                  onMarcar={handleMarcar}
                  marking={marking}
                />
              ))}
            </div>
            {resumen.bajas.length > 12 && (
              <div className="text-center mt-4">
                <Link href="/directorios">
                  <Button variant="outline" className="gap-2">
                    Ver todos los directorios <ExternalLink className="w-4 h-4" />
                  </Button>
                </Link>
              </div>
            )}
          </section>
        )}

        </details>
        {/* CTA */}
        <div className="relative bg-gradient-to-br from-[#0a1628] via-[#0f2035] to-[#142d45] rounded-2xl p-8 overflow-hidden">
          <div className="absolute inset-0 overflow-hidden">
            <div className="absolute -top-10 -right-10 w-[200px] h-[200px] bg-accent/15 rounded-full blur-[60px]" />
          </div>
          <div className="relative text-center">
            <h3 className="text-lg font-bold text-white mb-2">Necesitas ayuda para darte de alta?</h3>
            <p className="text-sm text-white/50 mb-4">
              Podemos gestionar el alta de tu negocio en todos estos directorios por ti.
            </p>
            <Link href="/contacto">
              <Button className="gap-2 bg-accent hover:bg-accent/90 text-white">
                Solicitar presupuesto <ArrowUpRight className="w-4 h-4" />
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
