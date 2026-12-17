-- Agregados diarios de estadísticas. Sin acceso para anon ni authenticated:
-- solo el servidor (service role) llama a vem_evento_sumar.

create table if not exists public.vem_eventos_dia (
  dia date not null,
  ruta text not null,
  tipo text not null,
  slot text not null default '',
  total integer not null default 0,
  primary key (dia, ruta, tipo, slot),
  constraint vem_eventos_dia_total_pos check (total >= 0),
  constraint vem_eventos_dia_tipo check (tipo in (
    'impresion_destacado','impresion_anuncio','visita_ficha',
    'clic_anuncio','clic_telefono','clic_whatsapp','clic_web',
    'alta_vista','alta_busqueda','alta_enviada','reclamacion_enviada'
  ))
);

create table if not exists public.vem_eventos_visto (
  sesion text not null,
  dia date not null,
  ruta text not null,
  tipo text not null,
  slot text not null default '',
  primary key (sesion, dia, ruta, tipo, slot)
);

alter table public.vem_eventos_dia enable row level security;
alter table public.vem_eventos_visto enable row level security;
revoke all on table public.vem_eventos_dia from anon, authenticated;
revoke all on table public.vem_eventos_visto from anon, authenticated;

create or replace function public.vem_evento_sumar(
  p_sesion text,
  p_ruta text,
  p_tipo text,
  p_slot text
) returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_dia date := (now() at time zone 'Europe/Madrid')::date;
begin
  if p_sesion is null or length(p_sesion) < 8 or length(p_sesion) > 80 then
    return false;
  end if;
  if p_ruta is null or p_ruta !~ '^/[a-z0-9][a-z0-9-]{0,80}(/[a-z0-9][a-z0-9-]{0,80}){0,3}$' then
    return false;
  end if;
  if p_tipo not in (
    'impresion_destacado','impresion_anuncio','visita_ficha',
    'clic_anuncio','clic_telefono','clic_whatsapp','clic_web',
    'alta_vista','alta_busqueda','alta_enviada','reclamacion_enviada'
  ) then
    return false;
  end if;
  p_slot := coalesce(nullif(left(coalesce(p_slot, ''), 80), ''), '');
  insert into public.vem_eventos_visto (sesion, dia, ruta, tipo, slot)
  values (p_sesion, v_dia, p_ruta, p_tipo, p_slot)
  on conflict do nothing;
  if not found then
    return false;
  end if;
  insert into public.vem_eventos_dia (dia, ruta, tipo, slot, total)
  values (v_dia, p_ruta, p_tipo, p_slot, 1)
  on conflict (dia, ruta, tipo, slot) do update
    set total = public.vem_eventos_dia.total + 1;
  return true;
end;
$$;

revoke all on function public.vem_evento_sumar(text, text, text, text) from public, anon, authenticated;
grant execute on function public.vem_evento_sumar(text, text, text, text) to service_role;
