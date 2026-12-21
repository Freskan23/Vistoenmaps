import { Link, useLocation } from 'wouter';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import { useEffect } from 'react';
import {
  LayoutDashboard,
  BarChart3,
  Newspaper,
  Inbox,
  Mail,
  Star,
  BadgeCheck,
  Store,
  Users,
  Bell,
  Settings,
  KeyRound,
  FileSpreadsheet,
  LogOut,
  ChevronRight,
  Shield,
  Menu,
  X,
  Home,
} from 'lucide-react';
import { useState } from 'react';
import { cn } from '@/lib/utils';
import EyeLogo from '@/components/EyeLogo';

interface AdminLayoutProps {
  children: React.ReactNode;
}

type ItemNav = {
  label: string;
  href: string;
  icon: typeof Mail;
  badge?: 'pendientes' | 'opiniones' | 'notificaciones' | 'correo';
};

const menuItems: ItemNav[] = [
  {
    label: 'Dashboard',
    href: '/admin',
    icon: LayoutDashboard,
  },
  {
    label: 'Correo',
    href: '/admin/correo',
    icon: Mail,
    badge: 'correo' as const,
  },
  {
    label: 'Negocios',
    href: '/admin/negocios',
    icon: Store,
    badge: 'pendientes' as const,
  },
  {label: 'Reseñas', href: '/admin/opiniones', icon: Star, badge: 'opiniones' as const},
  {label: 'Publicidad', href: '/admin/patrocinios', icon: Store},
  {label: 'Destacados', href: '/admin/destacados', icon: BadgeCheck},
  {label: 'Estadísticas', href: '/admin/estadisticas', icon: BarChart3},
  {label: 'Guías locales', href: '/admin/guias', icon: Newspaper},
  {label: 'Solicitudes', href: '/admin/leads', icon: Inbox},
  {label: 'Automatizaciones', href: '/admin/automatizaciones', icon: Mail},
  {
    label: 'Colaboradores MCP',
    href: '/admin/colaboradores',
    icon: KeyRound,
  },
  {
    label: 'Agencias CSV',
    href: '/admin/agencias',
    icon: FileSpreadsheet,
  },
  {
    label: 'Usuarios',
    href: '/admin/usuarios',
    icon: Users,
  },
  {
    label: 'Notificaciones',
    href: '/admin/notificaciones',
    icon: Bell,
    badge: 'notificaciones' as const,
  },
  {
    label: 'Configuracion',
    href: '/admin/configuracion',
    icon: Settings,
  },
];

const navMovil: ItemNav[] = [
  { label: 'Correo', href: '/admin/correo', icon: Mail, badge: 'correo' },
  { label: 'Negocios', href: '/admin/negocios', icon: Store, badge: 'pendientes' },
  { label: 'Leads', href: '/admin/leads', icon: Inbox },
  { label: 'Destacados', href: '/admin/destacados', icon: BadgeCheck },
  { label: 'Estadísticas', href: '/admin/estadisticas', icon: BarChart3 },
  { label: 'Reseñas', href: '/admin/opiniones', icon: Star, badge: 'opiniones' },
];

