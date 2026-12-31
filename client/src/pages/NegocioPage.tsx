import { valoracionVisible, tituloPagina, metaDescripcion } from "@/lib/seo";
import { DestacadoNacionalEdu } from "@/components/ads/DestacadosEdu";
import { provinciaVisible } from "@/lib/comunidades";
import { useState, useCallback, useRef, useMemo, useEffect } from "react";
import { registrar } from "@/lib/metricas";
import LeadForm from "@/components/LeadForm";
import { useParams, Link } from "wouter";
import {
  Star,
  Phone,
  Clock,
  MapPin,
  ExternalLink,
  ArrowLeft,
  FileText,
  MessageCircle,
  Globe,
  Mail,
  Instagram,
  Facebook,
  Twitter,
  Youtube,
  Linkedin,
  CheckCircle2,
  Award,
  Calendar,
  Image,
  Play,
  Building2,
  ChevronLeft,
  ChevronRight,
  Shield,
  Briefcase,
  Package,
  Sparkles,
  Users,
  Quote,
  Newspaper,
  X,
} from "lucide-react";
import { motion } from "framer-motion";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { getCategoria, ordenarNegocios } from "@/data";
import { esDestacado, relWeb, textoHorario } from "@/lib/destacados";
import FichaAmpliada from "@/components/FichaAmpliada";
import AdSlot from "@/components/ads/AdSlot";
import OpinionesVem, { type ResumenOpinionesVem } from "@/components/OpinionesVem";
import { construirJsonLdResenas } from "../../../shared/opiniones.mjs";
import { directorios } from "@/data/directorios";
import {
  useFindNegocio,
  useNegociosCategoria,
  useAllBarrios,
  useAllCiudades,
} from "@/hooks/useSupabaseNegocios";
import CategoryIcon from "@/components/CategoryIcon";
import VerifiedBadge from "@/components/VerifiedBadge";
import { useReclamacionAprobada } from "@/hooks/useReclamacionAprobada";
import Breadcrumb from "@/components/Breadcrumb";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import SEOHead from "@/components/SEOHead";
import { robotsDeFicha } from "@shared/indexacion.mjs";
import { MapView, type MapaSimple } from "@/components/Map";
import { areaServedJsonLd, centroSab, esNegocioSab, radioSabKm, textoAreaServicio } from "@/lib/sab";
import NotFound from "./NotFound";
import EsTuNegocio from "@/components/EsTuNegocio";
import { admitePresupuestoGestionado, telefonoPresupuestoValido } from "@/lib/leads";
import { toast } from "sonner";
import { etiquetaPublicaFrescura } from "../../../shared/frescura.mjs";

/* ------------------------------------------------------------------ */
/*  Helpers                                                            */
/* ------------------------------------------------------------------ */

function formatPhoneForWhatsApp(phone: string | null | undefined): string {
  const digits = (phone || "").replace(/\s/g, "").replace(/[^\d+]/g, "");
  if (digits.startsWith("+")) return digits;
  if (digits.startsWith("34")) return "+" + digits;
  return "+34" + digits;
}

function renderStars(rating: number, size = "w-4 h-4") {
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i}
          className={`${size} ${
            i <= Math.round(rating)
              ? "text-amber-400 fill-amber-400"
              : "text-gray-200 fill-gray-200"
          }`}
        />
      ))}
    </div>
  );
}

const fadeIn = {
  initial: { opacity: 0, y: 16 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.4 },
};

const stagger = {
  animate: { transition: { staggerChildren: 0.08 } },
};

/* ------------------------------------------------------------------ */
/*  Component                                                          */
/* ------------------------------------------------------------------ */

