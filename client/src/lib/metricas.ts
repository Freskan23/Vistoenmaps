const SESION = "vem-sesion";

function sesionId(): string {
  try {
    const previa = sessionStorage.getItem(SESION);
    if (previa && previa.length >= 8) return previa;
    const nueva = `s${crypto.randomUUID().replace(/-/g, "").slice(0, 20)}`;
    sessionStorage.setItem(SESION, nueva);
    return nueva;
  } catch {
    return "";
  }
}

export function registrar(tipo: string, ruta: string, slot = "") {
  if (typeof window === "undefined" || navigator.webdriver) return;
  const sesion = sesionId();
  if (!sesion) return;
  const body = JSON.stringify({ sesion, eventos: [{ tipo, ruta, slot }] });
  try {
    if (navigator.sendBeacon) {
      navigator.sendBeacon("/api/eventos", new Blob([body], { type: "application/json" }));
      return;
    }
  } catch { /* el fetch de abajo cubre navegadores sin beacon */ }
  void fetch("/api/eventos", { method: "POST", body, keepalive: true, headers: { "content-type": "application/json" } }).catch(() => {});
}
