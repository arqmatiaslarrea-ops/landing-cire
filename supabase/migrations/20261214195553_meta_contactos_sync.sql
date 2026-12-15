-- Espejo de las conversaciones de Meta (Messenger e Instagram de la página CIRE Inmobiliaria) en el CRM,
-- con etiquetas calculadas y su estado de seguimiento. La verdad vive en el CRM; las etiquetas de Messenger son un espejo.
create table if not exists public.meta_contactos (
  conversacion_id text primary key,
  pagina_id text not null,
  canal text not null check (canal in ('messenger','instagram')),
  usuario_id text,
  nombre text,
  ig_username text,
  contact_id uuid references public.crm_contacts(id) on delete set null,
  match_por text,
  tipo text,
  inmuebles text[] default '{}',
  embudo text,
  etapa text,
  ult_in timestamptz,
  ult_out timestamptz,
  ult_de text,
  etiquetas text[] default '{}',
  etiquetas_meta text[] default '{}',
  tarea_id uuid,
  creado timestamptz default now(),
  actualizado timestamptz default now()
);
create index if not exists meta_contactos_contact on public.meta_contactos(contact_id);
create index if not exists meta_contactos_usuario on public.meta_contactos(usuario_id);
alter table public.meta_contactos enable row level security;

create table if not exists public.meta_sync_corridas (
  id bigint generated always as identity primary key,
  modo int,
  inicio timestamptz default now(),
  fin timestamptz,
  resumen jsonb,
  error text
);
alter table public.meta_sync_corridas enable row level security;

-- 0 apagado · 1 prueba (solo lee Meta y llena meta_contactos; no toca CRM ni etiquetas de Meta) · 2 todos
insert into public.crm_parametros (clave, valor, descripcion) values
 ('meta_sync_modo', 1, 'meta-sync: 0 apagado, 1 prueba (lee Meta y arma meta_contactos, sin tocar CRM ni Meta), 2 todos (importa leads faltantes, etiqueta en Messenger, crea tareas de seguimiento)'),
 ('meta_sync_horas_tarea', 12, 'meta-sync: horas sin responder un DM antes de crear la tarea de seguimiento')
on conflict (clave) do nothing;

-- Lectura para el CRM (usuarios logueados), igual que el resto de tablas crm_*
create policy meta_contactos_lectura on public.meta_contactos for select to authenticated using (true);
create policy meta_sync_corridas_lectura on public.meta_sync_corridas for select to authenticated using (true);