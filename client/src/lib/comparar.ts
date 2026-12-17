const CLAVE = "vem-comparar";

export function leerComparar(): string[] {
  try {
    const raw = JSON.parse(localStorage.getItem(CLAVE) || "[]");
    if (!Array.isArray(raw)) return [];
    return raw.filter((s) => typeof s === "string").slice(0, 4);
  } catch {
    return [];
  }
}

export function alternarComparar(slug: string): string[] {
  const actual = leerComparar();
  const siguiente = actual.includes(slug) ? actual.filter((s) => s !== slug) : [...actual, slug].slice(0, 4);
  localStorage.setItem(CLAVE, JSON.stringify(siguiente));
  window.dispatchEvent(new Event("vem-comparar"));
  return siguiente;
}
