/** Fecha AAAA-MM-DD de la ficha si trae un campo de actualización. Si no, la del build. */
export function lastmodDe(negocio: Record<string, unknown> | null | undefined, porDefecto: string): string {
  if (!negocio) return porDefecto;
  const candidatos = [
    negocio.fecha_actualizacion,
    negocio.actualizado,
    negocio.updated_at,
    negocio.fecha_modificacion,
    negocio.lastmod,
    negocio.fecha,
    negocio.fecha_generado,
  ];
  for (const valor of candidatos) {
    if (typeof valor === "string" && /^\d{4}-\d{2}-\d{2}/.test(valor)) return valor.slice(0, 10);
  }
  return porDefecto;
}
