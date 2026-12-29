/**
 * De dónde llegó quien escribe o se da de alta.
 * El referrer, la página de aterrizaje y las utm se guardan en la primera página de la visita.
 * La página del envío se lee en el momento de mandar el formulario.
 */

const CLAVE = "vem-llegada";

export interface Llegada {
  referrer: string;
  utm_source: string;
  utm_medium: string;
  utm_campaign: string;
  landing?: string;
  utm_term?: string;
  utm_content?: string;
}

export interface AtribucionEnvio extends Llegada {
  pagina: string;
  landing: string;
  utm_term: string;
  utm_content: string;
}

export function fusionarLlegada(
  previa: Llegada | null,
  referrer: string,
  params: URLSearchParams,
  landing = "",
): Llegada {
  if (previa) return previa;
  return {
    referrer: referrer || "",
    utm_source: params.get("utm_source") || "",
    utm_medium: params.get("utm_medium") || "",
    utm_campaign: params.get("utm_campaign") || "",
    landing: landing || "",
    utm_term: params.get("utm_term") || "",
    utm_content: params.get("utm_content") || "",
  };
}

function vacia(): Llegada {
  return { referrer: "", utm_source: "", utm_medium: "", utm_campaign: "", landing: "", utm_term: "", utm_content: "" };
}

/** Primera carga de la visita. Las visitas siguientes no pisan el origen. */
export function guardarLlegada(): void {
  try {
    if (sessionStorage.getItem(CLAVE)) return;
    const llegada = fusionarLlegada(
      null,
      document.referrer || "",
      new URLSearchParams(window.location.search),
      window.location.href,
    );
    sessionStorage.setItem(CLAVE, JSON.stringify(llegada));
  } catch {
    /* sesión privada: el envío sale sin origen */
  }
}

export function atribucionDeEnvio(): AtribucionEnvio {
  const llegada = vacia();
  try {
    const raw = sessionStorage.getItem(CLAVE);
    if (raw) Object.assign(llegada, JSON.parse(raw));
  } catch {
    /* sin almacén */
  }
  return {
    pagina: window.location.href,
    referrer: llegada.referrer || "",
    landing: llegada.landing || "",
    utm_source: llegada.utm_source || "",
    utm_medium: llegada.utm_medium || "",
    utm_campaign: llegada.utm_campaign || "",
    utm_term: llegada.utm_term || "",
    utm_content: llegada.utm_content || "",
  };
}
