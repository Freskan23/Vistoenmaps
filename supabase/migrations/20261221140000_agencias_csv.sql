-- Panel de agencias con subida masiva (CSV / Excel)
create table if not exists public.vem_agencias (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.profiles(id) on delete cascade,
  nombre text not null,
  email text not null,
  web text,
  telefono text,
  activa boolean not null default true,
  auto_aprobar boolean not null default false,
  total_lotes integer not null default 0,
  total_creadas integer not null default 0,
  total_actualizadas integer not null default 0,
  ultimo_lote_at timestamptz,
  creado_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.vem_agencia_lotes (
  id uuid primary key default gen_random_uuid(),
  agencia_id uuid not null references public.vem_agencias(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  agencia_nombre text not null,
  archivo_nombre text not null,
  total_filas integer not null default 0,
  creadas integer not null default 0,
  actualizadas integer not null default 0,
  omitidas integer not null default 0,
  errores integer not null default 0,
  estado_publicacion text not null default 'pendiente',
  detalle jsonb not null default '[]'::jsonb,
  creado_at timestamptz not null default now()
);

alter table public.negocios
  add column if not exists lote_id uuid references public.vem_agencia_lotes(id) on delete set null;

create index if not exists idx_vem_agencias_user_id on public.vem_agencias(user_id);
create index if not exists idx_vem_agencia_lotes_agencia_id on public.vem_agencia_lotes(agencia_id, creado_at desc);
create index if not exists idx_vem_agencia_lotes_user_id on public.vem_agencia_lotes(user_id, creado_at desc);
create index if not exists idx_negocios_lote_id on public.negocios(lote_id) where lote_id is not null;
create index if not exists idx_negocios_origen on public.negocios(origen) where origen is not null;

alter table public.vem_agencias enable row level security;
alter table public.vem_agencia_lotes enable row level security;

drop policy if exists "agencias_select_own_or_admin" on public.vem_agencias;
create policy "agencias_select_own_or_admin"
  on public.vem_agencias for select
  using (
    auth.uid() = user_id
    or exists (select 1 from public.profiles p where p.id = auth.uid() and p.rol = 'admin')
  );

drop policy if exists "agencias_insert_own" on public.vem_agencias;
create policy "agencias_insert_own"
  on public.vem_agencias for insert
  with check (auth.uid() = user_id);

drop policy if exists "agencias_update_own_or_admin" on public.vem_agencias;
create policy "agencias_update_own_or_admin"
  on public.vem_agencias for update
  using (
    auth.uid() = user_id
    or exists (select 1 from public.profiles p where p.id = auth.uid() and p.rol = 'admin')
  );

drop policy if exists "agencia_lotes_select_own_or_admin" on public.vem_agencia_lotes;
create policy "agencia_lotes_select_own_or_admin"
  on public.vem_agencia_lotes for select
  using (
    auth.uid() = user_id
    or exists (select 1 from public.profiles p where p.id = auth.uid() and p.rol = 'admin')
  );
