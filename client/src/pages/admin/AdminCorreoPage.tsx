import { useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useSearch } from "wouter";
import { Archive, ArchiveRestore, ArrowLeft, ChevronDown, Loader2, Mail, MailOpen, Paperclip, PenLine, Reply, Search, Send, X } from "lucide-react";
import { toast } from "sonner";
import AdminLayout from "@/components/AdminLayout";
import { useAuth } from "@/context/AuthContext";
import { supabase } from "@/lib/supabase";
import { cn } from "@/lib/utils";

type Banda = "recibidos" | "noleidos" | "enviados" | "archivados";
type Hilo = {
  id: string;
  asunto: string | null;
  contacto_email: string | null;
  contacto_nombre: string | null;
  ultimo_mensaje_at: string | null;
  no_leidos: number | null;
  archivado: boolean | null;
  snippet?: string;
  direccion_ultima?: string | null;
};
type Adjunto = { id?: string; filename?: string; content_type?: string; size?: number | null };
type Mensaje = {
  id: string;
  direccion: "entrante" | "saliente";
  de_email: string | null;
  de_nombre: string | null;
  para_emails: string[] | null;
  cc_emails: string[] | null;
  asunto: string | null;
  texto: string | null;
  html: string | null;
  adjuntos: Adjunto[] | null;
  created_at: string;
};

const BANDAS: { id: Banda; filtro: string; label: string }[] = [
  { id: "recibidos", filtro: "inbox", label: "Recibidos" },
  { id: "noleidos", filtro: "unread", label: "No leídos" },
  { id: "enviados", filtro: "sent", label: "Enviados" },
  { id: "archivados", filtro: "archived", label: "Archivados" },
];

function idCliente(): string {
  try {
    return crypto.randomUUID();
  } catch {
    return "";
  }
}

const campo = "min-h-12 w-full rounded-xl border border-white/10 bg-white/[0.06] px-3 text-base text-white outline-none placeholder:text-white/35 focus:border-accent/60";
const boton = "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.06] px-3 text-sm font-semibold text-white/80 hover:bg-white/10 disabled:opacity-50";
const principal = "inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-accent px-4 text-sm font-bold text-white shadow-lg shadow-accent/20 hover:brightness-110 disabled:opacity-50";

const PERMITIDAS = new Set(["p", "br", "div", "span", "a", "strong", "b", "em", "i", "u", "ul", "ol", "li", "blockquote", "h1", "h2", "h3", "h4", "pre", "code", "table", "thead", "tbody", "tr", "td", "th", "hr"]);

function htmlCorreoSeguro(html: string): string {
  const doc = new DOMParser().parseFromString(html, "text/html");
  const limpiar = (el: HTMLElement) => {
    for (const hijo of [...el.childNodes]) {
      if (hijo.nodeType !== Node.ELEMENT_NODE) {
        if (hijo.nodeType !== Node.TEXT_NODE) hijo.parentNode?.removeChild(hijo);
        continue;
      }
      const nodo = hijo as HTMLElement;
      const tag = nodo.tagName.toLowerCase();
      if (!PERMITIDAS.has(tag)) {
        limpiar(nodo);
        while (nodo.firstChild) el.insertBefore(nodo.firstChild, nodo);
        nodo.remove();
        continue;
      }
      const href = tag === "a" ? nodo.getAttribute("href") || "" : "";
      for (const atributo of [...nodo.attributes]) nodo.removeAttribute(atributo.name);
      if (tag === "a" && /^(https?:\/\/|mailto:)/i.test(href.trim())) {
        nodo.setAttribute("href", href.trim());
        nodo.setAttribute("rel", "noopener noreferrer nofollow");
        nodo.setAttribute("target", "_blank");
      }
      limpiar(nodo);
    }
  };
  limpiar(doc.body);
  return doc.body.innerHTML;
}

