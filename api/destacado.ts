import { createHmac, timingSafeEqual } from "node:crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * Copia de client/src/lib/destacadosContrato.ts para que la función de Vercel no importe fuera de api/.
 * Destacados de pago. Pago único, sin Stripe Tax: se cobra el precio tal cual.
 * Exclusividad: un nacional vigente bloquea los regionales de su categoría,
 * y un regional vigente bloquea el nacional de esa categoría.
 */

export const CUPO_REGIONAL = 10;
export const CUPO_NACIONAL = 10;
export const PRECIO_REGIONAL_CENTIMOS = 10000;
export const PRECIO_NACIONAL_CENTIMOS = 110000;
export const RESERVA_MINUTOS = 30;

/** Fin de la Tarifa Fundador y del Pack Agencias: 1 de enero de 2027 a las 00:00, hora de Madrid (UTC+1). */
export const FIN_TARIFA_FUNDADOR_MS = Date.parse("2027-01-01T00:00:00+01:00");

export function tarifaFundadorTerminada(ahora: number = Date.now()): boolean {
  return ahora >= FIN_TARIFA_FUNDADOR_MS;
}

/** Precios semanales de los Destacados desde el 1 de enero de 2027 (sin IVA). */
export const PRECIOS_SEMANALES = [
  { id: "codigo_postal", ambito: "Código postal", precio: "8 €/semana" },
  { id: "ciudad", ambito: "Ciudad", precio: "15 €/semana" },
  { id: "comunidad", ambito: "Comunidad autónoma", precio: "25 €/semana" },
  { id: "espana", ambito: "Toda España", precio: "80 €/semana" },
] as const;

export const TEXTO_PRECIOS_SEMANALES =
  "Desde el 1 de enero de 2027, los Destacados se contratan por semanas (sin IVA): 8 €/semana por código postal, 15 €/semana por ciudad, 25 €/semana por comunidad autónoma y 80 €/semana en toda España.";

export const TEXTO_FUNDADOR_HASTA =
  "Hasta el 31 de diciembre de 2026 a las 23:59 (hora de Madrid) siguen vigentes la Tarifa Fundador, de 50 €/año por 1 ficha destacada regional, y el Pack Agencias, de 199 €/año por 5 fichas destacadas regionales (sin IVA, pago único y sin renovación automática).";

export const TITULAR = {
  nombre: "PANOJITO LLC",
  forma: "single-member LLC de Montana, Estados Unidos",
  ein: "98-1827093",
  direccion: "1001 S Main St Ste 600, Kalispell, MT 59901, USA",
  email: "hola@vistoenmaps.com",
} as const;

export const TEXTO_IVA =
  "PANOJITO LLC es una entidad estadounidense no establecida en la Unión Europea y no repercute el IVA español. El precio se cobra tal cual, sin añadir impuestos. El cliente contrata como empresario y es responsable de cumplir sus propias obligaciones fiscales, incluida la inversión del sujeto pasivo si le resulta aplicable.";

export type TipoDestacado = "regional" | "nacional";
export type EstadoContrato = "reservado" | "pagado" | "activo" | "expirado" | "cancelado";

export function etiquetaPrecio(centimos: number): string {
  const euros =
    centimos === PRECIO_NACIONAL_CENTIMOS
      ? "1.100"
      : centimos === PRECIO_REGIONAL_CENTIMOS
        ? "100"
        : Math.round(centimos / 100)
            .toString()
            .replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return `${euros} € (sin IVA)`;
}

export function pieCheckout(centimos: number): string {
  return `${etiquetaPrecio(centimos)}. Pago único, sin renovación automática y sin devolución una vez activado el destacado. Prestador: ${TITULAR.nombre}, EIN ${TITULAR.ein}, ${TITULAR.direccion}. ${TITULAR.email}. ${TEXTO_IVA}`;
}

export interface ParametrosPago {
  importe: number;
  expira: number;
  email: string;
  successUrl: string;
  cancelUrl: string;
  contratacionId: string;
  negocioId: string;
  tipo: TipoDestacado;
  categoria: string;
  comunidad: string;
  nombre: string;
}

/** Objeto de Checkout. Sin payment_method_types (tarjeta y Bizum salen solos, en EUR) y sin automatic_tax. */
export function parametrosCheckout(input: ParametrosPago): Record<string, unknown> {
  const etiqueta = etiquetaPrecio(input.importe);
  return {
    mode: "payment",
    expires_at: input.expira,
    customer_email: input.email,
    customer_creation: "always",
    billing_address_collection: "required",
    tax_id_collection: { enabled: true },
    invoice_creation: {
      enabled: true,
      invoice_data: {
        description: `${input.nombre}. ${etiqueta}. Pago único de un año, sin renovación automática.`,
        footer: `${TITULAR.nombre} · EIN ${TITULAR.ein} · ${TITULAR.direccion} · ${TITULAR.email}. ${TEXTO_IVA}`,
      },
    },
    locale: "es",
    success_url: input.successUrl,
    cancel_url: input.cancelUrl,
    metadata: {
      contratacion_id: input.contratacionId,
      negocio_id: input.negocioId,
      tipo: input.tipo,
      categoria: input.categoria,
      comunidad: input.comunidad,
    },
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: "eur",
          unit_amount: input.importe,
          product_data: {
            name: input.nombre,
            description: `${etiqueta}. Un año, pago único, sin renovación automática.`,
          },
        },
      },
    ],
    custom_text: { submit: { message: pieCheckout(input.importe).slice(0, 1200) } },
    integration_identifier: "vistoenmaps_destacados_brnqxkpl",
  };
}

export interface FilaHueco {
  id?: string;
  tipo: TipoDestacado;
  categoria: string;
  comunidad: string | null;
  estado: EstadoContrato;
  reservadoHasta?: string | null;
}

export function reservaViva(fila: FilaHueco, ahora: number): boolean {
  if (fila.estado === "pagado" || fila.estado === "activo") return true;
  if (fila.estado !== "reservado") return false;
  if (!fila.reservadoHasta) return false;
  return Date.parse(fila.reservadoHasta) > ahora;
}

export function cuentaCupo(filas: FilaHueco[], tipo: TipoDestacado, ahora: number): number {
  return filas.filter((fila) => {
    if (fila.tipo !== tipo) return false;
    if (fila.estado === "pagado" || fila.estado === "activo" || fila.estado === "expirado") return true;
    return fila.estado === "reservado" && reservaViva(fila, ahora);
  }).length;
}

export function motivoHueco(
  filas: FilaHueco[],
  tipo: TipoDestacado,
  categoria: string,
  comunidad: string | null,
  ahora: number,
  cupo: number,
): string | null {
  if (cuentaCupo(filas, tipo, ahora) >= cupo) return "Se han agotado las plazas de lanzamiento de esta modalidad.";
  const vivas = filas.filter((fila) => fila.categoria === categoria && reservaViva(fila, ahora));
  if (tipo === "nacional") {
    if (vivas.some((fila) => fila.tipo === "nacional")) return "Ya hay un destacado nacional en esta categoría.";
    if (vivas.some((fila) => fila.tipo === "regional")) {
      return "Hay un destacado regional vigente en esta categoría. El nacional no se vende mientras siga en curso.";
    }
    return null;
  }
  if (!comunidad) return "Falta la comunidad autónoma.";
  if (vivas.some((fila) => fila.tipo === "nacional")) {
    return "Hay un destacado nacional vigente en esta categoría. No se venden regionales mientras siga en curso.";
  }
  if (vivas.some((fila) => fila.tipo === "regional" && fila.comunidad === comunidad)) {
    return "Esa comunidad ya tiene un destacado en esta categoría.";
  }
  return null;
}

export function transicionPago(estado: EstadoContrato, pagado: boolean): { estado: EstadoContrato; activar: boolean } {
  if (!pagado) return { estado, activar: false };
  if (estado === "activo" || estado === "expirado") return { estado, activar: false };
  return { estado: "activo", activar: true };
}

export function transicionCaducidad(estado: EstadoContrato): EstadoContrato {
  return estado === "reservado" ? "cancelado" : estado;
}

export interface ContratadoActivo {
  slug: string;
  categoria: string;
  tipo: TipoDestacado;
  comunidad: string | null;
}

export function aplicarContratados<T extends { slug: string; categoria_slug: string; destacado?: boolean; super_destacado?: boolean; destacado_alcance?: string }>(
  negocios: T[],
  activos: ContratadoActivo[],
): T[] {
  if (!activos.length) return negocios;
  const mapa = new Map(activos.map((fila) => [`${fila.slug}__${fila.categoria}`, fila]));
  return negocios.map((negocio) => {
    const pago = mapa.get(`${negocio.slug}__${negocio.categoria_slug}`);
    if (!pago) return negocio;
    return {
      ...negocio,
      destacado: true,
      super_destacado: true,
      destacado_alcance: pago.tipo === "nacional" ? "espana" : "comunidad",
    };
  });
}


/** Firma de Stripe: t=timestamp,v1=hmac. Rechaza firmas de más de cinco minutos. */
export function firmaStripeValida(payload: string, header: string | undefined, secret: string, ahoraSeg: number): boolean {
  if (!header || !secret) return false;
  let marca = "";
  const firmas: string[] = [];
  for (const parte of header.split(",")) {
    const corte = parte.indexOf("=");
    if (corte < 0) continue;
    const clave = parte.slice(0, corte);
    const valor = parte.slice(corte + 1);
    if (clave === "t") marca = valor;
    if (clave === "v1") firmas.push(valor);
  }
  const tiempo = Number(marca);
  if (!marca || !firmas.length || !Number.isFinite(tiempo) || Math.abs(ahoraSeg - tiempo) > 300) return false;
  const esperado = createHmac("sha256", secret).update(`${marca}.${payload}`).digest("hex");
  const bufEsperado = Buffer.from(esperado);
  return firmas.some((firma) => {
    if (firma.length !== esperado.length) return false;
    return timingSafeEqual(Buffer.from(firma), bufEsperado);
  });
}

