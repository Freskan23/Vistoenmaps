-- Origen de las altas y reclamaciones + protección antiabuso en base de datos.
-- No cambia columnas existentes ni políticas RLS de negocios/reclamaciones.

create table if not exists public.vem_altas_origen (
  id uuid primary key default gen_random_uuid(),
  tipo text not null check (tipo in ('alta','reclamacion')),
  negocio_id uuid references public.negocios(id) on delete cascade,
  reclamacion_id uuid references public.reclamaciones(id) on delete cascade,
  user_id uuid,
  email text,
  referrer text,
  landing text,
  pagina text,
  utm_source text,
  utm_medium text,
  utm_campaign text,
  utm_term text,
  utm_content text,
  user_agent text,
  ip_hash text,
  via text not null default 'api',
  creado_at timestamptz not null default now()
);
create index if not exists vem_altas_origen_negocio_idx on public.vem_altas_origen (negocio_id);
create index if not exists vem_altas_origen_reclamacion_idx on public.vem_altas_origen (reclamacion_id);
create index if not exists vem_altas_origen_ip_idx on public.vem_altas_origen (ip_hash, creado_at desc);
create index if not exists vem_altas_origen_user_idx on public.vem_altas_origen (user_id, creado_at desc);
alter table public.vem_altas_origen enable row level security;
revoke all on public.vem_altas_origen from anon, authenticated;
grant select on public.vem_altas_origen to authenticated;
drop policy if exists vem_altas_origen_admin_select on public.vem_altas_origen;
create policy vem_altas_origen_admin_select on public.vem_altas_origen
  for select to authenticated using (public.is_admin());

-- Intentos que pasan por /api/alta (también los rechazados), para limitar por IP.
create table if not exists private.vem_alta_intentos (
  id bigserial primary key,
  ip_hash text,
  user_id uuid,
  email text,
  resultado text not null,
  creado_at timestamptz not null default now()
);
create index if not exists vem_alta_intentos_ip_idx on private.vem_alta_intentos (ip_hash, creado_at desc);
create index if not exists vem_alta_intentos_user_idx on private.vem_alta_intentos (user_id, creado_at desc);
revoke all on private.vem_alta_intentos from anon, authenticated;

-- Permisos de un solo uso emitidos por /api/alta para el registro con alta_solicitud.
create table if not exists private.vem_alta_permisos (
  token_hash text primary key,
  ip_hash text,
  user_agent text,
  origen jsonb not null default '{}'::jsonb,
  email text,
  creado_at timestamptz not null default now(),
  usado_at timestamptz,
  user_id uuid
);
revoke all on private.vem_alta_permisos from anon, authenticated;

create or replace function public.vem_alta_token_hash(p_token text)
returns text language sql immutable set search_path = '' as $$
  select encode(extensions.digest(convert_to(p_token, 'UTF8'), 'sha256'), 'hex')
$$;

-- La API pide permiso antes de crear la cuenta. Devuelve el motivo si hay que frenar.
create or replace function public.vem_alta_permiso_crear(
  p_token_hash text,
  p_ip_hash text,
  p_user_agent text,
  p_origen jsonb,
  p_email text,
  p_user_id uuid default null
) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_ip_ok int;
  v_ip_intentos int;
  v_user_ok int;
  v_user_directas int;
begin
  delete from private.vem_alta_permisos where creado_at < now() - interval '2 days';
  delete from private.vem_alta_intentos where creado_at < now() - interval '7 days';

  if p_ip_hash is not null then
    select count(*) into v_ip_ok from public.vem_altas_origen
      where ip_hash = p_ip_hash and creado_at > now() - interval '24 hours';
    select count(*) into v_ip_intentos from private.vem_alta_intentos
      where ip_hash = p_ip_hash and creado_at > now() - interval '24 hours';
    if v_ip_ok >= 10 or v_ip_intentos >= 30 then
      insert into private.vem_alta_intentos (ip_hash, user_id, email, resultado) values (p_ip_hash, p_user_id, p_email, 'limite_ip');
      return jsonb_build_object('ok', false, 'motivo', 'limite_ip');
    end if;
  end if;

  if p_user_id is not null then
    select (select count(*) from public.negocios where user_id = p_user_id and created_at > now() - interval '24 hours')
         + (select count(*) from public.reclamaciones where user_id = p_user_id and created_at > now() - interval '24 hours')
      into v_user_ok;
    if v_user_ok >= 5 then
      insert into private.vem_alta_intentos (ip_hash, user_id, email, resultado) values (p_ip_hash, p_user_id, p_email, 'limite_cuenta');
      return jsonb_build_object('ok', false, 'motivo', 'limite_cuenta');
    end if;
  end if;

  insert into private.vem_alta_intentos (ip_hash, user_id, email, resultado) values (p_ip_hash, p_user_id, p_email, 'permitido');
  insert into private.vem_alta_permisos (token_hash, ip_hash, user_agent, origen, email)
    values (p_token_hash, p_ip_hash, left(p_user_agent, 500), coalesce(p_origen, '{}'::jsonb), lower(p_email));
  return jsonb_build_object('ok', true);