function separarCita(texto: string): { principal: string; cita: string } {
  const normalizado = texto.replace(/\r\n/g, "\n");
  const patrones = [
    /\n\s*-{2,}\s*Mensaje original\s*-{2,}/i,
    /\n\s*-{2,}\s*Original Message\s*-{2,}/i,
    /\n\s*El\s+[^\n]{8,120}\s+escribi[oó]:\s*\n/i,
    /\n\s*On\s+[^\n]{8,120}\s+wrote:\s*\n/i,
    /\n\s*De:\s+[^\n]+\n\s*Enviado el:\s+/i,
  ];
  let corte = -1;
  for (const patron of patrones) {
    const match = patron.exec(normalizado);
    if (match && match.index > 0 && (corte === -1 || match.index < corte)) {
      corte = match.index;
    }
  }
  if (corte === -1) return { principal: normalizado.trim(), cita: "" };
  const principal = normalizado.slice(0, corte).trim();
  const cita = normalizado.slice(corte).trim();
  if (!principal) return { principal: normalizado.trim(), cita: "" };
  return { principal, cita };
}

function tiempo(iso: string | null): string {
  if (!iso) return "";
  const fecha = new Date(iso);
  if (Number.isNaN(fecha.getTime())) return "";
  const minutos = Math.round((Date.now() - fecha.getTime()) / 60000);
  if (minutos < 1) return "Ahora";
  if (minutos < 60) return `Hace ${minutos} min`;
  const horas = Math.round(minutos / 60);
  if (horas < 24) return `Hace ${horas} h`;
  const dias = Math.round(horas / 24);
  if (dias < 7) return `Hace ${dias} d`;
  return fecha.toLocaleDateString("es-ES", { day: "numeric", month: "short" });
}