export const COMUNIDAD_POR_CIUDAD: Record<string, string> = {
  "a-coruna": "Galicia",
  "a-guarda": "Galicia",
  "abanto": "Aragón",
  "abrera": "Cataluña",
  "adeje": "Canarias",
  "ador": "Comunidad Valenciana",
  "adra": "Andalucía",
  "aduna": "País Vasco",
  "agolada": "Galicia",
  "agoncillo": "La Rioja",
  "aguadulce": "Andalucía",
  "aguilas": "Región de Murcia",
  "aguimes": "Canarias",
  "aia": "País Vasco",
  "ajalvir": "Comunidad de Madrid",
  "alameda": "Andalucía",
  "alange": "Extremadura",
  "alaquas": "Comunidad Valenciana",
  "albacete": "Castilla-La Mancha",
  "albaida-del-aljarafe": "Andalucía",
  "albal": "Comunidad Valenciana",
  "albatarrec": "Cataluña",
  "alberite": "La Rioja",
  "albolote": "Andalucía",
  "alboraya": "Comunidad Valenciana",
  "alcala-de-guadaira": "Andalucía",
  "alcala-de-henares": "Comunidad de Madrid",
  "alcala-de-los-gazules": "Andalucía",
  "alcala-de-xivert": "Comunidad Valenciana",
  "alcalali": "Comunidad Valenciana",
  "alcantarilla": "Región de Murcia",
  "alcasser": "Comunidad Valenciana",
  "alcazar-de-san-juan": "Castilla-La Mancha",
  "alcobendas": "Comunidad de Madrid",
  "alcorcon": "Comunidad de Madrid",
  "alcover": "Cataluña",
  "alcudia": "Islas Baleares",
  "aldaia": "Comunidad Valenciana",
  "aldea-del-fresno": "Comunidad de Madrid",
  "aldeatejada": "Castilla y León",
  "alella": "Cataluña",
  "aleson": "La Rioja",
  "alfafar": "Comunidad Valenciana",
  "algeciras": "Andalucía",
  "algemesi": "Comunidad Valenciana",
  "algete": "Comunidad de Madrid",
  "alginet": "Comunidad Valenciana",
  "algorfa": "Comunidad Valenciana",
  "alguazas": "Región de Murcia",
  "alhama-de-murcia": "Región de Murcia",
  "alhaurin-de-la-torre": "Andalucía",
  "alhaurin-el-grande": "Andalucía",
  "alhendin": "Andalucía",
  "alicante": "Comunidad Valenciana",
  "aljaraque": "Andalucía",
  "almagro": "Castilla-La Mancha",
  "almansa": "Castilla-La Mancha",
  "almassera": "Comunidad Valenciana",
  "almenara": "Comunidad Valenciana",
  "almendralejo": "Extremadura",
  "almensilla": "Andalucía",
  "almeria": "Andalucía",
  "almoradi": "Comunidad Valenciana",
  "almunecar": "Andalucía",
  "alonsotegi": "País Vasco",
  "alora": "Andalucía",
  "alpedrete": "Comunidad de Madrid",
  "altea": "Comunidad Valenciana",
  "altsasu-alsasua": "Navarra",
  "altzaga": "País Vasco",
  "alzira": "Comunidad Valenciana",
  "amposta": "Cataluña",
  "amurrio": "País Vasco",
  "andoain": "País Vasco",
  "andujar": "Andalucía",
  "anorbe": "Navarra",
  "antas-de-ulla": "Galicia",
  "antequera": "Andalucía",
  "aracena": "Andalucía",
  "arafo": "Canarias",
  "arahal": "Andalucía",
  "aranda-de-duero": "Castilla y León",
  "aranguren": "País Vasco",
  "aranjuez": "Comunidad de Madrid",
  "archidona": "Andalucía",
  "arcos-de-la-frontera": "Andalucía",
  "arenas": "Andalucía",
  "arenas-de-san-pedro": "Castilla y León",
  "arenys-de-mar": "Cataluña",
  "arenys-de-munt": "Cataluña",
  "ares": "Galicia",
  "arevalo": "Castilla y León",
  "argamasilla-de-alba": "Castilla-La Mancha",
  "argamasilla-de-calatrava": "Castilla-La Mancha",
  "arganda-del-rey": "Comunidad de Madrid",
  "argentona": "Cataluña",
  "arguedas": "Navarra",
  "armilla": "Andalucía",
  "arminon": "País Vasco",
  "armuna-de-tajuna": "Castilla-La Mancha",
  "arnes": "Cataluña",
  "arona": "Canarias",
  "arrasate-mondragon": "País Vasco",
  "arrecife": "Canarias",
  "arrigorriaga": "País Vasco",
  "arroyomolinos": "Comunidad de Madrid",
  "arteixo": "Galicia",
  "arucas": "Canarias",
  "arzua": "Galicia",
  "aspe": "Comunidad Valenciana",
  "astigarraga": "País Vasco",
  "atarfe": "Andalucía",
  "avila": "Castilla y León",
  "aviles": "Principado de Asturias",
  "avinyo": "Cataluña",
  "ayamonte": "Andalucía",
  "azagra": "Navarra",
  "azuqueca-de-henares": "Castilla-La Mancha",
  "babilafuente": "Castilla y León",
  "badajoz": "Extremadura",
  "badalona": "Cataluña",
  "baena": "Andalucía",
  "baiona": "Galicia",
  "balmaseda": "País Vasco",
  "banos-de-rio-tobia": "La Rioja",
  "barakaldo": "País Vasco",
  "baranain": "Navarra",
  "barbastro": "Aragón",
  "barbate": "Andalucía",
  "barbens": "Cataluña",
  "barbera-del-valles": "Cataluña",
  "barcelona": "Cataluña",
  "bargas": "Castilla-La Mancha",
  "basauri": "País Vasco",
  "batres": "Comunidad de Madrid",
  "baza": "Andalucía",
  "beasain": "País Vasco",
  "becerril-de-la-sierra": "Comunidad de Madrid",
  "begues": "Cataluña",
  "begur": "Cataluña",
  "bejar": "Castilla y León",
  "belalcazar": "Andalucía",
  "bell-lloc-d-urgell": "Cataluña",
  "bellreguard": "Comunidad Valenciana",
  "bembibre": "Castilla y León",
  "benacazon": "Andalucía",
  "benahavis": "Andalucía",
  "benalmadena": "Andalucía",
  "benalup-casas-viejas": "Andalucía",
  "benavente": "Castilla y León",
  "benetusser": "Comunidad Valenciana",
  "benicarlo": "Comunidad Valenciana",
  "benidorm": "Comunidad Valenciana",
  "beniel": "Región de Murcia",
  "benilloba": "Comunidad Valenciana",
  "beniparrell": "Comunidad Valenciana",
  "benissa": "Comunidad Valenciana",
  "bera": "Navarra",
  "berango": "País Vasco",
  "berbinzana": "Navarra",
  "bergara": "País Vasco",
  "beriain": "Navarra",
  "berlanga": "Extremadura",
  "bermeo": "País Vasco",
  "bescano": "Cataluña",
  "betanzos": "Galicia",
  "betera": "Comunidad Valenciana",
  "betxi": "Comunidad Valenciana",
  "biar": "Comunidad Valenciana",
  "bigues-i-riells": "Cataluña",
  "bilbao": "País Vasco",
  "binefar": "Aragón",
  "binissalem": "Islas Baleares",
  "blanes": "Cataluña",
  "boadilla-del-monte": "Comunidad de Madrid",
  "bocairent": "Comunidad Valenciana",
  "boecillo": "Castilla y León",
  "boiro": "Galicia",
  "bollullos-de-la-mitacion": "Andalucía",
  "bolulla": "Comunidad Valenciana",
  "bormujos": "Andalucía",
  "borriol": "Comunidad Valenciana",
  "brena-baja": "Canarias",
  "brenes": "Andalucía",
  "brion": "Galicia",
  "briviesca": "Castilla y León",
  "brunete": "Comunidad de Madrid",
  "bunol": "Comunidad Valenciana",
  "burgos": "Castilla y León",
  "burjassot": "Comunidad Valenciana",
  "bustarviejo": "Comunidad de Madrid",
  "cabanas": "Galicia",
  "cabanes": "Comunidad Valenciana",
  "cabanillas-del-campo": "Castilla-La Mancha",
  "cabezon-de-la-sal": "Cantabria",
  "cabezon-de-pisuerga": "Castilla y León",
  "cabrera-de-mar": "Cataluña",
  "cabrerizos": "Castilla y León",
  "cabrils": "Cataluña",
  "caceres": "Extremadura",
  "cadalso-de-los-vidrios": "Comunidad de Madrid",
  "cadiz": "Andalucía",
  "cadreita": "Navarra",
  "cajar": "Andalucía",
  "calafell": "Cataluña",
  "calahorra": "La Rioja",
  "calders": "Cataluña",
  "caldes-d-estrac": "Cataluña",
  "caldes-de-malavella": "Cataluña",
  "caldes-de-montbui": "Cataluña",
  "calella": "Cataluña",
  "callosa-d-en-sarria": "Comunidad Valenciana",
  "callosa-de-segura": "Comunidad Valenciana",
  "calp": "Comunidad Valenciana",
  "calvia": "Islas Baleares",
  "camarena": "Castilla-La Mancha",
  "camargo": "Cantabria",
  "camarma-de-esteruelas": "Comunidad de Madrid",
  "camas": "Andalucía",
  "cambados": "Galicia",
  "cambre": "Galicia",
  "cambrils": "Cataluña",
  "campanario": "Extremadura",
  "campo-real": "Comunidad de Madrid",
  "campos": "Islas Baleares",
  "campos-del-rio": "Región de Murcia",
  "canada": "Comunidad Valenciana",
  "canada-rosal": "Andalucía",
  "canales-de-la-sierra": "La Rioja",
  "canals": "Comunidad Valenciana",
  "candelaria": "Canarias",
  "canet-d-en-berenguer": "Comunidad Valenciana",
  "canet-de-mar": "Cataluña",
  "cangas": "Galicia",
  "cangas-de-onis": "Principado de Asturias",
  "canovelles": "Cataluña",
  "canyelles": "Cataluña",
  "caravaca-de-la-cruz": "Región de Murcia",
  "carbajosa-de-la-sagrada": "Castilla y León",
  "carballo": "Galicia",
  "carboneras": "Andalucía",
  "cardedeu": "Cataluña",
  "carlet": "Comunidad Valenciana",
  "carmona": "Andalucía",
  "carral": "Galicia",
  "carranque": "Castilla-La Mancha",
  "cartagena": "Región de Murcia",
  "cartama": "Andalucía",
  "cartaya": "Andalucía",
  "casalarreina": "La Rioja",
  "casares": "Andalucía",
  "casariche": "Andalucía",
  "casarrubios-del-monte": "Castilla-La Mancha",
  "casarrubuelos": "Comunidad de Madrid",
  "casas-de-fernando-alonso": "Castilla-La Mancha",
  "cascajares-de-la-sierra": "Castilla y León",
  "cascante": "Comunidad Valenciana",
  "cassa-de-la-selva": "Cataluña",
  "castalla": "Comunidad Valenciana",
  "castejon": "Navarra",
  "castellar-de-la-frontera": "Andalucía",
  "castellar-del-valles": "Cataluña",
  "castellbisbal": "Cataluña",
  "castelldefels": "Cataluña",
  "castellgali": "Cataluña",
  "castello-d-empuries": "Cataluña",
  "castelloli": "Cataluña",
  "castellon": "Comunidad Valenciana",
  "castilleja-de-la-cuesta": "Andalucía",
  "castro-urdiales": "Cantabria",
  "castuera": "Extremadura",
  "catadau": "Comunidad Valenciana",
  "catarroja": "Comunidad Valenciana",
  "catral": "Comunidad Valenciana",
  "caudete": "Castilla-La Mancha",
  "cebolla": "Castilla-La Mancha",
  "cehegin": "Región de Murcia",
  "celanova": "Galicia",
  "cenes-de-la-vega": "Andalucía",
  "centelles": "Cataluña",
  "cerceda": "Comunidad de Madrid",
  "cercedilla": "Comunidad de Madrid",
  "cerdanyola-del-valles": "Cataluña",
  "cervello": "Cataluña",
  "cervera": "Cataluña",
  "ceuta": "Ceuta",
  "chamartin": "Comunidad de Madrid",
  "chapineria": "Comunidad de Madrid",
  "chauchina": "Andalucía",
  "cheste": "Comunidad Valenciana",
  "chiclana-de-la-frontera": "Andalucía",
  "chipiona": "Andalucía",
  "chozas-de-canales": "Castilla-La Mancha",
  "churriana-de-la-vega": "Andalucía",
  "ciempozuelos": "Comunidad de Madrid",
  "cieza": "Región de Murcia",
  "cigales": "Castilla y León",
  "cijuela": "Andalucía",
  "cintruenigo": "Navarra",
  "ciudad-real": "Castilla-La Mancha",
  "ciudad-rodrigo": "Castilla y León",
  "coana": "Principado de Asturias",
  "cobena": "Comunidad de Madrid",
  "cocentaina": "Comunidad Valenciana",
  "coin": "Andalucía",
  "collado-mediano": "Comunidad de Madrid",
  "collado-villalba": "Comunidad de Madrid",
  "collbato": "Cataluña",
  "colmenar": "Andalucía",
  "colmenar-de-oreja": "Comunidad de Madrid",
  "colmenar-viejo": "Comunidad de Madrid",
  "colmenarejo": "Comunidad de Madrid",
  "competa": "Andalucía",
  "conil-de-la-frontera": "Andalucía",
  "corbera": "Comunidad Valenciana",
  "corbera-de-llobregat": "Cataluña",
  "cordoba": "Andalucía",
  "cordovilla": "Castilla y León",
  "coria": "Extremadura",
  "coria-del-rio": "Andalucía",
  "cornella-de-llobregat": "Cataluña",
  "cortegada": "Galicia",
  "coslada": "Comunidad de Madrid",
  "creixell": "Cataluña",
  "crevillent": "Comunidad Valenciana",
  "cuarte-de-huerva": "Aragón",
  "cubelles": "Cataluña",
  "cuenca": "Castilla-La Mancha",
  "cuevas-del-almanzora": "Andalucía",
  "cullar-vega": "Andalucía",
  "cullera": "Comunidad Valenciana",
  "culleredo": "Galicia",
  "cunit": "Cataluña",
  "daganzo-de-arriba": "Comunidad de Madrid",
  "denia": "Comunidad Valenciana",
  "dolores": "Comunidad Valenciana",
  "don-benito": "Extremadura",
  "doninos-de-salamanca": "Castilla y León",
  "donostia-san-sebastian": "País Vasco",
  "dos-hermanas": "Andalucía",
  "durango": "País Vasco",
  "durcal": "Andalucía",
  "ecija": "Andalucía",
  "eibar": "País Vasco",
  "eivissa": "Islas Baleares",
  "ejea-de-los-caballeros": "Aragón",
  "el-alamo": "Comunidad de Madrid",
  "el-campello": "Comunidad Valenciana",
  "el-casar": "Extremadura",
  "el-catllar": "Cataluña",
  "el-cuervo": "Andalucía",
  "el-ejido": "Andalucía",
  "el-escorial": "Comunidad de Madrid",
  "el-espinar": "Región de Murcia",
  "el-manzano": "Castilla y León",
  "el-masnou": "Cataluña",
  "el-molar": "Comunidad de Madrid",
  "el-morell": "Cataluña",
  "el-papiol": "Cataluña",
  "el-pinar": "Canarias",
  "el-prat-de-llobregat": "Cataluña",
  "el-rosario": "Canarias",
  "el-toboso": "Castilla-La Mancha",
  "el-vendrell": "Cataluña",
  "el-verger": "Comunidad Valenciana",
  "el-viso-de-san-juan": "Castilla-La Mancha",
  "el-viso-del-alcor": "Andalucía",
  "elche": "Comunidad Valenciana",
  "elda": "Comunidad Valenciana",
  "elgoibar": "País Vasco",
  "elorrio": "País Vasco",
  "enguera": "Comunidad Valenciana",
  "entrena": "La Rioja",
  "erandio": "País Vasco",
  "ermua": "País Vasco",
  "errenteria": "País Vasco",
  "errigoiti": "País Vasco",
  "esparreguera": "Cataluña",
  "espartinas": "Andalucía",
  "espejo": "Andalucía",
  "esplugues-de-llobregat": "Cataluña",
  "estepa": "Andalucía",
  "estepona": "Andalucía",
  "falces": "Navarra",
  "felanitx": "Islas Baleares",
  "fene": "Galicia",
  "ferrol": "Galicia",
  "figueres": "Cataluña",
  "finestrat": "Comunidad Valenciana",
  "fisterra": "Galicia",
  "foios": "Comunidad Valenciana",
  "fondarella": "Cataluña",
  "fontanar": "Castilla-La Mancha",
  "fortaleny": "Comunidad Valenciana",
  "fortia": "Cataluña",
  "fortuna": "Región de Murcia",
  "fuengirola": "Andalucía",
  "fuenlabrada": "Comunidad de Madrid",
  "fuenmayor": "La Rioja",
  "fuensalida": "Castilla-La Mancha",
  "fuente-alamo": "Castilla-La Mancha",
  "fuente-el-olmo-de-iscar": "Castilla y León",
  "fuente-el-saz-de-jarama": "Comunidad de Madrid",
  "fuente-obejuna": "Andalucía",
  "fuente-vaqueros": "Andalucía",
  "fuentes-de-andalucia": "Andalucía",
  "galapagar": "Comunidad de Madrid",
  "galdakao": "País Vasco",
  "gandia": "Comunidad Valenciana",
  "garai": "País Vasco",
  "garralda": "Navarra",
  "garrucha": "Andalucía",
  "gaucin": "Andalucía",
  "gava": "Cataluña",
  "geldo": "Comunidad Valenciana",
  "gelida": "Cataluña",
  "genoves": "Comunidad Valenciana",
  "gernika-lumo": "País Vasco",
  "getafe": "Comunidad de Madrid",
  "getaria": "País Vasco",
  "getxo": "País Vasco",
  "gibraleon": "Andalucía",
  "gijon": "Principado de Asturias",
  "gines": "Andalucía",
  "girona": "Cataluña",
  "godella": "Comunidad Valenciana",
  "godelleta": "Comunidad Valenciana",
  "gojar": "Andalucía",
  "grado": "Principado de Asturias",
  "granada": "Andalucía",
  "granja-de-rocamora": "Comunidad Valenciana",
  "granollers": "Cataluña",
  "grinon": "Comunidad de Madrid",
  "guadalajara": "Castilla-La Mancha",
  "guadalupe": "Extremadura",
  "guadarrama": "Comunidad de Madrid",
  "guadassuar": "Comunidad Valenciana",
  "guardamar-del-segura": "Comunidad Valenciana",
  "guijuelo": "Castilla y León",
  "haro": "La Rioja",
  "herencia": "Castilla-La Mancha",
  "hernani": "País Vasco",
  "higuera-de-la-serena": "Extremadura",
  "hijar": "Aragón",
  "hinojosa-del-duque": "Andalucía",
  "horche": "Castilla-La Mancha",
  "hoyo-de-manzanares": "Comunidad de Madrid",
  "huelva": "Andalucía",
  "huercal-de-almeria": "Andalucía",
  "huercal-overa": "Andalucía",
  "huesca": "Aragón",
  "huetor-tajar": "Andalucía",
  "huetor-vega": "Andalucía",
  "humanes-de-madrid": "Comunidad de Madrid",
  "ibarra": "País Vasco",
  "ibi": "Comunidad Valenciana",
  "icod-de-los-vinos": "Canarias",
  "idiazabal": "País Vasco",
  "igualada": "Cataluña",
  "iguzquiza": "Navarra",
  "illescas": "Castilla-La Mancha",
  "inca": "Islas Baleares",
  "ingenio": "Canarias",
  "irun": "País Vasco",
  "irurtzun": "Navarra",
  "isla-cristina": "Andalucía",
  "isla-mayor": "Andalucía",
  "iurreta": "País Vasco",
  "iznajar": "Andalucía",
  "jaca": "Aragón",
  "jaen": "Andalucía",
  "jerez-de-la-frontera": "Andalucía",
  "jun": "Andalucía",
  "l-alcora": "Comunidad Valenciana",
  "l-alcudia": "Comunidad Valenciana",
  "l-aldea": "Cataluña",
  "l-alfas-del-pi": "Comunidad Valenciana",
  "l-ametlla-de-mar": "Cataluña",
  "l-ametlla-del-valles": "Cataluña",
  "l-arboc": "Cataluña",
  "l-atzubia": "Comunidad Valenciana",
  "l-eliana": "Comunidad Valenciana",
  "l-escala": "Cataluña",
  "l-espluga-de-francoli": "Cataluña",
  "l-hospitalet-de-llobregat": "Cataluña",
  "la-adrada": "Castilla y León",
  "la-alberca": "Castilla y León",
  "la-baneza": "Castilla y León",
  "la-cabrera": "Comunidad de Madrid",
  "la-campana": "Andalucía",
  "la-canonja": "Cataluña",
  "la-carrera": "Principado de Asturias",
  "la-font-d-en-carros": "Comunidad Valenciana",
  "la-garriga": "Cataluña",
  "la-granada": "Cataluña",
  "la-granja": "Castilla y León",
  "la-horcajada": "Castilla y León",
  "la-hoya": "Castilla y León",
  "la-linea-de-la-concepcion": "Andalucía",
  "la-llagosta": "Cataluña",
  "la-llosa-de-ranes": "Comunidad Valenciana",
  "la-matanza-de-acentejo": "Canarias",
  "la-muela": "Aragón",
  "la-nava-de-ricomalillo": "Castilla-La Mancha",
  "la-nucia": "Comunidad Valenciana",
  "la-orotava": "Canarias",
  "la-palma-de-cervello": "Cataluña",
  "la-pobla-de-farnals": "Comunidad Valenciana",
  "la-pobla-de-segur": "Cataluña",
  "la-pobla-de-vallbona": "Comunidad Valenciana",
  "la-puebla-de-alfinden": "Aragón",
  "la-puebla-de-montalban": "Castilla-La Mancha",
  "la-pueblanueva": "Castilla-La Mancha",
  "la-rinconada": "Andalucía",
  "la-roca-del-valles": "Cataluña",
  "la-secuita": "Cataluña",
  "la-seu-d-urgell": "Cataluña",
  "la-solana": "Castilla-La Mancha",
  "la-torre": "Comunidad Valenciana",
  "la-torre-de-esteban-hambran": "Castilla-La Mancha",
  "la-union": "Región de Murcia",
  "la-vall-d-uixo": "Comunidad Valenciana",
  "la-victoria-de-acentejo": "Canarias",
  "la-vilavella": "Comunidad Valenciana",
  "la-zarza": "Castilla y León",
  "la-zubia": "Andalucía",
  "labastida-bastida": "País Vasco",
  "lachar": "Andalucía",
  "laguardia": "País Vasco",
  "lagunilla": "Castilla y León",
  "lalin": "Galicia",
  "langreo": "Principado de Asturias",
  "lardero": "La Rioja",
  "laredo": "Cantabria",
  "las-cabezas-de-san-juan": "Andalucía",
  "las-gabias": "Andalucía",
  "las-mesas": "Castilla-La Mancha",
  "las-palmas": "Canarias",
  "las-pedroneras": "Castilla-La Mancha",
  "las-rozas-de-madrid": "Comunidad de Madrid",
  "las-torres-de-cotillas": "Región de Murcia",
  "las-ventas-de-retamosa": "Castilla-La Mancha",
  "lazkao": "País Vasco",
  "lebrija": "Andalucía",
  "leganes": "Comunidad de Madrid",
  "legarda": "Navarra",
  "legutio": "País Vasco",
  "lekunberri": "Navarra",
  "leon": "Castilla y León",
  "lepe": "Andalucía",
  "lerma": "Castilla y León",
  "les-borges-del-camp": "Cataluña",
  "linares": "Andalucía",
  "llanca": "Cataluña",
  "llanera": "Principado de Asturias",
  "llardecans": "Cataluña",
  "lleida": "Cataluña",
  "llica-d-amunt": "Cataluña",
  "llica-de-vall": "Cataluña",
  "lliria": "Comunidad Valenciana",
  "llombai": "Comunidad Valenciana",
  "lloret-de-mar": "Cataluña",
  "llucmajor": "Islas Baleares",
  "lodosa": "Navarra",
  "loeches": "Comunidad de Madrid",
  "logrono": "La Rioja",
  "loiu": "País Vasco",
  "loja": "Andalucía",
  "lora-del-rio": "Andalucía",
  "lorca": "Región de Murcia",
  "lorqui": "Región de Murcia",
  "los-alcazares": "Región de Murcia",
  "los-barrios": "Andalucía",
  "los-molinos": "Comunidad de Madrid",
  "los-montesinos": "Comunidad Valenciana",
  "los-palacios-y-villafranca": "Andalucía",
  "los-realejos": "Canarias",
  "los-santos-de-la-humosa": "Comunidad de Madrid",
  "lucena": "Andalucía",
  "lugo": "Galicia",
  "lumbier": "Navarra",
  "lumpiaque": "Aragón",
  "macanet-de-la-selva": "Cataluña",
  "maceda": "Galicia",
  "madrid": "Comunidad de Madrid",
  "madridejos": "Castilla-La Mancha",
  "madrigal-de-la-vera": "Extremadura",
  "magan": "Castilla-La Mancha",
  "mairena-del-alcor": "Andalucía",
  "mairena-del-aljarafe": "Andalucía",
  "majadahonda": "Comunidad de Madrid",
  "malaga": "Andalucía",
  "malgrat-de-mar": "Cataluña",
  "mallabia": "País Vasco",
  "manacor": "Islas Baleares",
  "manilva": "Andalucía",
  "manises": "Comunidad Valenciana",
  "manresa": "Cataluña",
  "manzanares": "Castilla-La Mancha",
  "manzanares-el-real": "Comunidad de Madrid",
  "manzanilla": "Andalucía",
  "maracena": "Andalucía",
  "marbella": "Andalucía",
  "marchamalo": "Castilla-La Mancha",
  "marchena": "Andalucía",
  "marines": "Comunidad Valenciana",
  "martorell": "Cataluña",
  "martos": "Andalucía",
  "masquefa": "Cataluña",
  "massalfassar": "Comunidad Valenciana",
  "massamagrell": "Comunidad Valenciana",
  "massanassa": "Comunidad Valenciana",
  "matadepera": "Cataluña",
  "mataro": "Cataluña",
  "mazarron": "Región de Murcia",
  "meco": "Comunidad de Madrid",
  "medina-de-pomar": "Castilla y León",
  "medina-sidonia": "Andalucía",
  "mejorada-del-campo": "Comunidad de Madrid",
  "meliana": "Comunidad Valenciana",
  "melilla": "Melilla",
  "mengibar": "Andalucía",
  "merida": "Extremadura",
  "miajadas": "Extremadura",
  "miengo": "Cantabria",
  "mieres": "Principado de Asturias",
  "miguelturra": "Castilla-La Mancha",
  "mijas": "Andalucía",
  "milagro": "Navarra",
  "miraflores-de-la-sierra": "Comunidad de Madrid",
  "miranda-de-arga": "Navarra",
  "miranda-de-ebro": "Castilla y León",
  "mislata": "Comunidad Valenciana",
  "moana": "Galicia",
  "mogan": "Canarias",
  "moguer": "Andalucía",
  "moia": "Cataluña",
  "mojacar": "Andalucía",
  "molina-de-segura": "Región de Murcia",
  "molins-de-rei": "Cataluña",
  "mollet-del-valles": "Cataluña",
  "monachil": "Andalucía",
  "moncada": "Comunidad Valenciana",
  "monforte-de-lemos": "Galicia",
  "mont-roig-del-camp": "Cataluña",
  "montalban": "Aragón",
  "montbrio-del-camp": "Cataluña",
  "montcada-i-reixac": "Cataluña",
  "monteagudo": "Región de Murcia",
  "montejo-de-la-sierra": "Comunidad de Madrid",
  "montgat": "Cataluña",
  "montilla": "Andalucía",
  "montmelo": "Cataluña",
  "montornes-del-valles": "Cataluña",
  "mora": "Castilla-La Mancha",
  "moraleja": "Extremadura",
  "moraleja-de-enmedio": "Comunidad de Madrid",
  "moralzarzal": "Comunidad de Madrid",
  "morata-de-tajuna": "Comunidad de Madrid",
  "moratalla": "Región de Murcia",
  "moron-de-la-frontera": "Andalucía",
  "mostoles": "Comunidad de Madrid",
  "mota-del-cuervo": "Castilla-La Mancha",
  "motril": "Andalucía",
  "munera": "Castilla-La Mancha",
  "mungia": "País Vasco",
  "murcia": "Región de Murcia",
  "muro": "Islas Baleares",
  "muro-de-alcoy": "Comunidad Valenciana",
  "museros": "Comunidad Valenciana",
  "mutxamel": "Comunidad Valenciana",
  "najera": "La Rioja",
  "naron": "Galicia",
  "navacerrada": "Comunidad de Madrid",
  "navalcarnero": "Comunidad de Madrid",
  "navalmoral-de-la-mata": "Extremadura",
  "navarcles": "Cataluña",
  "navarrete": "País Vasco",
  "navas-del-rey": "Comunidad de Madrid",
  "navia": "Principado de Asturias",
  "nerja": "Andalucía",
  "nigran": "Galicia",
  "noia": "Galicia",
  "noja": "Cantabria",
  "novelda": "Comunidad Valenciana",
  "nuevo-baztan": "Comunidad de Madrid",
  "nules": "Comunidad Valenciana",
  "numancia-de-la-sagra": "Castilla-La Mancha",
  "o-carballino": "Galicia",
  "o-porrino": "Galicia",
  "ocana": "Castilla-La Mancha",
  "ogijares": "Andalucía",
  "oiz": "País Vasco",
  "oleiros": "Galicia",
  "olesa-de-montserrat": "Cataluña",
  "olias-del-rey": "Castilla-La Mancha",
  "oliva": "Comunidad Valenciana",
  "olivares": "Andalucía",
  "olivella": "Cataluña",
  "olula-del-rio": "Andalucía",
  "olvera": "Andalucía",
  "onati": "País Vasco",
  "onda": "Comunidad Valenciana",
  "ondara": "Comunidad Valenciana",
  "ontigola": "Castilla-La Mancha",
  "ordes": "Galicia",
  "orea": "Castilla-La Mancha",
  "orihuela": "Comunidad Valenciana",
  "orio": "País Vasco",
  "ortuella": "País Vasco",
  "osuna": "Andalucía",
  "oteiza": "Navarra",
  "ourense": "Galicia",
  "oviedo": "Principado de Asturias",
  "oyon-oion": "País Vasco",
  "padul": "Andalucía",
  "paiporta": "Comunidad Valenciana",
  "palafrugell": "Cataluña",
  "palau-solita-i-plegamans": "Cataluña",
  "palencia": "Castilla y León",
  "palleja": "Cataluña",
  "palma": "Islas Baleares",
  "palma-del-rio": "Andalucía",
  "palmera": "Comunidad Valenciana",
  "palomares-del-rio": "Andalucía",
  "palos-de-la-frontera": "Andalucía",
  "pamplona": "Navarra",
  "paracuellos-de-jarama": "Comunidad de Madrid",
  "paradas": "Andalucía",
  "parauta": "Andalucía",
  "pareja": "Castilla-La Mancha",
  "parets-del-valles": "Cataluña",
  "parla": "Comunidad de Madrid",
  "paterna": "Comunidad Valenciana",
  "peal-de-becerro": "Andalucía",
  "pedreguer": "Comunidad Valenciana",
  "pedrera": "Andalucía",
  "pego": "Comunidad Valenciana",
  "peligros": "Andalucía",
  "penaranda-de-bracamonte": "Castilla y León",
  "petrer": "Comunidad Valenciana",
  "picanya": "Comunidad Valenciana",
  "picassent": "Comunidad Valenciana",
  "piedrabuena": "Castilla-La Mancha",
  "piera": "Cataluña",
  "pilar-de-la-horadada": "Comunidad Valenciana",
  "pilas": "Andalucía",
  "piles": "Comunidad Valenciana",
  "pineda-de-mar": "Cataluña",
  "pinos-puente": "Andalucía",
  "pinseque": "Aragón",
  "pinto": "Comunidad de Madrid",
  "pioz": "Castilla-La Mancha",
  "pizarra": "Andalucía",
  "plasencia": "Extremadura",
  "plentzia": "País Vasco",
  "pol": "Galicia",
  "polinya": "Cataluña",
  "ponferrada": "Castilla y León",
  "ponteareas": "Galicia",
  "pontevedra": "Galicia",
  "portillo": "Castilla y León",
  "poveda": "Castilla y León",
  "pozuelo-de-alarcon": "Comunidad de Madrid",
  "pradejon": "La Rioja",
  "pravia": "Principado de Asturias",
  "premia-de-dalt": "Cataluña",
  "premia-de-mar": "Cataluña",
  "priego-de-cordoba": "Andalucía",
  "pucol": "Comunidad Valenciana",
  "puente-genil": "Andalucía",
  "puerto-de-la-cruz": "Canarias",
  "puerto-del-rosario": "Canarias",
  "puerto-lumbreras": "Región de Murcia",
  "puerto-real": "Andalucía",
  "pujerra": "Andalucía",
  "pulianas": "Andalucía",
  "punta-umbria": "Andalucía",
  "quart-de-poblet": "Comunidad Valenciana",
  "quintanar-de-la-orden": "Castilla-La Mancha",
  "rafelbunyol": "Comunidad Valenciana",
  "ramales-de-la-victoria": "Cantabria",
  "real-de-gandia": "Comunidad Valenciana",
  "recas": "Castilla-La Mancha",
  "redondela": "Galicia",
  "redovan": "Comunidad Valenciana",
  "renau": "Cataluña",
  "requena": "Comunidad Valenciana",
  "reus": "Cataluña",
  "riaza": "Castilla y León",
  "riba-roja-de-turia": "Comunidad Valenciana",
  "ribadeo": "Galicia",
  "ribeira": "Galicia",
  "rincon-de-la-victoria": "Andalucía",
  "rioja": "Andalucía",
  "ripollet": "Cataluña",
  "riudarenes": "Cataluña",
  "riudellots-de-la-selva": "Cataluña",
  "riudoms": "Cataluña",
  "rivas-vaciamadrid": "Comunidad de Madrid",
  "robledo-de-chavela": "Comunidad de Madrid",
  "robliza-de-cojos": "Castilla y León",
  "rocafort": "Comunidad Valenciana",
  "rociana-del-condado": "Andalucía",
  "roda-de-bera": "Cataluña",
  "rois": "Galicia",
  "rojales": "Comunidad Valenciana",
  "ronda": "Andalucía",
  "roquetas-de-mar": "Andalucía",
  "roses": "Cataluña",
  "rota": "Andalucía",
  "rubena": "Castilla y León",
  "rubi": "Cataluña",
  "rute": "Andalucía",
  "sabadell": "Cataluña",
  "sada": "Galicia",
  "salamanca": "Castilla y León",
  "salinas": "Comunidad Valenciana",
  "salobrena": "Andalucía",
  "salou": "Cataluña",
  "salt": "Cataluña",
  "salteras": "Andalucía",
  "san-adrian": "Navarra",
  "san-agustin-del-guadalix": "Comunidad de Madrid",
  "san-bartolome": "Canarias",
  "san-bartolome-de-tirajana": "Canarias",
  "san-clemente": "Castilla-La Mancha",
  "san-cristobal-de-la-laguna": "Canarias",
  "san-fernando": "Andalucía",
  "san-fernando-de-henares": "Comunidad de Madrid",
  "san-fulgencio": "Comunidad Valenciana",
  "san-isidro": "Canarias",
  "san-javier": "Región de Murcia",
  "san-juan-de-aznalfarache": "Andalucía",
  "san-juan-del-puerto": "Andalucía",
  "san-lorenzo-de-el-escorial": "Comunidad de Madrid",
  "san-martin-de-la-vega": "Comunidad de Madrid",
  "san-martin-de-valdeiglesias": "Comunidad de Madrid",
  "san-miguel-de-salinas": "Comunidad Valenciana",
  "san-pedro": "Castilla-La Mancha",
  "san-pedro-del-pinatar": "Región de Murcia",
  "san-roque": "Andalucía",
  "san-sebastian": "País Vasco",
  "san-sebastian-de-los-reyes": "Comunidad de Madrid",
  "san-vicente-de-alcantara": "Extremadura",
  "san-vicente-de-la-sonsierra": "La Rioja",
  "sanlucar-de-barrameda": "Andalucía",
  "sanlucar-la-mayor": "Andalucía",
  "sant-adria-de-besos": "Cataluña",
  "sant-andreu-de-la-barca": "Cataluña",
  "sant-andreu-de-llavaneres": "Cataluña",
  "sant-antoni-de-portmany": "Islas Baleares",
  "sant-antoni-de-vilamajor": "Cataluña",
  "sant-boi-de-llobregat": "Cataluña",
  "sant-celoni": "Cataluña",
  "sant-cugat-del-valles": "Cataluña",
  "sant-cugat-sesgarrigues": "Cataluña",
  "sant-feliu-de-llobregat": "Cataluña",
  "sant-fost-de-campsentelles": "Cataluña",
  "sant-fruitos-de-bages": "Cataluña",
  "sant-joan-d-alacant": "Comunidad Valenciana",
  "sant-joan-de-vilatorrada": "Cataluña",
  "sant-joan-despi": "Cataluña",
  "sant-just-desvern": "Cataluña",
  "sant-pere-de-ribes": "Cataluña",
  "sant-pere-de-riudebitlles": "Cataluña",
  "sant-quirze-del-valles": "Cataluña",
  "sant-sadurni-d-anoia": "Cataluña",
  "sant-vicenc-de-montalt": "Cataluña",
  "sant-vicenc-dels-horts": "Cataluña",
  "santa-cecilia": "Castilla y León",
  "santa-coloma-de-cervello": "Cataluña",
  "santa-coloma-de-gramenet": "Cataluña",
  "santa-coloma-de-queralt": "Cataluña",
  "santa-cristina-de-la-polvorosa": "Castilla y León",
  "santa-cruz-de-bezana": "Cantabria",
  "santa-cruz-de-tenerife": "Canarias",
  "santa-eularia-des-riu": "Islas Baleares",
  "santa-fe": "Cataluña",
  "santa-lucia-de-tirajana": "Canarias",
  "santa-maria-de-palautordera": "Cataluña",
  "santa-maria-del-paramo": "Castilla y León",
  "santa-maria-del-tietar": "Castilla y León",
  "santa-marta-de-tormes": "Castilla y León",
  "santa-olalla": "Castilla-La Mancha",
  "santa-oliva": "Cataluña",
  "santa-perpetua-de-mogoda": "Cataluña",
  "santa-pola": "Comunidad Valenciana",
  "santander": "Cantabria",
  "santanyi": "Islas Baleares",
  "santervas-de-la-vega": "Castilla y León",
  "santiago-de-compostela": "Galicia",
  "santiponce": "Andalucía",
  "santiuste-de-san-juan-bautista": "Castilla y León",
  "santo-domingo-de-la-calzada": "La Rioja",
  "santomera": "Región de Murcia",
  "santona": "Cantabria",
  "santovenia-de-pisuerga": "Castilla y León",
  "santpedor": "Cataluña",
  "santurtzi": "País Vasco",
  "sanxenxo": "Galicia",
  "sarria": "Galicia",
  "sartaguda": "Navarra",
  "sedavi": "Comunidad Valenciana",
  "segovia": "Castilla y León",
  "sentmenat": "Cataluña",
  "serranillos-del-valle": "Comunidad de Madrid",
  "sesena": "Castilla-La Mancha",
  "sestao": "País Vasco",
  "setenil-de-las-bodegas": "Andalucía",
  "sevilla": "Andalucía",
  "sevilla-la-nueva": "Comunidad de Madrid",
  "sietamo": "Aragón",
  "silla": "Comunidad Valenciana",
  "silleda": "Galicia",
  "sitges": "Cataluña",
  "sobradiel": "Aragón",
  "sollana": "Comunidad Valenciana",
  "sonseca": "Castilla-La Mancha",
  "soraluze-placencia-de-las-armas": "País Vasco",
  "soto-del-real": "Comunidad de Madrid",
  "soutomaior": "Galicia",
  "tacoronte": "Canarias",
  "tafalla": "Navarra",
  "talamanca-de-jarama": "Comunidad de Madrid",
  "talavera-de-la-reina": "Castilla-La Mancha",
  "tarancon": "Castilla-La Mancha",
  "tarifa": "Andalucía",
  "tarragona": "Cataluña",
  "tavernes-blanques": "Comunidad Valenciana",
  "tavernes-de-la-valldigna": "Comunidad Valenciana",
  "tegueste": "Canarias",
  "teguise": "Canarias",
  "teia": "Cataluña",
  "telde": "Canarias",
  "teo": "Galicia",
  "terrassa": "Cataluña",
  "teulada": "Comunidad Valenciana",
  "tiana": "Cataluña",
  "tias": "Canarias",
  "toledo": "Castilla-La Mancha",
  "tolosa": "País Vasco",
  "tomares": "Andalucía",
  "tomelloso": "Castilla-La Mancha",
  "tomino": "Galicia",
  "torija": "Castilla-La Mancha",
  "torralba-de-calatrava": "Castilla-La Mancha",
  "torre-pacheco": "Región de Murcia",
  "torreblanca": "Comunidad Valenciana",
  "torredembarra": "Cataluña",
  "torrejon-de-ardoz": "Comunidad de Madrid",
  "torrejon-de-la-calzada": "Comunidad de Madrid",
  "torrejon-del-rey": "Castilla-La Mancha",
  "torrelavega": "Cantabria",
  "torrelles-de-foix": "Cataluña",
  "torrelles-de-llobregat": "Cataluña",
  "torrelodones": "Comunidad de Madrid",
  "torremolinos": "Andalucía",
  "torrent": "Comunidad Valenciana",
  "torres-de-la-alameda": "Comunidad de Madrid",
  "torrevieja": "Comunidad Valenciana",
  "torrijos": "Castilla-La Mancha",
  "torroella-de-montgri": "Cataluña",
  "torrox": "Andalucía",
  "tortosa": "Cataluña",
  "totana": "Región de Murcia",
  "tres-cantos": "Comunidad de Madrid",
  "trujillo": "Extremadura",
  "tudela": "Navarra",
  "turis": "Comunidad Valenciana",
  "turre": "Andalucía",
  "ubeda": "Andalucía",
  "ubrique": "Andalucía",
  "ucero": "Castilla y León",
  "ugao-miraballes": "País Vasco",
  "umbrete": "Andalucía",
  "urnieta": "País Vasco",
  "urretxu": "País Vasco",
  "urunuela": "La Rioja",
  "utebo": "Aragón",
  "utrera": "Andalucía",
  "vacarisses": "Cataluña",
  "valdecarros": "Castilla y León",
  "valdelaguna": "Castilla y León",
  "valdemorillo": "Comunidad de Madrid",
  "valdemoro": "Comunidad de Madrid",
  "valdepenas": "Castilla-La Mancha",
  "valdilecha": "Comunidad de Madrid",
  "valdovino": "Galicia",
  "valencia": "Comunidad Valenciana",
  "valencia-de-alcantara": "Extremadura",
  "valencia-de-don-juan": "Castilla y León",
  "valencina-de-la-concepcion": "Andalucía",
  "valladolid": "Castilla y León",
  "valle-de-trapaga-trapagaran": "País Vasco",
  "vallirana": "Cataluña",
  "valls": "Cataluña",
  "valmojado": "Castilla-La Mancha",
  "valsequillo": "Andalucía",
  "valverde-del-camino": "Andalucía",
  "valverde-del-fresno": "Extremadura",
  "vejer-de-la-frontera": "Andalucía",
  "velez-malaga": "Andalucía",
  "velilla-de-san-antonio": "Comunidad de Madrid",
  "ventallo": "Cataluña",
  "vera": "Andalucía",
  "viana": "Cantabria",
  "viator": "Andalucía",
  "vic": "Cataluña",
  "vigo": "Galicia",
  "vila-real": "Comunidad Valenciana",
  "vila-seca": "Cataluña",
  "viladecans": "Cataluña",
  "viladecavalls": "Cataluña",
  "vilafranca-del-penedes": "Cataluña",
  "vilagarcia-de-arousa": "Galicia",
  "vilanova-del-valles": "Cataluña",
  "vilanova-i-la-geltru": "Cataluña",
  "vilassar-de-dalt": "Cataluña",
  "vilassar-de-mar": "Cataluña",
  "vilaur": "Cataluña",
  "villabragima": "Castilla y León",
  "villabuena-de-alava-eskuernaga": "País Vasco",
  "villacanas": "Castilla-La Mancha",
  "villafranca": "Navarra",
  "villafranca-de-los-barros": "Extremadura",
  "villafufre": "Cantabria",
  "villalbilla": "Comunidad de Madrid",
  "villalobar-de-rioja": "La Rioja",
  "villaluenga-de-la-sagra": "Castilla-La Mancha",
  "villamayor": "Castilla y León",
  "villamediana-de-iregua": "La Rioja",
  "villanubla": "Castilla y León",
  "villanueva-de-alcardete": "Castilla-La Mancha",
  "villanueva-de-la-canada": "Comunidad de Madrid",
  "villanueva-de-la-serena": "Extremadura",
  "villanueva-de-la-torre": "Castilla-La Mancha",
  "villanueva-del-ariscal": "Andalucía",
  "villanueva-del-pardillo": "Comunidad de Madrid",
  "villaquilambre": "Castilla y León",
  "villarejo-de-salvanes": "Comunidad de Madrid",
  "villares-de-la-reina": "Castilla y León",
  "villarrobledo": "Castilla-La Mancha",
  "villatuerta": "Navarra",
  "villaverde-del-rio": "Andalucía",
  "villaviciosa-de-odon": "Comunidad de Madrid",
  "villena": "Comunidad Valenciana",
  "vimianzo": "Galicia",
  "vinalesa": "Comunidad Valenciana",
  "vinaros": "Comunidad Valenciana",
  "vitigudino": "Castilla y León",
  "vitoria": "País Vasco",
  "xalo": "Comunidad Valenciana",
  "xativa": "Comunidad Valenciana",
  "xeraco": "Comunidad Valenciana",
  "xinzo-de-limia": "Galicia",
  "xirivella": "Comunidad Valenciana",
  "yebes": "Castilla-La Mancha",
  "yesa": "Navarra",
  "yuncos": "Castilla-La Mancha",
  "yunquera-de-henares": "Castilla-La Mancha",
  "zafra": "Extremadura",
  "zamora": "Castilla y León",
  "zaragoza": "Aragón",
  "zaratamo": "País Vasco",
  "zaratan": "Castilla y León",
  "zarautz": "País Vasco",
  "zizurkil": "País Vasco",
  "zumaia": "País Vasco",
};

