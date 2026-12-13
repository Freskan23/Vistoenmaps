-- Alta pública y reclamaciones. No borra fichas existentes.
-- Las altas nuevas siguen en `negocios` (origen = 'alta').
-- Una reclamación no crea otra ficha pública: vive en `reclamaciones`.

ALTER TABLE public.negocios
  ADD COLUMN IF NOT EXISTS place_id text,
  ADD COLUMN IF NOT EXISTS origen text DEFAULT 'dashboard',
  ADD COLUMN IF NOT EXISTS tipo text DEFAULT 'alta',
  ADD COLUMN IF NOT EXISTS verificacion_dominio text;

COMMENT ON COLUMN public.negocios.origen IS 'dashboard = formulario antiguo; alta = /alta';
COMMENT ON COLUMN public.negocios.tipo IS 'alta = ficha nueva publicable al aprobar. Las reclamaciones van a otra tabla.';
COMMENT ON COLUMN public.negocios.verificacion_dominio IS 'coincide | no_coincide | sin_web. Compara el email de la cuenta con el dominio de la web.';

CREATE TABLE IF NOT EXISTS public.reclamaciones (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  ficha_slug text NOT NULL,
  ficha_categoria_slug text NOT NULL,
  ficha_ciudad_slug text NOT NULL,
  ficha_barrio_slug text NOT NULL DEFAULT 'centro',
  ficha_nombre text NOT NULL,
  nombre text NOT NULL,
  categoria_slug text NOT NULL,
  ciudad_slug text NOT NULL,
  ciudad_nombre text,
  direccion text,
  telefono text,
  email text,
  web text,
  url_google_maps text,
  place_id text,
  lat numeric,
  lng numeric,
  estado text NOT NULL DEFAULT 'pendiente' CHECK (estado IN ('pendiente', 'aprobada', 'rechazada')),
  verificacion_dominio text NOT NULL DEFAULT 'sin_web' CHECK (verificacion_dominio IN ('coincide', 'no_coincide', 'sin_web')),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS reclamaciones_estado_idx ON public.reclamaciones (estado, created_at DESC);
CREATE INDEX IF NOT EXISTS reclamaciones_user_idx ON public.reclamaciones (user_id);

ALTER TABLE public.reclamaciones ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS reclamaciones_insert ON public.reclamaciones;
CREATE POLICY reclamaciones_insert ON public.reclamaciones
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id AND estado = 'pendiente');

DROP POLICY IF EXISTS reclamaciones_select ON public.reclamaciones;
CREATE POLICY reclamaciones_select ON public.reclamaciones
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id OR public.is_admin());

DROP POLICY IF EXISTS reclamaciones_update_admin ON public.reclamaciones;
CREATE POLICY reclamaciones_update_admin ON public.reclamaciones
  FOR UPDATE TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

GRANT SELECT, INSERT, UPDATE ON public.reclamaciones TO authenticated;

DROP TRIGGER IF EXISTS update_reclamaciones_updated_at ON public.reclamaciones;
CREATE TRIGGER update_reclamaciones_updated_at
  BEFORE UPDATE ON public.reclamaciones
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

-- El dueño no puede aprobarse la ficha. El barrio vacío pasa a ser `centro`.
CREATE OR REPLACE FUNCTION public.proteger_estado_negocio()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NOT public.is_admin() THEN
      NEW.estado := 'pendiente';
    END IF;
  ELSIF TG_OP = 'UPDATE' THEN
    IF NOT public.is_admin() THEN
      NEW.estado := OLD.estado;
      NEW.origen := OLD.origen;
      NEW.tipo := OLD.tipo;
    END IF;
  END IF;
  IF NEW.barrio_slug IS NULL OR btrim(NEW.barrio_slug) = '' THEN
    NEW.barrio_slug := 'centro';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS proteger_estado_negocio ON public.negocios;
CREATE TRIGGER proteger_estado_negocio
  BEFORE INSERT OR UPDATE ON public.negocios
  FOR EACH ROW EXECUTE FUNCTION public.proteger_estado_negocio();

-- El alta viaja en los metadatos del registro para que exista aunque
-- Supabase pida confirmar el email antes de abrir sesión.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  alta jsonb;
  modo text;
  ficha jsonb;
  v_dom text;
  v_slug text;
  v_base text;
