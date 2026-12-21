import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation } from "wouter";
import { ArrowLeft, ArrowRight, CheckCircle2, MapPin, Search, Store } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import SEOHead from "@/components/SEOHead";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { categorias, ciudades, getCategoria, getCiudad } from "@/data";
import { useAuth } from "@/context/AuthContext";
import { supabase } from "@/lib/supabase";
import { filasAprobadas } from "@/hooks/useSupabaseNegocios";
import {
  barrioOrCentro,
  buscarEnIndice,
  fichaReclamable,
  parseGoogleMapsUrl,
  slugAlta,
  slugify,
  verificacionDominio,
  type FichaIndice,
} from "@/lib/alta";
import { toast } from "sonner";
import PlanDestacado from "@/components/PlanDestacado";
import { registrar } from "@/lib/metricas";
import { atribucionDeEnvio } from "@/lib/atribucion";

type Paso = "buscar" | "formulario" | "listo";

function nombreCiudad(slug: string): string {
  return getCiudad(slug)?.nombre || slug.replace(/-/g, " ");
}

export default function AltaPage() {
  const { user, isAuthenticated } = useAuth();
  const [, setLocation] = useLocation();
  const [paso, setPaso] = useState<Paso>("buscar");
  const [indice, setIndice] = useState<FichaIndice[]>([]);
  const [cargandoIndice, setCargandoIndice] = useState(true);
  const [qNombre, setQNombre] = useState("");
  const [qCiudad, setQCiudad] = useState("");
  const [modo, setModo] = useState<"alta" | "reclamacion">("alta");
  const [ficha, setFicha] = useState<FichaIndice | null>(null);

  const [nombre, setNombre] = useState("");
  const [categoria, setCategoria] = useState("");
  const [ciudad, setCiudad] = useState("");
  const [direccion, setDireccion] = useState("");
  const [telefono, setTelefono] = useState("");
  const [web, setWeb] = useState("");
  const [mapsUrl, setMapsUrl] = useState("");
  const [mapsNota, setMapsNota] = useState("");
  const [lat, setLat] = useState<number | undefined>();
  const [lng, setLng] = useState<number | undefined>();
  const [placeId, setPlaceId] = useState<string | undefined>();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [avisoEmail, setAvisoEmail] = useState(false);
  const reclamacionAplicada = useRef(false);

  useEffect(() => {
    let vivo = true;
    Promise.all([
      fetch("/datos/indice-alta.json").then((r) => (r.ok ? r.json() : [])),
      filasAprobadas(),
    ])
      .then(([json, filas]) => {
        if (!vivo) return;
        const base: FichaIndice[] = Array.isArray(json) ? json : [];
        const claves = new Set(base.map((f) => `${f.s}__${f.c}`));
        for (const sn of filas) {
          const clave = `${sn.slug}__${sn.categoria_slug}`;
          if (!sn.nombre || !sn.slug || claves.has(clave)) continue;
          claves.add(clave);
          base.push({
            n: sn.nombre,
            s: sn.slug,
            c: sn.categoria_slug,
            i: sn.ciudad_slug,
            b: sn.barrio_slug || "centro",
          });
        }
        setIndice(base);
      })
      .catch(() => {
        if (vivo) toast.error("No hemos podido cargar el directorio. Recarga la página.");
      })
      .finally(() => {
        if (vivo) setCargandoIndice(false);
      });
    return () => {
      vivo = false;
    };
  }, []);

  useEffect(() => {
    if (reclamacionAplicada.current || cargandoIndice) return;
    const params = new URLSearchParams(window.location.search);
    const fichaUrl = fichaReclamable(indice, params.get("reclamar"), params.get("categoria"));
    if (!fichaUrl) return;
    reclamacionAplicada.current = true;
    abrirReclamacion(fichaUrl);
  }, [cargandoIndice, indice]);

  const resultados = useMemo(
    () => buscarEnIndice(indice, qNombre, qCiudad, 12),
    [indice, qNombre, qCiudad],
  );

  const ciudadSlug = useMemo(() => {
    const escrito = ciudad.trim();
    const porNombre = ciudades.find(
      (c) => c.nombre.toLowerCase() === escrito.toLowerCase(),
    );
    return porNombre?.slug || slugify(escrito);
  }, [ciudad]);

  useEffect(() => { registrar("alta_vista", "/alta"); }, []);

  function abrirAlta() {
    setModo("alta");
    setFicha(null);
    setNombre(qNombre.trim());
    setCiudad(qCiudad.trim());
    setPaso("formulario");
    registrar("alta_busqueda", "/alta", "alta");
  }

  function abrirReclamacion(item: FichaIndice) {
    setModo("reclamacion");
    setFicha(item);
    setNombre(item.n);
    setCategoria(item.c);
    setCiudad(nombreCiudad(item.i));
    setPaso("formulario");
  }

  function leerMaps(url: string) {
    setMapsUrl(url);
    const extra = parseGoogleMapsUrl(url);
    if (extra.nombre && !nombre.trim()) setNombre(extra.nombre);
    setLat(extra.lat);
    setLng(extra.lng);
    setPlaceId(extra.placeId);
    if (extra.nombre || extra.lat || extra.placeId) {
      setMapsNota("Hemos leído del enlace el nombre, el place id o las coordenadas que ya venían escritos. No usamos la API de pago de Google.");
    } else if (url.trim()) {
      setMapsNota("Este enlace no trae nombre ni coordenadas. Lo guardamos igual para revisarlo a mano.");
    } else {
      setMapsNota("");
    }
  }

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    if (!nombre.trim() || !categoria || !ciudad.trim() || !direccion.trim() || !telefono.trim()) {
      toast.error("Nombre, categoría, ciudad, dirección y teléfono son obligatorios");
      return;
    }
    if (telefono.replace(/\D/g, "").length < 9) {
      toast.error("El teléfono necesita al menos 9 dígitos");
      return;
    }
    if (!isAuthenticated && (!email.trim() || password.length < 6)) {
      toast.error("Hace falta un email y una contraseña de al menos 6 caracteres");
      return;
    }

    const verificacion = verificacionDominio(isAuthenticated ? user?.email || email : email, web);
    const slug = slugAlta(nombre, ciudadSlug || ciudad);
    const solicitud = {
      modo,
      nombre: nombre.trim(),
      slug,
      categoria_slug: categoria,
      ciudad_slug: ciudadSlug,
      ciudad_nombre: ciudad.trim(),
      barrio_slug: ficha ? barrioOrCentro(ficha.b) : "centro",
      direccion: direccion.trim(),
      telefono: telefono.trim(),
      web: web.trim(),
      url_google_maps: mapsUrl.trim(),
      place_id: placeId || "",
      lat: typeof lat === "number" ? lat : "",
      lng: typeof lng === "number" ? lng : "",
      verificacion_dominio: verificacion,
      ficha: ficha
        ? {
            slug: ficha.s,
            categoria_slug: ficha.c,
            ciudad_slug: ficha.i,
            barrio_slug: barrioOrCentro(ficha.b),
            nombre: ficha.n,
          }
        : null,
    };

    const avisarAdmin = (emailCuenta: string, userId?: string, yaNotificadoEnDb = false) => {
      void fetch("/api/notify-admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tipo: modo,
          nombre: solicitud.nombre,
          fichaNombre: solicitud.ficha?.nombre || null,
          fichaSlug: solicitud.ficha?.slug || null,
          categoria: solicitud.categoria_slug,
          ciudad: solicitud.ciudad_nombre,
          direccion: solicitud.direccion,
          telefono: solicitud.telefono,
          email: emailCuenta,
          web: solicitud.web,
          verificacionDominio: solicitud.verificacion_dominio,
          origen: "alta_web",
          user_id: userId || null,
          yaNotificadoEnDb,
          ...atribucionDeEnvio(),
        }),
      }).catch(() => undefined);
    };

    setEnviando(true);
    try {
      if (isAuthenticated && user) {
        await guardarConSesion(user.id, user.email, solicitud);
        avisarAdmin(user.email || email.trim(), user.id, false);
        toast.success("Solicitud enviada. La revisamos antes de publicarla.");
        setPaso("listo");
        registrar(modo === "reclamacion" ? "reclamacion_enviada" : "alta_enviada", "/alta");
        return;
      }

      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: {
            role: "business",
            nombre_negocio: nombre.trim(),
            categoria_negocio: categoria,
            ciudad: ciudad.trim(),
            alta_solicitud: solicitud,
          },
          emailRedirectTo: `${window.location.origin}/login`,
        },
      });
      if (error) {
        toast.error(error.message);
        return;
      }
      avisarAdmin(email.trim(), data.user?.id, true);
      if (data.session) {
        toast.success("Cuenta creada y solicitud enviada. La revisamos antes de publicarla.");
        registrar(modo === "reclamacion" ? "reclamacion_enviada" : "alta_enviada", "/alta");
        setLocation("/dashboard");
        return;
      }
      setAvisoEmail(true);
      registrar(modo === "reclamacion" ? "reclamacion_enviada" : "alta_enviada", "/alta");
      setPaso("listo");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#fafaf7]">
      <SEOHead
        title="Añade o reclama tu negocio | Visto en Maps"
        description="Busca tu ficha en Visto en Maps. Si ya está, reclámala. Si no está, dala de alta en un solo paso: nombre, categoría, ciudad, dirección y teléfono."
        canonical="https://vistoenmaps.com/alta"
      />
      <Header />

      <section className="relative overflow-hidden bg-gradient-to-br from-[#0a1628] via-[#0f2035] to-[#142d45]">
        <div className="container relative py-12 md:py-16">
          <h1 className="text-3xl md:text-4xl font-extrabold text-white tracking-tight">
            Añade o reclama tu negocio
          </h1>
          <p className="mt-2 max-w-2xl text-white/60">
            Busca por nombre y ciudad. Si la ficha ya está en el directorio, reclámala.
            Si no está, la creas aquí mismo. La revisamos antes de publicarla.
          </p>
        </div>
      </section>

      <main className="container py-8 md:py-12 flex-1 max-w-3xl space-y-6">
        {paso !== "listo" && <PlanDestacado />}
        {paso === "buscar" && (
          <div className="space-y-6">
            <div className="bg-white border border-border/60 rounded-2xl p-5 md:p-6 shadow-sm space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="q-nombre">Nombre del negocio</Label>
                  <Input
                    id="q-nombre"
                    value={qNombre}
                    onChange={(e) => setQNombre(e.target.value)}
                    placeholder="Ej. Estudio Lumbre"
                    autoComplete="organization"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="q-ciudad">Ciudad</Label>
                  <Input
                    id="q-ciudad"
                    list="ciudades-alta"
                    value={qCiudad}
                    onChange={(e) => setQCiudad(e.target.value)}
                    placeholder="Ej. Murcia"
                  />
                  <datalist id="ciudades-alta">
                    {ciudades.map((c) => (
                      <option key={c.slug} value={c.nombre} />
                    ))}
                  </datalist>
                </div>
              </div>
              <p className="text-xs text-muted-foreground">
                {cargandoIndice
                  ? "Cargando las fichas del directorio…"
                  : `${indice.length.toLocaleString("es-ES")} fichas para buscar, entre el directorio público y las altas ya aprobadas.`}
              </p>
            </div>

            {qNombre.trim().length >= 3 && (
              <div className="space-y-3">
                {resultados.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    No hay ninguna ficha con ese nombre{qCiudad.trim() ? " en esa ciudad" : ""}.
                  </p>
                ) : (
                  <ul className="space-y-2">
                    {resultados.map((item) => (
                      <li
                        key={`${item.c}-${item.s}`}
                        className="bg-white border border-border/60 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center gap-3"
                      >
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold text-foreground truncate">{item.n}</p>
                          <p className="text-sm text-muted-foreground truncate">
                            {getCategoria(item.c)?.nombre || item.c} · {nombreCiudad(item.i)}
                          </p>
                        </div>
                        <div className="flex gap-2">
                          <Link href={`/${item.c}/${item.i}/${barrioOrCentro(item.b)}/${item.s}`}>
                            <Button type="button" variant="outline" size="sm">Ver ficha</Button>
                          </Link>
                          <Button type="button" size="sm" onClick={() => abrirReclamacion(item)}>
                            Reclamar este negocio
                          </Button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
                <Button type="button" variant="secondary" onClick={abrirAlta} className="gap-2">
                  <Store className="w-4 h-4" />
                  No está en la lista: crear una ficha nueva
                </Button>
              </div>
            )}
          </div>
        )}

        {paso === "formulario" && (
          <form onSubmit={enviar} className="bg-white border border-border/60 rounded-2xl p-5 md:p-6 shadow-sm space-y-4">
            <button
              type="button"
              onClick={() => setPaso("buscar")}
              className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
            >
              <ArrowLeft className="w-4 h-4" /> Volver a la búsqueda
            </button>
            <h2 className="text-xl font-bold">
              {modo === "reclamacion" ? "Reclamar esta ficha" : "Nueva ficha"}
            </h2>
            {ficha && (
              <p className="text-sm bg-amber-50 border border-amber-200 rounded-xl px-3 py-2 text-amber-950">
                Vas a reclamar <strong>{ficha.n}</strong> ({getCategoria(ficha.c)?.nombre || ficha.c} en {nombreCiudad(ficha.i)}).
                No se publica una ficha duplicada: la revisión queda ligada a la que ya existe.
              </p>
            )}

            <div className="space-y-2">
              <Label htmlFor="nombre">Nombre *</Label>
              <Input id="nombre" value={nombre} onChange={(e) => setNombre(e.target.value)} required />
            </div>
            <div className="space-y-2">
              <Label>Categoría *</Label>
              <Select value={categoria} onValueChange={setCategoria}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecciona una categoría" />
                </SelectTrigger>
                <SelectContent>
                  {categorias.map((cat) => (
                    <SelectItem key={cat.slug} value={cat.slug}>{cat.nombre}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="ciudad">Ciudad *</Label>
              <Input
                id="ciudad"
                list="ciudades-alta-form"
                value={ciudad}
                onChange={(e) => setCiudad(e.target.value)}
                required
              />
              <datalist id="ciudades-alta-form">
                {ciudades.map((c) => (
                  <option key={c.slug} value={c.nombre} />
                ))}
              </datalist>
            </div>
            <div className="space-y-2">
              <Label htmlFor="direccion">Dirección *</Label>
              <Input id="direccion" value={direccion} onChange={(e) => setDireccion(e.target.value)} required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="telefono">Teléfono *</Label>
              <Input id="telefono" value={telefono} onChange={(e) => setTelefono(e.target.value)} required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="web">Web (opcional)</Label>
              <Input
                id="web"
                value={web}
                onChange={(e) => setWeb(e.target.value)}
                placeholder="https://tunegocio.es"
              />
              <p className="text-xs text-muted-foreground">
                Si el email de la cuenta usa el mismo dominio, lo marcamos en la revisión. No enviamos SMS.
              </p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="maps">Enlace de Google Maps (opcional)</Label>
              <Input
                id="maps"
                value={mapsUrl}
                onChange={(e) => leerMaps(e.target.value)}
                placeholder="https://www.google.com/maps/place/..."
              />
              {mapsNota && <p className="text-xs text-muted-foreground">{mapsNota}</p>}
            </div>

            {isAuthenticated ? (
              <p className="text-sm text-muted-foreground">
                La solicitud se envía con tu cuenta {user?.email}. No hace falta crear otra.
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-border/60">
                <div className="space-y-2">
                  <Label htmlFor="email">Email *</Label>
                  <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="password">Contraseña *</Label>
                  <Input
                    id="password"
                    type="password"
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                </div>
              </div>
            )}

            <Button type="submit" disabled={enviando} className="gap-2">
              {enviando ? "Enviando…" : isAuthenticated ? "Enviar solicitud" : "Crear cuenta y enviar"}
              <ArrowRight className="w-4 h-4" />
            </Button>
          </form>
        )}

        {paso === "listo" && (
          <div className="bg-white border border-border/60 rounded-2xl p-8 text-center shadow-sm">
            <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
            <h2 className="mt-4 text-2xl font-bold">Solicitud recibida</h2>
            <p className="mt-2 text-muted-foreground">
              {avisoEmail
                ? `Te hemos escrito a ${email} para confirmar la cuenta. La ficha ya está pendiente de revisión y no se publica hasta que la aprobemos.`
                : "Queda pendiente de revisión. Cuando la aprobemos, la ficha aparece en el directorio."}
            </p>
            <Link href="/" className="inline-flex mt-6 text-sm font-semibold text-primary hover:underline">
              <MapPin className="w-4 h-4 mr-1" /> Volver al directorio
            </Link>
          </div>
        )}
        {paso === "listo" && <PlanDestacado />}

        {paso === "buscar" && (
          <p className="mt-8 text-sm text-muted-foreground flex items-start gap-2">
            <Search className="w-4 h-4 mt-0.5 shrink-0" />
            ¿Ya tienes cuenta y solo quieres recomendaciones de directorios? Sigue en{" "}
            <Link href="/register" className="text-primary font-semibold hover:underline">el registro clásico</Link>.
          </p>
        )}
      </main>
      <Footer />
    </div>
  );
}

function numeroONull(valor: number | string): number | null {
  if (typeof valor === "number") return Number.isFinite(valor) ? valor : null;
  if (!valor.trim()) return null;
  const n = Number(valor);
  return Number.isFinite(n) ? n : null;
}

async function guardarConSesion(
  userId: string,
  emailCuenta: string | undefined,
  solicitud: {
    modo: "alta" | "reclamacion";
    nombre: string;
    slug: string;
    categoria_slug: string;
    ciudad_slug: string;
    ciudad_nombre: string;
    barrio_slug: string;
    direccion: string;
    telefono: string;
    web: string;
    url_google_maps: string;
    place_id: string;
    lat: number | string;
    lng: number | string;
    verificacion_dominio: string;
    ficha: {
      slug: string;
      categoria_slug: string;
      ciudad_slug: string;
      barrio_slug: string;
      nombre: string;
    } | null;
  },
) {
  if (solicitud.modo === "reclamacion" && solicitud.ficha) {
    const { error } = await supabase.from("reclamaciones").insert({
      user_id: userId,
      ficha_slug: solicitud.ficha.slug,
      ficha_categoria_slug: solicitud.ficha.categoria_slug,
      ficha_ciudad_slug: solicitud.ficha.ciudad_slug,
      ficha_barrio_slug: solicitud.ficha.barrio_slug,
      ficha_nombre: solicitud.ficha.nombre,
      nombre: solicitud.nombre,
      categoria_slug: solicitud.categoria_slug,
      ciudad_slug: solicitud.ciudad_slug,
      ciudad_nombre: solicitud.ciudad_nombre,
      direccion: solicitud.direccion,
      telefono: solicitud.telefono,
      email: emailCuenta || null,
      web: solicitud.web || null,
      url_google_maps: solicitud.url_google_maps || null,
      place_id: solicitud.place_id || null,
      lat: numeroONull(solicitud.lat),
      lng: numeroONull(solicitud.lng),
      estado: "pendiente",
      verificacion_dominio: solicitud.verificacion_dominio,
    });
    if (error) throw new Error(error.message);
    return;
  }

  let slug = solicitud.slug;
  for (let intento = 0; intento < 2; intento++) {
    const { error } = await supabase.from("negocios").insert({
      nombre: solicitud.nombre,
      slug,
      categoria_slug: solicitud.categoria_slug,
      ciudad_slug: solicitud.ciudad_slug,
      barrio_slug: solicitud.barrio_slug || "centro",
      ciudad_nombre: solicitud.ciudad_nombre,
      direccion: solicitud.direccion,
      telefono: solicitud.telefono,
      email: emailCuenta || null,
      web: solicitud.web || null,
      url_google_maps: solicitud.url_google_maps || null,
      place_id: solicitud.place_id || null,
      lat: numeroONull(solicitud.lat),
      lng: numeroONull(solicitud.lng),
      user_id: userId,
      estado: "pendiente",
      origen: "alta",
      tipo: "alta",
      verificacion_dominio: solicitud.verificacion_dominio,
    });
    if (!error) return;
    if (error.code === "23505" && intento === 0) {
      slug = slugAlta(solicitud.nombre, solicitud.ciudad_slug);
      continue;
    }
    throw new Error(error.message);
  }
}