function comunidadesUnicas() {
  const vistas: Record<string, true> = {};
  const lista: string[] = [];
  for (const nombre of Object.values(COMUNIDAD_POR_CIUDAD)) {
    if (vistas[nombre]) continue;
    vistas[nombre] = true;
    lista.push(nombre);
  }
  return lista;
}
function plano(valor: string) {
  return valor.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
}
function comunidadDe(slug: string | null | undefined, cruda: string | null | undefined) {
  if (slug && COMUNIDAD_POR_CIUDAD[slug]) return COMUNIDAD_POR_CIUDAD[slug];
  if (!cruda) return null;
  const buscada = plano(cruda);
  return comunidadesUnicas().find((nombre) => plano(nombre) === buscada || plano(nombre).endsWith(buscada)) || null;
}

const URL = process.env.VITE_SUPABASE_URL || "https://efywsccaxaxntmkeuqec.supabase.co";
const ANON = process.env.VITE_SUPABASE_ANON_KEY || "sb_publishable_ycwDkJ9E1USanHYKn-CouA_z9uPusCd";
const ADMIN = "eduardo.laborda.triguero@gmail.com";
const REMITENTE = "Visto en Maps <hola@vistoenmaps.com>";

export function servicio(): SupabaseClient | null {
  const clave = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!clave) return null;
  return createClient(URL, clave, { auth: { persistSession: false, autoRefreshToken: false } });
}

