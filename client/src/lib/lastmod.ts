/** Fecha AAAA-MM-DD si la ficha trae un campo de actualización real. Si no hay fecha, no se inventa. */
export function fechaReal(negocio: Record<string, unknown> | null | undefined): string | undefined {
  if (!negocio) return undefined;
  const resumen = negocio.resumen_resenas as Record<string, unknown> | null | undefined;
  const candidatos = [
    negocio.fecha_actualizacion,
    negocio.actualizado,
    negocio.updated_at,
    negocio.fecha_modificacion,
    negocio.lastmod,
    resumen?.fecha,
    negocio.fecha,
    negocio.fecha_generado,
  ];
  for (const valor of candidatos) {
    if (typeof valor === "string" && /^\d{4}-\d{2}-\d{2}/.test(valor)) return valor.slice(0, 10);
  }
  return undefined;
}

export function lastmodDe(negocio: Record<string, unknown> | null | undefined, porDefecto: string): string {
  return fechaReal(negocio) || porDefecto;
}
