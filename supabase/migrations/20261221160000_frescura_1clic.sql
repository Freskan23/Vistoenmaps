-- Verificación de frescura en 1 clic por el propietario
ALTER TABLE public.negocios
  ADD COLUMN IF NOT EXISTS datos_confirmados_at timestamptz,
  ADD COLUMN IF NOT EXISTS datos_confirmados_por uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS proximo_recordatorio_frescura_at timestamptz;

CREATE INDEX IF NOT EXISTS negocios_datos_confirmados_idx ON public.negocios (datos_confirmados_at DESC) WHERE estado = 'aprobado';
CREATE INDEX IF NOT EXISTS negocios_proximo_recordatorio_idx ON public.negocios (proximo_recordatorio_frescura_at) WHERE estado = 'aprobado';

-- Solo el servidor (service_role, vía /api/frescura) puede escribir las columnas de frescura
CREATE OR REPLACE FUNCTION public.vem_proteger_frescura() RETURNS trigger
LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF coalesce(auth.role(), '') <> 'service_role' AND current_user NOT IN ('postgres', 'supabase_admin') THEN
    NEW.datos_confirmados_at := OLD.datos_confirmados_at;
    NEW.datos_confirmados_por := OLD.datos_confirmados_por;
    NEW.proximo_recordatorio_frescura_at := OLD.proximo_recordatorio_frescura_at;
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS negocios_proteger_frescura ON public.negocios;
CREATE TRIGGER negocios_proteger_frescura BEFORE UPDATE ON public.negocios
  FOR EACH ROW EXECUTE FUNCTION public.vem_proteger_frescura();

CREATE TABLE IF NOT EXISTS public.vem_confirmaciones_frescura (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  negocio_id uuid REFERENCES public.negocios(id) ON DELETE CASCADE,
  ficha_ruta text NOT NULL,
  user_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  origen text NOT NULL CHECK (origen IN ('panel', 'enlace_1clic', 'admin')),
  campos_confirmados jsonb NOT NULL DEFAULT '{}'::jsonb,
  creado_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS vem_conf_frescura_negocio_idx ON public.vem_confirmaciones_frescura (negocio_id, creado_at DESC);
CREATE INDEX IF NOT EXISTS vem_conf_frescura_ruta_idx ON public.vem_confirmaciones_frescura (ficha_ruta, creado_at DESC);
CREATE INDEX IF NOT EXISTS vem_conf_frescura_user_idx ON public.vem_confirmaciones_frescura (user_id);

ALTER TABLE public.vem_confirmaciones_frescura ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS conf_frescura_propietario_lee ON public.vem_confirmaciones_frescura;
CREATE POLICY conf_frescura_propietario_lee ON public.vem_confirmaciones_frescura
  FOR SELECT TO authenticated
  USING (
    EXISTS (SELECT 1 FROM public.negocios n WHERE n.id = negocio_id AND n.user_id = (SELECT auth.uid()))
    OR (SELECT public.is_admin())
  );
-- Sin políticas de INSERT/UPDATE/DELETE: solo service_role (API) escribe. Registro de auditoría inmutable.
REVOKE INSERT, UPDATE, DELETE ON public.vem_confirmaciones_frescura FROM anon, authenticated;