function fechaLarga(iso: string): string {
  const fecha = new Date(iso);
  if (Number.isNaN(fecha.getTime())) return "";
  return fecha.toLocaleString("es-ES", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
}

function tamano(bytes: number | null | undefined): string {
  if (!bytes || bytes < 0) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

function mensajeError(estado: number, texto: string): string {
  if (estado === 401 || estado === 403) return "Tu sesión ha caducado. Vuelve a entrar.";
  if (estado === 503) return "El correo no está configurado en el servidor.";
  if (/relation|schema cache|vem_correo/i.test(texto)) return "Falta aplicar la migración de correo en Supabase.";
  return texto || "No se ha podido completar la acción.";
}

export default function AdminCorreoPage() {
  const busca = useSearch();
  const [, setLocation] = useLocation();
  const { isAdmin, loading: cargandoSesion } = useAuth();
  const params = useMemo(() => new URLSearchParams(busca), [busca]);
  const hiloId = params.get("hilo") || "";
  const nuevo = params.get("nuevo") === "1";
  const banda = (BANDAS.find((item) => item.id === params.get("bandeja"))?.id || "recibidos") as Banda;
  const filtro = BANDAS.find((item) => item.id === banda)?.filtro || "inbox";

  const [hilos, setHilos] = useState<Hilo[]>([]);
  const [noLeidos, setNoLeidos] = useState(0);
  const [q, setQ] = useState("");
  const [qLista, setQLista] = useState("");
  const [cargando, setCargando] = useState(true);
  const [errorLista, setErrorLista] = useState("");
  const [detalle, setDetalle] = useState<{ hilo: Hilo; mensajes: Mensaje[] } | null>(null);
  const [cargandoHilo, setCargandoHilo] = useState(false);
  const [respuesta, setRespuesta] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [clienteId, setClienteId] = useState(idCliente);
  const [borrador, setBorrador] = useState({ para: "", cc: "", asunto: "", texto: "" });
  const [reintento, setReintento] = useState(0);

  useEffect(() => {
    const titulo = document.title;
    document.title = "Correo | Admin | Visto en Maps";
    let meta = document.querySelector('meta[name="robots"]');
    const creado = !meta;
    const previo = meta?.getAttribute("content") || "";
    if (!meta) {
      meta = document.createElement("meta");
      meta.setAttribute("name", "robots");
      document.head.appendChild(meta);
    }
    meta.setAttribute("content", "noindex, nofollow");
    return () => {
      document.title = titulo;
      if (creado) meta?.remove();
      else meta?.setAttribute("content", previo);
    };
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => setQLista(q.trim()), 250);
    return () => window.clearTimeout(timer);
  }, [q]);

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [hiloId, nuevo]);

  function ir(siguiente: Record<string, string>) {
    const query = new URLSearchParams(siguiente);
    const texto = query.toString();
    setLocation(texto ? `/admin/correo?${texto}` : "/admin/correo");
  }

  async function token(): Promise<string> {
    const { data } = await supabase.auth.getSession();
    return data.session?.access_token || "";
  }

  async function pedir(url: string, init?: RequestInit) {
    const acceso = await token();
    const respuestaHttp = await fetch(url, {
      ...init,
      headers: {
        Authorization: `Bearer ${acceso}`,
        ...(init?.body ? { "content-type": "application/json" } : {}),
        ...(init?.headers || {}),
      },
    });
    const json = await respuestaHttp.json().catch(() => ({}));
    if (!respuestaHttp.ok) throw new Error(mensajeError(respuestaHttp.status, String(json.error || "")));
    return json as Record<string, unknown>;
  }

  useEffect(() => {
    if (cargandoSesion || !isAdmin || hiloId || nuevo) return;
    let vivo = true;
    setCargando(true);
    setErrorLista("");
    const url = `/api/admin/correo?filtro=${encodeURIComponent(filtro)}&q=${encodeURIComponent(qLista)}`;
    void pedir(url)
      .then((json) => {
        if (!vivo) return;
        setHilos((json.hilos as Hilo[]) || []);
        setNoLeidos(Number(json.noLeidos) || 0);
      })
      .catch((error: Error) => {
        if (vivo) setErrorLista(error.message);
      })
      .finally(() => {
        if (vivo) setCargando(false);
      });
    return () => {
      vivo = false;
    };
  }, [cargandoSesion, isAdmin, filtro, qLista, hiloId, nuevo, reintento]);

  useEffect(() => {
    if (!hiloId || cargandoSesion || !isAdmin) {
      if (!hiloId) setDetalle(null);
      return;
    }
    let vivo = true;
    setCargandoHilo(true);
    setRespuesta("");
    setClienteId(idCliente());
    void pedir(`/api/admin/correo?id=${encodeURIComponent(hiloId)}`)
      .then((json) => {
        if (!vivo) return;
        setDetalle({ hilo: json.hilo as Hilo, mensajes: (json.mensajes as Mensaje[]) || [] });
        setNoLeidos(Number(json.noLeidos) || 0);
      })
      .catch((error: Error) => {
        if (!vivo) return;
        toast.error(error.message);
        ir(banda === "recibidos" ? {} : { bandeja: banda });
      })
      .finally(() => {
        if (vivo) setCargandoHilo(false);
      });
    return () => {
      vivo = false;
    };
  }, [hiloId, cargandoSesion, isAdmin]);

  async function actualizarHilo(accion: "archivar" | "lectura", extra: Record<string, unknown>) {
    try {
      const json = await pedir("/api/admin/correo", { method: "POST", body: JSON.stringify({ accion, hiloId, ...extra }) });
      setNoLeidos(Number(json.noLeidos) || 0);
      if (accion === "archivar") {
        toast.success(extra.archivado ? "Hilo archivado" : "Hilo devuelto a recibidos");
        ir(extra.archivado ? { bandeja: "archivados" } : {});
      } else {
        toast.success(extra.leido === false ? "Marcado como no leído" : "Marcado como leído");
        if (extra.leido === false) ir({ bandeja: "noleidos" });
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "No se ha podido actualizar");
    }
  }

  async function enviar(cuerpo: { hiloId?: string; para?: string; cc?: string; asunto?: string; texto: string }) {
    if (enviando) return;
    setEnviando(true);
    try {
      const json = await pedir("/api/admin/correo", {
        method: "POST",
        body: JSON.stringify({
          accion: "enviar",
          hiloId: cuerpo.hiloId || "",
          para: (cuerpo.para || "").split(/[,\s;]+/).filter(Boolean),
          cc: (cuerpo.cc || "").split(/[,\s;]+/).filter(Boolean),
          asunto: cuerpo.asunto || "",
          texto: cuerpo.texto,
          clienteId,
        }),
      });
      setNoLeidos(Number(json.noLeidos) || 0);
      setClienteId(idCliente());
      toast.success("Correo enviado");
      const id = String(json.hiloId || cuerpo.hiloId || "");
      if (id) ir({ hilo: id });
      else ir({});
      setRespuesta("");
      setBorrador({ para: "", cc: "", asunto: "", texto: "" });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "No se ha podido enviar");
    } finally {
      setEnviando(false);
    }
  }

  async function abrirAdjunto(mensajeId: string, adjuntoId: string) {
    try {
      const json = await pedir("/api/admin/correo", { method: "POST", body: JSON.stringify({ accion: "adjunto", mensajeId, adjuntoId }) });
      const url = String(json.download_url || "");
      if (url.startsWith("https://")) window.open(url, "_blank", "noopener,noreferrer");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "No se ha podido abrir el adjunto");
    }
  }

  return (
    <AdminLayout>
      <div className="mx-auto w-full min-w-0 max-w-3xl text-white">
        {nuevo ? (
          <NuevoCorreo
            borrador={borrador}
            enviando={enviando}
            onChange={setBorrador}
            onCancel={() => ir(banda === "recibidos" ? {} : { bandeja: banda })}
            onSend={() => enviar({ para: borrador.para, cc: borrador.cc, asunto: borrador.asunto, texto: borrador.texto })}
          />
        ) : hiloId ? (
          <Detalle
            cargando={cargandoHilo}
            detalle={detalle}
            respuesta={respuesta}
            enviando={enviando}
            onRespuesta={setRespuesta}
            onBack={() => ir(banda === "recibidos" ? {} : { bandeja: banda })}
            onArchivar={(archivado) => actualizarHilo("archivar", { archivado })}
            onNoLeido={() => actualizarHilo("lectura", { leido: false })}
            onEnviar={() => enviar({ hiloId, texto: respuesta })}
            onAdjunto={abrirAdjunto}
          />
        ) : (
          <Lista
            banda={banda}
            noLeidos={noLeidos}
            q={q}
            hilos={hilos}
            cargando={cargando}
            error={errorLista}
            onQ={setQ}
            onBanda={(id) => ir(id === "recibidos" ? {} : { bandeja: id })}
            onAbrir={(id) => ir({ hilo: id, ...(banda === "recibidos" ? {} : { bandeja: banda }) })}
            onNuevo={() => {
              setClienteId(idCliente());
              setBorrador({ para: "", cc: "", asunto: "", texto: "" });
              ir({ nuevo: "1" });
            }}
            onReintentar={() => setReintento((valor) => valor + 1)}
          />
        )}
      </div>
    </AdminLayout>
  );
}

