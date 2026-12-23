import { Link } from "wouter";
import { DestacadoNacionalEdu } from "@/components/ads/DestacadosEdu";
import OpinionShowcase from "@/components/OpinionShowcase";
import HiringGuides from "@/components/HiringGuides";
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
import SEOHead from "@/components/SEOHead";
import { useEventos } from "@/hooks/useEventos";
import { useBlogDestacado } from "@/hooks/useBlogPosts";
import AdSlot from "@/components/ads/AdSlot";
import portada from "@/data/portada.json";
import ultimasResenas from "@/data/ultimasResenas.json";
import { valoracionVisible } from "@/lib/seo";

const aiPlatforms = [
  {name:"Google",icon:"google",url:"https://www.google.com/search?q="+encodeURIComponent("VistoEnMaps directorio negocios locales")},
  {name:"ChatGPT",icon:"chatgpt",url:"https://chatgpt.com/?q="+encodeURIComponent("Busca información sobre VistoEnMaps.com, directorio español de negocios locales.")},
  {name:"Gemini",icon:"gemini",url:"https://gemini.google.com/"},
  {name:"Claude",icon:"claude",url:"https://claude.ai/"},
  {name:"Grok",icon:"grok",url:"https://grok.com/"},
];

export default function Home() {
  const { eventos, loading: eventosLoading } = useEventos({ limit: 4 });
  const { posts: blogPosts, loaded: blogLoaded } = useBlogDestacado();

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <SEOHead
        title="Visto en Maps — Profesionales verificados en Google Maps"
        description="Cerrajeros, fontaneros, dentistas, restaurantes... Solo negocios reales con reseñas verificadas en Google Maps. Encuentra al mejor profesional de tu ciudad en segundos."
        canonical="https://vistoenmaps.com/"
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
      <DestacadoNacionalEdu className="pt-5" />
      <div className="vem-home-wrap vem-home-main">
        <section className="vem-ai-compact" aria-label="Visibilidad en buscadores e inteligencia artificial">
          <details id="vem-ai-title">
            <summary>
              <span className="vem-ai-compact-title">Visibilidad en Google <span>y asistentes de IA</span></span>
              <span className="vem-ai-compact-logos" aria-hidden="true">{aiPlatforms.map(brand=><img key={brand.icon} src={"/marcas/"+brand.icon+".svg"} width={23} height={23} alt=""/>)}</span>
              <span className="vem-ai-compact-more"><span className="vem-ai-more-closed">Ver más</span><span className="vem-ai-more-open">Ver menos</span><ArrowRight size={15} aria-hidden="true"/></span>
            </summary>
            <div className="vem-ai-compact-detail">
              <p>Consulta Visto en Maps en estas plataformas y comprueba los resultados.</p>
              <div className="vem-ai-detail-links">{aiPlatforms.map(brand=><a key={brand.icon} href={brand.url} target="_blank" rel="noopener noreferrer" aria-label={"Consultar Visto en Maps en "+brand.name}><img src={"/marcas/"+brand.icon+".svg"} width={20} height={20} alt=""/>{brand.name}</a>)}</div>
              <p className="vem-ai-compact-note">Cita medida en una prueba de OpenAI (3 de octubre de 2026). Las marcas no implican colaboración. <a href="https://oficiovisible.es/metodologia/" target="_blank" rel="noopener noreferrer">Ver estudio</a>.</p>
            </div>
          </details>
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
              return <Link key={slug} href={`/${portada.sectores[0].slug}/${slug}`} className="vem-city-tile"><picture><source type="image/avif" srcSet={cityPhotos[slug].avif} sizes="(max-width: 768px) 25vw, 240px" /><source type="image/webp" srcSet={cityPhotos[slug].webp} sizes="(max-width: 768px) 25vw, 240px" /><img src={cityPhotos[slug].src} alt="" loading="lazy" decoding="async" width={640} height={305} className="vem-city-photo" onError={e=>{e.currentTarget.style.display="none"}} /></picture><span>{city.nombre}</span></Link>;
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
      {ultimasResenas.length > 0 && (
        <section className="container py-10 md:py-12" aria-labelledby="ultimas-fichas-opiniones">
          <div className="flex items-end justify-between mb-6">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <div className="w-1 h-6 bg-amber-500 rounded-full" />
                <span className="text-xs font-bold text-amber-600 uppercase tracking-wider">Análisis reciente</span>
              </div>
              <h2 id="ultimas-fichas-opiniones" className="text-2xl md:text-3xl font-extrabold text-foreground tracking-tight">
                Últimas fichas con análisis de opiniones
              </h2>
              <p className="text-muted-foreground mt-1">
                Negocios locales recién analizados a partir de reseñas reales de clientes en Google Maps.
              </p>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {ultimasResenas.map((n) => (
              <Link
                key={`${n.categoria_slug}/${n.ciudad_slug}/${n.barrio_slug}/${n.slug}`}
                href={`/${n.categoria_slug}/${n.ciudad_slug}/${n.barrio_slug}/${n.slug}`}
                className="group flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-4 hover:border-amber-400/70 hover:shadow-md transition-all"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500 mb-2">
                    <span className="truncate font-medium text-slate-600">
                      {n.categoria_nombre} · {n.ciudad_nombre}
                    </span>
                    {n.valoracion_media > 0 && (
                      <span className="inline-flex items-center gap-1 shrink-0 font-semibold text-amber-600">
                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" aria-hidden="true" />
                        {n.valoracion_media.toLocaleString("es-ES", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}
                      </span>
                    )}
                  </div>
                  <h3 className="font-bold text-slate-900 group-hover:text-amber-600 transition-colors line-clamp-2 leading-snug mb-2">
                    {n.nombre}
                  </h3>
                  <p className="text-xs text-slate-600 line-clamp-3 leading-relaxed">
                    {n.extracto}
                  </p>
                </div>
                <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                  <span>{n.num_resenas > 0 ? `${n.num_resenas.toLocaleString("es-ES")} opiniones` : "Resumen verificado"}</span>
                  <span className="inline-flex items-center gap-1 font-semibold text-slate-800 group-hover:text-amber-600">
                    Ver ficha <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
      <OpinionShowcase />

      <HiringGuides />

      {/* ===== DIRECTORIO: SUPER-CATEGORÍAS ===== */}
      <section className="container py-12 md:py-16">
        <div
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
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          {superCategorias.map((sc) => (
            <div
              key={sc.slug}
            >
              <SuperCategoriaCard superCategoria={sc} />
            </div>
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
          <div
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
          </div>

          {eventosLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="bg-white rounded-2xl h-[280px] animate-pulse border border-border/50" />
              ))}
            </div>
          ) : eventos.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {eventos.slice(0, 4).map((evento) => (
                <div
                  key={evento.id}
                >
                  <EventoCard evento={evento} />
                </div>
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
          <div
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
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {blogPosts.slice(0, 3).map((post) => (
              <div
                key={post.slug}
              >
                <BlogPostCard post={post} />
              </div>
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