export function pagosListos(): boolean {
  return Boolean(process.env.STRIPE_SECRET_KEY && servicio());
}

export async function usuarioDe(authorization: unknown) {
  const token = String(authorization || "").replace(/^Bearer\s+/i, "");
  if (!token) return null;
  const client = createClient(URL, ANON, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await client.auth.getUser(token);
  if (error || !data.user) return null;
  const perfil = await client.from("profiles").select("rol").eq("id", data.user.id).maybeSingle();
  return { id: data.user.id, email: data.user.email || "", admin: perfil.data?.rol === "admin" };
}

export async function limpiar(db: SupabaseClient) {
  const ahora = new Date().toISOString();
  await db.from("destacados_contrataciones").update({ estado: "cancelado" }).eq("estado", "reservado").lt("reservado_hasta", ahora);
  await db.from("destacados_contrataciones").update({ estado: "expirado" }).eq("estado", "activo").lt("fin", ahora);
}

async function config(db: SupabaseClient) {
  const { data } = await db.from("destacados_config").select("cupo_regional,cupo_nacional,precio_regional_centimos,precio_nacional_centimos").eq("id", 1).maybeSingle();
  return {
    cupoRegional: data?.cupo_regional ?? CUPO_REGIONAL,
    cupoNacional: data?.cupo_nacional ?? CUPO_NACIONAL,
    precioRegional: data?.precio_regional_centimos ?? PRECIO_REGIONAL_CENTIMOS,
    precioNacional: data?.precio_nacional_centimos ?? PRECIO_NACIONAL_CENTIMOS,
  };
}

function aFila(row: Record<string, unknown>): FilaHueco {
  return {
    id: String(row.id),
    tipo: row.tipo as TipoDestacado,
    categoria: String(row.categoria),
    comunidad: (row.comunidad as string | null) ?? null,
    estado: row.estado as EstadoContrato,
    reservadoHasta: (row.reservado_hasta as string | null) ?? null,
  };
}

export async function consultarDisponibilidad(db: SupabaseClient, categoria?: string, comunidad?: string) {
  await limpiar(db);
  const cfg = await config(db);
  const { data } = await db.from("destacados_contrataciones").select("id,tipo,categoria,comunidad,estado,reservado_hasta").neq("estado", "cancelado");
  const filas = (data || []).map(aFila);
  const ahora = Date.now();
  const libres = {
    regional: Math.max(0, cfg.cupoRegional - cuentaCupo(filas, "regional", ahora)),
    nacional: Math.max(0, cfg.cupoNacional - cuentaCupo(filas, "nacional", ahora)),
  };
  let hueco: { nacional: { libre: boolean; motivo: string | null }; regional: { libre: boolean; motivo: string | null } | null } | null = null;
  if (categoria) {
    hueco = {
      nacional: envolver(motivoHueco(filas, "nacional", categoria, null, ahora, cfg.cupoNacional)),
      regional: comunidad ? envolver(motivoHueco(filas, "regional", categoria, comunidad, ahora, cfg.cupoRegional)) : null,
    };
  }
  return {
    proximamente: false,
    // Desde el 1/1/2027 los Destacados se cobran por semanas; ya no se publican los precios anuales antiguos.
    modelo: tarifaFundadorTerminada() ? "semanal" : "fundador",
    preciosSemanales: Object.fromEntries(PRECIOS_SEMANALES.map((p) => [p.id, p.precio + " (sin IVA)"])),
    precios: tarifaFundadorTerminada()
      ? { regional: "25 €/semana (sin IVA)", nacional: "80 €/semana (sin IVA)" }
      : { regional: "50 €/año (sin IVA), Tarifa Fundador hasta el 31/12/2026", nacional: "80 €/semana (sin IVA) desde el 01/01/2027" },
    libres,
    cupos: { regional: cfg.cupoRegional, nacional: cfg.cupoNacional },
    hueco,
    titular: TITULAR,
  };
}

function envolver(motivo: string | null) {
  return { libre: !motivo, motivo };
}

function formulario(valor: unknown, prefijo = ""): string {
  if (valor == null) return "";
  if (Array.isArray(valor)) {
    return valor.map((item, i) => formulario(item, `${prefijo}[${i}]`)).filter(Boolean).join("&");
  }
  if (typeof valor === "object") {
    return Object.entries(valor as Record<string, unknown>)
      .map(([clave, item]) => formulario(item, prefijo ? `${prefijo}[${clave}]` : clave))
      .filter(Boolean)
      .join("&");
  }
  return `${encodeURIComponent(prefijo)}=${encodeURIComponent(String(valor))}`;
}

export async function crearSesionStripe(params: Record<string, unknown>, idempotencia: string) {
  const clave = process.env.STRIPE_SECRET_KEY;
  if (!clave) return { error: "sin_clave" as const };
  const enviar = async (cuerpo: Record<string, unknown>, claveIdempotencia: string) => {
    const respuesta = await fetch("https://api.stripe.com/v1/checkout/sessions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${clave}`,
        "Content-Type": "application/x-www-form-urlencoded",
        "Idempotency-Key": claveIdempotencia,
      },
      body: formulario(cuerpo),
    });
    const json = await respuesta.json().catch(() => ({}));
    return { ok: respuesta.ok, status: respuesta.status, json };
  };
  let resultado = await enviar(params, idempotencia);
  const mensaje = JSON.stringify(resultado.json);
  if (!resultado.ok && mensaje.includes("integration_identifier")) {
    const { integration_identifier: _fuera, ...resto } = params;
    resultado = await enviar(resto, `${idempotencia}-sin-etiqueta`);
  }
  if (!resultado.ok) return { error: "stripe" as const, detalle: mensaje.slice(0, 300) };
  const url = resultado.json?.url;
  const id = resultado.json?.id;
  if (typeof url !== "string" || typeof id !== "string") return { error: "stripe" as const, detalle: "sin url" };
  return { url, id };
}

