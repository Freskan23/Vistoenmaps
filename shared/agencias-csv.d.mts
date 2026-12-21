export declare const MAX_FILAS_LOTE: number;
export declare const MAX_LOTES_HORA: number;

export interface PlantillaColumna {
  key: string;
  label: string;
  obligatorio: boolean;
  ejemplo: string;
  descripcion: string;
}

export declare const PLANTILLA_COLUMNAS: PlantillaColumna[];

export interface NegocioNormalizadoCsv {
  slug: string;
  nombre: string;
  categoria_slug: string;
  ciudad_slug: string;
  ciudad_nombre: string;
  barrio_slug: string;
  barrio_nombre: string;
  direccion: string;
  telefono: string | null;
  web: string | null;
  email: string | null;
  descripcion: string | null;
  servicios_destacados: string[];
  horario: string | null;
  url_google_maps: string | null;
  place_id: string | null;
  lat: number | null;
  lng: number | null;
}

export interface ResultadoFilaCsv {
  fila: number;
  ok: boolean;
  estado?: "valida" | "error" | "duplicado_archivo";
  data: NegocioNormalizadoCsv | null;
  errores: string[];
  avisos: string[];
}

export declare function normalizarTelefonoDigitos(valor: unknown): string;
export declare function normalizarHostWeb(valor: unknown): string;
export declare function resolverCategoriaSlug(valor: unknown): { slug: string | null; sugerencias: string[] };
export declare function generarPlantillaCsv(): string;
export declare function detectarSeparadorCsv(texto: string): string;
export declare function parsearCsvTexto(texto: string): string[][];
export declare function mapearCabeceras(headers: string[]): (string | null)[];
export declare function filasDesdeMatriz(matriz: string[][]): {
  ok: boolean;
  error?: string;
  filas: Record<string, string>[];
  columnasDetectadas: string[];
};
export declare function normalizarFilaAgencia(raw: Record<string, unknown>, numeroFila: number): ResultadoFilaCsv;
export declare function analizarLoteFilas(
  filasCrudas: Record<string, unknown>[],
  maxFilas?: number,
): {
  filas: ResultadoFilaCsv[];
  truncado: boolean;
  totalOriginal: number;
  resumen: {
    total: number;
    validas: number;
    conErrores: number;
    conAvisos: number;
    duplicadosArchivo: number;
  };
};
