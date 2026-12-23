export const MIN_FICHAS_CATEGORIA_INDEXABLE: number;
export const MIN_FICHAS_CIUDAD_INDEXABLE: number;
export const MIN_FICHAS_BARRIO_INDEXABLE: number;
export const MIN_FICHAS_INDEXABLES: number;

export interface FichaIndexableInput {
  categoria_rechazada?: boolean;
  destacado?: boolean;
  super_destacado?: boolean;
  verificado?: boolean;
  origen?: string;
  email?: string;
  telefono?: string;
  web?: string;
  horario?: string | object | null;
  url_google_maps?: string;
  resumen_resenas?: { texto?: string; fecha?: string } | null;
}

export function contarCamposUtilesFicha(neg: FichaIndexableInput | null | undefined): number;
export function esFichaTier1(neg: FichaIndexableInput | null | undefined): boolean;
export function esCategoriaIndexable(totalFichasEnCategoria: number): boolean;
export function esCiudadIndexable(totalFichasEnCiudad: number): boolean;
export function esBarrioIndexable(totalFichasEnBarrio: number, barrioIgualCiudad: boolean): boolean;
export function robotsDeFicha(neg: FichaIndexableInput | null | undefined): string | undefined;
export function robotsDeCategoria(totalFichasEnCategoria: number): string | undefined;
export function robotsDeCiudad(totalFichasEnCiudad: number): string | undefined;
export function robotsDeBarrio(totalFichasEnBarrio: number, barrioIgualCiudad: boolean): string | undefined;
