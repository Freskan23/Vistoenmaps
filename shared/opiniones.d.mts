export type OrigenOpinion = "ficha" | "qr" | "enlace" | "ganareviews" | "whatsapp" | "email";
export type CanalSolicitudResena = "whatsapp" | "email" | "ganareviews";

export interface OpinionPublica {
  id?: string;
  ficha_ruta?: string;
  alias: string;
  estrellas: number;
  comentario: string;
  servicio?: string | null;
  origen?: OrigenOpinion | string;
  negocio_nombre?: string | null;
  creado_en: string;
}

export interface PayloadOpinionValidado {
  ficha_ruta: string;
  estrellas: number;
  alias: string;
  comentario: string;
  servicio: string | null;
  negocio_nombre: string | null;
  origen: OrigenOpinion;
  experiencia_propia: true;
}

export type ResultadoValidacionOpinion =
  | { ok: true; honeypot: true; data: null }
  | { ok: true; honeypot: false; data: PayloadOpinionValidado }
  | { ok: false; error: string; field?: string };

export const BASE_URL_OPINIONES: string;
export const RUTA_FICHA_RE: RegExp;
export const ORIGENES_OPINION: readonly OrigenOpinion[];
export const MIN_ALIAS: number;
export const MAX_ALIAS: number;
export const MIN_COMENTARIO: number;
export const MAX_COMENTARIO: number;
export const MAX_SERVICIO: number;
export const MAX_NEGOCIO_NOMBRE: number;

export function normalizarRutaFicha(ruta: unknown): string | null;
export function normalizarOrigenOpinion(origen: unknown): OrigenOpinion;
export function urlOpinar(rutaFicha: string, origen?: OrigenOpinion | string, baseUrl?: string): string;
export function mensajeSolicitudResena(input: {
  nombre: string;
  url: string;
  canal?: CanalSolicitudResena;
}): string;
export function validarPayloadOpinion(input: unknown): ResultadoValidacionOpinion;
export function calcularResumenOpiniones(opiniones: ReadonlyArray<{ estrellas: number }>): {
  total: number;
  media: number;
  distribucion: [number, number, number, number, number];
};
export function construirJsonLdResenas(
  opiniones: ReadonlyArray<Pick<OpinionPublica, "alias" | "estrellas" | "comentario" | "creado_en">>,
  totalExacto?: number,
  mediaExacta?: number
): {
  aggregateRating?: {
    "@type": "AggregateRating";
    ratingValue: number;
    reviewCount: number;
    bestRating: 5;
    worstRating: 1;
  };
  review?: Array<{
    "@type": "Review";
    author: { "@type": "Person"; name: string };
    datePublished?: string;
    reviewBody: string;
    reviewRating: { "@type": "Rating"; ratingValue: number; bestRating: 5; worstRating: 1 };
  }>;
};
