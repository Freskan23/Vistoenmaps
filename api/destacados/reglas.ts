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
  return `${euros} €/año (sin IVA)`;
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