end;
$$;

create or replace function public.vem_alta_intento_registrar(p_ip_hash text, p_user_id uuid, p_email text, p_resultado text)
returns void language sql security definer set search_path = '' as $$
  insert into private.vem_alta_intentos (ip_hash, user_id, email, resultado) values (p_ip_hash, p_user_id, left(p_email, 200), left(p_resultado, 50));
$$;

-- Guarda el origen de una alta o reclamación hecha por /api/alta con sesión iniciada.
create or replace function public.vem_alta_origen_guardar(
  p_token_hash text,
  p_tipo text,
  p_negocio_id uuid,
  p_reclamacion_id uuid,
  p_user_id uuid,
  p_email text
) returns void
language plpgsql security definer set search_path = '' as $$
declare p private.vem_alta_permisos%rowtype;
begin
  update private.vem_alta_permisos set usado_at = now(), user_id = p_user_id
    where token_hash = p_token_hash and usado_at is null
    returning * into p;
  if not found then return; end if;
  insert into public.vem_altas_origen (tipo, negocio_id, reclamacion_id, user_id, email, referrer, landing, pagina,
    utm_source, utm_medium, utm_campaign, utm_term, utm_content, user_agent, ip_hash, via)
  values (p_tipo, p_negocio_id, p_reclamacion_id, p_user_id, lower(p_email),
    nullif(p.origen->>'referrer',''), nullif(p.origen->>'landing',''), nullif(p.origen->>'pagina',''),
    nullif(p.origen->>'utm_source',''), nullif(p.origen->>'utm_medium',''), nullif(p.origen->>'utm_campaign',''),
    nullif(p.origen->>'utm_term',''), nullif(p.origen->>'utm_content',''),
    p.user_agent, p.ip_hash, 'api');
end;
$$;

revoke all on function public.vem_alta_permiso_crear(text, text, text, jsonb, text, uuid) from public, anon, authenticated;
revoke all on function public.vem_alta_intento_registrar(text, uuid, text, text) from public, anon, authenticated;
revoke all on function public.vem_alta_origen_guardar(text, text, uuid, uuid, uuid, text) from public, anon, authenticated;
revoke all on function public.vem_alta_token_hash(text) from public, anon, authenticated;
grant execute on function public.vem_alta_permiso_crear(text, text, text, jsonb, text, uuid) to service_role;
grant execute on function public.vem_alta_intento_registrar(text, uuid, text, text) to service_role;
grant execute on function public.vem_alta_origen_guardar(text, text, uuid, uuid, uuid, text) to service_role;

-- Registro nuevo: si trae alta_solicitud, exige un permiso válido emitido por /api/alta.
create or replace function private.vem_alta_control_registro()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  alta jsonb;
  v_token text;
  v_hash text;
  p private.vem_alta_permisos%rowtype;
  v_ip_ok int;
begin
  alta := new.raw_user_meta_data->'alta_solicitud';
  if alta is null or jsonb_typeof(alta) <> 'object' then
    return new;
  end if;
  v_token := coalesce(new.raw_user_meta_data->>'alta_permiso', '');
  if v_token = '' then
    raise exception 'vem_alta_requiere_formulario' using errcode = 'P0001';
  end if;
  v_hash := public.vem_alta_token_hash(v_token);
  update private.vem_alta_permisos set usado_at = now(), user_id = new.id
    where token_hash = v_hash and usado_at is null and creado_at > now() - interval '30 minutes'
      and (email is null or email = lower(new.email))
    returning * into p;
  if not found then
    raise exception 'vem_alta_permiso_invalido' using errcode = 'P0001';
  end if;
  if p.ip_hash is not null then
    select count(*) into v_ip_ok from public.vem_altas_origen
      where ip_hash = p.ip_hash and creado_at > now() - interval '24 hours';
    if v_ip_ok >= 10 then
      raise exception 'vem_alta_limite_ip' using errcode = 'P0001';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists vem_alta_control_registro on auth.users;
create trigger vem_alta_control_registro
  before insert on auth.users
  for each row execute function private.vem_alta_control_registro();

