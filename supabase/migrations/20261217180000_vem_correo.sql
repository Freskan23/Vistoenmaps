-- Bandeja manual de hola@vistoenmaps.com (/admin/correo).
-- Aplicar en el SQL editor de Supabase (proyecto vistoenmaps) antes de usar el buzón.
-- No modifica vem_mail_reglas ni los interruptores de correo automático.

create table if not exists public.vem_correo_hilos (
  id uuid primary key default gen_random_uuid(),
  asunto text,
  contacto_email text,
  contacto_nombre text,
  ultimo_mensaje_at timestamptz,
  no_leidos int not null default 0,
  archivado boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.vem_correo_mensajes (
  id uuid primary key default gen_random_uuid(),
  hilo_id uuid not null references public.vem_correo_hilos (id) on delete cascade,
  direccion text not null,
  de_email text,
  de_nombre text,
  para_emails text[],
  cc_emails text[],
  asunto text,
  texto text,
  html text,
  message_id text,
  in_reply_to text,
  references_ids text[],
  resend_id text unique,
  adjuntos jsonb not null default '[]'::jsonb,
  leido boolean not null default false,
  created_at timestamptz not null default now(),
  constraint vem_correo_mensajes_direccion check (direccion in ('entrante', 'saliente'))
);

create index if not exists vem_correo_hilos_ultimo_mensaje_at_idx
  on public.vem_correo_hilos (ultimo_mensaje_at desc);

create index if not exists vem_correo_hilos_contacto_email_idx
  on public.vem_correo_hilos (contacto_email);

create index if not exists vem_correo_mensajes_hilo_id_idx
  on public.vem_correo_mensajes (hilo_id, created_at);

create index if not exists vem_correo_mensajes_message_id_idx
  on public.vem_correo_mensajes (message_id);

-- resend_id ya queda indexado por la restricción unique.

alter table public.vem_correo_hilos enable row level security;
alter table public.vem_correo_mensajes enable row level security;

revoke all on table public.vem_correo_hilos from public, anon, authenticated;
revoke all on table public.vem_correo_mensajes from public, anon, authenticated;

drop policy if exists vem_correo_hilos_select_admin on public.vem_correo_hilos;
create policy vem_correo_hilos_select_admin on public.vem_correo_hilos
  for select to authenticated
  using (public.is_admin());

drop policy if exists vem_correo_hilos_insert_admin on public.vem_correo_hilos;
create policy vem_correo_hilos_insert_admin on public.vem_correo_hilos
  for insert to authenticated
  with check (public.is_admin());

drop policy if exists vem_correo_hilos_update_admin on public.vem_correo_hilos;
create policy vem_correo_hilos_update_admin on public.vem_correo_hilos
  for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists vem_correo_hilos_delete_admin on public.vem_correo_hilos;
create policy vem_correo_hilos_delete_admin on public.vem_correo_hilos
  for delete to authenticated
  using (public.is_admin());

drop policy if exists vem_correo_mensajes_select_admin on public.vem_correo_mensajes;
create policy vem_correo_mensajes_select_admin on public.vem_correo_mensajes
  for select to authenticated
  using (public.is_admin());

drop policy if exists vem_correo_mensajes_insert_admin on public.vem_correo_mensajes;
create policy vem_correo_mensajes_insert_admin on public.vem_correo_mensajes
  for insert to authenticated
  with check (public.is_admin());

drop policy if exists vem_correo_mensajes_update_admin on public.vem_correo_mensajes;
create policy vem_correo_mensajes_update_admin on public.vem_correo_mensajes
  for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists vem_correo_mensajes_delete_admin on public.vem_correo_mensajes;
create policy vem_correo_mensajes_delete_admin on public.vem_correo_mensajes
  for delete to authenticated
  using (public.is_admin());

grant select, insert, update, delete on table public.vem_correo_hilos to authenticated;
grant select, insert, update, delete on table public.vem_correo_mensajes to authenticated;
grant all on table public.vem_correo_hilos to service_role;
grant all on table public.vem_correo_mensajes to service_role;

comment on table public.vem_correo_hilos is 'Hilos del buzón manual hola@vistoenmaps.com. Solo admins (is_admin). El webhook usa service role.';
comment on table public.vem_correo_mensajes is 'Mensajes entrantes y salientes del buzón manual. No forma parte de vem_mail_reglas.';
