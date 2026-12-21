export type EstadoFrescura = "al_dia" | "revisar" | "pendiente";
export declare const DIAS_FRESCURA: number;
export declare const DIAS_CADUCIDAD_ENLACE: number;
export declare function estadoFrescura(confirmadoAt: string | Date | null | undefined, ahora?: Date): { estado: EstadoFrescura; dias: number | null };
export declare function textoHaceDias(dias: number): string;
export declare function etiquetaFrescura(confirmadoAt: string | Date | null | undefined, ahora?: Date): string;
export declare function etiquetaMesAno(fecha: string | Date | null | undefined): string;
export declare function etiquetaPublicaFrescura(confirmadoAt: string | Date | null | undefined): string;
export declare function rutaFichaNegocio(n: { categoria_slug?: string | null; ciudad_slug?: string | null; barrio_slug?: string | null; slug?: string | null } | null | undefined): string;
