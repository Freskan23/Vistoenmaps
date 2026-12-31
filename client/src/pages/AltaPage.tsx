import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation } from "wouter";
import { ArrowLeft, ArrowRight, CheckCircle2, MapPin, Plus, Search, Store, X } from "lucide-react";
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
import {
  DEFAULT_RADIO_SAB_KM,
  MAX_RADIO_SAB_KM,
  municipiosEnRadio,
  normalizarNombreLugar,
  validarMunicipiosSab,
} from "@/lib/sab";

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
  const [esSab, setEsSab] = useState(false);
  const [areaRadioKm, setAreaRadioKm] = useState<string>(String(DEFAULT_RADIO_SAB_KM));
  const [areaCodigoPostal, setAreaCodigoPostal] = useState("");
  const [areaMunicipios, setAreaMunicipios] = useState<string[]>([]);
  const [nuevoMunicipio, setNuevoMunicipio] = useState("");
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
  const inicioFormulario = useRef<number>(Date.now());
  const [trampa, setTrampa] = useState("");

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

  const ciudadBaseObj = useMemo(() => {
    const escrito = ciudad.trim();
    if (!escrito) return undefined;
    const norm = normalizarNombreLugar(escrito);
    return ciudades.find(
      (c) => normalizarNombreLugar(c.nombre) === norm || normalizarNombreLugar(c.slug) === norm,
    );
  }, [ciudad]);

  const ciudadSlug = useMemo(() => {
    return ciudadBaseObj?.slug || slugify(ciudad.trim());
  }, [ciudadBaseObj, ciudad]);

  const radioSabNumero = Number(areaRadioKm);
  const radioSabValido =
    Number.isInteger(radioSabNumero) && radioSabNumero >= 1 && radioSabNumero <= MAX_RADIO_SAB_KM;

  const centroSab =
    ciudadBaseObj?.coordenadas && (ciudadBaseObj.coordenadas.lat || ciudadBaseObj.coordenadas.lng)
      ? ciudadBaseObj.coordenadas
      : undefined;

  const validacionMunicipios = useMemo(
    () => validarMunicipiosSab(centroSab, areaMunicipios, ciudades, MAX_RADIO_SAB_KM),
    [centroSab, areaMunicipios],
  );

  const sugerenciasMunicipios = useMemo(() => {
    if (!esSab || !centroSab) return [];
    const radio = radioSabValido ? radioSabNumero : DEFAULT_RADIO_SAB_KM;
    const yaElegidos = new Set(areaMunicipios.map((m) => normalizarNombreLugar(m)));
    return municipiosEnRadio(centroSab, radio, ciudades, 12).filter(
      (m) => !yaElegidos.has(normalizarNombreLugar(m.nombre)),
    );
  }, [esSab, centroSab, radioSabValido, radioSabNumero, areaMunicipios]);

  function agregarMunicipio(valor: string) {
    const limpio = valor.trim();
    if (!limpio) return;
    const norm = normalizarNombreLugar(limpio);
    if (areaMunicipios.some((m) => normalizarNombreLugar(m) === norm)) {
      setNuevoMunicipio("");
      return;
    }
    if (areaMunicipios.length >= 30) {
      toast.error("Puedes añadir hasta 30 municipios como máximo.");
      return;
    }
    setAreaMunicipios((prev) => [...prev, limpio]);
    setNuevoMunicipio("");
  }

  function quitarMunicipio(nombreMuni: string) {
    setAreaMunicipios((prev) => prev.filter((m) => m !== nombreMuni));
  }

  useEffect(() => { registrar("alta_vista", "/alta"); }, []);

  useEffect(() => {
    if (paso === "formulario") inicioFormulario.current = Date.now();
  }, [paso]);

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
    setEsSab(false);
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
    if (!nombre.trim() || !categoria || !ciudad.trim() || !telefono.trim() || (!esSab && !direccion.trim())) {
      toast.error(
        esSab
          ? "Nombre, categoría, municipio base, radio de servicio y teléfono son obligatorios"
          : "Nombre, categoría, ciudad, dirección y teléfono son obligatorios",
      );
      return;
    }
    if (esSab) {
      if (!radioSabValido) {
        toast.error(`El radio de servicio debe estar entre 1 y ${MAX_RADIO_SAB_KM} km desde el punto central.`);
        return;
      }
      if (validacionMunicipios.fueraDeRango.length > 0) {
        const lista = validacionMunicipios.fueraDeRango
          .map((m) => `${m.nombre} (${m.distanciaKm} km)`)
          .join(", ");
        toast.error(`Estos municipios superan el máximo de ${MAX_RADIO_SAB_KM} km: ${lista}`);
        return;
      }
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
      es_sab: modo === "alta" && esSab,
      nombre: nombre.trim(),
      slug,
      categoria_slug: categoria,
      ciudad_slug: ciudadSlug,
      ciudad_nombre: ciudad.trim(),
      barrio_slug: ficha ? barrioOrCentro(ficha.b) : "centro",
      direccion: modo === "alta" && esSab ? "" : direccion.trim(),
      telefono: telefono.trim(),
      web: web.trim(),
      url_google_maps: mapsUrl.trim(),
      place_id: placeId || "",
      lat: modo === "alta" && esSab ? "" : (typeof lat === "number" ? lat : ""),
      lng: modo === "alta" && esSab ? "" : (typeof lng === "number" ? lng : ""),
      area_radio_km: modo === "alta" && esSab ? radioSabNumero : null,
      area_centro_lat: modo === "alta" && esSab && centroSab ? centroSab.lat : null,
      area_centro_lng: modo === "alta" && esSab && centroSab ? centroSab.lng : null,
      area_municipios: modo === "alta" && esSab ? validacionMunicipios.validos : [],
      area_codigo_postal: modo === "alta" && esSab ? areaCodigoPostal.trim() : "",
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
      const cabeceras: Record<string, string> = { "Content-Type": "application/json" };
      if (isAuthenticated && user) {
        const { data: sesionActual } = await supabase.auth.getSession();
        if (sesionActual.session?.access_token) cabeceras.Authorization = "Bearer " + sesionActual.session.access_token;
      }
      const respuesta = await fetch("/api/alta", {
        method: "POST",
        headers: cabeceras,
        body: JSON.stringify({
          solicitud,
          email: email.trim(),
          password: isAuthenticated ? undefined : password,
          sitio_web_empresa: trampa,
          inicio_ms: inicioFormulario.current,
          origen: atribucionDeEnvio(),
        }),
      });
      const resultado = await respuesta.json().catch(() => ({} as { error?: string; sesion?: { access_token: string; refresh_token: string } | null; user_id?: string | null }));
      if (!respuesta.ok) {
        toast.error(resultado?.error || "No se ha podido enviar la solicitud. Inténtalo de nuevo.");
        return;
      }

      if (isAuthenticated && user) {
        avisarAdmin(user.email || email.trim(), user.id, false);
        toast.success("Solicitud enviada. La revisamos antes de publicarla.");
        setPaso("listo");
        registrar(modo === "reclamacion" ? "reclamacion_enviada" : "alta_enviada", "/alta");
        return;
      }

      avisarAdmin(email.trim(), resultado?.user_id || undefined, true);
      if (resultado?.sesion?.access_token && resultado?.sesion?.refresh_token) {
        await supabase.auth.setSession({
          access_token: resultado.sesion.access_token,
          refresh_token: resultado.sesion.refresh_token,
        });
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
            {modo === "alta" && (
              <div className="rounded-xl border border-border/70 bg-slate-50/70 p-4">
                <label className="flex items-start gap-3 cursor-pointer select-none">
                  <input
                    id="es_sab"
                    type="checkbox"
                    checked={esSab}
                    onChange={(e) => {
                      const marcado = e.target.checked;
                      setEsSab(marcado);
                      if (marcado) setDireccion("");
                    }}
                    className="mt-1 h-4 w-4 rounded border-slate-300 text-[#1B4965] focus:ring-[#1B4965]"
                  />
                  <span className="space-y-1">
                    <span className="block text-sm font-semibold text-foreground">
                      Trabajo a domicilio / sin local abierto al público
                    </span>
                    <span className="block text-xs text-muted-foreground">
                      Tu calle no se mostrará en la ficha. Aparecerás por cercanía dentro de tu zona de servicio (máximo {MAX_RADIO_SAB_KM} km desde tu municipio base).
                    </span>
                  </span>
                </label>
              </div>
            )}

            <div className={esSab ? "grid grid-cols-1 sm:grid-cols-3 gap-4" : "space-y-2"}>
              <div className={esSab ? "sm:col-span-2 space-y-2" : "space-y-2"}>
                <Label htmlFor="ciudad">
                  {esSab ? "Municipio base (punto central) *" : "Ciudad *"}
                </Label>
                <Input
                  id="ciudad"
                  list="ciudades-alta-form"
                  value={ciudad}
                  onChange={(e) => setCiudad(e.target.value)}
                  placeholder={esSab ? "Ej. Torredembarra" : undefined}
                  className="text-base"
                  required
                />
                <datalist id="ciudades-alta-form">
                  {ciudades.map((c) => (
                    <option key={c.slug} value={c.nombre} />
                  ))}
                </datalist>
              </div>
              {esSab && (
                <div className="space-y-2">
                  <Label htmlFor="area_cp">Código postal (opcional)</Label>
                  <Input
                    id="area_cp"
                    inputMode="numeric"
                    maxLength={5}
                    value={areaCodigoPostal}
                    onChange={(e) => setAreaCodigoPostal(e.target.value.replace(/[^0-9]/g, "").slice(0, 5))}
                    placeholder="43830"
                    className="text-base"
                  />
                </div>
              )}
            </div>

            {esSab ? (
              <div className="space-y-4 rounded-xl border border-border/70 p-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <Label htmlFor="area_radio_km">Radio de servicio (km) *</Label>
                    <span className="text-sm font-semibold text-[#1B4965]">
                      {radioSabValido ? `Hasta ${radioSabNumero} km` : `Máx. ${MAX_RADIO_SAB_KM} km`}
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <input
                      type="range"
                      min={1}
                      max={MAX_RADIO_SAB_KM}
                      step={1}
                      aria-label="Radio de servicio en kilómetros"
                      value={radioSabValido ? radioSabNumero : Math.min(MAX_RADIO_SAB_KM, Math.max(1, radioSabNumero || DEFAULT_RADIO_SAB_KM))}
                      onChange={(e) => setAreaRadioKm(e.target.value)}
                      className="flex-1 accent-[#1B4965]"
                    />
                    <Input
                      id="area_radio_km"
                      type="number"
                      min={1}
                      max={MAX_RADIO_SAB_KM}
                      step={1}
                      value={areaRadioKm}
                      onChange={(e) => setAreaRadioKm(e.target.value)}
                      className="w-20 text-base text-center"
                      required
                    />
                  </div>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {[5, 10, 20, 30, 40].map((km) => (
                      <button
                        key={km}
                        type="button"
                        onClick={() => setAreaRadioKm(String(km))}
                        className={`px-2.5 py-1 rounded-md text-xs font-medium border transition-colors ${
                          radioSabNumero === km
                            ? "bg-[#1B4965] text-white border-[#1B4965]"
                            : "bg-white text-slate-700 border-slate-200 hover:border-slate-300"
                        }`}
                      >
                        {km} km
                      </button>
                    ))}
                  </div>
                  {!radioSabValido && (
                    <p role="alert" className="text-xs font-medium text-red-600">
                      El radio de servicio debe ser un número entero entre 1 y {MAX_RADIO_SAB_KM} km desde el punto central.
                    </p>
                  )}
                </div>

                <div className="space-y-2 pt-2 border-t border-border/50">
                  <Label htmlFor="area_muni_input">Municipios donde das servicio (opcional)</Label>
                  <div className="flex gap-2">
                    <Input
                      id="area_muni_input"
                      list="ciudades-alta-form"
                      value={nuevoMunicipio}
                      onChange={(e) => setNuevoMunicipio(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          agregarMunicipio(nuevoMunicipio);
                        }
                      }}
                      placeholder="Añade un municipio cercano (máx. 40 km)"
                      className="text-base"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => agregarMunicipio(nuevoMunicipio)}
                      className="shrink-0 gap-1"
                    >
                      <Plus className="w-4 h-4" /> Añadir
                    </Button>
                  </div>

                  {areaMunicipios.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {areaMunicipios.map((m) => {
                        const fuera = validacionMunicipios.fueraDeRango.find((f) => f.nombre === m);
                        return (
                          <span
                            key={m}
                            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium border ${
                              fuera
                                ? "bg-red-50 text-red-700 border-red-200"
                                : "bg-[#1B4965]/10 text-[#1B4965] border-[#1B4965]/20"
                            }`}
                          >
                            {m}{fuera ? ` (${fuera.distanciaKm} km)` : ""}
                            <button
                              type="button"
                              onClick={() => quitarMunicipio(m)}
                              aria-label={`Quitar ${m}`}
                              className="hover:opacity-75"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </span>
                        );
                      })}
                    </div>
                  )}

                  {validacionMunicipios.fueraDeRango.length > 0 && (
                    <p role="alert" className="text-xs font-medium text-red-600">
                      Quita los municipios a más de {MAX_RADIO_SAB_KM} km del punto central:{" "}
                      {validacionMunicipios.fueraDeRango.map((f) => `${f.nombre} (${f.distanciaKm} km)`).join(", ")}.
                    </p>
                  )}

                  {sugerenciasMunicipios.length > 0 && (
                    <div className="pt-1">
                      <p className="text-xs text-muted-foreground mb-1.5">
                        Municipios cercanos dentro de {radioSabValido ? radioSabNumero : DEFAULT_RADIO_SAB_KM} km:
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {sugerenciasMunicipios.map((m) => (
                          <button
                            key={m.slug}
                            type="button"
                            onClick={() => agregarMunicipio(m.nombre)}
                            className="inline-flex items-center gap-1 rounded-full bg-white border border-slate-200 hover:border-[#1B4965]/40 px-2.5 py-1 text-xs text-slate-700"
                          >
                            <Plus className="w-3 h-3 text-[#1B4965]" />
                            {m.nombre}
                            <span className="text-slate-400">{Math.round(m.distanciaKm)} km</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                <Label htmlFor="direccion">Dirección *</Label>
                <Input id="direccion" value={direccion} onChange={(e) => setDireccion(e.target.value)} className="text-base" required />
              </div>
            )}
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

            <div aria-hidden="true" style={{ position: "absolute", left: "-10000px", width: "1px", height: "1px", overflow: "hidden" }}>
              <label htmlFor="sitio_web_empresa">No rellenes este campo</label>
              <input
                id="sitio_web_empresa"
                name="sitio_web_empresa"
                type="text"
                tabIndex={-1}
                autoComplete="off"
                value={trampa}
                onChange={(e) => setTrampa(e.target.value)}
              />
            </div>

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