export function origenDe(host: string | undefined) {
  if (host && (host.startsWith("localhost") || host.startsWith("127.0.0.1"))) return `http://${host}`;
  return "https://vistoenmaps.com";
}

export async function reservarYCobrar(db: SupabaseClient, input: { negocioId: string; tipo: TipoDestacado; userId: string; emailUsuario: string; admin: boolean; host?: string }) {
  if (!/^[0-9a-f-]{36}$/i.test(input.negocioId)) return { status: 400, body: { error: "Negocio no válido" } };
  await limpiar(db);
  const { data: negocio } = await db.from("negocios").select("id,nombre,slug,categoria_slug,ciudad_slug,barrio_slug,email,estado,tipo,user_id,comunidad").eq("id", input.negocioId).maybeSingle();
  if (!negocio || negocio.estado !== "aprobado" || (negocio.tipo && negocio.tipo !== "alta")) {
    return { status: 400, body: { error: "El negocio tiene que estar aprobado." } };
  }
  const dueno = negocio.user_id === input.userId || (negocio.email && input.emailUsuario && negocio.email.toLowerCase() === input.emailUsuario.toLowerCase());
  if (!dueno && !input.admin) return { status: 403, body: { error: "Solo puede contratarlo quien gestiona la ficha." } };
  const email = negocio.email || input.emailUsuario;
  if (!email) return { status: 400, body: { error: "La ficha no tiene correo para la factura." } };
  const cfg = await config(db);
  const importe = input.tipo === "nacional" ? cfg.precioNacional : cfg.precioRegional;
  const comunidad = input.tipo === "regional" ? comunidadDe(negocio.ciudad_slug, negocio.comunidad) : null;
  if (input.tipo === "regional" && !comunidad) return { status: 400, body: { error: "No podemos saber la comunidad de este negocio." } };

  const { data: existentes } = await db.from("destacados_contrataciones").select("id,tipo,categoria,comunidad,estado,reservado_hasta").neq("estado", "cancelado");
  const filas = (existentes || []).map(aFila);
  const bloqueo = motivoHueco(filas, input.tipo, negocio.categoria_slug, comunidad, Date.now(), input.tipo === "nacional" ? cfg.cupoNacional : cfg.cupoRegional);
  if (bloqueo) return { status: 409, body: { error: bloqueo } };
  const { data: yaSuYo } = await db.from("destacados_contrataciones").select("id").eq("negocio_id", negocio.id).in("estado", ["reservado", "pagado", "activo"]).maybeSingle();
  if (yaSuYo) return { status: 409, body: { error: "Este negocio ya tiene un destacado en curso." } };

  const hasta = new Date(Date.now() + RESERVA_MINUTOS * 60 * 1000).toISOString();
  const { data: reserva, error } = await db.from("destacados_contrataciones").insert({
    negocio_id: negocio.id,
    tipo: input.tipo,
    categoria: negocio.categoria_slug,
    comunidad,
    estado: "reservado",
    importe,
    email,
    reservado_hasta: hasta,
  }).select("id").single();
  if (error || !reserva) {
    const texto = error?.message || "";
    if (texto.includes("cupo")) return { status: 409, body: { error: "Se han agotado las plazas de lanzamiento de esta modalidad." } };
    if (texto.includes("nacional")) return { status: 409, body: { error: "Hay un destacado nacional vigente en esta categoría." } };
    if (texto.includes("regionales")) return { status: 409, body: { error: "Hay un destacado regional vigente en esta categoría." } };
    return { status: 409, body: { error: "Ese hueco acaba de ocuparse." } };
  }

  const base = origenDe(input.host);
  const nombre = input.tipo === "nacional"
    ? `Destacado nacional · ${negocio.categoria_slug}`
    : `Destacado regional · ${negocio.categoria_slug} · ${comunidad}`;
  const sesion = await crearSesionStripe(parametrosCheckout({
    importe,
    expira: Math.floor(Date.now() / 1000) + RESERVA_MINUTOS * 60,
    email,
    successUrl: `${base}/destacados?pago=ok&session_id={CHECKOUT_SESSION_ID}`,
    cancelUrl: `${base}/destacados?pago=cancelado`,
    contratacionId: reserva.id,
    negocioId: negocio.id,
    tipo: input.tipo,
    categoria: negocio.categoria_slug,
    comunidad: comunidad || "",
    nombre,
  }), `destacado-${reserva.id}`);
  if ("error" in sesion) {
    await db.from("destacados_contrataciones").update({ estado: "cancelado", error: sesion.detalle || sesion.error }).eq("id", reserva.id);
    if (sesion.error === "sin_clave") return { status: 200, body: { proximamente: true } };
    return { status: 502, body: { error: "No se ha podido abrir el pago." } };
  }
  await db.from("destacados_contrataciones").update({ stripe_session_id: sesion.id }).eq("id", reserva.id);
  return { status: 200, body: { url: sesion.url } };
}