function Lista({
  banda, noLeidos, q, hilos, cargando, error, onQ, onBanda, onAbrir, onNuevo, onReintentar,
}: {
  banda: Banda;
  noLeidos: number;
  q: string;
  hilos: Hilo[];
  cargando: boolean;
  error: string;
  onQ: (valor: string) => void;
  onBanda: (id: Banda) => void;
  onAbrir: (id: string) => void;
  onNuevo: () => void;
  onReintentar: () => void;
}) {
  return (
    <div className="space-y-4 pb-8 lg:pb-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold tracking-tight">Correo</h1>
          <p className="mt-1 truncate text-sm text-white/45">hola@vistoenmaps.com{noLeidos > 0 ? ` · ${noLeidos} sin leer` : ""}</p>
        </div>
        <button type="button" className={principal} onClick={onNuevo}>
          <PenLine className="h-4 w-4" />
          Nuevo correo
        </button>
      </div>
      <label className="relative block">
        <span className="sr-only">Buscar por email, nombre o asunto</span>
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/35" />
        <input className={cn(campo, "pl-10")} value={q} onChange={(e) => onQ(e.target.value)} placeholder="Buscar email, nombre o asunto" enterKeyHint="search" />
      </label>
      <div className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" role="tablist" aria-label="Bandejas">
        {BANDAS.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={banda === item.id}
            onClick={() => onBanda(item.id)}
            className={cn(
              "min-h-11 shrink-0 rounded-full px-4 text-sm font-semibold",
              banda === item.id ? "bg-accent text-white" : "bg-white/[0.06] text-white/55",
            )}
          >
            {item.label}
            {item.id === "noleidos" && noLeidos > 0 ? ` (${noLeidos > 99 ? "99+" : noLeidos})` : ""}
          </button>
        ))}
      </div>
      {error ? (
        <div className="rounded-2xl border border-amber-400/30 bg-amber-500/10 p-4 text-sm text-amber-100">
          <p>{error}</p>
          <button type="button" className={cn(boton, "mt-3")} onClick={onReintentar}>Reintentar</button>
        </div>
      ) : cargando ? (
        <p className="flex items-center gap-2 py-8 text-sm text-white/50"><Loader2 className="h-4 w-4 animate-spin" /> Cargando bandeja…</p>
      ) : !hilos.length ? (
        <div className="rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-12 text-center">
          <Mail className="mx-auto h-8 w-8 text-white/30" />
          <p className="mt-3 font-semibold">No hay correos en esta bandeja</p>
          <p className="mt-1 text-sm text-white/45">Los mensajes a hola@vistoenmaps.com aparecerán aquí.</p>
        </div>
      ) : (
        <ul className="divide-y divide-white/[0.06] overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03]">
          {hilos.map((hilo) => {
            const sinLeer = (hilo.no_leidos || 0) > 0;
            const nombre = hilo.direccion_ultima === "saliente"
              ? `Para ${hilo.contacto_nombre || hilo.contacto_email || "destinatario"}`
              : hilo.contacto_nombre || hilo.contacto_email || "Sin remitente";
            return (
              <li key={hilo.id}>
                <button type="button" onClick={() => onAbrir(hilo.id)} className="flex w-full min-w-0 items-start gap-3 px-3 py-3 text-left hover:bg-white/[0.04]">
                  <span className={cn("mt-2 h-2.5 w-2.5 shrink-0 rounded-full", sinLeer ? "bg-accent" : "bg-transparent")} aria-hidden="true" />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline justify-between gap-3">
                      <span className={cn("truncate text-sm", sinLeer ? "font-bold text-white" : "font-medium text-white/80")}>{nombre}</span>
                      <span className="shrink-0 text-xs text-white/40">{tiempo(hilo.ultimo_mensaje_at)}</span>
                    </span>
                    <span className={cn("mt-0.5 block truncate text-sm", sinLeer ? "text-white/90" : "text-white/60")}>{hilo.asunto || "(sin asunto)"}</span>
                    <span className="mt-0.5 block truncate text-xs text-white/40">{hilo.snippet || "Sin vista previa"}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function Detalle({
  cargando, detalle, respuesta, enviando, onRespuesta, onBack, onArchivar, onNoLeido, onEnviar, onAdjunto,
}: {
  cargando: boolean;
  detalle: { hilo: Hilo; mensajes: Mensaje[] } | null;
  respuesta: string;
  enviando: boolean;
  onRespuesta: (valor: string) => void;
  onBack: () => void;
  onArchivar: (archivado: boolean) => void;
  onNoLeido: () => void;
  onEnviar: () => void;
  onAdjunto: (mensajeId: string, adjuntoId: string) => void;
}) {
  const [responderAbierto, setResponderAbierto] = useState(false);
  const composerRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    setResponderAbierto(false);
  }, [detalle?.hilo.id]);

  function abrirRespuesta() {
    setResponderAbierto(true);
    window.requestAnimationFrame(() => {
      composerRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
      textareaRef.current?.focus();
    });
  }

  if (cargando || !detalle) {
    return <p className="flex items-center gap-2 py-8 text-sm text-white/50"><Loader2 className="h-4 w-4 animate-spin" /> Abriendo hilo…</p>;
  }
  const { hilo, mensajes } = detalle;
  const archivado = hilo.archivado === true;
  const mostrarFormulario = responderAbierto || respuesta.trim().length > 0;

  return (
    <div className="min-w-0 space-y-4 pb-10 lg:pb-6">
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className={boton} onClick={onBack} aria-label="Volver a la bandeja">
          <ArrowLeft className="h-4 w-4" />
          Bandeja
        </button>
        <button type="button" className={boton} onClick={() => onArchivar(!archivado)} aria-label={archivado ? "Desarchivar" : "Archivar"}>
          {archivado ? <ArchiveRestore className="h-4 w-4" /> : <Archive className="h-4 w-4" />}
          {archivado ? "Desarchivar" : "Archivar"}
        </button>
        <button type="button" className={boton} onClick={onNoLeido} aria-label="Marcar como no leído">
          <MailOpen className="h-4 w-4" />
          No leído
        </button>
        <button type="button" className={cn(boton, "ml-auto border-accent/40 bg-accent/15 text-accent hover:bg-accent/25")} onClick={abrirRespuesta}>
          <Reply className="h-4 w-4" />
          Responder
        </button>
      </div>
      <header className="min-w-0">
        <h1 className="break-words text-lg font-bold leading-snug sm:text-xl">{hilo.asunto || "(sin asunto)"}</h1>
        <p className="mt-1 break-words text-sm text-white/55">
          {hilo.contacto_nombre ? `${hilo.contacto_nombre} · ` : ""}
          <span className="break-all">{hilo.contacto_email}</span>
        </p>
      </header>
      <ol className="space-y-3.5">
        {mensajes.map((mensaje) => {
          const propio = mensaje.direccion === "saliente";
          const html = mensaje.html ? htmlCorreoSeguro(mensaje.html) : "";
          const htmlVisible = html.replace(/<[^>]+>/g, "").trim().length > 0;
          const textoSeparado = !htmlVisible && mensaje.texto ? separarCita(mensaje.texto) : null;
          const adjuntos = (mensaje.adjuntos || []).filter((item) => item && (item.filename || item.id));
          return (
            <li
              key={mensaje.id}
              className={cn(
                "min-w-0 rounded-2xl border p-4",
                propio ? "border-accent/35 bg-accent/[0.11]" : "border-white/15 bg-white/[0.05]",
              )}
            >
              <div className="flex items-start justify-between gap-3">
                <p className="min-w-0 break-words text-sm font-semibold text-white">
                  {propio ? "Tú" : mensaje.de_nombre || mensaje.de_email || "Remitente"}
                </p>
                <time className="shrink-0 text-xs text-white/45" dateTime={mensaje.created_at}>{fechaLarga(mensaje.created_at)}</time>
              </div>
              <p className="mt-0.5 break-all text-xs text-white/45">
                {propio ? `Para ${(mensaje.para_emails || []).join(", ")}` : mensaje.de_email}
                {(mensaje.cc_emails || []).length ? ` · Cc ${(mensaje.cc_emails || []).join(", ")}` : ""}
              </p>
              {htmlVisible ? (
                <div
                  className="prose-correo mt-3 max-w-full overflow-x-auto break-words [overflow-wrap:anywhere] text-[15px] leading-relaxed text-white/95"
                  dangerouslySetInnerHTML={{ __html: html }}
                />
              ) : textoSeparado ? (
                <div className="mt-3 space-y-3">
                  <p className="whitespace-pre-wrap break-words [overflow-wrap:anywhere] text-[15px] leading-relaxed text-white/95">
                    {textoSeparado.principal}
                  </p>
                  {textoSeparado.cita && (
                    <details className="rounded-xl border border-white/10 bg-black/20 px-3 py-2 text-xs text-white/60">
                      <summary className="flex cursor-pointer list-none items-center gap-1.5 font-medium text-white/70 select-none">
                        <ChevronDown className="h-3.5 w-3.5 shrink-0" />
                        Mostrar mensaje citado
                      </summary>
                      <p className="mt-2 whitespace-pre-wrap break-words [overflow-wrap:anywhere] border-t border-white/10 pt-2 leading-relaxed text-white/65">
                        {textoSeparado.cita}
                      </p>
                    </details>
                  )}
                </div>
              ) : (
                <p className="mt-3 text-sm italic text-white/45">(sin contenido)</p>
              )}
              {adjuntos.length > 0 && (
                <ul className="mt-3 space-y-2">
                  {adjuntos.map((adjunto) => (
                    <li key={adjunto.id || adjunto.filename}>
                      <button
                        type="button"
                        className={cn(boton, "max-w-full")}
                        disabled={!adjunto.id}
                        onClick={() => adjunto.id && onAdjunto(mensaje.id, adjunto.id)}
                      >
                        <Paperclip className="h-4 w-4 shrink-0" />
                        <span className="truncate">{adjunto.filename || "Adjunto"}</span>
                        <span className="shrink-0 text-xs text-white/40">{tamano(adjunto.size)}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          );
        })}
      </ol>

      <div ref={composerRef} className="pt-1">
        {!mostrarFormulario && (
          <button
            type="button"
            onClick={abrirRespuesta}
            className={cn(principal, "w-full lg:hidden")}
          >
            <Reply className="h-4 w-4" />
            Responder a {hilo.contacto_nombre || hilo.contacto_email || "este hilo"}
          </button>
        )}

        <form
          className={cn(
            "space-y-3 rounded-2xl border border-white/15 bg-white/[0.04] p-4",
            mostrarFormulario ? "block" : "hidden lg:block",
          )}
          onSubmit={(e) => {
            e.preventDefault();
            if (respuesta.trim()) onEnviar();
          }}
        >
          <div className="flex items-center justify-between gap-2">
            <label className="text-sm font-semibold text-white" htmlFor="respuesta-correo">Responder</label>
            {mostrarFormulario && !respuesta.trim() && (
              <button
                type="button"
                onClick={() => setResponderAbierto(false)}
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-white/55 hover:bg-white/10 hover:text-white lg:hidden"
              >
                <X className="h-3.5 w-3.5" />
                Cerrar
              </button>
            )}
          </div>
          <textarea
            ref={textareaRef}
            id="respuesta-correo"
            className={cn(campo, "min-h-28 resize-y py-3")}
            value={respuesta}
            onChange={(e) => onRespuesta(e.target.value)}
            placeholder="Escribe la respuesta…"
            maxLength={20000}
          />
          <button type="submit" className={cn(principal, "w-full")} disabled={enviando || !respuesta.trim()}>
            {enviando ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            {enviando ? "Enviando…" : "Enviar respuesta"}
          </button>
        </form>
      </div>
    </div>
  );
}

function NuevoCorreo({
  borrador, enviando, onChange, onCancel, onSend,
}: {
  borrador: { para: string; cc: string; asunto: string; texto: string };
  enviando: boolean;
  onChange: (valor: { para: string; cc: string; asunto: string; texto: string }) => void;
  onCancel: () => void;
  onSend: () => void;
}) {
  const listo = /\S+@\S+\.\S+/.test(borrador.para) && borrador.asunto.trim() && borrador.texto.trim();
  return (
    <form
      className="space-y-3 pb-10 lg:pb-6"
      onSubmit={(e) => {
        e.preventDefault();
        if (listo) onSend();
      }}
    >
      <div className="flex items-center gap-2">
        <button type="button" className={boton} onClick={onCancel} aria-label="Volver a la bandeja">
          <ArrowLeft className="h-4 w-4" />
          Bandeja
        </button>
        <h1 className="text-xl font-bold">Nuevo correo</h1>
      </div>
      <p className="text-sm text-white/45">Se envía desde Visto en Maps &lt;hola@vistoenmaps.com&gt;. Solo sale lo que escribas aquí.</p>
      <label className="block text-sm font-semibold">Para
        <input className={cn(campo, "mt-1")} type="email" required autoComplete="email" inputMode="email" value={borrador.para} onChange={(e) => onChange({ ...borrador, para: e.target.value })} placeholder="cliente@ejemplo.com" />
      </label>
      <label className="block text-sm font-semibold">Cc <span className="font-normal text-white/40">(opcional)</span>
        <input className={cn(campo, "mt-1")} value={borrador.cc} onChange={(e) => onChange({ ...borrador, cc: e.target.value })} placeholder="otra@ejemplo.com" />
      </label>
      <label className="block text-sm font-semibold">Asunto
        <input className={cn(campo, "mt-1")} required maxLength={180} value={borrador.asunto} onChange={(e) => onChange({ ...borrador, asunto: e.target.value })} />
      </label>
      <label className="block text-sm font-semibold">Mensaje
        <textarea className={cn(campo, "mt-1 min-h-40 resize-y py-3")} required maxLength={20000} value={borrador.texto} onChange={(e) => onChange({ ...borrador, texto: e.target.value })} />
      </label>
      <button type="submit" className={cn(principal, "w-full")} disabled={enviando || !listo}>
        {enviando ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
        {enviando ? "Enviando…" : "Enviar"}
      </button>
    </form>
  );
}