BEGIN
  INSERT INTO public.profiles (id, email, nombre_negocio, categoria_negocio, ciudad, rol)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'nombre_negocio', NEW.raw_user_meta_data#>>'{alta_solicitud,nombre}'),
    COALESCE(NEW.raw_user_meta_data->>'categoria_negocio', NEW.raw_user_meta_data#>>'{alta_solicitud,categoria_slug}'),
    COALESCE(NEW.raw_user_meta_data->>'ciudad', NEW.raw_user_meta_data#>>'{alta_solicitud,ciudad_nombre}'),
    COALESCE(NEW.raw_user_meta_data->>'role', 'business')
  );

  alta := NEW.raw_user_meta_data->'alta_solicitud';
  IF alta IS NULL OR jsonb_typeof(alta) <> 'object' THEN
    RETURN NEW;
  END IF;

  modo := COALESCE(alta->>'modo', 'alta');
  v_dom := COALESCE(alta->>'verificacion_dominio', 'sin_web');
  IF v_dom NOT IN ('coincide', 'no_coincide', 'sin_web') THEN
    v_dom := 'sin_web';
  END IF;

  IF modo = 'reclamacion' THEN
    ficha := COALESCE(alta->'ficha', '{}'::jsonb);
    INSERT INTO public.reclamaciones (
      user_id, ficha_slug, ficha_categoria_slug, ficha_ciudad_slug, ficha_barrio_slug, ficha_nombre,
      nombre, categoria_slug, ciudad_slug, ciudad_nombre, direccion, telefono, email, web,
      url_google_maps, place_id, lat, lng, estado, verificacion_dominio
    ) VALUES (
      NEW.id,
      COALESCE(NULLIF(ficha->>'slug', ''), NULLIF(alta->>'slug', ''), 'sin-slug'),
      COALESCE(NULLIF(ficha->>'categoria_slug', ''), alta->>'categoria_slug'),
      COALESCE(NULLIF(ficha->>'ciudad_slug', ''), alta->>'ciudad_slug'),
      COALESCE(NULLIF(ficha->>'barrio_slug', ''), 'centro'),
      COALESCE(NULLIF(ficha->>'nombre', ''), alta->>'nombre'),
      alta->>'nombre',
      alta->>'categoria_slug',
      alta->>'ciudad_slug',
      NULLIF(alta->>'ciudad_nombre', ''),
      NULLIF(alta->>'direccion', ''),
      NULLIF(alta->>'telefono', ''),
      NEW.email,
      NULLIF(alta->>'web', ''),
      NULLIF(alta->>'url_google_maps', ''),
      NULLIF(alta->>'place_id', ''),
      CASE WHEN COALESCE(alta->>'lat', '') ~ '^-?[0-9]+(\.[0-9]+)?$' THEN (alta->>'lat')::numeric ELSE NULL END,
      CASE WHEN COALESCE(alta->>'lng', '') ~ '^-?[0-9]+(\.[0-9]+)?$' THEN (alta->>'lng')::numeric ELSE NULL END,
      'pendiente',
      v_dom
    );
    INSERT INTO public.notificaciones_admin (tipo, mensaje, datos, leida)
    VALUES (
      'reclamacion',
      'Reclamación de ficha: ' || COALESCE(ficha->>'nombre', alta->>'nombre', ''),
      jsonb_build_object(
        'user_id', NEW.id,
        'modo', 'reclamacion',
        'ficha_slug', ficha->>'slug',
        'ficha_categoria_slug', ficha->>'categoria_slug',
        'ficha_ciudad_slug', ficha->>'ciudad_slug',
        'nombre', alta->>'nombre',
        'email', NEW.email
      ),
      FALSE
    );
  ELSE
    v_base := COALESCE(NULLIF(alta->>'slug', ''), 'negocio');
    v_slug := v_base;
    WHILE EXISTS (SELECT 1 FROM public.negocios WHERE slug = v_slug) LOOP
      v_slug := v_base || '-' || substr(md5(random()::text || clock_timestamp()::text), 1, 6);
    END LOOP;

    INSERT INTO public.negocios (
      nombre, slug, categoria_slug, ciudad_slug, barrio_slug, ciudad_nombre,
      direccion, telefono, email, web, url_google_maps, place_id, lat, lng,
      user_id, estado, origen, tipo, verificacion_dominio
    ) VALUES (
      alta->>'nombre',
      v_slug,
      alta->>'categoria_slug',
      alta->>'ciudad_slug',
      COALESCE(NULLIF(alta->>'barrio_slug', ''), 'centro'),
      NULLIF(alta->>'ciudad_nombre', ''),
      NULLIF(alta->>'direccion', ''),
      NULLIF(alta->>'telefono', ''),
      NEW.email,
      NULLIF(alta->>'web', ''),
      NULLIF(alta->>'url_google_maps', ''),
      NULLIF(alta->>'place_id', ''),
      CASE WHEN COALESCE(alta->>'lat', '') ~ '^-?[0-9]+(\.[0-9]+)?$' THEN (alta->>'lat')::numeric ELSE NULL END,
      CASE WHEN COALESCE(alta->>'lng', '') ~ '^-?[0-9]+(\.[0-9]+)?$' THEN (alta->>'lng')::numeric ELSE NULL END,
      NEW.id,
      'pendiente',
      'alta',
      'alta',
      v_dom
    );
  END IF;

  RETURN NEW;
END;
$$;
