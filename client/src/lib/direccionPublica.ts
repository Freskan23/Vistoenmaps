/**
 * Una dirección de casa o de piso no se publica.
 * Un local u oficina sí: "planta" junto a "oficina" o "local" se queda.
 * Un texto sin calle ni número (solo "Cerceda") tampoco es una ficha pública.
 */
export function direccionPublica(direccion: string | null | undefined): string | undefined {
  const texto = (direccion || "").trim();
  if (!texto) return undefined;
  const plano = texto.toLowerCase();
  if (/\b(piso|ático|atico|vivienda|domicilio)\b/.test(plano)) return undefined;
  const esPlanta = /\bplanta\b/.test(plano);
  const esLocal = /\b(of\.?|oficina|local)\b/.test(plano);
  if (esPlanta && !esLocal) return undefined;
  const tieneNumero = /\d/.test(texto);
  const pareceCalle = /\b(calle|c\/|c\.|carrer|avda|avenida|av\.|passeig|plaza|pza|camino|ronda|paseo|carretera|carr\.)\b/i.test(texto);
  if (!tieneNumero && !pareceCalle) return undefined;
  return texto;
}
