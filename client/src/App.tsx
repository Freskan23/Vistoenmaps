import { lazy, Suspense, useEffect } from "react";
import { Toaster } from "@/components/ui/sonner";
import { guardarLlegada } from "@/lib/atribucion";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Redirect, Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
const Home = lazy(() => import("./pages/Home"));
const CategoriaPage = lazy(() => import("./pages/CategoriaPage"));
const CiudadPage = lazy(() => import("./pages/CiudadPage"));
const BarrioPage = lazy(() => import("./pages/BarrioPage"));
const NegocioPage = lazy(() => import("./pages/NegocioPage"));
const OpinarPage = lazy(() => import("./pages/OpinarPage"));
const ConfirmarDatosPage = lazy(() => import("./pages/ConfirmarDatosPage"));
const ContactoPage = lazy(() => import("./pages/ContactoPage"));
const AltaPage = lazy(() => import("./pages/AltaPage"));
const CostesPage = lazy(() => import("@/pages/CostesPage"));
const CostesIndicePage = lazy(() => import("@/pages/CostesIndicePage"));
const HerramientasPage = lazy(() => import("@/pages/HerramientasPage"));
const CriteriosPage = lazy(() => import("@/pages/CriteriosPage"));
const AvisoLegalPage = lazy(() => import("@/pages/AvisoLegalPage"));
const PrivacidadPage = lazy(() => import("@/pages/PrivacidadPage"));
const CookiesPage = lazy(() => import("@/pages/CookiesPage"));
const DestacadosPage = lazy(() => import("@/pages/DestacadosPage"));
const CondicionesContratacionPage = lazy(() => import("@/pages/CondicionesContratacionPage"));
const OfertaFundadorPage = lazy(() => import("@/pages/OfertaFundadorPage"));
const CancelacionesPage = lazy(() => import("@/pages/CancelacionesPage"));
const DirectoriosPage = lazy(() => import("./pages/DirectoriosPage"));
const DirectorioDetallePage = lazy(() => import("./pages/DirectorioDetallePage"));
const LoginPage = lazy(() => import("./pages/auth/LoginPage"));
const RegisterPage = lazy(() => import("./pages/auth/RegisterPage"));
const DashboardPage = lazy(() => import("./pages/dashboard/DashboardPage"));
const MiNegocioPage = lazy(() => import("./pages/dashboard/MiNegocioPage"));
const AdminAutomatizacionesPage = lazy(() => import("./pages/admin/AdminAutomatizacionesPage"));
const AdminDashboardPage = lazy(() => import("./pages/admin/AdminDashboardPage"));
const AdminNegociosPage = lazy(() => import("./pages/admin/AdminNegociosPage"));
const AdminOpinionesPage = lazy(() => import("./pages/admin/AdminOpinionesPage"));
const AdminPatrociniosPage = lazy(() => import("./pages/admin/AdminPatrociniosPage"));
const PublicidadPage = lazy(() => import("./pages/PublicidadPage"));
const TerritorioPage = lazy(() => import("./pages/TerritorioPage"));
const AdminUsuariosPage = lazy(() => import("./pages/admin/AdminUsuariosPage"));
const AdminNotificacionesPage = lazy(() => import("./pages/admin/AdminNotificacionesPage"));
const AdminConfiguracionPage = lazy(() => import("./pages/admin/AdminConfiguracionPage"));
const AdminDestacadosPage = lazy(() => import("./pages/admin/AdminDestacadosPage"));
const AdminEstadisticasPage = lazy(() => import("./pages/admin/AdminEstadisticasPage"));
const EstadisticasPage = lazy(() => import("./pages/panel/EstadisticasPage"));
const CompararPage = lazy(() => import("./pages/CompararPage"));
const GuiasPage = lazy(() => import("./pages/GuiasPage"));
const AdminGuiasPage = lazy(() => import("./pages/admin/AdminGuiasPage"));
const AdminLeadsPage = lazy(() => import("./pages/admin/AdminLeadsPage"));
const AdminCorreoPage = lazy(() => import("./pages/admin/AdminCorreoPage"));
const AdminColaboradoresPage = lazy(() => import("./pages/admin/AdminColaboradoresPage"));
const AdminAgenciasPage = lazy(() => import("./pages/admin/AdminAgenciasPage"));
const ParaNegociosPage = lazy(() => import("./pages/ParaNegociosPage"));
const AgenciasSeoPage = lazy(() => import("./pages/AgenciasSeoPage"));
import { AuthProvider } from "./context/AuthContext";
import AdminRoute from "./components/AdminRoute";
import FloatingEye from "./components/FloatingEye";
const SuperCategoriaPage = lazy(() => import("./pages/SuperCategoriaPage"));
const EventosPage = lazy(() => import("./pages/EventosPage"));
const EventosCiudadPage = lazy(() => import("./pages/EventosCiudadPage"));
const BlogPage = lazy(() => import("./pages/BlogPage"));
const TatuajesCorunaPage = lazy(() => import("./pages/TatuajesCorunaPage"));
const BlogPostPage = lazy(() => import("./pages/BlogPostPage"));
const ConsultoresSeoLocalPage = lazy(() => import("./pages/ConsultoresSeoLocalPage"));
import { UserLocationProvider } from "./context/UserLocationContext";
import ScrollToTop from "./components/ScrollToTop";

function PaginaEstadisticas() {
  return <EstadisticasPage />;
}

