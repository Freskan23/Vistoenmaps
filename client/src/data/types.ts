export interface SuperCategoria {
  slug: string;
  nombre: string;
  descripcion: string;
  icono: string;
  color: { bg: string; icon: string; border: string; hover: string };
  categorias: string[];
}

export interface Evento {
  id: string;
  nombre: string;
  slug: string;
  fecha: string;
  hora?: string;
  imagen: string;
  lugar: string;
  ciudad: string;
  ciudad_slug: string;
  clasificacion: string;
  precio_min?: number;
  precio_max?: number;
  url_compra: string;
}

export interface BlogPost {
  slug: string;
  titulo: string;
  extracto: string;
  categoria_slug: string;
  ciudad_slug: string;
  ciudad_nombre: string;
  categoria_nombre: string;
  fecha_generado: string;
  // En la portada solo se pintan titulares: llega `numNegocios` y la lista
  // completa NO viene (son 3 MB). Por eso ambos campos son opcionales.
  negocios?: Negocio[];
  numNegocios?: number;
  /** Entradilla propia de esta guia, escrita con SUS numeros. */
  intro?: string;
  /** Lectura de los datos: barrios, distancia con el segundo, empates... */
  analisis?: string[];
  tipo_sector?: string;
}

export interface Categoria {
  slug: string;
  nombre: string;
  descripcion: string;
  icono: string;
  imagen: string;
}

export interface Ciudad {
  slug: string;
  nombre: string;
  provincia: string;
  comunidad_autonoma: string;
  coordenadas: { lat: number; lng: number };
  imagen: string;
}

export interface Barrio {
  slug: string;
  nombre: string;
  ciudad_slug: string;
  coordenadas: { lat: number; lng: number };
}

export interface ResenaEmpleado {
  nombre: string;
  cargo: string;
  texto: string;
  valoracion: number;
  fecha?: string;
}

export interface ResumenResenas {
  texto: string;
  temas?: string[];
  num_resenas_analizadas?: number;
  fecha?: string;
}

export interface ResenaCliente {
  nombre: string;
  texto: string;
  valoracion: number;
  fecha?: string;
  servicio?: string;
}

export interface MencionMedio {
  medio: string;
  titulo: string;
  url: string;
  fecha?: string;
}

export interface Producto {
  nombre: string;
  descripcion?: string;
  precio?: string;
  imagen?: string;
}

export interface ServicioDetallado {
  nombre: string;
  imagen?: string;
  descripcion?: string;
  precio?: string;
}

export interface RedesSociales {
  instagram?: string;
  facebook?: string;
  twitter?: string;
  youtube?: string;
  linkedin?: string;
  tiktok?: string;
}

export interface FotoGaleria {
  url: string;
  alt: string;
}

/** Horario por día. El campo `horario` también admite el texto libre de siempre. */
export interface HorarioSemana {
  lunes?: string;
  martes?: string;
  miercoles?: string;
  jueves?: string;
  viernes?: string;
  sabado?: string;
  domingo?: string;
}

export interface Negocio {
  nombre: string;
  slug: string;
  categoria_slug: string;
  ciudad_slug: string;
  barrio_slug: string;
  direccion: string;
  telefono: string;
  /** Texto libre, o horario partido por día. */
  horario: string | HorarioSemana;
  coordenadas: { lat: number; lng: number };
  valoracion_media: number;
  num_resenas: number;
  /**
   * Las altas aprobadas se publican sin este campo cuando no hay servicios.
   * Quien busque tiene que tolerar que falte: si no, el buscador revienta.
   */
  servicios_destacados?: string[];
  url_google_maps: string;
  // Negocio de área de servicio sin dirección abierta al público (SAB)
  es_sab?: boolean;
  area_centro?: { lat: number; lng: number };
  area_radio_km?: number;
  area_municipios?: string[];
  area_codigo_postal?: string;
  // Campos extendidos (opcionales — negocios de Supabase)
  descripcion?: string;
  /** Texto largo de una ficha destacada. Solo se pinta si viene relleno. */
  descripcion_larga?: string;
  email?: string;
  web?: string;
  /** Galería propia: cada foto con su texto alternativo. */
  galeria?: FotoGaleria[];
  /** Listado completo de servicios de una ficha destacada. */
  servicios?: ServicioDetallado[];
  whatsapp?: string;
  redes?: RedesSociales;
  /** Vídeo de YouTube. */
  video?: string;
  logo?: string;
  fotos?: string[];
  redes_sociales?: RedesSociales;
  youtube_videos?: string[];
  resenas_empleados?: ResenaEmpleado[];
  resenas_clientes?: ResenaCliente[];
  resumen_resenas?: ResumenResenas;
  citaciones?: string[];
  menciones_medios?: MencionMedio[];
  productos?: Producto[];
  servicios_detallados?: ServicioDetallado[];
  valor_anadido?: string[];
  anos_experiencia?: number;
  certificaciones?: string[];
  // Fichas destacadas
  destacado?: boolean;
  /** Por encima de `destacado` en el orden. */
  super_destacado?: boolean;
  /**
   * Dónde un destacado sale el primero.
   * "comunidad" (por defecto) o "espana".
   */
  destacado_alcance?: "comunidad" | "espana";
  meta_descripcion?: string;
  /** El tipo que Google da a la ficha confirma la categoria. */
  categoria_ok?: boolean;
  /** Google no da tipo: vale en listados, NO para liderar rankings. */
  categoria_duda?: boolean;
  /** El tipo o el nombre dicen que es otro negocio: fuera de rankings. */
  categoria_rechazada?: boolean;
  categoria_motivo?: string;
  /** Calidad 0-100: nota combinada con el volumen de opiniones. */
  peso?: number;
  fuente_trafikazo?: string;
}

export interface Destacado {
  id: string;
  negocio_nombre: string;
  negocio_slug: string;
  categoria_slug: string;
  ciudad_slug: string;
  descripcion_corta: string;
  imagen?: string;
  telefono?: string;
  web?: string;
  valoracion?: number;
  num_resenas?: number;
  slots: string[];
  activo_desde: string;
  activo_hasta: string;
}
