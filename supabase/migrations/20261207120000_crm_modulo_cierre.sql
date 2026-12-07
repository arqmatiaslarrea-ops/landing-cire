-- Módulo de cierre (07/12/2026): de la oferta aceptada a la escritura.
-- Decisiones de Mati: la oferta puede salir sin visita ("oferta para filtrar"); la aceptación se marca sin firma;
-- antes de la reserva hay una revisión de papeles con lista adaptativa; la reserva tiene una traba suave
-- (si se hizo fuera del sistema, se convalida con un motivo); la posesión se informa y listo.

-- 1. Datos legales del inmueble (salen del informe de dominio y de la escritura)
alter table crm_propiedades
  add column if not exists unidad_funcional text,
  add column if not exists piso_depto text,
  add column if not exists matricula text,
  add column if not exists partida text,
  add column if not exists nom_circ text,
  add column if not exists nom_secc text,
  add column if not exists nom_manz text,
  add column if not exists nom_parc text,
  add column if not exists sup_titulo_m2 numeric,
  add column if not exists sup_declarada_m2 numeric,
  add column if not exists porcentual numeric,
  add column if not exists titulares jsonb,
  add column if not exists afectacion_vivienda boolean,
  add column if not exists es_herencia boolean,
  add column if not exists escribano text,
  add column if not exists fecha_escritura date,
  add column if not exists fondos_desde date,
  add column if not exists informe_dominio_fecha date,
  add column if not exists informe_inhibicion_fecha date,
  add column if not exists inhibicion_limpia boolean,
  add column if not exists abl_deuda_ars numeric,
  add column if not exists abl_consultado_at timestamptz,
  add column if not exists posesion_at timestamptz;

-- 2. Oferta para filtrar: oferta sin visita para sacar del medio un lead mal nutrido o cruzado
alter table crm_ofertas add column if not exists para_filtrar boolean not null default false;

-- 3. Documentos del cierre: una sola entrega para la escribanía, adaptada al caso
create table if not exists crm_cierre_docs (
  id uuid primary key default gen_random_uuid(),
  propiedad_id uuid not null references crm_propiedades(id) on delete cascade,
  clave text not null,
  nombre text not null,
  detalle text,
  quien text not null default 'vendedor' check (quien in ('vendedor', 'escribano', 'cire')),
  estado text not null default 'pendiente' check (estado in ('pendiente', 'pedido', 'recibido', 'validado', 'no_aplica')),
  archivo_id uuid references crm_archivos(id) on delete set null,
  nota text,
  orden int not null default 100,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (propiedad_id, clave)
);
create index if not exists ix_cierre_docs_prop on crm_cierre_docs (propiedad_id, orden);
alter table crm_cierre_docs enable row level security;
create policy cierre_docs_lectura on crm_cierre_docs for select to authenticated using (crm_activo());
create policy cierre_docs_rw on crm_cierre_docs for all to authenticated
  using (crm_opera('inmobiliaria') or crm_opera('desarrolladora'))
  with check (crm_opera('inmobiliaria') or crm_opera('desarrolladora'));