-- Tras crear el usuario (y su ficha/reclamación en handle_new_user), guarda el origen.
create or replace function private.vem_alta_origen_registro()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  alta jsonb;
  v_token text;
  p private.vem_alta_permisos%rowtype;
  v_neg uuid;
  v_rec uuid;
  v_tipo text;
begin
  alta := new.raw_user_meta_data->'alta_solicitud';
  v_token := coalesce(new.raw_user_meta_data->>'alta_permiso', '');
  if alta is null or jsonb_typeof(alta) <> 'object' or v_token = '' then
    return new;
  end if;
  select * into p from private.vem_alta_permisos where token_hash = public.vem_alta_token_hash(v_token) and user_id = new.id;
  if not found then return new; end if;
  v_tipo := case when coalesce(alta->>'modo','alta') = 'reclamacion' then 'reclamacion' else 'alta' end;
  if v_tipo = 'reclamacion' then
    select id into v_rec from public.reclamaciones where user_id = new.id order by created_at desc limit 1;
  else
    select id into v_neg from public.negocios where user_id = new.id and origen = 'alta' order by created_at desc limit 1;
  end if;
  insert into public.vem_altas_origen (tipo, negocio_id, reclamacion_id, user_id, email, referrer, landing, pagina,
    utm_source, utm_medium, utm_campaign, utm_term, utm_content, user_agent, ip_hash, via)
  values (v_tipo, v_neg, v_rec, new.id, lower(new.email),
    nullif(p.origen->>'referrer',''), nullif(p.origen->>'landing',''), nullif(p.origen->>'pagina',''),
    nullif(p.origen->>'utm_source',''), nullif(p.origen->>'utm_medium',''), nullif(p.origen->>'utm_campaign',''),
    nullif(p.origen->>'utm_term',''), nullif(p.origen->>'utm_content',''),
    p.user_agent, p.ip_hash, 'api');
  -- El permiso no debe quedar legible en los metadatos del usuario.
  update auth.users set raw_user_meta_data = raw_user_meta_data - 'alta_permiso' where id = new.id;
  return new;
exception when others then
  -- Nunca bloquear un alta por no poder guardar el origen.
  return new;
end;
$$;

drop trigger if exists vem_alta_origen_registro on auth.users;
create trigger vem_alta_origen_registro
  after insert on auth.users
  for each row execute function private.vem_alta_origen_registro();

-- Inserciones directas desde el navegador (rol authenticated): freno por cuenta y cierre del atajo.
create or replace function private.vem_alta_control_insert()
returns trigger language plpgsql security definer set search_path = '' as $$
declare v_n int;
begin
  if current_user = 'authenticated' and not public.is_admin() then
    if tg_table_name = 'negocios' and coalesce(new.origen, 'dashboard') = 'alta' then
      raise exception 'vem_alta_requiere_formulario' using errcode = 'P0001';
    end if;
    if new.user_id is not null then
      select (select count(*) from public.negocios where user_id = new.user_id and created_at > now() - interval '24 hours')
           + (select count(*) from public.reclamaciones where user_id = new.user_id and created_at > now() - interval '24 hours')
        into v_n;
      if v_n >= 5 then
        raise exception 'vem_alta_limite_cuenta' using errcode = 'P0001';
      end if;
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists vem_alta_control_insert on public.negocios;
create trigger vem_alta_control_insert
  before insert on public.negocios
  for each row execute function private.vem_alta_control_insert();

drop trigger if exists vem_alta_control_insert on public.reclamaciones;
create trigger vem_alta_control_insert
  before insert on public.reclamaciones
  for each row execute function private.vem_alta_control_insert();

-- Reclamaciones directas desde el navegador: se registran igualmente, marcadas como directas.
create or replace function private.vem_alta_origen_directo()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if current_user = 'authenticated' then
    if tg_table_name = 'reclamaciones' then
      insert into public.vem_altas_origen (tipo, reclamacion_id, user_id, email, via)
      values ('reclamacion', new.id, new.user_id, lower(new.email), 'directo');
    elsif coalesce(new.origen, 'dashboard') in ('alta', 'dashboard') then
      insert into public.vem_altas_origen (tipo, negocio_id, user_id, email, via)
      values ('alta', new.id, new.user_id, lower(new.email), 'directo');
    end if;
  end if;
  return new;
exception when others then
  return new;
end;
$$;

drop trigger if exists vem_alta_origen_directo on public.reclamaciones;
create trigger vem_alta_origen_directo
  after insert on public.reclamaciones
  for each row execute function private.vem_alta_origen_directo();