export async function aplicarEventoStripe(db: SupabaseClient, evento: { type?: string; data?: { object?: Record<string, unknown> } }) {
  const tipo = evento.type || "";
  const sesion = evento.data?.object || {};
  const sessionId = String(sesion.id || "");
  const meta = (sesion.metadata || {}) as Record<string, string>;
  const contratacionId = meta.contratacion_id || "";
  let consulta = db.from("destacados_contrataciones").select("id,estado,email,negocio_id,tipo,categoria,comunidad,importe");
  consulta = contratacionId ? consulta.eq("id", contratacionId) : consulta.eq("stripe_session_id", sessionId);
  const { data: fila } = await consulta.maybeSingle();
  if (!fila) return { ok: true, ignorado: true };

  if (tipo === "checkout.session.expired" || tipo === "checkout.session.async_payment_failed") {
    const siguiente = transicionCaducidad(fila.estado);
    if (siguiente !== fila.estado) await db.from("destacados_contrataciones").update({ estado: siguiente }).eq("id", fila.id).eq("estado", fila.estado);
    return { ok: true };
  }
  if (tipo !== "checkout.session.completed" && tipo !== "checkout.session.async_payment_succeeded") return { ok: true, ignorado: true };

  const pagado = sesion.payment_status === "paid" || sesion.payment_status === "no_payment_required" || tipo === "checkout.session.async_payment_succeeded";
  const paso = transicionPago(fila.estado, pagado);
  if (!paso.activar) return { ok: true, ya: true };
  const inicio = new Date();
  const fin = new Date(inicio);
  fin.setUTCFullYear(fin.getUTCFullYear() + 1);
  const pago = typeof sesion.payment_intent === "string" ? sesion.payment_intent : null;
  const { error } = await db.from("destacados_contrataciones").update({
    estado: "activo",
    inicio: inicio.toISOString(),
    fin: fin.toISOString(),
    stripe_session_id: sessionId || null,
    stripe_payment_intent: pago,
    reservado_hasta: null,
  }).eq("id", fila.id).in("estado", ["reservado", "pagado", "cancelado"]);
  if (error) {
    await db.from("destacados_contrataciones").update({
      estado: "pagado",
      stripe_payment_intent: pago,
      error: "Pagado, pero el hueco lo ocupa otra contratación.",
    }).eq("id", fila.id);
    return { ok: true, conflicto: true };
  }
  await avisarPago(db, { ...fila, fin: fin.toISOString() });
  return { ok: true, activado: true };
}