-- 4. Bloqueantes: lo que traba la escritura (embargo, hipoteca, protección de la vivienda, deudas, superficie…)
create table if not exists crm_bloqueantes (
  id uuid primary key default gen_random_uuid(),
  propiedad_id uuid not null references crm_propiedades(id) on delete cascade,
  tipo text not null check (tipo in ('embargo', 'hipoteca', 'inhibicion', 'proteccion_vivienda', 'deuda_abl', 'deuda_expensas', 'deuda_servicios', 'sucesion', 'superficie', 'titularidad', 'otro')),
  descripcion text not null,
  monto_ars numeric,
  expediente text,
  estado text not null default 'abierto' check (estado in ('abierto', 'en_tramite', 'retencion', 'resuelto')),
  plan text,
  retener_usd numeric,
  responsable text,
  origen text not null default 'manual' check (origen in ('manual', 'informe', 'abl')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists ix_bloqueantes_prop on crm_bloqueantes (propiedad_id);
alter table crm_bloqueantes enable row level security;
create policy bloqueantes_lectura on crm_bloqueantes for select to authenticated using (crm_activo());
create policy bloqueantes_rw on crm_bloqueantes for all to authenticated
  using (crm_opera('inmobiliaria') or crm_opera('desarrolladora'))
  with check (crm_opera('inmobiliaria') or crm_opera('desarrolladora'));

-- 5. Arma (o completa) la lista de documentos según el caso. Se puede correr las veces que haga falta:
--    agrega lo que falta y no toca lo que ya está cargado.
create or replace function crm_cierre_armar(p_propiedad uuid) returns int
language plpgsql security invoker as $$
declare
  p record; n int := 0; v jsonb; civil text; herencia boolean; depto boolean;
begin
  select * into p from crm_propiedades where id = p_propiedad;
  if p is null then raise exception 'propiedad inexistente'; end if;
  select cp.datos into v from crm_contact_profiles cp where cp.contact_id = p.vendedor_contact_id and cp.perfil = 'vendedor_motivado';
  civil := lower(coalesce(v->>'estado_civil', ''));
  herencia := coalesce(p.es_herencia, false) or coalesce(v->>'situacion', '') ilike '%hered%' or coalesce(v->>'situacion', '') ilike '%suces%';
  depto := coalesce(p.tipo, 'departamento') in ('departamento', 'ph') or p.unidad_funcional is not null;

  with base(clave, nombre, detalle, quien, orden, aplica) as (values
    ('ficha_datos', 'Ficha de datos de la escribanía', 'Una por cada titular (plantilla de Torem)', 'vendedor', 10, true),
    ('dni', 'DNI frente y dorso', 'De cada titular y, si corresponde, del cónyuge', 'vendedor', 20, true),
    ('titulo', 'Título de propiedad (escritura)', 'Copia para pedir informes y el original para la escribanía', 'vendedor', 30, true),
    ('reglamento', 'Reglamento de copropiedad', null, 'vendedor', 40, depto),
    ('administracion', 'Datos de la administración del consorcio', 'Nombre, teléfono y mail', 'vendedor', 50, depto),
    ('libre_deuda_expensas', 'Libre deuda de expensas', 'Firmado por la administración, del mes de la escritura', 'vendedor', 60, depto),
    ('abl', 'ABL al día', 'Lo consulta CIRE con la partida en AGIP; si hay deuda, constancia de pago', 'cire', 70, true),
    ('aysa', 'AySA sin deuda', 'Última factura o constancia', 'vendedor', 80, true),
    ('luz', 'Luz sin deuda', 'Última factura de Edenor o Edesur', 'vendedor', 90, true),
    ('gas', 'Gas sin deuda', 'Estado de cuenta de Metrogas o Naturgy', 'vendedor', 100, true),
    ('estado_civil', 'Acta de matrimonio, divorcio o defunción', 'Según el estado civil de cada titular', 'vendedor', 110, civil similar to '%(casad|divorc|viud)%'),
    ('declaratoria', 'Declaratoria de herederos', 'Con datos del expediente sucesorio y juzgado', 'vendedor', 120, herencia),
    ('defuncion', 'Partida de defunción del titular', null, 'vendedor', 130, herencia),
    ('informe_dominio', 'Informe de dominio', 'Lo pide el escribano con la copia del título', 'escribano', 200, true),
    ('informe_inhibicion', 'Informe de inhibición', 'De cada titular', 'escribano', 210, true),
    ('fecha_escritura', 'Fecha, hora y lugar de la escritura', null, 'escribano', 220, true),
    ('fondos', 'Fondos en dólares billete listos', 'Y comprador o inversor designado (reserva en comisión)', 'cire', 230, true)
  )
  insert into crm_cierre_docs (propiedad_id, clave, nombre, detalle, quien, orden)
  select p_propiedad, clave, nombre, detalle, quien, orden from base where aplica
  on conflict (propiedad_id, clave) do nothing;
  get diagnostics n = row_count;

  -- Documentos que piden los bloqueantes abiertos
  insert into crm_cierre_docs (propiedad_id, clave, nombre, detalle, quien, orden)
  select p_propiedad, 'bloq_' || b.tipo || '_' || left(b.id::text, 6),
         case b.tipo
           when 'embargo' then 'Levantamiento del embargo inscripto'
           when 'hipoteca' then 'Cancelación de la hipoteca'
           when 'proteccion_vivienda' then 'Desafectación de la protección de la vivienda'
           when 'deuda_abl' then 'Pago de la deuda de ABL'
           when 'deuda_expensas' then 'Pago de la deuda de expensas'
           when 'sucesion' then 'Sucesión con declaratoria inscripta'
           else 'Resolver: ' || left(b.descripcion, 60) end,
         case b.tipo
           when 'embargo' then 'Libre deuda con costas y honorarios, pago presentado en el expediente y oficio al Registro inscripto'
           when 'proteccion_vivienda' then 'La tramita el escribano en la escritura'
           else b.plan end,
         case when b.tipo = 'proteccion_vivienda' then 'escribano' else 'vendedor' end, 150
    from crm_bloqueantes b where b.propiedad_id = p_propiedad and b.estado <> 'resuelto'
  on conflict (propiedad_id, clave) do nothing;
  return n;
end $$;

-- 6. Estado del cierre de una propiedad: qué falta para habilitar la reserva
create or replace view crm_cierre_estado with (security_invoker = true) as
select p.id as propiedad_id,
  count(d.*) filter (where d.estado <> 'no_aplica') as docs_total,
  count(d.*) filter (where d.estado in ('recibido', 'validado')) as docs_listos,
  count(d.*) filter (where d.quien = 'vendedor' and d.estado not in ('recibido', 'validado', 'no_aplica')) as docs_vendedor_pendientes,
  (select count(*) from crm_bloqueantes b where b.propiedad_id = p.id and b.estado = 'abierto') as bloqueantes_sin_plan,
  (select coalesce(sum(b.retener_usd), 0) from crm_bloqueantes b where b.propiedad_id = p.id and b.estado = 'retencion') as retencion_usd
from crm_propiedades p left join crm_cierre_docs d on d.propiedad_id = p.id
group by p.id;
grant select on crm_cierre_estado to authenticated;
