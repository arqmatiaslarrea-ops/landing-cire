-- Ficha de contacto (06/12): contactos internos, historial de negociación, conversación de WhatsApp y archivos.

-- 1. Contactos internos (datos propios cargados al probar formularios): no son leads.
alter table crm_contacts add column if not exists interno boolean not null default false;
update crm_contacts set interno = true, nombre = trim(regexp_replace(nombre, '\s*\[interno, no es lead\]\s*', '', 'i'))
 where nombre ilike '%[interno, no es lead]%';

-- 2. Historial de la negociación de cada oferta: oferta de CIRE, contraoferta del vendedor, respuesta, nota.
create table if not exists crm_oferta_movimientos (
  id uuid primary key default gen_random_uuid(),
  oferta_id uuid not null references crm_ofertas(id) on delete cascade,
  tipo text not null check (tipo in ('oferta', 'contraoferta', 'respuesta', 'nota')),
  de text check (de in ('cire', 'vendedor')),
  monto_usd numeric,
  nota text,
  autor text,
  created_at timestamptz not null default now()
);
create index if not exists ix_oferta_mov on crm_oferta_movimientos (oferta_id, created_at);
alter table crm_oferta_movimientos enable row level security;
create policy oferta_mov_rw on crm_oferta_movimientos for all to authenticated
  using (crm_opera('inmobiliaria') or crm_opera('desarrolladora'))
  with check (crm_opera('inmobiliaria') or crm_opera('desarrolladora'));
-- Las ofertas que ya existen arrancan su historial con el monto ofertado
insert into crm_oferta_movimientos (oferta_id, tipo, de, monto_usd, autor, created_at)
select o.id, 'oferta', 'cire', o.monto_usd, o.responsable, coalesce(o.fecha::timestamptz, o.created_at)
  from crm_ofertas o where o.monto_usd is not null
   and not exists (select 1 from crm_oferta_movimientos m where m.oferta_id = o.id);
insert into crm_oferta_movimientos (oferta_id, tipo, de, monto_usd, autor, created_at)
select o.id, 'contraoferta', 'vendedor', o.contraoferta_usd, o.responsable, coalesce(o.updated_at, o.created_at)
  from crm_ofertas o where o.contraoferta_usd is not null
   and not exists (select 1 from crm_oferta_movimientos m where m.oferta_id = o.id and m.tipo = 'contraoferta');

-- 3. Conversación de WhatsApp (API oficial de Meta). La escribe la función crm-whatsapp; el CRM la lee.
create table if not exists crm_mensajes (
  id uuid primary key default gen_random_uuid(),
  contact_id uuid references crm_contacts(id) on delete set null,
  canal text not null default 'whatsapp',
  direccion text not null check (direccion in ('entrante', 'saliente')),
  wa_message_id text unique,
  telefono text,
  tipo text not null default 'text',
  texto text,
  archivo_id uuid,
  estado text,
  enviado_por text,
  payload jsonb,
  created_at timestamptz not null default now()
);
create index if not exists ix_mensajes_contacto on crm_mensajes (contact_id, created_at desc);
alter table crm_mensajes enable row level security;
create policy mensajes_lectura on crm_mensajes for select to authenticated using (crm_activo());

-- 4. Archivos del contacto (fotos, escritura, reglamento, planos…). Viven en el bucket privado crm-archivos
--    con una ruta fija por unidad y, si el script de Google está instalado, se copian a Drive con la misma estructura.
create table if not exists crm_archivos (
  id uuid primary key default gen_random_uuid(),
  contact_id uuid references crm_contacts(id) on delete cascade,
  relation_id uuid references crm_relations(id) on delete set null,
  propiedad_id uuid references crm_propiedades(id) on delete set null,
  unidad crm_unidad,
  categoria text not null default 'otros' check (categoria in ('legal', 'fotos', 'ofertas', 'tecnico', 'otros')),
  nombre text not null,
  ruta text not null unique,
  mime text,
  tamano bigint,
  origen text not null default 'manual' check (origen in ('manual', 'whatsapp')),
  drive_file_id text,
  drive_url text,
  subido_por text,
  created_at timestamptz not null default now()
);
create index if not exists ix_archivos_contacto on crm_archivos (contact_id, created_at desc);
alter table crm_archivos enable row level security;
create policy archivos_lectura on crm_archivos for select to authenticated using (crm_activo());
create policy archivos_alta on crm_archivos for insert to authenticated with check (crm_activo() and (unidad is null or crm_opera(unidad)));
create policy archivos_borrar on crm_archivos for delete to authenticated using (crm_es_admin());

insert into storage.buckets (id, name, public, file_size_limit)
values ('crm-archivos', 'crm-archivos', false, 52428800)
on conflict (id) do nothing;
create policy "crm-archivos lectura" on storage.objects for select to authenticated using (bucket_id = 'crm-archivos' and crm_activo());
create policy "crm-archivos alta" on storage.objects for insert to authenticated with check (bucket_id = 'crm-archivos' and crm_activo());

-- 5. Vista de relaciones: marca de contacto interno, etapa LOACC registrada (ofertas y propiedades) y último mensaje.
--    Se recrea con las columnas nuevas al final y se mantiene security_invoker.
-- (ver la definición completa aplicada como migración vista_relaciones_loacc_interno)
alter view crm_vista_relaciones set (security_invoker = true);

-- 6. Inscribir en una secuencia de nutrición desde la ficha (antes solo lo hacía la base).
create policy "inscripciones: alta su unidad" on crm_inscripciones for insert to authenticated
  with check (exists (select 1 from crm_relations r where r.id = crm_inscripciones.relation_id and crm_opera(r.unidad)));