async function avisarPago(db: SupabaseClient, fila: { id: string; email: string | null; negocio_id: string; tipo: string; categoria: string; comunidad: string | null; importe: number; fin: string }) {
  if (process.env.DESTACADOS_EMAIL_ACTIVO !== "true") return;
  const { data: negocio } = await db.from("negocios").select("nombre,slug,categoria_slug,ciudad_slug,barrio_slug").eq("id", fila.negocio_id).maybeSingle();
  const ruta = negocio ? `/${negocio.categoria_slug}/${negocio.ciudad_slug}/${negocio.barrio_slug || "centro"}/${negocio.slug}` : "/destacados";
  const precio = etiquetaPrecio(fila.importe);
  const ambito = fila.tipo === "nacional" ? "toda España" : fila.comunidad || "tu comunidad";
  if (fila.email) {
    await enviarUna(db, fila.id, "confirmacion", fila.email, "Tu destacado ya está activo", `${negocio?.nombre || "Tu negocio"} queda destacado en ${fila.categoria}, ${ambito}, hasta el ${fila.fin.slice(0, 10)}. Has pagado ${precio}. Es un pago único: no se renueva solo y, una vez activado, no tiene devolución.\n\n${TITULAR.nombre} · EIN ${TITULAR.ein}`);
  }
  await enviarUna(db, fila.id, "admin", ADMIN, `Nuevo destacado pagado: ${negocio?.nombre || fila.negocio_id}`, `${negocio?.nombre || fila.negocio_id} · ${fila.tipo} · ${fila.categoria} · ${precio} · ${ruta}`);
}

