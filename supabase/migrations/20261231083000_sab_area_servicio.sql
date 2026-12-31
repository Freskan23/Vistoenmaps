-- Soporte para negocios de área de servicio sin dirección (SAB, máx. 40 km).
-- Mantiene intactas las políticas RLS y añade validación de radio <= 40 km en BD.

alter table public.negocios
  add column if not exists es_sab boolean not null default false,
  add column if not exists area_centro_lat numeric,
  add column if not exists area_centro_lng numeric,
  add column if not exists area_radio_km integer,
  add column if not exists area_municipios text[] not null default '{}'::text[],
  add column if not exists area_codigo_postal text;

alter table public.negocios
  drop constraint if exists negocios_area_radio_km_check;
alter table public.negocios
  add constraint negocios_area_radio_km_check
  check (area_radio_km is null or (area_radio_km >= 1 and area_radio_km <= 40));

alter table public.negocios
  drop constraint if exists negocios_sab_radio_requerido_check;
alter table public.negocios
  add constraint negocios_sab_radio_requerido_check
  check (not es_sab or (area_radio_km is not null and area_radio_km >= 1 and area_radio_km <= 40));

create index if not exists negocios_es_sab_idx on public.negocios (es_sab) where es_sab = true;

-- Actualizar handle_new_user para guardar los campos SAB cuando el alta crea cuenta nueva.
CREATE OR REPLACE FUNCTION public.handle_new_user()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  alta jsonb;
  modo text;
  ficha jsonb;
  v_dom text;
  v_slug text;
  v_base text;
  v_es_sab boolean;
  v_radio integer;
  v_munis text[];
  v_centro_lat numeric;
  v_centro_lng numeric;
BEGIN
  INSERT INTO public.profiles (id, email, nombre_negocio, categoria_negocio, ciudad, rol)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'nombre_negocio', NEW.raw_user_meta_data#>>'{alta_solicitud,nombre}'),
    COALESCE(NEW.raw_user_meta_data->>'categoria_negocio', NEW.raw_user_meta_data#>>'{alta_solicitud,categoria_slug}'),
    COALESCE(NEW.raw_user_meta_data->>'ciudad', NEW.raw_user_meta_data#>>'{alta_solicitud,ciudad_nombre}'),
    'business'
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
    v_es_sab := COALESCE((alta->>'es_sab')::boolean, false);
    v_radio := CASE
      WHEN COALESCE(alta->>'area_radio_km', '') ~ '^[0-9]+$' THEN (alta->>'area_radio_km')::integer
      ELSE NULL
    END;
    IF v_es_sab AND (v_radio IS NULL OR v_radio < 1 OR v_radio > 40) THEN
      RAISE EXCEPTION 'vem_sab_radio_invalido' USING errcode = 'P0001';
    END IF;
    v_centro_lat := CASE WHEN COALESCE(alta->>'area_centro_lat', '') ~ '^-?[0-9]+(\.[0-9]+)?$' THEN (alta->>'area_centro_lat')::numeric ELSE NULL END;
    v_centro_lng := CASE WHEN COALESCE(alta->>'area_centro_lng', '') ~ '^-?[0-9]+(\.[0-9]+)?$' THEN (alta->>'area_centro_lng')::numeric ELSE NULL END;
    IF jsonb_typeof(alta->'area_municipios') = 'array' THEN
      SELECT COALESCE(array_agg(elem), '{}'::text[])
        INTO v_munis
        FROM (
          SELECT trim(value) AS elem
          FROM jsonb_array_elements_text(alta->'area_municipios') AS t(value)
          WHERE trim(value) <> ''
          LIMIT 30
        ) s;
    ELSE
      v_munis := '{}'::text[];
    END IF;

    v_base := COALESCE(NULLIF(alta->>'slug', ''), 'negocio');
    v_slug := v_base;
    WHILE EXISTS (SELECT 1 FROM public.negocios WHERE slug = v_slug) LOOP
      v_slug := v_base || '-' || substr(md5(random()::text || clock_timestamp()::text), 1, 6);
    END LOOP;

    INSERT INTO public.negocios (
      nombre, slug, categoria_slug, ciudad_slug, barrio_slug, ciudad_nombre,
      direccion, telefono, email, web, url_google_maps, place_id, lat, lng,
      es_sab, area_centro_lat, area_centro_lng, area_radio_km, area_municipios, area_codigo_postal,
      user_id, estado, origen, tipo, verificacion_dominio
    ) VALUES (
      alta->>'nombre',
      v_slug,
      alta->>'categoria_slug',
      alta->>'ciudad_slug',
      COALESCE(NULLIF(alta->>'barrio_slug', ''), 'centro'),
      NULLIF(alta->>'ciudad_nombre', ''),
      CASE WHEN v_es_sab THEN NULL ELSE NULLIF(alta->>'direccion', '') END,
      NULLIF(alta->>'telefono', ''),
      NEW.email,
      NULLIF(alta->>'web', ''),
      NULLIF(alta->>'url_google_maps', ''),
      NULLIF(alta->>'place_id', ''),
      CASE WHEN v_es_sab THEN NULL WHEN COALESCE(alta->>'lat', '') ~ '^-?[0-9]+(\.[0-9]+)?$' THEN (alta->>'lat')::numeric ELSE NULL END,
      CASE WHEN v_es_sab THEN NULL WHEN COALESCE(alta->>'lng', '') ~ '^-?[0-9]+(\.[0-9]+)?$' THEN (alta->>'lng')::numeric ELSE NULL END,
      v_es_sab,
      CASE WHEN v_es_sab THEN v_centro_lat ELSE NULL END,
      CASE WHEN v_es_sab THEN v_centro_lng ELSE NULL END,
      CASE WHEN v_es_sab THEN v_radio ELSE NULL END,
      CASE WHEN v_es_sab THEN COALESCE(v_munis, '{}'::text[]) ELSE '{}'::text[] END,
      CASE WHEN v_es_sab THEN NULLIF(alta->>'area_codigo_postal', '') ELSE NULL END,
      NEW.id,
      'pendiente',
      'alta',
      'alta',
      v_dom
    );
  END IF;

  RETURN NEW;
END;
$function$;