export default function NegocioPage() {
  const { categoria, ciudad, barrio, negocio: negocioSlug } = useParams<{
    categoria: string;
    ciudad: string;
    barrio: string;
    negocio: string;
  }>();

  // Sello «Verificado»: Destacados o fichas con reclamación aprobada.
  const reclamacionAprobada = useReclamacionAprobada({
    slug: negocioSlug,
    categoria_slug: categoria,
    ciudad_slug: ciudad,
    barrio_slug: barrio,
  });

  const [showPresupuesto, setShowPresupuesto] = useState(false);
  const [consentimientoLead, setConsentimientoLead] = useState(false);
  const [enviandoLead, setEnviandoLead] = useState(false);
  const [trampaLead, setTrampaLead] = useState("");
  const admiteLead = admitePresupuestoGestionado(categoria);
  const [lightboxPhoto, setLightboxPhoto] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    nombre: "",
    telefono: "",
    email: "",
    descripcion: "",
    horario_contacto: "",
  });
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const mapRef = useRef<MapaSimple | null>(null);

  const cat = getCategoria(categoria);
  const { allCiudades } = useAllCiudades();
  const { allBarrios } = useAllBarrios();
  const { negocios: negociosCategoria } = useNegociosCategoria(categoria);
  const { negocio: neg, loaded } = useFindNegocio(
    categoria,
    ciudad,
    barrio,
    negocioSlug
  );

  const rutaFicha = neg ? `/${neg.categoria_slug}/${neg.ciudad_slug}/${neg.barrio_slug}/${neg.slug}` : "";
  const [resenasVem, setResenasVem] = useState<ResumenOpinionesVem>({ total: 0, media: 0, opiniones: [] });
  const handleOpinionesCargadas = useCallback((resumen: ResumenOpinionesVem) => {
    setResenasVem(resumen);
  }, []);

  useEffect(() => {
    if (rutaFicha) registrar("visita_ficha", rutaFicha);
  }, [rutaFicha]);

  const [confirmadoAt, setConfirmadoAt] = useState<string | null>(null);
  useEffect(() => {
    setConfirmadoAt(null);
    if (!rutaFicha) return;
    let vivo = true;
    fetch("/api/frescura?ruta=" + encodeURIComponent(rutaFicha))
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => { if (vivo && j && typeof j.datos_confirmados_at === "string") setConfirmadoAt(j.datos_confirmados_at); })
      .catch(() => {});
    return () => { vivo = false; };
  }, [rutaFicha]);

  const ciu = allCiudades.find((c) => c.slug === ciudad);
  const bar = allBarrios.find(
    (b) => b.slug === barrio && b.ciudad_slug === ciudad
  );

  useEffect(() => {
    if (!neg || !rutaFicha) return;
    const jsonLdResenas = construirJsonLdResenas(
      resenasVem.opiniones,
      resenasVem.total,
      resenasVem.media
    );
    const esSab = esNegocioSab(neg);
    const nombreBase = ciu?.nombre || neg.ciudad_slug;
    const coordsValidas = !esSab && neg.coordenadas && (neg.coordenadas.lat || neg.coordenadas.lng);
    const schema: Record<string, unknown> = {
      "@context": "https://schema.org",
      "@type": "LocalBusiness",
      name: neg.nombre,
      url: "https://vistoenmaps.com" + rutaFicha,
      address: {
        "@type": "PostalAddress",
        ...(!esSab && neg.direccion ? { streetAddress: neg.direccion } : {}),
        addressLocality: nombreBase,
        addressCountry: "ES",
      },
      ...(esSab ? { areaServed: areaServedJsonLd(neg, nombreBase) } : {}),
      ...(neg.telefono ? { telephone: neg.telefono } : {}),
      ...(coordsValidas
        ? {
            geo: {
              "@type": "GeoCoordinates",
              latitude: neg.coordenadas.lat,
              longitude: neg.coordenadas.lng,
            },
          }
        : {}),
      ...(textoHorario(neg.horario) ? { openingHours: textoHorario(neg.horario) } : {}),
      ...jsonLdResenas,
    };
    let script = document.querySelector<HTMLScriptElement>('script[data-vem-schema="local-business"]');
    if (!script) {
      script = document.createElement("script");
      script.type = "application/ld+json";
      script.setAttribute("data-vem-schema", "local-business");
      document.head.appendChild(script);
    }
    script.textContent = JSON.stringify(schema);
    return () => {
      script?.remove();
    };
  }, [neg, rutaFicha, ciu?.nombre, resenasVem]);

  /* ---- Build visible tabs dynamically ---- */
  const visibleTabs = useMemo(() => {
    if (!neg) return [];
    const tabs: { id: string; label: string; icon: React.ReactNode }[] = [];

    {
      tabs.push({
        id: "resenas",
        label: "Opiniones externas",
        icon: <Quote className="w-4 h-4" />,
      });
    }
    if (
      (neg.fotos && neg.fotos.length > 0) ||
      (neg.youtube_videos && neg.youtube_videos.length > 0)
    ) {
      tabs.push({
        id: "media",
        label: "Fotos y vídeos",
        icon: <Image className="w-4 h-4" />,
      });
    }
    if (
      (neg.citaciones && neg.citaciones.length > 0) ||
      (neg.menciones_medios && neg.menciones_medios.length > 0)
    ) {
      tabs.push({
        id: "presencia",
        label: "Presencia Digital",
        icon: <Globe className="w-4 h-4" />,
      });
    }
    return tabs;
  }, [neg]);

  /* ---- Citaciones cross-referenced with directorios ---- */
  const citacionesRicas = useMemo(() => {
    if (!neg?.citaciones) return [];
    return neg.citaciones
      .map((slug) => directorios.find((d) => d.slug === slug))
      .filter(Boolean) as (typeof directorios)[number][];
  }, [neg?.citaciones]);

  /* ---- Guards ---- */
  if (!cat) return <NotFound />;
  if ((!ciu || !bar || !neg) && !loaded) {
    return (
      <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
        <Header />
        <div className="flex-1 flex items-center justify-center">
          <div className="flex flex-col items-center gap-4">
            <div className="w-12 h-12 border-4 border-[#1B4965]/20 border-t-[#1B4965] rounded-full animate-spin" />
            <p className="text-muted-foreground text-sm animate-pulse">
              Cargando negocio...
            </p>
          </div>
        </div>
      </div>
    );
  }
  if (!ciu || !bar || !neg) return <NotFound />;

  // Vecinos del mismo barrio y categoria, en el mismo orden que el listado:
  // es lo que permite decirle al dueño en que puesto sale de verdad.
  const vecinos = ordenarNegocios(
    negociosCategoria.filter(
      (n) => n.ciudad_slug === neg.ciudad_slug && n.barrio_slug === neg.barrio_slug
    )
  );

  // OpenStreetMap no necesita clave de API: el mapa se muestra siempre.
  const galeria = (neg.galeria || []).filter((foto) => foto?.url);
  const officialPhotos = galeria.length ? galeria.map((foto) => foto.url) : (neg.fotos || []).filter(Boolean);
  // Free illustrative photography, never attributed to the business or used in its schema.
  const bathSpecialist = cat.slug === "reformas" && /ba[ñn]o/i.test((neg.servicios_destacados || []).join(" ") + " " + (neg.descripcion || ""));
  const inspirationPhotos = [
    "https://images.unsplash.com/photo-1763485955497-f5ef5d178698",
    "https://images.unsplash.com/photo-1763485956310-55f3c0e822d5",
    "https://images.unsplash.com/photo-1759691337823-5b348f5fd98d",
    "https://images.unsplash.com/photo-1763485956303-daf935882443",
    "https://images.unsplash.com/photo-1763485956292-7b9bed7b3c10",
  ].map(url => url + "?auto=format&fit=crop&w=1000&q=80");
  const illustrative = false; // No sustituir fotos del negocio por imágenes de stock.
  const altDe = (url: string, i: number) => galeria.find((foto) => foto.url === url)?.alt || (illustrative ? "Imagen de inspiración" : `${neg.nombre}, foto ${i + 1}`);
  const photos = officialPhotos.length ? officialPhotos : illustrative ? inspirationPhotos : [];
  const heroPhoto = photos[0];
  const specialty = bathSpecialist ? "Reformas de baños" : cat.nombre;
  const serviceCards: {nombre: string; descripcion?: string; precio?: string; imagen?: string}[] = neg.servicios_detallados?.length ? neg.servicios_detallados : neg.servicios?.length ? neg.servicios : (neg.servicios_destacados || []).map(nombre => ({nombre}));
  const conFotosServicios = serviceCards.some(s => Boolean(s.imagen?.trim()));
  const claimHref = `/alta?reclamar=${encodeURIComponent(neg.slug)}&categoria=${encodeURIComponent(neg.categoria_slug)}`;
  const knownBenefits = neg.valor_anadido?.length ? neg.valor_anadido : serviceCards.filter(x => /3d|presupuesto|adaptad/i.test(x.nombre)).map(x=>x.nombre).slice(0,4);
  const phone = (neg.telefono || "").replace(/[^\d+]/g, "");
  const whatsappPhone = formatPhoneForWhatsApp(neg.whatsapp || neg.telefono).replace(/\D/g, "");
  const canWhatsApp = /^34[67]\d{8}$/.test(whatsappPhone);
  
  const showPhoto = (index: number) => setLightboxPhoto(photos[index] || null);
  const shareListing = async () => {
    const url = `https://vistoenmaps.com/${cat.slug}/${ciu.slug}/${bar.slug}/${neg.slug}`;
    try {
      if (navigator.share) await navigator.share({ title: neg.nombre, url });
      else { await navigator.clipboard.writeText(url); toast.success("Enlace copiado"); }
    } catch { /* User cancelled or browser denied access. */ }
  };

  const esSab = esNegocioSab(neg);
  const centroAreaSab = esSab ? (centroSab(neg) || (ciu.coordenadas && (ciu.coordenadas.lat || ciu.coordenadas.lng) ? ciu.coordenadas : undefined)) : undefined;
  const radioAreaSab = esSab ? radioSabKm(neg) : 0;
  const tieneCoordsLocal = !esSab && Boolean(neg.coordenadas && (neg.coordenadas.lat || neg.coordenadas.lng));

  /* ---- Map handler ---- */
  const handleMapReady = (mapa: MapaSimple) => {
    mapRef.current = mapa;
    if (esSab) {
      if (centroAreaSab) mapa.addCircle(centroAreaSab, radioAreaSab);
      return;
    }
    // Fichas sin coordenadas: no se pone chincheta.
    if (!tieneCoordsLocal) return;
    mapa.addMarker(neg.coordenadas, neg.nombre);
    mapa.fitTo([neg.coordenadas]);
  };

  /* ---- Form validation ---- */
  const validateForm = (): boolean => {
    const errors: Record<string, string> = {};
    if (!formData.nombre.trim()) errors.nombre = "El nombre es obligatorio";
    if (!formData.telefono.trim())
      errors.telefono = "El telefono es obligatorio";
    if (!formData.descripcion.trim())
      errors.descripcion = "Describe el servicio que necesitas";
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleLead = async () => {
    if (enviandoLead || !admiteLead || !validateForm()) return;
    if (!telefonoPresupuestoValido(formData.telefono.trim())) {
      setFormErrors({ telefono: "Introduce un teléfono de contacto válido." });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(formData.email.trim())) {
      setFormErrors({ email: "Para gestionar tu solicitud necesitamos un correo válido." });
      return;
    }
    if (!consentimientoLead) {
      toast.error("Confirma que quieres que Visto en Maps gestione la solicitud.");
      return;
    }
    if (formData.descripcion.trim().length < 10 || formData.descripcion.length > 2000) {
      setFormErrors({ descripcion: "Describe el servicio en 10 a 2.000 caracteres." });
      return;
    }
    setEnviandoLead(true);
    try {
      const respuesta = await fetch("/api/contacto", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tipo: "presupuesto", consentimiento: true,
          nombre: formData.nombre.trim(), email: formData.email.trim(),
          empresa: trampaLead,
          asunto: "Presupuesto: " + cat.nombre + " en " + ciu.nombre,
          pagina: "/" + [categoria, ciudad, barrio, negocioSlug].join("/"),
          mensaje: [
            "Negocio de interés: " + neg.nombre,
            "Sector: " + cat.nombre, "Zona: " + bar.nombre + ", " + ciu.nombre,
            "Teléfono: " + formData.telefono.trim(),
            "Horario: " + (formData.horario_contacto || "Sin preferencia"),
            "Solicitud: " + formData.descripcion.trim(),
          ].join("\n"),
        }),
      });
      const datos = await respuesta.json().catch(() => ({}));
      if (!respuesta.ok || !datos.ok) {
        toast.error(datos.error || "No se ha podido enviar. Inténtalo de nuevo.");
        return;
      }
      toast.success("Solicitud recibida por Visto en Maps. Te contactaremos para gestionarla.");
      setShowPresupuesto(false);
      setConsentimientoLead(false);
      setFormErrors({});
      setFormData({ nombre: "", telefono: "", email: "", descripcion: "", horario_contacto: "" });
    } catch {
      toast.error("No se ha podido conectar. Inténtalo de nuevo.");
    } finally {
      setEnviandoLead(false);
    }
  };

  const handleWhatsApp = () => {
    if (!validateForm()) return;
    const waPhone = formatPhoneForWhatsApp(neg.telefono).replace(/\D/g, "");
    const message = [
      `Hola, me llamo ${formData.nombre}.`,
      `Necesito un presupuesto para: ${formData.descripcion}`,
      formData.email ? `Mi email: ${formData.email}` : "",
      formData.horario_contacto
        ? `Preferencia horaria: ${formData.horario_contacto}`
        : "",
      `Mi telefono: ${formData.telefono}`,
      "",
      `(Enviado desde vistoenmaps.com)`,
    ]
      .filter(Boolean)
      .join("\n");
    window.open(
      `https://wa.me/${waPhone}?text=${encodeURIComponent(message)}`,
      "_blank"
    );
    toast.success("Redirigiendo a WhatsApp...");
    setShowPresupuesto(false);
    setFormData({
      nombre: "",
      telefono: "",
      email: "",
      descripcion: "",
      horario_contacto: "",
    });
  };

  const handleEmail = () => {
    if (!validateForm()) return;
    const subject = `Solicitud de presupuesto — ${cat.nombre} en ${bar.nombre}, ${ciu.nombre}`;
    const body = [
      `Nombre: ${formData.nombre}`,
      `Telefono: ${formData.telefono}`,
      formData.email ? `Email: ${formData.email}` : "",
      ``,
      `Servicio necesitado:`,
      formData.descripcion,
      ``,
      formData.horario_contacto
        ? `Horario preferido de contacto: ${formData.horario_contacto}`
        : "",
      ``,
      `Negocio: ${neg.nombre}`,
      neg.direccion ? `Direccion: ${neg.direccion}` : "",
    ]
      .filter(Boolean)
      .join("\n");
    window.location.href = `mailto:${neg.email || ""}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    toast.success("Abriendo tu cliente de correo...");
    setShowPresupuesto(false);
  };

  /* ---- Social helpers ---- */
  const socialLinks = neg.redes_sociales
    ? Object.entries(neg.redes_sociales).filter(([, url]) => !!url)
    : [];

  const socialMeta: Record<
    string,
    { icon: React.ReactNode; bg: string; label: string }
  > = {
    instagram: {
      icon: <Instagram className="w-5 h-5" />,
      bg: "bg-gradient-to-br from-purple-500 to-pink-500 text-white",
      label: "Instagram",
    },
    facebook: {
      icon: <Facebook className="w-5 h-5" />,
      bg: "bg-[#1877F2] text-white",
      label: "Facebook",
    },
    twitter: {
      icon: <Twitter className="w-5 h-5" />,
      bg: "bg-black text-white",
      label: "X / Twitter",
    },
    youtube: {
      icon: <Youtube className="w-5 h-5" />,
      bg: "bg-red-600 text-white",
      label: "YouTube",
    },
    linkedin: {
      icon: <Linkedin className="w-5 h-5" />,
      bg: "bg-[#0A66C2] text-white",
      label: "LinkedIn",
    },
    tiktok: {
      icon: <Play className="w-5 h-5" />,
      bg: "bg-black text-white",
      label: "TikTok",
    },
  };

/* ================================================================ */
  /*  RENDER                                                          */
  /* ================================================================ */
  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] pb-[calc(6rem+env(safe-area-inset-bottom))] lg:pb-0">
      <SEOHead
        title={tituloPagina(`${neg.nombre} en ${ciu.nombre}`)}
        description={metaDescripcion([
          `${neg.nombre} es ${cat.nombre.toLowerCase()} en ${bar.nombre}, ${ciu.nombre}.`,
          esSab ? `${textoAreaServicio(neg, ciu.nombre)}.` : (neg.direccion ? `Dirección: ${neg.direccion}.` : null),
          neg.telefono ? `Teléfono ${neg.telefono}.` : null,
          valoracionVisible(neg.valoracion_media, neg.num_resenas)
            ? `Nota ${neg.valoracion_media} sobre 5, con ${neg.num_resenas} opiniones publicadas en Google Maps.`
            : null,
          "Ficha del directorio Visto en Maps.",
        ])}
        canonical={`https://vistoenmaps.com/${cat.slug}/${ciu.slug}/${bar.slug}/${neg.slug}`}
        robots={robotsDeFicha(neg)}
        ogImage={neg.fotos && neg.fotos.length > 0 ? neg.fotos[0] : undefined}
        ogType="business.business"
      />
      <Header />

      
      

      <section className="w-full max-w-[1440px] mx-auto px-4 sm:px-7 lg:px-8 pt-4 pb-12 md:pb-16">
        <Breadcrumb variant="light" items={[
          {label: cat.nombre, href: `/${cat.slug}`},
          {label: ciu.nombre, href: `/${cat.slug}/${ciu.slug}`},
          {label: bar.nombre, href: `/${cat.slug}/${ciu.slug}/${bar.slug}`},
          {label: neg.nombre},
        ]} />
        <div className="mt-4 grid grid-cols-1 min-[900px]:grid-cols-[minmax(0,2.5fr)_minmax(280px,1fr)] items-start gap-5 xl:gap-6">
          <motion.div className="min-w-0" initial="initial" animate="animate" variants={stagger}>
            {heroPhoto ? (
              <div className={`relative grid gap-1.5 overflow-hidden rounded-xl ${photos.length > 1 ? "grid-cols-1 sm:grid-cols-[1.25fr_1fr]" : "grid-cols-1"}`}>
                <button type="button" onClick={() => showPhoto(0)} className="relative block w-full h-[230px] sm:h-[300px] xl:h-[340px] overflow-hidden bg-slate-100 focus-visible:ring-2 focus-visible:ring-[#1B4965]" aria-label="Ampliar foto principal">
                  <img src={heroPhoto} alt={altDe(heroPhoto, 0)} width={1000} height={340} className="w-full h-full object-cover transition-transform duration-300 hover:scale-105" fetchPriority="high" />
                  {photos.length > 1 && <span className="absolute bottom-3 right-3 sm:hidden rounded-lg bg-white/95 px-3 py-2 text-sm font-semibold shadow">{photos.length} fotos</span>}
                </button>
                {photos.length > 1 && <div className={`hidden sm:grid h-[300px] xl:h-[340px] gap-2 ${photos.length === 2 ? "grid-cols-1" : photos.length === 3 ? "grid-cols-1 grid-rows-2" : "grid-cols-2 grid-rows-2"}`}>
                  {photos.slice(1,5).map((photo,i) => <button key={i} type="button" onClick={() => showPhoto(i+1)} className={`relative overflow-hidden bg-slate-100 focus-visible:ring-2 focus-visible:ring-[#1B4965] ${photos.length === 4 && i === 2 ? "col-span-2" : ""}`} aria-label={`Ampliar foto ${i+2}`}>
                    <img src={photo} alt={altDe(photo, i + 1)} width={500} height={170} className="w-full h-full object-cover transition-transform duration-300 hover:scale-105" loading="lazy" />
                    {i === Math.min(photos.length-2,3) && <span className="absolute inset-0 flex flex-col items-center justify-center bg-black/45 text-white font-semibold text-sm gap-2"><Image className="w-6 h-6" />{illustrative ? "Ver inspiración" : "Ver todas las fotos"} ({photos.length})</span>}
                  </button>)}
                </div>}
                {illustrative && <span className="absolute left-3 top-3 z-10 rounded-md bg-black/75 text-white text-[11px] font-medium px-2.5 py-1.5 pointer-events-none">Imágenes de inspiración · no son trabajos de {neg.nombre}</span>}
              </div>
            ) : (
              null
            )}
            <div className={heroPhoto ? "pt-4 pb-5" : "rounded-2xl border border-slate-200 bg-white p-5 sm:p-7 mb-5 shadow-sm"}>
              <div className="flex items-center justify-between gap-2 sm:hidden">
                {!heroPhoto ? <span className="shrink-0 rounded-lg bg-[#1B4965]/10 p-2"><CategoryIcon iconName={cat.icono} className="w-5 h-5 text-[#1B4965]" /></span> : <span />}
                {(esDestacado(neg) || reclamacionAprobada) && <VerifiedBadge />}
              </div>
              <div className="mt-3 sm:mt-0 flex items-center gap-3 min-w-0">
                {!heroPhoto && <span className="hidden sm:inline-flex shrink-0 rounded-xl bg-[#1B4965]/10 p-3"><CategoryIcon iconName={cat.icono} className="w-7 h-7 text-[#1B4965]" /></span>}
                <h1 className="w-full min-w-0 text-2xl leading-tight sm:text-3xl lg:text-4xl font-extrabold tracking-tight text-slate-950 break-words [text-wrap:balance]">{neg.nombre}</h1>
                {(esDestacado(neg) || reclamacionAprobada) && <span className="hidden sm:inline-flex shrink-0"><VerifiedBadge /></span>}
              </div>
              <p className="mt-2 text-lg sm:text-2xl font-bold tracking-tight text-slate-950">{bathSpecialist ? "Especialistas en reformas de baños" : specialty} en {ciu.nombre}</p>
              {confirmadoAt && etiquetaPublicaFrescura(confirmadoAt) && <p className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800"><CheckCircle2 className="w-3.5 h-3.5" /> {etiquetaPublicaFrescura(confirmadoAt)}</p>}
              <div className="mt-3 flex flex-wrap items-center gap-3 text-sm text-slate-600">
                {valoracionVisible(neg.valoracion_media, neg.num_resenas) && <span className="flex items-center gap-1.5"><Star className="w-4 h-4 fill-amber-400 text-amber-400" /><strong className="text-slate-900">{neg.valoracion_media}</strong><span>({neg.num_resenas} opiniones en Google Maps)</span></span>}
                <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium">{specialty}</span>
                <span className="flex items-center gap-1.5"><MapPin className="w-4 h-4 text-[#1B4965]" />{esSab ? `Servicio a domicilio · Base en ${ubicacionTexto(ciu.nombre, provinciaVisible(ciu.provincia))}` : ubicacionTexto(ciu.nombre, provinciaVisible(ciu.provincia))}</span>
                {neg.super_destacado ? (
                  <span className="inline-flex items-center rounded-full bg-[#1B4965] px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-white">Recomendado</span>
                ) : (neg.destacado && !(esDestacado(neg) || reclamacionAprobada)) ? (
                  <span className="inline-flex items-center rounded-full bg-amber-100 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-amber-700">Ficha verificada</span>
                ) : null}
                {Boolean(neg.anos_experiencia && neg.anos_experiencia > 0) && <span className="rounded-full bg-slate-100 px-3 py-1">{neg.anos_experiencia} años de experiencia</span>}
                {neg.certificaciones?.map((cert,i) => <span key={i} className="rounded-full bg-emerald-50 text-emerald-800 px-3 py-1">{cert}</span>)}
              </div>
              <div className="mt-4 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
                <a href="#opiniones-vem" className="inline-flex min-h-10 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-[13px] font-semibold text-[#1B4965] transition-colors hover:bg-slate-50 sm:px-3 sm:text-sm"><Star className="w-4 h-4 shrink-0"/> Escribir una reseña</a>
                <button onClick={shareListing} className="inline-flex min-h-10 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-[13px] font-semibold text-[#1B4965] transition-colors hover:bg-slate-50 sm:px-3 sm:text-sm"><ExternalLink className="w-4 h-4 shrink-0" /> Compartir ficha</button>
              </div>
            </div>
            <DestacadoNacionalEdu className="!px-0 pb-5 pt-1" />
            {/* Destacadas: sin caja (ya verificadas y destacadas). Reclamadas aprobadas: solo destacar. */}
            {esDestacado(neg) ? null : reclamacionAprobada ? (
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-[#FBF8F1] px-4 py-3">
              <div><p className="text-sm font-bold text-slate-950">¿Quieres destacar este negocio?</p></div>
              <span className="flex flex-wrap gap-2"><a href={`/destacados?negocio=${encodeURIComponent(neg.slug)}`} className="inline-flex items-center gap-2 rounded-lg bg-amber-400 px-4 py-2.5 text-sm font-bold text-[#102e45] shadow-sm hover:bg-amber-500 transition-colors">Destacar mi negocio</a></span>
            </div>
            ) : (
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-[#FBF8F1] px-4 py-3">
              <div><p className="text-sm font-bold text-slate-950">¿Eres responsable de este negocio?</p><p className="text-xs text-slate-600 mt-1">Reclama tu ficha gratis y solicita la actualización de tus datos.</p></div>
              <span className="flex flex-wrap gap-2"><a href={claimHref} className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white text-[#1B4965] hover:bg-slate-50 px-4 py-2.5 text-sm font-bold transition-colors"><Shield className="w-4 h-4" /> Reclamar negocio</a><a href={`/destacados?negocio=${encodeURIComponent(neg.slug)}`} className="inline-flex items-center gap-2 rounded-lg bg-amber-400 px-4 py-2.5 text-sm font-bold text-[#102e45] shadow-sm hover:bg-amber-500 transition-colors">Destacar mi negocio</a></span>
            </div>
            )}
            {!!knownBenefits.length && <div className="mb-5 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3 rounded-xl bg-[#edf1f7] px-4 py-4">
              {knownBenefits.map((item,i) => <div key={i} className="flex items-center gap-2 text-sm font-medium text-slate-800"><CheckCircle2 className="w-5 h-5 shrink-0 text-emerald-600" />{item}</div>)}
            </div>}
            <div className="space-y-5">
                {/* Description */}
                {neg.descripcion && (
                  <motion.div
                    {...fadeIn}
                    className="py-2"
                  >
                    <h2 className="text-xl font-bold text-slate-950 mb-3 flex items-center gap-2">
                      <Building2 className="w-5 h-5 text-[#1B4965]" />
                      Sobre {neg.nombre}
                    </h2>
                    <p className="text-foreground/80 leading-relaxed whitespace-pre-line">
                      {neg.descripcion}
                    </p>
                  </motion.div>
                )}
                <FichaAmpliada negocio={neg} mostrarServicios={false} />

                {serviceCards.length > 0 && (
                  <section>
                    <h2 className="text-xl font-bold tracking-tight text-slate-950 mb-3">Servicios de {specialty.toLowerCase()}</h2>
                    <div className={conFotosServicios ? "grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3" : "grid grid-cols-1 sm:grid-cols-2 gap-2.5"}>
                      {serviceCards.map((service,i) => (
                        <article key={i} className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col hover:shadow-md transition-shadow">
                          {service.imagen?.trim() && <img src={service.imagen} loading="lazy" alt={service.nombre} width={640} height={480} className="w-full aspect-[4/3] object-cover" onError={e => {e.currentTarget.style.display = "none";}} />}
                          <div className="p-3 flex flex-1 flex-col items-start">
                            <h3 className="font-bold text-sm leading-snug text-slate-950 flex items-center gap-2">{!service.imagen && <CategoryIcon iconName={cat.icono} className="w-4 h-4 shrink-0 text-[#1B4965]" />}{service.nombre}</h3>
                            {service.descripcion && <p className="text-slate-600 text-xs mt-1.5 leading-relaxed">{service.descripcion}</p>}
                            {service.precio && <span className="mt-2 mb-1 inline-flex rounded-full px-2 py-1 text-[11px] font-bold bg-amber-100 text-amber-950">{service.precio}</span>}
                            {admiteLead && <button type="button" onClick={() => {setFormData(prev => ({...prev, descripcion: service.nombre}));setShowPresupuesto(true);}} className="mt-2 text-left text-xs text-[#1B4965] font-semibold hover:underline">Solicitar información →</button>}
                            {!admiteLead && phone && <a className="mt-auto text-[11px] text-[#1B4965] font-semibold" href={`tel:${phone}`}>Consultar por teléfono →</a>}
                          </div>
                        </article>
                      ))}
                    </div>
                  </section>
                )}

                {/* Productos */}
                {neg.productos && neg.productos.length > 0 && (
                  <motion.div {...fadeIn}>
                    <h2 className="text-lg font-bold text-foreground mb-4 flex items-center gap-2">
                      <Package className="w-5 h-5 text-[#1B4965]" />
                      Productos
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {neg.productos.map((p, i) => (
                        <div
                          key={i}
                          className="bg-white rounded-xl border border-border/60 shadow-sm overflow-hidden hover:shadow-md transition-shadow group"
                        >
                          {p.imagen && (
                            <div className="aspect-video overflow-hidden bg-gray-100">
                              <img
                                src={p.imagen}
                                alt={p.nombre}
                                width={400}
                                height={300}
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                              />
                            </div>
                          )}
                          <div className="p-5">
                            <h3 className="font-semibold text-foreground text-sm">
                              {p.nombre}
                            </h3>
                            {p.descripcion && (
                              <p className="text-muted-foreground text-xs mt-1 leading-relaxed">
                                {p.descripcion}
                              </p>
                            )}
                            {p.precio && (
                              <span className="inline-block mt-2.5 text-sm font-bold text-white bg-gradient-to-r from-[#C45B28] to-[#d4703f] px-3 py-1 rounded-full">
                                {p.precio}
                              </span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </motion.div>
                )}
            </div>
            {knownBenefits.length > 0 && <section className="mt-7 mb-6">
              <h2 className="text-xl font-bold text-slate-950 mb-3">Qué ofrece {neg.nombre}</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {knownBenefits.map((benefit,i)=><div key={i} className="flex items-center gap-2 text-sm font-medium text-slate-800"><span className="rounded-full bg-emerald-100 text-emerald-900 text-xs font-bold w-7 h-7 flex items-center justify-center shrink-0">{String(i+1).padStart(2,"0")}</span>{benefit}</div>)}
              </div>
            </section>}
            <AdSlot slot="ficha-antes-opiniones" className="mt-6" />
            <OpinionesVem key={`/${categoria}/${ciudad}/${barrio}/${negocioSlug}`} ruta={`/${categoria}/${ciudad}/${barrio}/${negocioSlug}`} nombre={neg.nombre} onOpinionesCargadas={handleOpinionesCargadas} />
            <Tabs defaultValue="resenas" className="w-full mt-6">
              <TabsList className="bg-white border border-border/60 shadow-sm rounded-xl h-auto p-1.5 w-full flex flex-wrap justify-start gap-1">
                {visibleTabs.map((tab) => (
                  <TabsTrigger
                    key={tab.id}
                    value={tab.id}
                    className="data-[state=active]:bg-[#1B4965] data-[state=active]:text-white data-[state=active]:shadow-md rounded-lg px-4 py-2.5 text-sm font-medium text-muted-foreground hover:text-foreground transition-all duration-200 flex items-center gap-2"
                  >
                    {tab.icon}
                    {tab.label}
                  </TabsTrigger>
                ))}
              </TabsList>
              {/* ---- TAB: Resenas ---- */}
              <TabsContent value="resenas" className="mt-4 space-y-6">
                {neg.resumen_resenas?.texto && (
                  <motion.div
                    {...fadeIn}
                    className="bg-white rounded-2xl border border-[#1B4965]/15 shadow-sm p-5 sm:p-6"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                      <h2 className="text-lg font-bold text-slate-950 flex items-center gap-2">
                        <Sparkles className="w-5 h-5 text-[#1B4965] shrink-0" />
                        Resumen de opiniones de clientes
                      </h2>
                      {neg.resumen_resenas.num_resenas_analizadas ? (
                        <span className="inline-flex items-center rounded-full bg-[#1B4965]/[0.06] text-[#1B4965] border border-[#1B4965]/15 px-3 py-1 text-xs font-medium">
                          Basado en {neg.resumen_resenas.num_resenas_analizadas} opiniones
                        </span>
                      ) : null}
                    </div>
                    <p className="text-sm sm:text-[15px] text-slate-700 leading-relaxed">
                      {neg.resumen_resenas.texto}
                    </p>
                    {neg.resumen_resenas.temas && neg.resumen_resenas.temas.length > 0 && (
                      <div className="flex flex-wrap gap-2 mt-4">
                        {neg.resumen_resenas.temas.map((tema, i) => (
                          <span
                            key={i}
                            className="inline-flex items-center rounded-full bg-slate-50 text-slate-700 border border-slate-200/80 px-3 py-1 text-xs font-medium"
                          >
                            {tema}
                          </span>
                        ))}
                      </div>
                    )}
                    <div className="flex flex-wrap items-center justify-between gap-2 mt-4 pt-3 border-t border-slate-100 text-xs text-slate-500">
                      <span>
                        Síntesis editorial elaborada a partir de opiniones públicas
                        {neg.resumen_resenas.fecha ? " · Actualizado " + neg.resumen_resenas.fecha : ""}
                      </span>
                      {neg.url_google_maps && (
                        <a
                          href={neg.url_google_maps}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[#1B4965] font-semibold hover:underline"
                        >
                          Ver reseñas en Google Maps →
                        </a>
                      )}
                    </div>
                  </motion.div>
                )}
                {!neg.resumen_resenas?.texto && !neg.resenas_clientes?.length && !neg.resenas_empleados?.length && <div className="rounded-xl bg-[#1B4965]/[0.06] border border-[#1B4965]/15 px-4 py-4 text-sm text-slate-900"><strong>No hay opiniones externas detalladas en esta ficha.</strong>{neg.url_google_maps && <a href={neg.url_google_maps} target="_blank" rel="noopener noreferrer" className="block text-[#1B4965] font-semibold mt-1">Consultar ficha en Google Maps →</a>}</div>}
                {/* Client reviews */}
                {neg.resenas_clientes && neg.resenas_clientes.length > 0 && (
                  <motion.div {...fadeIn}>
                    <div className="flex items-center justify-between mb-4">
                      <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
                        <Users className="w-5 h-5 text-[#1B4965]" />
                        Opiniones de clientes
                      </h2>
                      <div className="flex items-center gap-2 text-sm">
                        {renderStars(
                          neg.resenas_clientes.reduce(
                            (acc, r) => acc + r.valoracion,
                            0
                          ) / neg.resenas_clientes.length
                        )}
                        <span className="text-muted-foreground font-medium">
                          (
                          {(
                            neg.resenas_clientes.reduce(
                              (acc, r) => acc + r.valoracion,
                              0
                            ) / neg.resenas_clientes.length
                          ).toFixed(1)}
                          )
                        </span>
                      </div>
                    </div>
                    <div className="space-y-4">
                      {neg.resenas_clientes.map((r, i) => (
                        <div
                          key={i}
                          className="bg-white rounded-xl border border-border/60 shadow-sm p-5 hover:shadow-md transition-shadow"
                        >
                          <div className="flex items-start gap-3.5">
                            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#1B4965] to-[#2a6f97] flex items-center justify-center text-white font-bold text-sm shrink-0">
                              {r.nombre.charAt(0).toUpperCase()}
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between gap-2">
                                <div>
                                  <p className="font-semibold text-foreground text-sm">
                                    {r.nombre}
                                  </p>
                                  {r.servicio && (
                                    <p className="text-xs text-muted-foreground">
                                      {r.servicio}
                                    </p>
                                  )}
                                </div>
                                {r.fecha && (
                                  <span className="text-xs text-muted-foreground shrink-0">
                                    {r.fecha}
                                  </span>
                                )}
                              </div>
                              <div className="mt-1.5">
                                {renderStars(r.valoracion, "w-3.5 h-3.5")}
                              </div>
                              <p className="text-foreground/80 text-sm mt-2.5 leading-relaxed">
                                {r.texto}
                              </p>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </motion.div>
                )}

                {/* Employee reviews */}
                {neg.resenas_empleados &&
                  neg.resenas_empleados.length > 0 && (
                    <motion.div {...fadeIn}>
                      <div className="flex items-center justify-between mb-4">
                        <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
                          <Briefcase className="w-5 h-5 text-[#1B4965]" />
                          El equipo opina
                        </h2>
                        <div className="flex items-center gap-2 text-sm">
                          {renderStars(
                            neg.resenas_empleados.reduce(
                              (acc, r) => acc + r.valoracion,
                              0
                            ) / neg.resenas_empleados.length
                          )}
                          <span className="text-muted-foreground font-medium">
                            (
                            {(
                              neg.resenas_empleados.reduce(
                                (acc, r) => acc + r.valoracion,
                                0
                              ) / neg.resenas_empleados.length
                            ).toFixed(1)}
                            )
                          </span>
                        </div>
                      </div>
                      <div className="space-y-4">
                        {neg.resenas_empleados.map((r, i) => (
                          <div
                            key={i}
                            className="bg-white rounded-xl border border-border/60 shadow-sm p-5 hover:shadow-md transition-shadow"
                          >
                            <div className="flex items-start gap-3.5">
                              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-emerald-500 to-emerald-700 flex items-center justify-center text-white font-bold text-sm shrink-0">
                                {r.nombre.charAt(0).toUpperCase()}
                              </div>
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center justify-between gap-2">
                                  <div>
                                    <p className="font-semibold text-foreground text-sm">
                                      {r.nombre}
                                    </p>
                                    <p className="text-xs text-muted-foreground">
                                      {r.cargo}
                                    </p>
                                  </div>
                                  {r.fecha && (
                                    <span className="text-xs text-muted-foreground shrink-0">
                                      {r.fecha}
                                    </span>
                                  )}
                                </div>
                                <div className="mt-1.5">
                                  {renderStars(r.valoracion, "w-3.5 h-3.5")}
                                </div>
                                <p className="text-foreground/80 text-sm mt-2.5 leading-relaxed">
                                  {r.texto}
                                </p>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </motion.div>
                  )}
              </TabsContent>

              {/* ---- TAB: Fotos y Videos ---- */}
              <TabsContent value="media" className="mt-6 space-y-8">
                {/* Photos */}
                {neg.fotos && neg.fotos.length > 0 && (
                  <motion.div {...fadeIn}>
                    <h2 className="text-lg font-bold text-foreground mb-4 flex items-center gap-2">
                      <Image className="w-5 h-5 text-[#1B4965]" />
                      Fotos
                    </h2>
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                      {neg.fotos.map((foto, i) => (
                        <button
                          key={i}
                          onClick={() => setLightboxPhoto(foto)}
                          className="relative rounded-xl overflow-hidden aspect-square group cursor-pointer border border-border/40"
                        >
                          <img
                            src={foto}
                            alt={`${neg.nombre} foto ${i + 1}`}
                            width={400}
                            height={400}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                          <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors duration-300 flex items-center justify-center">
                            <Image className="w-6 h-6 text-white opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                          </div>
                        </button>
                      ))}
                    </div>
                  </motion.div>
                )}

                {/* YouTube videos */}
                {neg.youtube_videos && neg.youtube_videos.length > 0 && (
                  <motion.div {...fadeIn}>
                    <h2 className="text-lg font-bold text-foreground mb-4 flex items-center gap-2">
                      <Play className="w-5 h-5 text-[#1B4965]" />
                      Videos
                    </h2>
                    <div className="space-y-4">
                      {neg.youtube_videos.map((url, i) => {
                        const videoId =
                          url.match(
                            /(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([^&?\s]+)/
                          )?.[1] || url;
                        return (
                          <div
                            key={i}
                            className="relative rounded-xl overflow-hidden border border-border/60 shadow-sm"
                            style={{ paddingBottom: "56.25%" }}
                          >
                            <iframe
                              src={`https://www.youtube.com/embed/${videoId}`}
                              title={`${neg.nombre} video ${i + 1}`}
                              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                              allowFullScreen
                              className="absolute inset-0 w-full h-full"
                            />
                          </div>
                        );
                      })}
                    </div>
                  </motion.div>
                )}
              </TabsContent>

              {/* ---- TAB: Presencia Digital ---- */}
              <TabsContent value="presencia" className="mt-6 space-y-8">
                {/* Citaciones */}
                {citacionesRicas.length > 0 && (
                  <motion.div {...fadeIn}>
                    <h2 className="text-lg font-bold text-foreground mb-4 flex items-center gap-2">
                      <Globe className="w-5 h-5 text-[#1B4965]" />
                      Registrado en
                    </h2>
                    <div className="space-y-3">
                      {citacionesRicas.map((dir, i) => (
                        <div
                          key={i}
                          className="bg-white rounded-xl border border-border/60 shadow-sm p-4 hover:shadow-md transition-shadow flex items-center gap-4"
                        >
                          <img
                            src={`https://www.google.com/s2/favicons?domain=${dir.dominio}&sz=32`}
                            alt={dir.nombre}
                            width={32}
                            height={32}
                            className="w-8 h-8 rounded-lg shrink-0"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2">
                              <p className="font-semibold text-foreground text-sm truncate">
                                {dir.nombre}
                              </p>
                              <Badge
                                className={`text-[10px] px-2 py-0.5 rounded-full border-0 ${
                                  dir.tipo === "premium"
                                    ? "bg-amber-100 text-amber-700"
                                    : dir.tipo === "social"
                                      ? "bg-violet-100 text-violet-700"
                                      : "bg-blue-100 text-blue-700"
                                }`}
                              >
                                {dir.tipo}
                              </Badge>
                            </div>
                            <p className="text-xs text-muted-foreground truncate">
                              {dir.dominio}
                            </p>
                          </div>
                          <a
                            href={dir.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="w-9 h-9 rounded-lg bg-gray-50 flex items-center justify-center hover:bg-gray-100 transition-colors shrink-0"
                          >
                            <ExternalLink className="w-4 h-4 text-muted-foreground" />
                          </a>
                        </div>
                      ))}
                    </div>
                  </motion.div>
                )}

                {/* Menciones en medios */}
                {neg.menciones_medios &&
                  neg.menciones_medios.length > 0 && (
                    <motion.div {...fadeIn}>
                      <h2 className="text-lg font-bold text-foreground mb-4 flex items-center gap-2">
                        <Newspaper className="w-5 h-5 text-[#1B4965]" />
                        En los medios
                      </h2>
                      <div className="space-y-3">
                        {neg.menciones_medios.map((m, i) => (
                          <a
                            key={i}
                            href={m.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="bg-white rounded-xl border border-border/60 shadow-sm p-4 hover:shadow-md transition-shadow flex items-center gap-4 group block"
                          >
                            <div className="w-10 h-10 rounded-lg bg-[#1B4965]/8 flex items-center justify-center shrink-0 group-hover:bg-[#1B4965]/15 transition-colors">
                              <Newspaper className="w-5 h-5 text-[#1B4965]" />
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider">
                                {m.medio}
                              </p>
                              <p className="font-semibold text-foreground text-sm truncate group-hover:text-[#1B4965] transition-colors">
                                {m.titulo}
                              </p>
                              {m.fecha && (
                                <p className="text-xs text-muted-foreground mt-0.5">
                                  {m.fecha}
                                </p>
                              )}
                            </div>
                            <ExternalLink className="w-4 h-4 text-muted-foreground shrink-0 group-hover:text-[#1B4965] transition-colors" />
                          </a>
                        ))}
                      </div>
                    </motion.div>
                  )}
              </TabsContent>
            </Tabs>

            <div className="mt-6">
              <EsTuNegocio
                negocio={neg}
                vecinos={vecinos}
                categoriaNombre={cat.nombre}
                barrioNombre={bar.nombre}
              />
            </div>
          </motion.div>

          {/* Contacto, siempre visible en escritorio */}
          <aside className="min-w-0">
            <div className="min-[900px]:sticky min-[900px]:top-20 space-y-3">
              <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4">
                <div className="min-h-[110px] flex flex-col items-center justify-center text-center pb-4 gap-1.5">
                  <div className="flex items-center justify-center gap-2"><CategoryIcon iconName={cat.icono} className="w-7 h-7 text-[#1B4965] shrink-0" /><h2 className="font-extrabold tracking-tight text-3xl text-slate-950 break-words">{neg.nombre}</h2></div>
                  <p className="uppercase tracking-[.15em] text-[10px] font-medium text-slate-500">{specialty}</p>
                </div>
                <div className="grid gap-2">
                {admiteLead && <LeadForm ruta={rutaFicha} categoria={neg.categoria_slug} ciudad={neg.ciudad_slug} negocio={neg.slug} />}
                  {phone && <a href={`tel:${phone}`} onClick={() => registrar("clic_telefono", rutaFicha)} className="flex items-center justify-center gap-2 bg-[#1B4965] hover:bg-[#143950] text-white rounded-xl p-3 font-semibold text-sm transition-colors"><Phone className="w-4 h-4" /> Llamar ahora <span className="ml-auto text-xs">{neg.telefono}</span></a>}
                  {canWhatsApp && <a href={`https://wa.me/${whatsappPhone}`} onClick={() => registrar("clic_whatsapp", rutaFicha)} target="_blank" rel="noopener noreferrer" className="flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl p-3 font-semibold text-sm"><MessageCircle className="w-4 h-4" /> Contactar por WhatsApp</a>}
                  {neg.web && <a href={neg.web} onClick={() => registrar("clic_web", rutaFicha)} target="_blank" rel={relWeb(neg)} className="flex items-center justify-center gap-2 border border-slate-200 hover:bg-slate-50 rounded-xl p-3 font-semibold text-sm text-slate-800"><Globe className="w-4 h-4" /> {esDestacado(neg) ? "Visitar web" : "Visitar página web"} <ExternalLink className="ml-auto w-4 h-4" /></a>}
                  {admiteLead && <button onClick={() => setShowPresupuesto(true)} className="flex items-center gap-3 border border-slate-300 bg-white hover:bg-slate-50 rounded-xl p-3 text-[#1B4965] text-left"><FileText className="w-5 h-5 shrink-0" /><span><strong className="block text-sm">Solicitar presupuesto</strong><span className="text-xs">Cuéntanos qué necesitas</span></span><ChevronRight className="ml-auto w-4 h-4" /></button>}
                </div>
                <div className="mt-5 divide-y divide-slate-100 border-t border-slate-100 text-sm">
                  {esSab ? (
                    <div className="flex gap-3 py-3">
                      <MapPin className="w-4 h-4 mt-0.5 shrink-0 text-[#1B4965]" />
                      <div>
                        <strong className="block text-slate-900">Zona de servicio</strong>
                        <p className="text-slate-600">{textoAreaServicio(neg, ciu.nombre)}</p>
                        <p className="text-xs text-slate-500 mt-1">Servicio a domicilio, sin local abierto al público.</p>
                      </div>
                    </div>
                  ) : neg.direccion ? (
                    <div className="flex gap-3 py-3"><MapPin className="w-4 h-4 mt-0.5 shrink-0 text-slate-500" /><div><strong className="block text-slate-900">Dirección</strong><p className="text-slate-600">{neg.direccion}</p></div></div>
                  ) : null}
                  {textoHorario(neg.horario) && <div className="flex gap-3 py-3"><Clock className="w-4 h-4 mt-0.5 shrink-0 text-slate-500" /><div><strong className="block text-slate-900">Horario</strong><p className="text-slate-600 whitespace-pre-line">{textoHorario(neg.horario)}</p></div></div>}
                  {neg.email && <div className="flex gap-3 py-3"><Mail className="w-4 h-4 mt-0.5 shrink-0 text-slate-500" /><div className="min-w-0"><strong className="block text-slate-900">Correo electrónico</strong><a href={`mailto:${neg.email}`} className="text-[#1B4965] break-all">{neg.email}</a></div></div>}
                  {neg.url_google_maps && <a href={neg.url_google_maps} target="_blank" rel="noopener noreferrer" className="flex gap-3 py-3 text-[#1B4965] font-medium"><ExternalLink className="w-4 h-4 mt-0.5" /> Ver ficha en Google Maps</a>}
                </div>
              </div>

              {/* Mapa: círculo de zona aproximada para SAB; chincheta solo si tiene local con coordenadas */}
              {esSab ? (
                centroAreaSab ? (
                  <div className="rounded-2xl bg-white overflow-hidden border border-slate-200 shadow-sm">
                    <h3 className="font-bold text-slate-900 px-4 py-3">Zona de servicio aproximada</h3>
                    <MapView
                      initialCenter={centroAreaSab}
                      initialZoom={11}
                      onMapReady={handleMapReady}
                      className="h-[220px]"
                    />
                    <p className="text-xs text-slate-500 px-4 py-2.5 border-t border-slate-100">
                      Cobertura aproximada de hasta {radioAreaSab} km desde {ciu.nombre} (sin dirección exacta).
                    </p>
                  </div>
                ) : null
              ) : (tieneCoordsLocal || neg.direccion) ? (
                <div className="rounded-2xl bg-white overflow-hidden border border-slate-200 shadow-sm">
                  <h3 className="font-bold text-slate-900 px-4 py-3">Ubicación</h3>
                  {tieneCoordsLocal ? (
                    <MapView
                      initialCenter={neg.coordenadas}
                      initialZoom={16}
                      onMapReady={handleMapReady}
                      className="h-[220px]"
                    />
                  ) : (
                    <div className="h-[220px] bg-gradient-to-br from-gray-50 to-gray-100 flex flex-col items-center justify-center gap-3">
                      <div className="w-12 h-12 rounded-full bg-[#1B4965]/10 flex items-center justify-center">
                        <MapPin className="w-6 h-6 text-[#1B4965]" />
                      </div>
                      <p className="text-sm text-muted-foreground text-center px-4">
                        {neg.direccion}
                      </p>
                    </div>
                  )}
                </div>
              ) : null}

              {/* Social Media Card */}
              {socialLinks.length > 0 && (
                <motion.div
                  {...fadeIn}
                  className="bg-white rounded-xl border border-border/60 shadow-sm p-5 hover:shadow-md transition-shadow"
                >
                  <h3 className="font-bold text-foreground mb-3 text-sm">
                    Redes sociales
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {socialLinks.map(([platform, url]) => {
                      const meta = socialMeta[platform];
                      if (!meta || !url) return null;
                      return (
                        <a
                          key={platform}
                          href={url}
                          target="_blank"
                          rel="noopener noreferrer"
                          title={meta.label}
                          className={`w-10 h-10 rounded-full flex items-center justify-center ${meta.bg} hover:opacity-80 transition-opacity shadow-sm`}
                        >
                          {meta.icon}
                        </a>
                      );
                    })}
                  </div>
                </motion.div>
              )}

            </div>
          </aside>
        </div>
        {(admiteLead || phone || canWhatsApp || neg.email || neg.web) && <div className="lg:hidden fixed z-40 bottom-0 inset-x-0 bg-white/95 backdrop-blur border-t border-slate-200 px-3 pt-3 pb-[max(12px,env(safe-area-inset-bottom))] flex gap-2 shadow-lg">
          {phone && <a href={`tel:${phone}`} onClick={() => registrar("clic_telefono", rutaFicha)} className="flex-1 rounded-xl bg-[#1B4965] hover:bg-[#143950] text-white py-3 flex items-center justify-center gap-1.5 font-semibold text-xs transition-colors"><Phone className="w-4 h-4" /> Llamar</a>}
          {canWhatsApp && <a href={`https://wa.me/${whatsappPhone}`} onClick={() => registrar("clic_whatsapp", rutaFicha)} target="_blank" rel="noopener noreferrer" className="flex-1 rounded-xl bg-emerald-600 text-white py-3 flex items-center justify-center gap-1.5 font-semibold text-xs"><MessageCircle className="w-4 h-4" /> WhatsApp</a>}
          {admiteLead && <button onClick={() => setShowPresupuesto(true)} className="flex-1 rounded-xl border border-slate-300 bg-white text-[#1B4965] py-3 flex items-center justify-center gap-1.5 font-semibold text-xs"><FileText className="w-4 h-4" /> Presupuesto</button>}
          {!admiteLead && !phone && !canWhatsApp && neg.email && <a href={`mailto:${neg.email}`} className="flex-1 rounded-xl border border-slate-200 text-slate-800 py-3 flex items-center justify-center gap-1.5 font-semibold text-xs"><Mail className="w-4 h-4" /> Email</a>}
          {!phone && !canWhatsApp && neg.web && <a href={neg.web} onClick={() => registrar("clic_web", rutaFicha)} target="_blank" rel={relWeb(neg)} className="flex-1 rounded-xl bg-[#1B4965] hover:bg-[#143950] text-white py-3 text-center text-sm font-semibold">Visitar web</a>}
        </div>}

        {/* ============================================================ */}
        {/*  4. BACK LINK                                                */}
        {/* ============================================================ */}
        <motion.div {...fadeIn} className="mt-12">
          <Link
            href={`/${cat.slug}/${ciu.slug}/${bar.slug}`}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#1B4965] hover:underline group"
          >
            <ArrowLeft className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform" />
            Ver todos los {cat.nombre.toLowerCase()} en {bar.nombre}
          </Link>
        </motion.div>
      </section>

      {/* ============================================================ */}
      {/*  5. PHOTO LIGHTBOX DIALOG                                    */}
      {/* ============================================================ */}
      <Dialog
        open={!!lightboxPhoto}
        onOpenChange={() => setLightboxPhoto(null)}
      >
        <DialogContent className="sm:max-w-3xl p-2 bg-black/95 border-0">
          <DialogHeader className="sr-only">
            <DialogTitle>Foto de {neg.nombre}</DialogTitle>
            <DialogDescription>Vista ampliada de la foto</DialogDescription>
          </DialogHeader>
          {lightboxPhoto && (
            <div>
              <img src={lightboxPhoto} alt={altDe(lightboxPhoto, photos.indexOf(lightboxPhoto))} width={1200} height={800} className="w-full h-auto max-h-[72vh] object-contain rounded-lg" />
              {photos.length > 1 && <div className="flex items-center justify-between p-2 text-white">
                <button type="button" aria-label="Foto anterior" onClick={() => showPhoto((photos.indexOf(lightboxPhoto) - 1 + photos.length) % photos.length)} className="p-3"><ChevronLeft /></button>
                <span>{photos.indexOf(lightboxPhoto)+1} / {photos.length}{illustrative ? " · Imágenes de inspiración" : ""}</span>
                <button type="button" aria-label="Foto siguiente" onClick={() => showPhoto((photos.indexOf(lightboxPhoto)+1) % photos.length)} className="p-3"><ChevronRight /></button>
              </div>}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* ============================================================ */}
      {/*  6. PRESUPUESTO DIALOG                                       */}
      {/* ============================================================ */}
      <Dialog open={admiteLead && showPresupuesto} onOpenChange={setShowPresupuesto}>
        <DialogContent className="sm:max-w-md max-h-[90dvh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Pedir presupuesto</DialogTitle>
            <DialogDescription>
              {admiteLead ? "Solicita ayuda gratuita a Visto en Maps para gestionar tu presupuesto, o contacta directamente con el profesional." : <>Contacta con {neg.nombre} para solicitar un presupuesto sin compromiso.</>}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium text-foreground">
                Nombre <span className="text-destructive">*</span>
              </label>
              <input
                type="text"
                value={formData.nombre}
                onChange={(e) =>
                  setFormData({ ...formData, nombre: e.target.value })
                }
                placeholder="Tu nombre"
                className="mt-1 w-full text-sm bg-secondary border border-border rounded-xl px-3 py-2.5 text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-[#1B4965]"
              />
              {formErrors.nombre && (
                <p className="text-xs text-destructive mt-1">
                  {formErrors.nombre}
                </p>
              )}
            </div>

            <div>
              <label className="text-sm font-medium text-foreground">
                Telefono <span className="text-destructive">*</span>
              </label>
              <input
                type="tel"
                value={formData.telefono}
                onChange={(e) =>
                  setFormData({ ...formData, telefono: e.target.value })
                }
                placeholder="Tu telefono de contacto"
                className="mt-1 w-full text-sm bg-secondary border border-border rounded-xl px-3 py-2.5 text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-[#1B4965]"
              />
              {formErrors.telefono && (
                <p className="text-xs text-destructive mt-1">
                  {formErrors.telefono}
                </p>
              )}
            </div>

            <div>
              <label className="text-sm font-medium text-foreground">
                Email
              </label>
              <input
                type="email"
                value={formData.email}
                onChange={(e) =>
                  setFormData({ ...formData, email: e.target.value })
                }
                placeholder={admiteLead ? "Correo para gestionar tu solicitud" : "tu@email.com (opcional)"}
                className="mt-1 w-full text-sm bg-secondary border border-border rounded-xl px-3 py-2.5 text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-[#1B4965]"
              />
            </div>

            {formErrors.email && <p className="text-xs text-destructive">{formErrors.email}</p>}
            <div>
              <label className="text-sm font-medium text-foreground">
                Describe el servicio que necesitas{" "}
                <span className="text-destructive">*</span>
              </label>
              <textarea
                value={formData.descripcion}
                onChange={(e) =>
                  setFormData({ ...formData, descripcion: e.target.value })
                }
                placeholder={"Describe qué necesitas y cuándo. No incluyas datos sensibles."}
                maxLength={2000}
                rows={3}
                className="mt-1 w-full text-sm bg-secondary border border-border rounded-xl px-3 py-2.5 text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-[#1B4965] resize-none"
              />
              {formErrors.descripcion && (
                <p className="text-xs text-destructive mt-1">
                  {formErrors.descripcion}
                </p>
              )}
            </div>

            <div>
              <label className="text-sm font-medium text-foreground">
                Horario preferido de contacto
              </label>
              <select
                value={formData.horario_contacto}
                onChange={(e) =>
                  setFormData({ ...formData, horario_contacto: e.target.value })
                }
                className="mt-1 w-full text-sm bg-secondary border border-border rounded-xl px-3 py-2.5 text-foreground focus:outline-none focus:ring-2 focus:ring-[#1B4965]"
              >
                <option value="">Sin preferencia</option>
                <option value="Mananas (9:00-13:00)">
                  Mananas (9:00-13:00)
                </option>
                <option value="Tardes (13:00-18:00)">
                  Tardes (13:00-18:00)
                </option>
                <option value="Noches (18:00-21:00)">
                  Noches (18:00-21:00)
                </option>
                <option value="Cualquier hora">Cualquier hora</option>
              </select>
            </div>

            {admiteLead && <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
              <p className="text-sm font-bold text-[#1B4965]">Gestionar mi presupuesto gratis</p>
              <p className="text-xs text-slate-700">El equipo de Visto en Maps recibirá tu solicitud y te contactará. No se enviará a empresas sin tu autorización adicional.</p>
              <div aria-hidden="true" className="hidden"><input tabIndex={-1} autoComplete="off" value={trampaLead} onChange={e => setTrampaLead(e.target.value)} /></div>
              <label className="flex items-start gap-2 text-xs text-slate-800">
                <input type="checkbox" className="mt-0.5" checked={consentimientoLead} onChange={e => setConsentimientoLead(e.target.checked)} />
                <span>Solicito que Visto en Maps gestione mi petición y me contacte. He leído la <a href="/privacidad" target="_blank" rel="noopener noreferrer" className="underline">política de privacidad</a>.</span>
              </label>
              <button type="button" onClick={handleLead} disabled={enviandoLead || !consentimientoLead} className="w-full rounded-xl bg-[#1B4965] hover:bg-[#143950] disabled:opacity-50 py-3 px-4 font-bold text-white text-sm">{enviandoLead ? "Enviando…" : "Enviar solicitud a Visto en Maps"}</button>
            </div>}
            {(canWhatsApp || neg.email) && <p className="text-xs text-muted-foreground">O contacta directamente con el negocio:</p>}
            <div className="flex flex-col sm:flex-row gap-2 pt-2">
              {canWhatsApp && <button
                onClick={handleWhatsApp}
                className="flex-1 flex items-center justify-center gap-2 bg-emerald-600 text-white font-semibold py-2.5 rounded-xl hover:bg-emerald-700 transition-colors text-sm"
              >
                <MessageCircle className="w-4 h-4" />
                Enviar por WhatsApp
              </button>}
              {neg.email && <button
                onClick={handleEmail}
                className="flex-1 flex items-center justify-center gap-2 bg-[#1B4965] text-white font-semibold py-2.5 rounded-xl hover:bg-[#15384e] transition-colors text-sm"
              >
                <Mail className="w-4 h-4" />
                Enviar por Email
              </button>}
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Footer />
    </div>
  );
}

function normUbic(t: string) { return t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toLowerCase(); }
function ubicacionTexto(ciudad: string, provincia?: string | null) {
  if (!provincia || normUbic(ciudad) === normUbic(provincia)) return ciudad;
  return `${ciudad}, ${provincia}`;
}
