import { Link } from "wouter";
import { MapPin, ArrowRight, CheckCircle2, Clock, Shield, Star, Eye, Calendar, Newspaper, Store, Layers, Home as House, Wrench, KeyRound, Building2, Sparkles, PaintRoller, UtensilsCrossed, Phone, Users } from "lucide-react";
import "./home-mockup.css";
import { cityPhotos } from "./home-city-illustrations";
import { superCategorias } from "@/data/superCategorias";
import { categorias } from "@/data";
import resumen from "@/data/resumen.json";
import SuperCategoriaCard from "@/components/SuperCategoriaCard";
import EventoCard from "@/components/EventoCard";
import BlogPostCard from "@/components/BlogPostCard";
import SearchBar from "@/components/SearchBar";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import EyeLogo from "@/components/EyeLogo";
import { motion } from "framer-motion";
import SEOHead from "@/components/SEOHead";
import { useEventos } from "@/hooks/useEventos";
import { useBlogDestacado } from "@/hooks/useBlogPosts";
import AdSlot from "@/components/ads/AdSlot";
import portada from "@/data/portada.json";
import { valoracionVisible } from "@/lib/seo";

export default function Home() {
  const { eventos, loading: eventosLoading } = useEventos({ limit: 4 });
  const { posts: blogPosts, loaded: blogLoaded } = useBlogDestacado();

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <SEOHead
        title="Visto en Maps — Profesionales verificados en Google Maps"
        description="Cerrajeros, fontaneros, dentistas, restaurantes... Solo negocios reales con reseñas verificadas en Google Maps. Encuentra al mejor profesional de tu ciudad en segundos."
        canonical="https://vistoenmaps.com"
      />
      <Header variant="home" />

      <section className="vem-home-hero">
        <svg className="vem-home-map" viewBox="0 0 500 260" aria-hidden="true">
          <g fill="none" stroke="#34779d" strokeWidth="2.5">
            <path d="M-20 35 75 20 145 70 245 45 300 92 390 20 520 45M-10 115 80 75 170 130 260 107 340 145 520 105M-10 210 95 165 195 210 270 175 370 220 520 155M40 -10 95 80 70 170 120 275M170 -10 145 70 170 130 195 210 210 275M290 -10 245 45 260 107 270 175 330 275M430 -10 390 20 340 145 370 220 390 275"/>
            <path d="M-20 160 110 110 230 160 340 85 520 230M120 -10 220 80 310 120 410 200 500 260" strokeWidth="5"/>
          </g>
          <ellipse cx="360" cy="155" rx="38" ry="12" fill="#ff8a00" opacity=".18"/><ellipse cx="360" cy="155" rx="24" ry="8" fill="#ff8a00" opacity=".3"/>
          <path d="M360 82c-17 0-30 13-30 29 0 20 30 48 30 48s30-28 30-48c0-16-13-29-30-29Z" fill="#ff920e"/><circle cx="360" cy="110" r="11" fill="#16415d"/>
        </svg>
        <div className="vem-home-wrap vem-hero-inner">
          <div className="vem-home-intro">
            <div className="vem-hero-logo"><EyeLogo size={86}/></div>
            <div><h1>Encuentra al profesional <span>que necesitas hoy</span></h1>
              <p>Reunimos negocios reales de toda España, con sus datos principales: valoración, teléfono y horario.</p></div>
          </div>
          <SearchBar variant="landing" />
        </div>
      </section>
      <div className="vem-home-wrap vem-home-main">
        <section className="vem-ai-strip" aria-labelledby="vem-ai-title">
          <h2 id="vem-ai-title">Visibilidad en buscadores e inteligencia artificial</h2>
          <p>Comprueba cómo aparece Visto en Maps en las plataformas que utilizan tus clientes.</p>
          <div className="vem-ai-brands">
            {[
              {name:"Gemini",icon:"gemini",url:"https://gemini.google.com/"},
              {name:"Claude",icon:"claude",url:"https://claude.ai/"},
              {name:"ChatGPT",icon:"chatgpt",url:"https://chatgpt.com/?q="+encodeURIComponent("Busca información sobre VistoEnMaps.com, directorio español de negocios locales.")},
              {name:"Google",icon:"google",url:"https://www.google.com/search?q="+encodeURIComponent("VistoEnMaps directorio negocios locales")},
            ].map(brand=><a key={brand.name} href={brand.url} target="_blank" rel="noopener noreferrer" aria-label={"Consultar Visto en Maps en "+brand.name}><img src={"/marcas/"+brand.icon+".svg"} width={30} height={30} alt="" loading="lazy"/><span>{brand.name}</span></a>)}
          </div>
          <p className="vem-ai-note">VistoEnMaps.com fue citado en 7 de 240 respuestas de una prueba de búsqueda con IA de OpenAI. <a href="https://oficiovisible.es/metodologia/" target="_blank" rel="noopener noreferrer">Ver estudio (3 de octubre de 2026)</a>. Las marcas no implican colaboración ni recomendación oficial.</p>
        </section>
        <section id="categorias-populares" className="vem-home-section">
          <h2>Categorías populares</h2>
          <div className="vem-category-grid">
            {[
              {slug:"reformas",name:"Reformas",icon:House},
              {slug:"fontaneros",name:"Fontaneros",icon:Wrench},
              {slug:"cerrajeros",name:"Cerrajeros",icon:KeyRound},
              {slug:"inmobiliarias",name:"Inmobiliarias",icon:Building2},
              {slug:"limpieza",name:"Limpieza",icon:Sparkles},
              {slug:"pintores",name:"Pintores",icon:PaintRoller},
              {slug:"restaurantes",name:"Restaurantes",icon:UtensilsCrossed},
            ].map(c=><Link className="vem-category-tile" key={c.slug} href={"/"+c.slug}><c.icon aria-hidden="true"/><span>{c.name}</span></Link>)}
          </div>
        </section>
        <div className="mb-5"><AdSlot slot="home-principal" /></div>
        <section className="vem-home-stats" aria-label="El directorio en cifras">
          {[
            {icon:Store,n:portada.cifras.negocios.toLocaleString("es-ES",{useGrouping:"always"} as Intl.NumberFormatOptions),label:"negocios"},
            {icon:MapPin,n:portada.cifras.ciudades.toLocaleString("es-ES",{useGrouping:"always"} as Intl.NumberFormatOptions),label:"ciudades"},
            {icon:Layers,n:portada.cifras.sectores.toLocaleString("es-ES"),label:"sectores"},
            {icon:Star,n:(portada.cifras.opiniones/1000000).toLocaleString("es-ES",{maximumFractionDigits:1})+" M",label:"opiniones"},
          ].map(v=><div key={v.label}><v.icon aria-hidden="true"/><strong>{v.n}</strong><span>{v.label}</span></div>)}
        </section>
        <section className="vem-home-section">
          <h2>Ciudades destacadas</h2>
          <div className="vem-city-grid">
            {["madrid","barcelona","valencia","malaga","sevilla","zaragoza","alicante","granada"].map((slug)=>{
              const city=portada.ciudades.find(c=>c.slug===slug);
              if(!city)return null;
              return <Link key={slug} href={`/${portada.sectores[0].slug}/${slug}`} className="vem-city-tile" ><img src={cityPhotos[slug].src} alt="" loading="lazy" decoding="async" width={960} height={540} className="vem-city-photo" onError={e=>{e.currentTarget.style.display="none"}}/><span>{city.nombre}</span></Link>;
            })}
          </div>
          <details className="vem-city-credits"><summary>Créditos de las fotografías</summary><p>Fotografías de Wikimedia Commons, adaptadas al encuadre de las tarjetas.</p><ul>{Object.entries(cityPhotos).map(([slug,p])=><li key={slug}><a href={p.source} target="_blank" rel="noopener noreferrer">{portada.ciudades.find(c=>c.slug===slug)?.nombre||slug}: {p.author}</a> · <a href={p.licenseUrl} target="_blank" rel="noopener noreferrer">{p.license}</a></li>)}</ul></details>
        </section>
        <section className="vem-home-section">
          <h2>¿Por qué usar Visto en Maps?</h2>
          <div className="vem-trust-grid">
            {[
              {icon:Shield,title:"Fichas reales",desc:"Negocios con información procedente de Google Maps."},
              {icon:Phone,title:"Contacto directo",desc:"Llama, escribe o visita su web sin complicaciones."},
              {icon:Users,title:"Sin intermediarios",desc:"Conecta directamente con el profesional."}
            ].map(v=><article key={v.title}><v.icon aria-hidden="true"/><h3>{v.title}</h3><p>{v.desc}</p></article>)}
          </div>
        </section>
        <section className="vem-home-claim">
          <Store aria-hidden="true"/><div><h2>¿Tienes un negocio?</h2><p>Gana visibilidad en Visto en Maps y llega a más clientes de tu zona.</p></div>
          <Link href="/alta">Reclamar mi ficha <ArrowRight aria-hidden="true"/></Link>
        </section>
      </div>
      <div className="border-t border-slate-100 mt-5" id="mas-directorio">
      {/*
        PRUEBA SOCIAL. Yelp y Habitissimo enseñan opiniones reales con nombre;
        nosotros teniamos 7,9 millones de opiniones y no mostrabamos ninguna.
        Aqui van negocios reales con MUCHAS opiniones y nota alta, de sectores y
        ciudades distintas, enlazados a su ficha.
      */}
      <section className="container py-10 md:py-14">
        <div className="flex items-end justify-between gap-4 mb-5">
          <div>
            <h2 className="text-2xl md:text-3xl font-extrabold text-foreground">
              Negocios con miles de opiniones detrás
            </h2>
            <p className="text-sm text-muted-foreground mt-1">
              Ordenamos por valoración teniendo en cuenta cuánta gente ha opinado.{" "}
              <Link href="/criterios" className="text-primary font-semibold hover:underline">
                Cómo lo hacemos
              </Link>
            </p>
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {portada.destacados.map((n: any) => (
            <Link
              key={n.slug}
              href={`/${n.categoria_slug}/${n.ciudad_slug}/${n.barrio_slug}/${n.slug}`}
              className="group rounded-2xl border border-border/60 bg-white p-4 hover:border-primary/40 hover:shadow-sm transition-all"
            >
              <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-accent">
                <MapPin className="w-3 h-3" />
                {n.ciudad_nombre}
              </div>
              <p className="mt-1.5 font-bold text-foreground leading-snug group-hover:text-primary transition-colors">
                {n.nombre}
              </p>
              {valoracionVisible(n.valoracion_media, n.num_resenas) && (
              <div className="mt-2 flex items-center gap-2 text-sm">
                <span className="inline-flex items-center gap-1 font-semibold text-foreground">
                  <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                  {String(n.valoracion_media).replace(".", ",")}
                </span>
                <span className="text-muted-foreground text-xs">
                  {new Intl.NumberFormat("es-ES", { useGrouping: "always" } as Intl.NumberFormatOptions).format(n.num_resenas)} opiniones en Google Maps
                </span>
              </div>
              )}
              <p className="mt-2 text-xs text-muted-foreground">{n.categoria_nombre}</p>
            </Link>
          ))}
        </div>
      </section>

      {/*
        ANTES DE CONTRATAR. Las 105 guias nuevas no se enlazaban desde la
        portada, asi que casi nadie iba a llegar a ellas.
      */}
      <section className="bg-white border-y border-border/60">
        <div className="container py-10 md:py-14">
          <h2 className="text-2xl md:text-3xl font-extrabold text-foreground">
            Antes de llamar, infórmate
          </h2>
          <p className="text-sm text-muted-foreground mt-1 max-w-2xl">
            Cuántos profesionales hay en tu ciudad, cuántos atienden urgencias, qué
            preguntar por teléfono y cómo detectar que te están clavando.
          </p>
          <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {portada.guias.map((g: any) => (
              <Link
                key={g.slug}
                href={`/precios/${g.slug}`}
                className="group rounded-2xl border border-border/60 p-4 hover:border-primary/40 transition-all"
              >
                <p className="font-bold text-foreground group-hover:text-primary transition-colors">
                  {g.categoria_nombre} en {g.ciudad_nombre}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {new Intl.NumberFormat("es-ES", { useGrouping: "always" } as Intl.NumberFormatOptions).format(g.total)} profesionales
                </p>
                {g.urgencias > 0 && (
                  <p className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-accent">
                    <Clock className="w-3 h-3" />
                    {g.urgencias} atienden 24 horas
                  </p>
                )}
              </Link>
            ))}
          </div>
          <Link
            href="/precios"
            className="mt-5 inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline"
          >
            Ver las {portada.guias.length > 0 ? "105" : ""} guías
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>

      {/* ===== DIRECTORIO: SUPER-CATEGORÍAS ===== */}
      <section className="container py-12 md:py-16">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.4 }}
          className="flex items-end justify-between mb-8"
        >
          <div>
            <div className="flex items-center gap-2 mb-2">
              <div className="w-1 h-6 bg-accent rounded-full" />
              <span className="text-xs font-bold text-accent uppercase tracking-wider">Directorio</span>
            </div>
            <h2 className="text-2xl md:text-3xl font-extrabold text-foreground tracking-tight">
              ¿Qué necesitas hoy?
            </h2>
            <p className="text-muted-foreground mt-1">
              Elige categoría, tu ciudad y contacta directamente. Así de fácil.
            </p>
          </div>
        </motion.div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          {superCategorias.map((sc, index) => (
            <motion.div
              key={sc.slug}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-30px" }}
              transition={{ duration: 0.4, delay: index * 0.08 }}
            >
              <SuperCategoriaCard superCategoria={sc} />
            </motion.div>
          ))}
        </div>
      </section>

      {/* ===== AD SLOT: after directorio ===== */}
      <div className="container pb-4">
        <AdSlot slot="home-after-directorio" />
      </div>

      {/* ===== EVENTOS PREVIEW ===== */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-[#fafaf7] via-purple-500/[0.03] to-[#fafaf7]" />
        <div className="relative container py-12 md:py-16">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.4 }}
            className="flex items-end justify-between mb-8"
          >
            <div>
              <div className="flex items-center gap-2 mb-2">
                <div className="w-1 h-6 bg-purple-500 rounded-full" />
                <span className="text-xs font-bold text-purple-500 uppercase tracking-wider">Eventos</span>
              </div>
              <h2 className="text-2xl md:text-3xl font-extrabold text-foreground tracking-tight">
                No te lo pierdas
              </h2>
              <p className="text-muted-foreground mt-1">
                Conciertos, deporte y planes que se agotan. Mira qué hay cerca de ti.
              </p>
            </div>
            <Link
              href="/eventos"
              className="hidden sm:flex items-center gap-1.5 text-sm font-semibold text-purple-500 hover:text-purple-600 transition-colors"
            >
              Ver todos
              <ArrowRight className="w-4 h-4" />
            </Link>
          </motion.div>

          {eventosLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="bg-white rounded-2xl h-[280px] animate-pulse border border-border/50" />
              ))}
            </div>
          ) : eventos.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {eventos.slice(0, 4).map((evento, i) => (
                <motion.div
                  key={evento.id}
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.4, delay: i * 0.08 }}
                >
                  <EventoCard evento={evento} />
                </motion.div>
              ))}
            </div>
          ) : (
            <div className="text-center py-12">
              <Calendar className="w-10 h-10 text-purple-300 mx-auto mb-3" />
              <p className="text-muted-foreground text-sm">Cargando los próximos eventos...</p>
            </div>
          )}

          <div className="flex sm:hidden justify-center mt-6">
            <Link
              href="/eventos"
              className="inline-flex items-center gap-2 text-sm font-semibold text-purple-500 hover:text-purple-600 transition-colors"
            >
              Ver todos los eventos
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* ===== AD SLOT: after eventos ===== */}
      <div className="container pb-4">
        <AdSlot slot="home-after-eventos" />
      </div>

      {/* ===== BLOG PREVIEW ===== */}
      {blogLoaded && blogPosts.length > 0 && (
        <section className="container py-12 md:py-16">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.4 }}
            className="flex items-end justify-between mb-8"
          >
            <div>
              <div className="flex items-center gap-2 mb-2">
                <div className="w-1 h-6 bg-amber-500 rounded-full" />
                <span className="text-xs font-bold text-amber-500 uppercase tracking-wider">Blog</span>
              </div>
              <h2 className="text-2xl md:text-3xl font-extrabold text-foreground tracking-tight">
                Los mejores de tu ciudad
              </h2>
              <p className="text-muted-foreground mt-1">
                Ordenados por las valoraciones publicadas en Google Maps, ponderando el número de opiniones.
              </p>
            </div>
            <Link
              href="/blog"
              className="hidden sm:flex items-center gap-1.5 text-sm font-semibold text-amber-500 hover:text-amber-600 transition-colors"
            >
              Ver todos
              <ArrowRight className="w-4 h-4" />
            </Link>
          </motion.div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {blogPosts.slice(0, 3).map((post, i) => (
              <motion.div
                key={post.slug}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.4, delay: i * 0.08 }}
              >
                <BlogPostCard post={post} />
              </motion.div>
            ))}
          </div>

          <div className="flex sm:hidden justify-center mt-6">
            <Link
              href="/blog"
              className="inline-flex items-center gap-2 text-sm font-semibold text-amber-500 hover:text-amber-600 transition-colors"
            >
              Ver todos los artículos
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </section>
      )}

      {/* ===== AD SLOT: before trust ===== */}
      <div className="container pb-4">
        <AdSlot slot="home-before-trust" />
      </div>

      </div>
      <Footer />
    </div>
  );
}
