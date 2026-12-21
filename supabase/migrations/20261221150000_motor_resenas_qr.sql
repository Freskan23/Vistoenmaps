-- Motor de reseñas propias con enlace directo y QR descargable (VIS-36)
-- Permite reseñas públicas sin login previo (via /api/opiniones con anti-spam y rate limit)
-- manteniendo compatibilidad con reseñas autenticadas existentes.

ALTER TABLE public.opiniones_vem
  ALTER COLUMN usuario_id DROP NOT NULL;

ALTER TABLE public.opiniones_vem
  DROP CONSTRAINT IF EXISTS opiniones_vem_usuario_id_ficha_ruta_key;

CREATE UNIQUE INDEX IF NOT EXISTS opiniones_vem_usuario_ficha_uidx
  ON public.opiniones_vem (usuario_id, ficha_ruta)
  WHERE usuario_id IS NOT NULL;

ALTER TABLE public.opiniones_vem
  ADD COLUMN IF NOT EXISTS servicio text,
  ADD COLUMN IF NOT EXISTS origen text NOT NULL DEFAULT 'ficha',
  ADD COLUMN IF NOT EXISTS ip_hash text,
  ADD COLUMN IF NOT EXISTS negocio_nombre text;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'opiniones_vem_servicio_check'
  ) THEN
    ALTER TABLE public.opiniones_vem
      ADD CONSTRAINT opiniones_vem_servicio_check
      CHECK (servicio IS NULL OR char_length(btrim(servicio)) <= 80);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'opiniones_vem_origen_check'
  ) THEN
    ALTER TABLE public.opiniones_vem
      ADD CONSTRAINT opiniones_vem_origen_check
      CHECK (origen IN ('ficha', 'qr', 'enlace', 'ganareviews', 'whatsapp', 'email'));
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS opiniones_vem_ruta_estado_idx
  ON public.opiniones_vem (ficha_ruta, estado, creado_en DESC);

CREATE INDEX IF NOT EXISTS opiniones_vem_ip_hash_creado_idx
  ON public.opiniones_vem (ip_hash, creado_en DESC)
  WHERE ip_hash IS NOT NULL;

-- Permitir moderación tanto a vem_review_moderator como a perfiles con rol = 'admin'
DROP POLICY IF EXISTS opiniones_moderador_lectura ON public.opiniones_vem;
CREATE POLICY opiniones_moderador_lectura ON public.opiniones_vem
  FOR SELECT TO authenticated
  USING (
    COALESCE((((SELECT auth.jwt()) -> 'app_metadata') ->> 'vem_review_moderator'), 'false') = 'true'
    OR EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = (SELECT auth.uid()) AND profiles.rol = 'admin'
    )
  );

DROP POLICY IF EXISTS opiniones_moderador_actualiza ON public.opiniones_vem;
CREATE POLICY opiniones_moderador_actualiza ON public.opiniones_vem
  FOR UPDATE TO authenticated
  USING (
    COALESCE((((SELECT auth.jwt()) -> 'app_metadata') ->> 'vem_review_moderator'), 'false') = 'true'
    OR EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = (SELECT auth.uid()) AND profiles.rol = 'admin'
    )
  )
  WITH CHECK (
    COALESCE((((SELECT auth.jwt()) -> 'app_metadata') ->> 'vem_review_moderator'), 'false') = 'true'
    OR EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = (SELECT auth.uid()) AND profiles.rol = 'admin'
    )
  );
