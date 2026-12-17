create table if not exists public.vem_guias (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  sector text not null,
  ciudad text not null,
  titulo text not null,
  entradilla text not null default '',
  cuerpo text not null default '',
  fichas jsonb not null default '[]'::jsonb,
  estado text not null default 'borrador',
  creado_at timestamptz not null default now(),
  actualizado_at timestamptz not null default now(),
  constraint vem_guias_estado check (estado in ('borrador','aprobado','publicado'))
);
alter table public.vem_guias enable row level security;
drop policy if exists vem_guias_publicadas on public.vem_guias;
create policy vem_guias_publicadas on public.vem_guias
  for select to anon, authenticated
  using (estado = 'publicado');
grant select on public.vem_guias to anon, authenticated;
revoke insert, update, delete on public.vem_guias from anon, authenticated;
