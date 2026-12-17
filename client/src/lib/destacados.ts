import type { Negocio } from "@/data/types";
import { ordenarNegocios } from "@/data";
import { comunidadDeCiudad } from "@/lib/comunidades";

export { comunidadDeCiudad };

export type AlcanceDestacado = "comunidad" | "espana";

export function normalizaLugar(valor: string): string {
  return valor
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

export function esDestacado(n: { destacado?: boolean; super_destacado?: boolean }): boolean {
  return n.destacado === true || n.super_destacado === true;
}

export function alcanceDestacado(n: { destacado_alcance?: AlcanceDestacado | string }): AlcanceDestacado {
  return n.destacado_alcance === "espana" ? "espana" : "comunidad";
}

export function mismaComunidad(a: string | undefined, b: string | undefined): boolean {
  if (!a || !b) return false;
  return normalizaLugar(a) === normalizaLugar(b);
}

/**
 * Un destacado de alcance "comunidad" manda en las ciudades de su comunidad.
 * Con "espana" manda en toda la categoría. Si no es destacado, no aplica.
 */
export function destacadoAplicaEnCiudad(
  negocio: Pick<Negocio, "ciudad_slug" | "destacado" | "super_destacado" | "destacado_alcance">,
  ciudadSlug: string,
): boolean {
  if (!esDestacado(negocio)) return false;
  if (negocio.ciudad_slug === ciudadSlug) return true;
  if (alcanceDestacado(negocio) === "espana") return true;
  return mismaComunidad(comunidadDeCiudad(negocio.ciudad_slug), comunidadDeCiudad(ciudadSlug));
}

/** Fichas de la ciudad más los destacados de su comunidad (o de España). */
export function listadoEnCiudad(todos: Negocio[], ciudadSlug: string): Negocio[] {
  const locales = todos.filter((n) => n.ciudad_slug === ciudadSlug);
  const vistos = new Set(locales.map((n) => n.slug));
  const extra = todos.filter(
    (n) => !vistos.has(n.slug) && destacadoAplicaEnCiudad(n, ciudadSlug),
  );
  return ordenarNegocios([...locales, ...extra]);
}

export function textoHorario(horario: Negocio["horario"] | null | undefined): string {
  if (!horario) return "";
  if (typeof horario === "string") return horario;
  const dias: [string, string | undefined][] = [
    ["Lunes", horario.lunes],
    ["Martes", horario.martes],
    ["Miércoles", horario.miercoles],
    ["Jueves", horario.jueves],
    ["Viernes", horario.viernes],
    ["Sábado", horario.sabado],
    ["Domingo", horario.domingo],
  ];
  return dias.filter(([, valor]) => valor).map(([dia, valor]) => `${dia}: ${valor}`).join("\n");
}

/** Destacados: el enlace se sigue. El resto conserva nofollow. */
export function relWeb(negocio: { destacado?: boolean; super_destacado?: boolean }): string {
  return esDestacado(negocio) ? "noopener" : "nofollow noopener";
}
