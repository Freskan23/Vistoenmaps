import { useEffect } from "react";
import { Toaster } from "@/components/ui/sonner";
import { guardarLlegada } from "@/lib/atribucion";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import Home from "./pages/Home";
import CategoriaPage from "./pages/CategoriaPage";
import CiudadPage from "./pages/CiudadPage";
import BarrioPage from "./pages/BarrioPage";
import NegocioPage from "./pages/NegocioPage";
import ContactoPage from "./pages/ContactoPage";
import AltaPage from "./pages/AltaPage";
import CostesPage from "@/pages/CostesPage";
import CostesIndicePage from "@/pages/CostesIndicePage";
import HerramientasPage from "@/pages/HerramientasPage";
import CriteriosPage from "@/pages/CriteriosPage";
import AvisoLegalPage from "@/pages/AvisoLegalPage";
import PrivacidadPage from "@/pages/PrivacidadPage";
import CookiesPage from "@/pages/CookiesPage";
import DirectoriosPage from "./pages/DirectoriosPage";
import DirectorioDetallePage from "./pages/DirectorioDetallePage";
import LoginPage from "./pages/auth/LoginPage";
import RegisterPage from "./pages/auth/RegisterPage";
import DashboardPage from "./pages/dashboard/DashboardPage";
import MiNegocioPage from "./pages/dashboard/MiNegocioPage";
import AdminDashboardPage from "./pages/admin/AdminDashboardPage";
import AdminNegociosPage from "./pages/admin/AdminNegociosPage";
import AdminUsuariosPage from "./pages/admin/AdminUsuariosPage";
import AdminNotificacionesPage from "./pages/admin/AdminNotificacionesPage";
import AdminConfiguracionPage from "./pages/admin/AdminConfiguracionPage";
import { AuthProvider } from "./context/AuthContext";
import FloatingEye from "./components/FloatingEye";
import SuperCategoriaPage from "./pages/SuperCategoriaPage";
import EventosPage from "./pages/EventosPage";
import EventosCiudadPage from "./pages/EventosCiudadPage";
import BlogPage from "./pages/BlogPage";
import BlogPostPage from "./pages/BlogPostPage";
import ConsultoresSeoLocalPage from "./pages/ConsultoresSeoLocalPage";
import { UserLocationProvider } from "./context/UserLocationContext";
import ScrollToTop from "./components/ScrollToTop";

function Router() {
  return (
    <>
      {/* Sin esto, al pulsar un enlace del pie llegabas a la pagina nueva
          con el scroll abajo: aterrizabas en mitad del pie. */}
      <ScrollToTop />
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/login" component={LoginPage} />
      <Route path="/register" component={RegisterPage} />
      <Route path="/dashboard" component={DashboardPage} />
      <Route path="/dashboard/mi-negocio" component={MiNegocioPage} />
      {/* Admin routes */}
      <Route path="/admin" component={AdminDashboardPage} />
      <Route path="/admin/negocios" component={AdminNegociosPage} />
      <Route path="/admin/usuarios" component={AdminUsuariosPage} />
      <Route path="/admin/notificaciones" component={AdminNotificacionesPage} />
      <Route path="/admin/configuracion" component={AdminConfiguracionPage} />
      <Route path="/contacto" component={ContactoPage} />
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
      <Route path="/blog/:slug" component={BlogPostPage} />
      <Route path="/herramientas" component={HerramientasPage} />
      {/* Guias "antes de contratar": /precios es la URL que la gente busca */}
      <Route path="/precios" component={CostesIndicePage} />
      <Route path="/precios/:slug" component={CostesPage} />
      <Route path="/criterios" component={CriteriosPage} />
      <Route path="/aviso-legal" component={AvisoLegalPage} />
      <Route path="/privacidad" component={PrivacidadPage} />
      <Route path="/cookies" component={CookiesPage} />
      <Route path="/:categoria" component={CategoriaPage} />
      <Route path="/:categoria/:ciudad" component={CiudadPage} />
      <Route path="/:categoria/:ciudad/:barrio" component={BarrioPage} />
      <Route path="/:categoria/:ciudad/:barrio/:negocio" component={NegocioPage} />
      <Route path="/404" component={NotFound} />
      <Route component={NotFound} />
    </Switch>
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
