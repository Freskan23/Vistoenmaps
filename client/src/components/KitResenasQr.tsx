import { useEffect, useMemo, useState } from "react";
import QRCode from "qrcode";
import {
  Copy,
  Check,
  Download,
  ExternalLink,
  MessageCircle,
  Mail,
  Sparkles,
  QrCode,
  Printer,
} from "lucide-react";
import { toast } from "sonner";
import {
  urlOpinar,
  mensajeSolicitudResena,
  type CanalSolicitudResena,
} from "../../../shared/opiniones.mjs";

interface KitResenasQrProps {
  rutaFicha: string;
  nombreNegocio: string;
  ciudadNombre?: string;
  variant?: "light" | "dark";
  compact?: boolean;
}

function slugArchivo(texto: string): string {
  return (
    texto
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60) || "negocio"
  );
}

function descargarBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function descargarDataUrl(dataUrl: string, filename: string) {
  const a = document.createElement("a");
  a.href = dataUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

function dividirLineas(
  ctx: CanvasRenderingContext2D,
  texto: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const palabras = texto.split(/\s+/).filter(Boolean);
  const lineas: string[] = [];
  let actual = "";
  for (const p of palabras) {
    const prueba = actual ? actual + " " + p : p;
    if (ctx.measureText(prueba).width <= maxWidth) {
      actual = prueba;
    } else {
      if (actual) lineas.push(actual);
      actual = p;
      if (lineas.length >= maxLines - 1) break;
    }
  }
  if (actual && lineas.length < maxLines) lineas.push(actual);
  return lineas;
}

export default function KitResenasQr({
  rutaFicha,
  nombreNegocio,
  ciudadNombre,
  variant = "light",
  compact = false,
}: KitResenasQrProps) {
  const [svgMarkup, setSvgMarkup] = useState<string>("");
  const [qrError, setQrError] = useState<boolean>(false);
  const [canal, setCanal] = useState<CanalSolicitudResena>("whatsapp");
  const [copiadoUrl, setCopiadoUrl] = useState(false);
  const [copiadoMsg, setCopiadoMsg] = useState(false);
  const [generandoCartel, setGenerandoCartel] = useState(false);

  const enlaceDirecto = useMemo(() => urlOpinar(rutaFicha), [rutaFicha]);
  const enlaceQr = useMemo(() => urlOpinar(rutaFicha, "qr"), [rutaFicha]);
  const enlaceCanal = useMemo(
    () => urlOpinar(rutaFicha, canal),
    [rutaFicha, canal]
  );

  const mensajeSugerido = useMemo(
    () =>
      mensajeSolicitudResena({
        nombre: nombreNegocio,
        url: enlaceCanal || enlaceDirecto,
        canal,
      }),
    [nombreNegocio, enlaceCanal, enlaceDirecto, canal]
  );

  useEffect(() => {
    let alive = true;
    setQrError(false);
    if (!enlaceQr) {
      setSvgMarkup("");
      return;
    }
    QRCode.toString(enlaceQr, {
      type: "svg",
      errorCorrectionLevel: "M",
      margin: 2,
      width: 240,
      color: {
        dark: "#0F172A",
        light: "#FFFFFF",
      },
    })
      .then((svg) => {
        if (alive) setSvgMarkup(svg);
      })
      .catch(() => {
        if (alive) setQrError(true);
      });
    return () => {
      alive = false;
    };
  }, [enlaceQr]);

  if (!enlaceDirecto) {
    return null;
  }

  const dark = variant === "dark";
  const slug = slugArchivo(nombreNegocio);

  async function copiar(texto: string, tipo: "url" | "msg") {
    try {
      await navigator.clipboard.writeText(texto);
      if (tipo === "url") {
        setCopiadoUrl(true);
        setTimeout(() => setCopiadoUrl(false), 1800);
        toast.success("Enlace de reseña copiado");
      } else {
        setCopiadoMsg(true);
        setTimeout(() => setCopiadoMsg(false), 1800);
        toast.success("Texto listo copiado al portapapeles");
      }
    } catch {
      toast.error("No se pudo copiar automáticamente.");
    }
  }

  async function descargarSvg() {
    try {
      const svg =
        svgMarkup ||
        (await QRCode.toString(enlaceQr, {
          type: "svg",
          errorCorrectionLevel: "H",
          margin: 2,
          color: { dark: "#0F172A", light: "#FFFFFF" },
        }));
      const blob = new Blob([svg], { type: "image/svg+xml;charset=utf-8" });
      descargarBlob(blob, `qr-resenas-${slug}-vistoenmaps.svg`);
      toast.success("QR descargado en SVG");
    } catch {
      toast.error("No se pudo generar el SVG.");
    }
  }

  async function descargarPng() {
    try {
      const dataUrl = await QRCode.toDataURL(enlaceQr, {
        errorCorrectionLevel: "H",
        margin: 3,
        width: 1024,
        color: { dark: "#0F172A", light: "#FFFFFF" },
      });
      descargarDataUrl(dataUrl, `qr-resenas-${slug}-vistoenmaps.png`);
      toast.success("QR descargado en PNG (1024×1024)");
    } catch {
      toast.error("No se pudo generar el PNG.");
    }
  }

  async function descargarCartelMostrador() {
    setGenerandoCartel(true);
    try {
      const qrDataUrl = await QRCode.toDataURL(enlaceQr, {
        errorCorrectionLevel: "H",
        margin: 2,
        width: 560,
        color: { dark: "#0F172A", light: "#FFFFFF" },
      });

      const canvas = document.createElement("canvas");
      canvas.width = 900;
      canvas.height = 1200;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Canvas no disponible");

      // Fondo blanco limpio con marco superior corporativo
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(0, 0, 900, 1200);

      // Cabecera azul marino Visto en Maps
      ctx.fillStyle = "#1B4965";
      ctx.fillRect(0, 0, 900, 220);

      // Franja naranja acento
      ctx.fillStyle = "#F97316";
      ctx.fillRect(0, 220, 900, 12);

      // Texto cabecera
      ctx.fillStyle = "#FFFFFF";
      ctx.textAlign = "center";
      ctx.font = "bold 34px system-ui, -apple-system, sans-serif";
      ctx.fillText("VISTO EN MAPS", 450, 82);
      ctx.font = "600 28px system-ui, -apple-system, sans-serif";
      ctx.fillStyle = "#E2E8F0";
      ctx.fillText("¿Qué te ha parecido nuestra atención?", 450, 148);

      // Nombre del negocio
      ctx.fillStyle = "#0F172A";
      ctx.font = "800 44px system-ui, -apple-system, sans-serif";
      const lineas = dividirLineas(ctx, nombreNegocio, 760, 2);
      let y = 310;
      for (const linea of lineas) {
        ctx.fillText(linea, 450, y);
        y += 54;
      }

      if (ciudadNombre) {
        ctx.fillStyle = "#64748B";
        ctx.font = "500 24px system-ui, -apple-system, sans-serif";
        ctx.fillText(ciudadNombre, 450, y + 6);
        y += 38;
      }

      // 5 estrellas doradas
      ctx.fillStyle = "#F59E0B";
      ctx.font = "48px system-ui, -apple-system, sans-serif";
      ctx.fillText("★ ★ ★ ★ ★", 450, y + 36);

      // Marco QR
      const qrSize = 480;
      const qrX = (900 - qrSize) / 2;
      const qrY = y + 72;

      ctx.strokeStyle = "#CBD5E1";
      ctx.lineWidth = 4;
      ctx.strokeRect(qrX - 18, qrY - 18, qrSize + 36, qrSize + 36);

      const img = new Image();
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error("No se cargó el QR"));
        img.src = qrDataUrl;
      });
      ctx.drawImage(img, qrX, qrY, qrSize, qrSize);

      // Pie con llamada a la acción
      const footerY = qrY + qrSize + 72;
      ctx.fillStyle = "#1B4965";
      ctx.font = "700 30px system-ui, -apple-system, sans-serif";
      ctx.fillText("Escanea el QR y déjanos tu reseña", 450, footerY);
      ctx.fillStyle = "#475569";
      ctx.font = "500 22px system-ui, -apple-system, sans-serif";
      ctx.fillText("Sin registro · Solo 30 segundos · vistoenmaps.com", 450, footerY + 42);

      descargarDataUrl(
        canvas.toDataURL("image/png"),
        `cartel-resenas-${slug}-vistoenmaps.png`
      );
      toast.success("Cartel PNG listo para imprimir descargado");
    } catch {
      toast.error("No se pudo generar el cartel imprimible.");
    } finally {
      setGenerandoCartel(false);
    }
  }

  const cardCls = dark
    ? "rounded-2xl border border-slate-700 bg-slate-900/90 text-slate-100 p-4 sm:p-5"
    : "rounded-2xl border border-slate-200 bg-white text-slate-900 p-4 sm:p-5 shadow-sm";
  const subText = dark ? "text-slate-300" : "text-slate-600";
  const boxInner = dark
    ? "rounded-xl border border-slate-700 bg-slate-800/80 p-3"
    : "rounded-xl border border-slate-200 bg-slate-50 p-3";
  const btnPrimary = dark
    ? "inline-flex items-center justify-center gap-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 px-3.5 py-2 text-xs sm:text-sm font-bold transition-colors"
    : "inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#1B4965] hover:bg-[#143950] text-white px-3.5 py-2 text-xs sm:text-sm font-bold transition-colors";
  const btnSecondary = dark
    ? "inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-600 bg-slate-800 hover:bg-slate-700 text-slate-100 px-3 py-2 text-xs sm:text-sm font-semibold transition-colors"
    : "inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-800 px-3 py-2 text-xs sm:text-sm font-semibold transition-colors";

  const waHref = `https://wa.me/?text=${encodeURIComponent(mensajeSugerido)}`;

  return (
    <div className={cardCls}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <QrCode className={dark ? "w-5 h-5 text-amber-400 shrink-0" : "w-5 h-5 text-orange-600 shrink-0"} />
            <h3 className="font-extrabold text-base sm:text-lg truncate">
              Kit de reseñas propias · {nombreNegocio}
            </h3>
          </div>
          <p className={`text-xs sm:text-sm mt-1 ${subText}`}>
            Comparte este enlace o QR con tus clientes para conseguir reseñas en Visto en Maps sin necesidad de registro.
          </p>
        </div>
        <a
          href={enlaceDirecto}
          target="_blank"
          rel="noopener noreferrer"
          className={btnSecondary}
        >
          Probar formulario <ExternalLink className="w-3.5 h-3.5" />
        </a>
      </div>

      <div className={`mt-4 grid gap-4 ${compact ? "md:grid-cols-[180px_1fr]" : "lg:grid-cols-[220px_1fr]"}`}>
        {/* Columna QR */}
        <div className="flex flex-col items-center">
          <div className="rounded-2xl bg-white p-3 border border-slate-200 shadow-sm w-full max-w-[210px] aspect-square flex items-center justify-center">
            {qrError ? (
              <p className="text-xs text-red-600 text-center">No se pudo generar el QR</p>
            ) : svgMarkup ? (
              <div
                className="w-full h-full [&>svg]:w-full [&>svg]:h-full"
                dangerouslySetInnerHTML={{ __html: svgMarkup }}
                aria-label={`Código QR para dejar reseña a ${nombreNegocio}`}
              />
            ) : (
              <div className="w-36 h-36 rounded-lg bg-slate-100 animate-pulse" />
            )}
          </div>
          <div className="mt-2.5 flex flex-wrap justify-center gap-1.5 w-full">
            <button type="button" onClick={descargarSvg} className={btnSecondary}>
              <Download className="w-3.5 h-3.5" /> SVG
            </button>
            <button type="button" onClick={descargarPng} className={btnSecondary}>
              <Download className="w-3.5 h-3.5" /> PNG HD
            </button>
          </div>
          <button
            type="button"
            disabled={generandoCartel}
            onClick={descargarCartelMostrador}
            className={`${btnPrimary} mt-2 w-full max-w-[210px]`}
          >
            <Printer className="w-3.5 h-3.5" />
            {generandoCartel ? "Generando…" : "Cartel mostrador PNG"}
          </button>
        </div>

        {/* Columna Enlace + Textos */}
        <div className="min-w-0 space-y-3.5">
          {/* Enlace directo */}
          <div className={boxInner}>
            <p className={`text-xs font-bold uppercase tracking-wide ${subText}`}>
              Enlace directo de reseña
            </p>
            <div className="mt-1.5 flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                readOnly
                value={enlaceDirecto}
                onFocus={(e) => e.currentTarget.select()}
                className={
                  dark
                    ? "flex-1 min-w-0 rounded-lg border border-slate-600 bg-slate-900 px-3 py-2 text-xs sm:text-sm text-slate-100 font-mono"
                    : "flex-1 min-w-0 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs sm:text-sm text-slate-800 font-mono"
                }
              />
              <button
                type="button"
                onClick={() => copiar(enlaceDirecto, "url")}
                className={btnPrimary}
              >
                {copiadoUrl ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                {copiadoUrl ? "Copiado" : "Copiar enlace"}
              </button>
            </div>
          </div>

          {/* Mensaje listo para WhatsApp / Email / Ganareviews */}
          <div className={boxInner}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className={`text-xs font-bold uppercase tracking-wide ${subText}`}>
                Mensaje listo para enviar o automatizar
              </p>
              <div className="flex flex-wrap gap-1">
                {(
                  [
                    { id: "whatsapp", label: "WhatsApp", icon: MessageCircle },
                    { id: "ganareviews", label: "Ganareviews", icon: Sparkles },
                    { id: "email", label: "Email", icon: Mail },
                  ] as const
                ).map(({ id, label, icon: Icon }) => {
                  const active = canal === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setCanal(id)}
                      className={
                        active
                          ? dark
                            ? "inline-flex items-center gap-1 rounded-lg bg-amber-500 text-slate-950 px-2.5 py-1 text-xs font-bold"
                            : "inline-flex items-center gap-1 rounded-lg bg-[#1B4965] text-white px-2.5 py-1 text-xs font-bold"
                          : dark
                            ? "inline-flex items-center gap-1 rounded-lg bg-slate-700/70 text-slate-200 hover:bg-slate-700 px-2.5 py-1 text-xs font-semibold"
                            : "inline-flex items-center gap-1 rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 px-2.5 py-1 text-xs font-semibold"
                      }
                    >
                      <Icon className="w-3.5 h-3.5" /> {label}
                    </button>
                  );
                })}
              </div>
            </div>

            <textarea
              readOnly
              rows={canal === "email" ? 5 : 3}
              value={mensajeSugerido}
              className={
                dark
                  ? "mt-2 w-full rounded-lg border border-slate-600 bg-slate-900 p-2.5 text-xs sm:text-sm text-slate-100 leading-relaxed resize-none"
                  : "mt-2 w-full rounded-lg border border-slate-300 bg-white p-2.5 text-xs sm:text-sm text-slate-800 leading-relaxed resize-none"
              }
            />

            <div className="mt-2 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => copiar(mensajeSugerido, "msg")}
                className={btnSecondary}
              >
                {copiadoMsg ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copiadoMsg ? "Copiado" : "Copiar texto"}
              </button>
              {canal === "whatsapp" && (
                <a
                  href={waHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white px-3.5 py-2 text-xs sm:text-sm font-bold transition-colors"
                >
                  <MessageCircle className="w-3.5 h-3.5" /> Abrir en WhatsApp
                </a>
              )}
              {canal === "ganareviews" && (
                <button
                  type="button"
                  onClick={() => copiar(enlaceCanal, "url")}
                  className={btnSecondary}
                >
                  <Copy className="w-3.5 h-3.5" /> Copiar solo URL ?src=ganareviews
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
