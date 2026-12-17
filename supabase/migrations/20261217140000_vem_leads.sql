alter table public.negocios add column if not exists acepta_leads boolean not null default false;

create table if not exists public.vem_leads (
  id uuid primary key default gen_random_uuid(),
  creado_at timestamptz not null default now(),
  ruta text not null,
  categoria text,
  ciudad text,
  negocio_slug text,
  nombre text not null,
  email text not null,
  telefono text not null,
  mensaje text not null,
  consentimiento boolean not null,
  estado text not null default 'nuevo',
  constraint vem_leads_estado check (estado in ('nuevo','enviado','respondido','ganado','perdido')),
  constraint vem_leads_consentimiento check (consentimiento = true)
);
alter table public.vem_leads enable row level security;
revoke all on public.vem_leads from anon, authenticated;

alter table public.vem_eventos_dia drop constraint if exists vem_eventos_dia_tipo;
alter table public.vem_eventos_dia add constraint vem_eventos_dia_tipo check (tipo in (
  'impresion_destacado','impresion_anuncio','visita_ficha',
  'clic_anuncio','clic_telefono','clic_whatsapp','clic_web',
  'alta_vista','alta_busqueda','alta_enviada','reclamacion_enviada','lead_solicitud'
));