export async function avisosDeVencimiento(db: SupabaseClient) {
  await limpiar(db);
  if (process.env.DESTACADOS_EMAIL_ACTIVO !== "true") return { avisos: 0 };
  const { data } = await db.from("destacados_contrataciones").select("id,email,fin,negocio_id").eq("estado", "activo");
  const ahora = Date.now();
  let avisos = 0;
  for (const fila of data || []) {
    if (!fila.email || !fila.fin) continue;
    const dias = (Date.parse(fila.fin) - ahora) / 86_400_000;
    const tipo = dias <= 8 && dias >= 6 ? "aviso_7" : dias <= 31 && dias >= 29 ? "aviso_30" : "";
    if (!tipo) continue;
    const hecho = await enviarUna(db, fila.id, tipo, fila.email, tipo === "aviso_7" ? "Tu destacado caduca en 7 días" : "Tu destacado caduca en 30 días", "El destacado no se renueva solo. Si quieres otro año, vuelve a contratarlo. El precio es el vigente en ese momento, sin IVA añadido.");
    if (hecho) avisos++;
  }
  return { avisos };
}

async function enviarUna(db: SupabaseClient, contratacionId: string, tipo: string, email: string, asunto: string, texto: string) {
  const { data: ya } = await db.from("destacados_emails").select("id").eq("contratacion_id", contratacionId).eq("tipo", tipo).maybeSingle();
  if (ya || !process.env.RESEND_API_KEY) return false;
  const respuesta = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: REMITENTE,
      to: [email],
      subject: asunto,
      text: `${texto}\n\nhttps://vistoenmaps.com/destacados\n\n${TITULAR.nombre} · ${TITULAR.direccion} · ${TITULAR.email}`,
    }),
  });
  const json = await respuesta.json().catch(() => ({}));
  const { error } = await db.from("destacados_emails").insert({
    contratacion_id: contratacionId,
    tipo,
    email,
    resend_id: json.id || null,
    estado: respuesta.ok ? "enviado" : "error",
    error: respuesta.ok ? null : JSON.stringify(json).slice(0, 400),
  });
  return !error && respuesta.ok;
}

export async function eventoFirmado(payload: string, header: string | undefined) {
  const secreto = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secreto) return { error: "sin_secreto" as const };
  if (!firmaStripeValida(payload, header, secreto, Math.floor(Date.now() / 1000))) return { error: "firma" as const };
  try {
    return { evento: JSON.parse(payload) };
  } catch {
    return { error: "json" as const };
  }
}


function leerCuerpo(req: any): Promise<Buffer> {
  if (Buffer.isBuffer(req.body)) return Promise.resolve(req.body);
  if (typeof req.body === "string") return Promise.resolve(Buffer.from(req.body));
  return new Promise((resolve, reject) => {
    const trozos: Buffer[] = [];
    req.on("data", (parte: Buffer) => trozos.push(Buffer.isBuffer(parte) ? parte : Buffer.from(parte)));
    req.on("end", () => resolve(Buffer.concat(trozos)));
    req.on("error", reject);
  });
}

export default async function handler(req: any, res: any) {
  const accion = String(req.query?.accion || "");
  try {
    if (accion === "disponibilidad" && req.method === "GET") {
      res.setHeader("Cache-Control", "no-store");
      const db = servicio();
      if (!db || !process.env.STRIPE_SECRET_KEY) {
        return res.status(200).json({ proximamente: true, modelo: tarifaFundadorTerminada() ? "semanal" : "fundador", preciosSemanales: Object.fromEntries(PRECIOS_SEMANALES.map((p) => [p.id, p.precio + " (sin IVA)"])), libres: { regional: null, nacional: null } });
      }
      const datos = await consultarDisponibilidad(db, String(req.query.categoria || "") || undefined, String(req.query.comunidad || "") || undefined);
      res.setHeader("Cache-Control", "public, s-maxage=30, stale-while-revalidate=60");
      return res.status(200).json(datos);
    }
    if (accion === "activos" && req.method === "GET") {
      res.setHeader("Cache-Control", "public, max-age=60");
      const db = servicio();
      if (!db) return res.status(200).json({ activos: [] });
      await limpiar(db);
      const { data } = await db.from("destacados_contrataciones").select("tipo,categoria,comunidad,negocio_id").eq("estado", "activo");
      const ids = Array.from(new Set((data || []).map((fila: { negocio_id: string }) => fila.negocio_id).filter(Boolean)));
      const encontrados = ids.length ? (await db.from("negocios").select("id,slug,nombre,ciudad_slug,barrio_slug,fotos,activo").in("id", ids).eq("estado","aprobado")).data || [] : [];
      const slugs = new Map(encontrados.filter(n=>n.activo!==false).map(n=>[n.id,n]));
      const activos = (data || []).flatMap((fila: { negocio_id: string; categoria: string; tipo: string; comunidad: string | null }) => {
        const n = slugs.get(fila.negocio_id);
        return n ? [{ slug:n.slug, categoria: fila.categoria, tipo: fila.tipo, comunidad: fila.comunidad, nombre:n.nombre, ciudad_slug:n.ciudad_slug, barrio_slug:n.barrio_slug||"centro", foto:Array.isArray(n.fotos)?n.fotos.find((f:unknown)=>typeof f==="string"&&/^https:\/\//.test(f)):undefined }] : [];
      });
      return res.status(200).json({ activos });
    }
    if (accion === "checkout" && req.method === "POST") {
      if (!pagosListos()) return res.status(200).json({ proximamente: true });
      const db = servicio();
      if (!db) return res.status(200).json({ proximamente: true });
      // El checkout anual (100 €/año regional, 1.100 €/año nacional) ya no existe: no se cobra ningún importe antiguo.
      // Hasta el 31/12/2026 la Tarifa Fundador se activa desde /oferta-fundador; desde el 1/1/2027 se contrata con los enlaces semanales de /destacados.
      if (tarifaFundadorTerminada()) {
        return res.status(409).json({ error: "Los Destacados se contratan por semanas desde la página de Destacados o puedes solicitarlos desde la página de contacto.", contacto: "/contacto", semanal: true });
      }
      return res.status(409).json({ error: "La Tarifa Fundador se activa desde la página de la oferta, hasta el 31 de diciembre a las 23:59.", oferta: "/oferta-fundador" });
      const user = await usuarioDe(req.headers.authorization);
      if (!user) return res.status(401).json({ error: "Entra con tu cuenta para contratar." });
      const raw = await leerCuerpo(req);
      const body = raw.length ? JSON.parse(raw.toString("utf8")) : {};
      const tipo = body.tipo === "nacional" ? "nacional" : body.tipo === "regional" ? "regional" : "";
      if (!tipo) return res.status(400).json({ error: "Elige regional o nacional." });
      const resultado = await reservarYCobrar(db, { negocioId: String(body.negocioId || ""), tipo, userId: user.id, emailUsuario: user.email, admin: user.admin, host: req.headers.host });
      return res.status(resultado.status).json(resultado.body);
    }
    if (accion === "webhook" && req.method === "POST") {
      if (!process.env.STRIPE_WEBHOOK_SECRET || !servicio()) return res.status(503).json({ error: "Webhook no configurado" });
      const raw = await leerCuerpo(req);
      const firmado = await eventoFirmado(raw.toString("utf8"), req.headers["stripe-signature"]);
      if ("error" in firmado) return res.status(400).json({ error: "Firma no válida" });
      const db = servicio();
      if (!db) return res.status(503).json({ error: "Webhook no configurado" });
      return res.status(200).json(await aplicarEventoStripe(db, firmado.evento));
    }
    if (accion === "admin" && req.method === "GET") {
      const user = await usuarioDe(req.headers.authorization);
      if (!user?.admin) return res.status(403).json({ error: "No autorizado" });
      const db = servicio();
      if (!db) return res.status(200).json({ proximamente: true, filas: [] });
      let consulta = db.from("destacados_contrataciones").select("id,negocio_id,tipo,categoria,comunidad,estado,importe,email,reservado_hasta,inicio,fin,created_at,error,stripe_session_id,negocios(nombre,slug)").order("created_at", { ascending: false }).limit(200);
      if (req.query.estado) consulta = consulta.eq("estado", String(req.query.estado));
      if (req.query.tipo) consulta = consulta.eq("tipo", String(req.query.tipo));
      const { data, error } = await consulta;
      if (error) return res.status(500).json({ error: "No se pudo leer el historial" });
      return res.status(200).json({ filas: data || [] });
    }
    if (accion === "cron" && (req.method === "GET" || req.method === "POST")) {
      const secreto = process.env.CRON_SECRET;
      if (!secreto || req.headers.authorization !== `Bearer ${secreto}`) return res.status(401).json({ error: "No autorizado" });
      const db = servicio();
      if (!db) return res.status(503).json({ error: "Falta la clave de servicio" });
      const resultado = await avisosDeVencimiento(db);
      return res.status(200).json({ ok: true, ...resultado, emails: process.env.DESTACADOS_EMAIL_ACTIVO === "true" });
    }
    return res.status(404).json({ error: "No encontrado" });
  } catch (error) {
    res.setHeader("Cache-Control", "no-store");
    const motivo = error instanceof Error ? error.message : "error";
    return res.status(200).json({ proximamente: true, motivo: motivo.slice(0, 180) });
  }
}
