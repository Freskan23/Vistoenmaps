-- Sincronización de permisos de columna en opiniones_vem tras añadir servicio, origen y negocio_nombre.
-- Ya aplicado en producción; se guarda aquí para mantener el repositorio sincronizado.

GRANT SELECT (servicio, origen, negocio_nombre) ON public.opiniones_vem TO anon, authenticated;
GRANT INSERT (servicio, origen, negocio_nombre) ON public.opiniones_vem TO authenticated;