function Router() {
  return (
    <>
      {/* Sin esto, al pulsar un enlace del pie llegabas a la pagina nueva
          con el scroll abajo: aterrizabas en mitad del pie. */}
      <ScrollToTop />
    <Suspense fallback={null}>
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/login" component={LoginPage} />
      <Route path="/register" component={RegisterPage} />
      <Route path="/registro">{() => <Redirect to="/register" />}</Route>
      <Route path="/dashboard" component={DashboardPage} />
      <Route path="/dashboard/mi-negocio" component={MiNegocioPage} />
      {/* Admin routes */}
      <Route path="/admin">{() => <AdminRoute component={AdminDashboardPage} />}</Route>
      <Route path="/admin/automatizaciones">{() => <AdminRoute component={AdminAutomatizacionesPage} />}</Route>
      <Route path="/admin/negocios">{() => <AdminRoute component={AdminNegociosPage} />}</Route>
      <Route path="/admin/opiniones">{() => <AdminRoute component={AdminOpinionesPage} />}</Route>
      <Route path="/admin/patrocinios">{() => <AdminRoute component={AdminPatrociniosPage} />}</Route>
      <Route path="/admin/destacados">{() => <AdminRoute component={AdminDestacadosPage} />}</Route>
      <Route path="/admin/estadisticas">{() => <AdminRoute component={AdminEstadisticasPage} />}</Route>
      <Route path="/admin/guias">{() => <AdminRoute component={AdminGuiasPage} />}</Route>
      <Route path="/admin/leads">{() => <AdminRoute component={AdminLeadsPage} />}</Route>
      <Route path="/admin/correo">{() => <AdminRoute component={AdminCorreoPage} />}</Route>
      <Route path="/admin/colaboradores">{() => <AdminRoute component={AdminColaboradoresPage} />}</Route>
      <Route path="/admin/agencias">{() => <AdminRoute component={AdminAgenciasPage} />}</Route>
      <Route path="/panel/estadisticas" component={PaginaEstadisticas} />
      <Route path="/comparar" component={CompararPage} />
      <Route path="/guias" component={GuiasPage} />
      <Route path="/para-negocios" component={ParaNegociosPage} />
      <Route path="/agencias" component={AgenciasSeoPage} />
      <Route path="/panel/agencias" component={AgenciasSeoPage} />
      <Route path="/agencias-seo" component={AgenciasSeoPage} />
      <Route path="/admin/usuarios">{() => <AdminRoute component={AdminUsuariosPage} />}</Route>
      <Route path="/admin/notificaciones">{() => <AdminRoute component={AdminNotificacionesPage} />}</Route>
      <Route path="/admin/configuracion">{() => <AdminRoute component={AdminConfiguracionPage} />}</Route>
      <Route path="/contacto" component={ContactoPage} />
      <Route path="/publicidad" component={PublicidadPage} />
      <Route path="/comunidades/:territorio/:sector" component={TerritorioPage} />
      <Route path="/provincias/:territorio/:sector" component={TerritorioPage} />
      <Route path="/comunidades/:territorio" component={TerritorioPage} />
      <Route path="/provincias/:territorio" component={TerritorioPage} />
      <Route path="/comunidades" component={TerritorioPage} />
      <Route path="/provincias" component={TerritorioPage} />
      <Route path="/alta" component={AltaPage} />
      <Route path="/directorios" component={DirectoriosPage} />
      <Route path="/directorios/:slug" component={DirectorioDetallePage} />
      <Route path="/directorio/:superCategoria" component={SuperCategoriaPage} />
      <Route path="/eventos" component={EventosPage} />
      <Route path="/eventos/:ciudad" component={EventosCiudadPage} />
      <Route path="/blog" component={BlogPage} />
      {/* OJO orden en wouter: la primera que encaja gana. Esta ruta fija tiene
          que ir ANTES de /blog/:slug o el comodin la captura primero y
          renderiza BlogPostPage buscando un slug que no existe en los datos. */}
      <Route path="/blog/consultores-seo-local-espana" component={ConsultoresSeoLocalPage} />
      <Route path="/blog/mejores-estudios-tatuajes-a-coruna" component={TatuajesCorunaPage} />
      <Route path="/blog/:slug" component={BlogPostPage} />
      <Route path="/herramientas" component={HerramientasPage} />
      {/* Guias "antes de contratar": /precios es la URL que la gente busca */}
      <Route path="/precios" component={CostesIndicePage} />
      <Route path="/precios/:slug" component={CostesPage} />
      <Route path="/criterios" component={CriteriosPage} />
      <Route path="/aviso-legal" component={AvisoLegalPage} />
      <Route path="/privacidad" component={PrivacidadPage} />
      <Route path="/cookies" component={CookiesPage} />
      <Route path="/destacados" component={DestacadosPage} />
      <Route path="/oferta-fundador" component={OfertaFundadorPage} />
      <Route path="/condiciones-contratacion" component={CondicionesContratacionPage} />
      <Route path="/cancelaciones" component={CancelacionesPage} />
      <Route path="/confirmar-datos" component={ConfirmarDatosPage} />
      <Route path="/opinar/:categoria/:ciudad/:barrio/:negocio" component={OpinarPage} />
      <Route path="/:categoria" component={CategoriaPage} />
      <Route path="/:categoria/:ciudad" component={CiudadPage} />
      <Route path="/:categoria/:ciudad/:barrio" component={BarrioPage} />
      <Route path="/:categoria/:ciudad/:barrio/:negocio" component={NegocioPage} />
      <Route path="/404" component={NotFound} />
      <Route component={NotFound} />
    </Switch>
    </Suspense>
    </>
  );
}

function App() {
  useEffect(() => {
    guardarLlegada();
  }, []);
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="light">
        <AuthProvider>
          <UserLocationProvider>
            <TooltipProvider>
              <Toaster />
              <Router />
              <FloatingEye />
            </TooltipProvider>
          </UserLocationProvider>
        </AuthProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