export default function AdminLayout({ children }: AdminLayoutProps) {
  const { user, isAdmin, loading, logout } = useAuth();
  const [location, setLocation] = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [pendingCount, setPendingCount] = useState(0);
  const [opinionesPendientes, setOpinionesPendientes] = useState(0);
  const [notifsSinLeer, setNotifsSinLeer] = useState(0);
  const [correoSinLeer, setCorreoSinLeer] = useState(0);

  useEffect(() => {
    if (!loading && (!user || !isAdmin)) {
      setLocation(user ? '/dashboard' : '/login');
    }
  }, [user, isAdmin, loading, setLocation]);

  useEffect(() => {
    if (loading || !user || !isAdmin) return;
    let vivo = true;
    const cargarContadores = () => {
      void Promise.all([
        supabase.from('negocios').select('id', { count: 'exact', head: true }).eq('estado', 'pendiente'),
        supabase.from('reclamaciones').select('id', { count: 'exact', head: true }).eq('estado', 'pendiente'),
        supabase.from('opiniones_vem').select('id', { count: 'exact', head: true }).eq('estado', 'pendiente'),
        supabase.from('notificaciones_admin').select('id', { count: 'exact', head: true }).eq('leida', false),
      ]).then(([neg, rec, opi, notifs]) => {
        if (!vivo) return;
        setPendingCount((neg.count || 0) + (rec.count || 0));
        setOpinionesPendientes(opi.count || 0);
        setNotifsSinLeer(notifs.count || 0);
      });
    };
    cargarContadores();
    const id = window.setInterval(cargarContadores, 45000);
    return () => {
      vivo = false;
      window.clearInterval(id);
    };
  }, [loading, user, isAdmin, location]);

  useEffect(() => {
    if (loading || !user || !isAdmin) return;
    let vivo = true;
    const cargar = async () => {
      const { data } = await supabase.auth.getSession();
      const token = data.session?.access_token;
      if (!token) return;
      const respuesta = await fetch('/api/admin/correo?badge=1', { headers: { Authorization: `Bearer ${token}` } });
      if (!respuesta.ok) return;
      const json = await respuesta.json().catch(() => ({}));
      if (vivo) setCorreoSinLeer(Number(json.noLeidos) || 0);
    };
    void cargar();
    const id = window.setInterval(() => void cargar(), 45000);
    return () => {
      vivo = false;
      window.clearInterval(id);
    };
  }, [loading, user, isAdmin, location]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0a1628]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-accent" />
      </div>
    );
  }

  if (!user || !isAdmin) return null;

  const isActive = (href: string) => {
    if (href === '/admin') return location === '/admin';
    return location.startsWith(href);
  };

  const cuenta = (badge?: 'pendientes' | 'opiniones' | 'notificaciones' | 'correo') => {
    if (badge === 'pendientes') return pendingCount;
    if (badge === 'opiniones') return opinionesPendientes;
    if (badge === 'notificaciones') return notifsSinLeer;
    if (badge === 'correo') return correoSinLeer;
    return 0;
  };
  const seccion = menuItems.find((item) => item.href !== '/admin' && isActive(item.href))?.label || 'Admin';

  return (
    <div className="min-h-screen flex overflow-x-clip bg-[#0c1929] text-white [color-scheme:dark] [--admin-nav:calc(4.5rem+env(safe-area-inset-bottom))] lg:[--admin-nav:0px] max-lg:pb-[var(--admin-nav)]">
      {/* Ambient gradient orbs */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-[600px] h-[600px] bg-accent/8 rounded-full blur-[120px]" />
        <div className="absolute -bottom-40 -left-40 w-[500px] h-[500px] bg-primary/15 rounded-full blur-[100px]" />
        <div className="absolute top-1/2 left-1/3 w-[300px] h-[300px] bg-accent/5 rounded-full blur-[80px]" />
      </div>

      {/* Overlay mobile */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar — Glass */}
      <aside
        className={cn(
          'fixed top-0 left-0 z-50 h-full w-[260px] flex flex-col transition-transform duration-300 lg:translate-x-0 lg:static lg:z-auto',
          'bg-white/[0.04] backdrop-blur-xl border-r border-white/[0.08]',
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        {/* Logo */}
        <div className="p-5 border-b border-white/[0.06]">
          <div className="flex items-center justify-between">
            <Link href="/admin" className="flex items-center gap-3 group">
              <EyeLogo size={36} />
              <div>
                <p className="text-[13px] font-bold text-white/90 tracking-tight">Visto en Maps</p>
                <p className="text-[9px] text-accent/70 uppercase tracking-[0.2em] font-semibold flex items-center gap-1">
                  <Shield className="w-2.5 h-2.5" />
                  Admin Panel
                </p>
              </div>
            </Link>
            <button
              className="lg:hidden p-1.5 hover:bg-white/10 rounded-lg transition-colors"
              onClick={() => setSidebarOpen(false)}
              aria-label="Cerrar menú de administración"
            >
              <X className="w-4 h-4 text-white/60" />
            </button>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 p-3 space-y-0.5 overflow-y-auto">
          <p className="text-[9px] text-white/30 uppercase tracking-[0.15em] font-semibold px-3 pt-2 pb-1.5">
            Menu
          </p>
          {menuItems.map((item) => {
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setSidebarOpen(false)}
                className={cn(
                  'flex min-h-11 items-center gap-3 px-3 py-2.5 rounded-xl text-[13px] font-medium transition-all duration-200 group relative',
                  active
                    ? 'bg-accent/15 text-accent shadow-[0_0_20px_rgba(196,91,40,0.1)]'
                    : 'text-white/50 hover:text-white/80 hover:bg-white/[0.06]'
                )}
              >
                {active && (
                  <div className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-5 bg-accent rounded-r-full" />
                )}
                <item.icon className={cn(
                  'w-[18px] h-[18px] transition-colors',
                  active ? 'text-accent' : 'text-white/40 group-hover:text-white/60'
                )} />
                <span className="flex-1">{item.label}</span>
                {cuenta(item.badge) > 0 && (
                  <span className="bg-accent text-white text-[10px] font-bold rounded-full px-1.5 py-0.5 min-w-[18px] text-center leading-none shadow-lg shadow-accent/30">
                    {cuenta(item.badge) > 99 ? '99+' : cuenta(item.badge)}
                  </span>
                )}
                {active && <ChevronRight className="w-3.5 h-3.5 text-accent/50" />}
              </Link>
            );
          })}

          <div className="border-t border-white/[0.06] my-3" />

          <Link
            href="/"
            className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13px] font-medium text-white/40 hover:text-white/70 hover:bg-white/[0.06] transition-all group"
          >
            <Home className="w-[18px] h-[18px] text-white/30 group-hover:text-white/50" />
            <span>Ir a la web</span>
          </Link>
        </nav>

        {/* User */}
        <div className="p-3 border-t border-white/[0.06]">
          <div className="flex items-center gap-3 px-3 py-2.5 mb-1">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-accent/30 to-accent/10 flex items-center justify-center ring-1 ring-accent/20">
              <span className="text-[11px] font-bold text-accent">
                {user.email.charAt(0).toUpperCase()}
              </span>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[12px] font-medium text-white/80 truncate">{user.email}</p>
              <p className="text-[10px] text-white/30">Administrador</p>
            </div>
          </div>
          <button
            onClick={logout}
            className="flex items-center gap-3 px-3 py-2 w-full rounded-xl text-[12px] font-medium text-red-400/70 hover:text-red-400 hover:bg-red-500/[0.08] transition-all"
          >
            <LogOut className="w-4 h-4" />
            Cerrar sesion
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col min-h-screen relative z-10">
        {/* Top bar mobile */}
        <header className="lg:hidden sticky top-0 z-30 flex items-center gap-3 border-b border-white/[0.08] bg-[#0c1929]/95 px-3 pb-2.5 backdrop-blur-xl pt-[max(0.625rem,env(safe-area-inset-top))]">
          <button
            onClick={() => setSidebarOpen(true)}
            aria-label="Abrir menú de administración"
            className="min-h-11 min-w-11 rounded-xl p-2 hover:bg-white/10 transition-colors"
          >
            <Menu className="w-5 h-5 text-white/70" />
          </button>
          <EyeLogo size={28} />
          <span className="min-w-0 flex-1 truncate text-sm font-bold text-white">{seccion}</span>
          <Link
            href="/admin/notificaciones"
            aria-label="Notificaciones"
            className="relative flex min-h-11 min-w-11 items-center justify-center rounded-xl hover:bg-white/10 transition-colors"
          >
            <Bell className="w-5 h-5 text-white/70" />
            {notifsSinLeer > 0 && (
              <span className="absolute right-1.5 top-1.5 min-w-[16px] rounded-full bg-accent px-1 text-center text-[9px] font-bold leading-4 text-white">
                {notifsSinLeer > 99 ? '99+' : notifsSinLeer}
              </span>
            )}
          </Link>
        </header>

        {/* Page content */}
        <main className="flex-1 min-w-0 p-4 md:p-6 lg:p-8">
          {children}
        </main>
      </div>

      <nav
        className="fixed inset-x-0 bottom-0 z-30 border-t border-white/10 bg-[#0b1728]/95 backdrop-blur-xl lg:hidden pb-[env(safe-area-inset-bottom)]"
        aria-label="Secciones del panel"
      >
        <div className="grid grid-cols-6">
          {navMovil.map((item) => {
            const active = isActive(item.href);
            const numero = cuenta(item.badge);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'relative flex min-h-14 min-w-0 flex-col items-center justify-center gap-0.5 px-0.5 py-1 text-[9px] font-semibold leading-tight',
                  active ? 'text-accent' : 'text-white/50'
                )}
              >
                <item.icon className="h-5 w-5" />
                <span className="w-full truncate text-center">{item.label}</span>
                {numero > 0 && (
                  <span className="absolute right-1 top-1 min-w-[16px] rounded-full bg-accent px-1 text-center text-[9px] font-bold leading-4 text-white">
                    {numero > 99 ? '99+' : numero}
                  </span>
                )}
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
