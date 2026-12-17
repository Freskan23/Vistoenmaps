/** www y barra final, en un solo salto, hacia el apex sin barra. */
export function urlCanonica(host, pathname, search = "") {
  const limpio = String(host || "").split(":")[0];
  let path = pathname || "/";
  if (path.length > 1 && path.endsWith("/")) path = path.replace(/\/+$/, "") || "/";
  if (limpio !== "www.vistoenmaps.com" && path === (pathname || "/")) return null;
  return `https://vistoenmaps.com${path}${search || ""}`;
}

/** Una línea del mapa: ruta, o `!ruta` si además hay que mandar noindex. */
export function destinoDeEntrada(entrada) {
  if (!entrada) return null;
  const noindex = entrada.startsWith("!");
  const path = noindex ? entrada.slice(1) : entrada;
  if (!path.startsWith("/") || path.startsWith("//") || path.includes("\\") || path.includes("://")) return null;
  return { path, noindex };
}
