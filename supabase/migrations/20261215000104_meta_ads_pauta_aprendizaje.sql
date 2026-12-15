-- Pauta de Meta dentro del CRM: datos leídos de la API de anuncios (solo lectura), atribución a propiedades y aprendizaje.
create table if not exists meta_ads_cuentas (
  id text primary key, nombre text, moneda text, zona_horaria text, negocio text, estado integer,
  gastado_total numeric, incluir boolean not null default true, actualizado timestamptz default now()
);
create table if not exists meta_ads_campanas (
  id text primary key, cuenta_id text, nombre text, objetivo text, estado text, estado_efectivo text,
  presupuesto_diario numeric, inicio timestamptz, fin timestamptz, actualizado timestamptz default now()
);
create table if not exists meta_ads_conjuntos (
  id text primary key, cuenta_id text, campana_id text, nombre text, estado text, estado_efectivo text,
  presupuesto_diario numeric, objetivo_optimizacion text, actualizado timestamptz default now()
);
create table if not exists meta_ads_anuncios (
  id text primary key, cuenta_id text, campana_id text, conjunto_id text, nombre text, estado text, estado_efectivo text,
  creado timestamptz, titulo text, texto text, miniatura text, imagen text, link_destino text, llamado text,
  permalink_ig text, post_id text, tipo text, actualizado timestamptz default now()
);
create table if not exists meta_ads_diario (
  fecha date not null, ad_id text not null, cuenta_id text, campana_id text, conjunto_id text,
  campana text, conjunto text, anuncio text, moneda text,
  gasto numeric default 0, impresiones bigint default 0, alcance bigint default 0, frecuencia numeric,
  clics bigint default 0, clics_link bigint default 0, vistas_landing bigint default 0,
  leads integer default 0, mensajes integer default 0, interacciones integer default 0, guardados integer default 0,
  video_3s integer default 0, thruplays integer default 0, acciones jsonb, actualizado timestamptz default now(),
  primary key (fecha, ad_id)
);
create index if not exists meta_ads_diario_cuenta_fecha on meta_ads_diario (cuenta_id, fecha);
create table if not exists meta_ads_corridas (
  id bigserial primary key, inicio timestamptz default now(), fin timestamptz, desde date, hasta date,
  filas integer, anuncios integer, error text, detalle jsonb
);
-- Reglas para asignar campañas, conjuntos y anuncios a una propiedad (se buscan en los tres nombres, gana la de menor orden).
create table if not exists meta_ads_reglas (
  id bigserial primary key, patron text not null, inmueble_slug text not null, nombre text not null, orden integer default 100, activa boolean default true
);
insert into meta_ads_reglas (patron, inmueble_slug, nombre, orden)
select * from (values
  ('honorio|pueyrred', 'honorio', 'Honorio Pueyrredón', 10),
  ('acoyte', 'acoyte', 'Acoyte', 10),
  ('amen[aá]bar', 'amenabar', 'Amenábar', 10),
  ('gaona', 'gaona', 'Gaona', 10),
  ('mitre', 'mitre', 'Emilio Mitre', 10),
  ('bogot[aá]', 'bogota', 'Bogotá', 10),
  ('monroe|coghlan', 'monroe', 'Monroe', 20),
  ('carlos calvo', 'carlos_calvo', 'Carlos Calvo', 20),
  ('juncal', 'juncal', 'Juncal', 20),
  ('benito', 'benito', 'Benito Juárez', 20),
  ('form web|cireinmobiliaria|vendedor|captaci', 'captacion', 'Captación de vendedores', 50),
  ('inversor|cireinversores|invertir', 'inversores', 'Inversores', 50)
) v(p, s, n, o) where not exists (select 1 from meta_ads_reglas);

create or replace function meta_ads_inmueble(p_texto text) returns text language sql stable as $$
  select inmueble_slug from meta_ads_reglas where activa and p_texto ~* patron order by orden, id limit 1
$$;
create or replace function meta_ads_inmueble_nombre(p_slug text) returns text language sql stable as $$
  select coalesce((select nombre from crm_inmuebles_venta where slug = p_slug), (select nombre from meta_ads_reglas where inmueble_slug = p_slug order by orden limit 1), 'Sin propiedad')
$$;

-- Otros gastos de marketing que no pasan por la API (honorarios, diseño, edición, pauta pagada por fuera). Carga manual.
create table if not exists mkt_gastos_otros (
  id uuid primary key default gen_random_uuid(), fecha date not null, concepto text not null, categoria text,
  monto numeric not null, moneda text not null default 'ARS', inmueble_slug text, nota text,
  created_at timestamptz default now(), cargado_por text
);

-- Aprendizaje: hallazgos y recomendaciones (los genera el CRM con reglas; un análisis semanal puede sumar los suyos).
create table if not exists meta_aprendizaje (
  id uuid primary key default gen_random_uuid(), clave text unique, generado_at timestamptz default now(),
  fuente text not null default 'reglas', tipo text not null, prioridad integer not null default 2,
  inmueble_slug text, titulo text not null, detalle text, accion text, evidencia jsonb,
  estado text not null default 'nueva', estado_at timestamptz, vence date
);
create index if not exists meta_aprendizaje_estado on meta_aprendizaje (estado, generado_at desc);

-- Tipo de cambio del día (o el último anterior) para pasar el gasto en pesos a dólares.
create or replace function meta_tc(p_fecha date) returns numeric language sql stable as $$
  select coalesce((select venta from fin_tc_blue where fecha <= p_fecha order by fecha desc limit 1),
                  (select venta from fin_tc_blue order by fecha limit 1))
$$;

create or replace view meta_ads_diario_v with (security_invoker = true) as
select d.*,
  coalesce(meta_ads_inmueble(d.anuncio), meta_ads_inmueble(d.conjunto), meta_ads_inmueble(d.campana)) as inmueble_slug,
  case when d.moneda = 'USD' then d.gasto else round(d.gasto / nullif(meta_tc(d.fecha), 0), 2) end as gasto_usd,
  c.objetivo, a.titulo, a.texto, a.miniatura, a.permalink_ig, a.estado_efectivo as estado_anuncio, cu.nombre as cuenta
from meta_ads_diario d
left join meta_ads_campanas c on c.id = d.campana_id
left join meta_ads_anuncios a on a.id = d.ad_id
left join meta_ads_cuentas cu on cu.id = d.cuenta_id;

create or replace view mkt_gastos_otros_v with (security_invoker = true) as
select g.*, case when g.moneda = 'USD' then g.monto else round(g.monto / nullif(meta_tc(g.fecha), 0), 2) end as monto_usd from mkt_gastos_otros g;

-- Resultados comerciales por propiedad desde el CRM (leads de formularios de Meta y lo que pasó con cada uno).
create or replace view meta_resultados_inmueble with (security_invoker = true) as
select l.inmueble as inmueble_slug,
  count(*) as leads_crm,
  count(*) filter (where l.creado > now() - interval '30 days') as leads_crm_30,
  count(*) filter (where l.interes_visita ~* 'visita') as quieren_visitar,
  count(*) filter (where l.etapa_compra ~* 'listo') as listos_comprar,
  count(*) filter (where l.capital ~* 'listo') as capital_listo,
  count(*) filter (where r.etapa is not null and r.etapa <> 'nuevo') as contactados,
  count(*) filter (where r.estado::text = 'descartado') as descartados,
  count(distinct l.contact_id) filter (where exists (select 1 from crm_activities a where a.contact_id = l.contact_id and a.tipo in ('visita', 'reunion_agendada'))) as visitas_o_reuniones,
  count(distinct l.contact_id) filter (where exists (select 1 from crm_activities a where a.contact_id = l.contact_id and a.tipo in ('whatsapp', 'llamada', 'email_secuencia', 'aviso_enviado'))) as con_seguimiento,
  max(l.creado) as ultimo_lead
from crm_leads_meta l left join crm_relations r on r.id = l.relation_id
where l.inmueble is not null
group by l.inmueble;

-- Orgánico: piezas publicadas (las automáticas del sistema y las demás) con su última medición.
create or replace view cnt_piezas_rendimiento with (security_invoker = true) as
select p.id, p.cuenta, p.origen, p.formato, p.angulo, p.palabra_clave, p.inmueble_slug, p.publicado_at, p.url, left(p.caption, 160) as caption,
  m.ventana, m.alcance, m.vistas, m.likes, m.comentarios, m.guardados, m.compartidos, m.toques_link, m.seguidores_nuevos,
  case when coalesce(m.alcance, 0) > 0 then round(100.0 * (coalesce(m.guardados,0) + coalesce(m.compartidos,0) + coalesce(m.comentarios,0)) / m.alcance, 2) end as tasa_valor,
  case when coalesce(m.alcance, 0) > 0 then round(100.0 * (coalesce(m.likes,0) + coalesce(m.guardados,0) + coalesce(m.compartidos,0) + coalesce(m.comentarios,0)) / m.alcance, 2) end as tasa_interaccion,
  (select count(*) from cnt_interacciones i where i.pieza_id = p.id) as interacciones_registradas
from cnt_piezas p
left join lateral (select * from cnt_metricas x where x.pieza_id = p.id order by x.fecha desc, x.created_at desc limit 1) m on true
where p.estado = 'publicada';

-- Seguridad: mismo criterio que el gasto de campañas (lo ven quienes operan CIRE y Ranka).
do $$ declare t text; begin
  foreach t in array array['meta_ads_cuentas','meta_ads_campanas','meta_ads_conjuntos','meta_ads_anuncios','meta_ads_diario','meta_ads_corridas','meta_ads_reglas','mkt_gastos_otros','meta_aprendizaje'] loop
    execute format('alter table %I enable row level security', t);
    execute format('drop policy if exists %I on %I', 'pauta: lectura cire y ranka', t);
    execute format('create policy %I on %I for select to authenticated using (crm_opera(''inmobiliaria'') or crm_opera(''desarrolladora'') or crm_opera(''ranka''))', 'pauta: lectura cire y ranka', t);
  end loop;
end $$;
drop policy if exists "pauta: carga manual" on mkt_gastos_otros;
create policy "pauta: carga manual" on mkt_gastos_otros for all to authenticated
  using (crm_opera('inmobiliaria') or crm_opera('desarrolladora')) with check (crm_opera('inmobiliaria') or crm_opera('desarrolladora'));
drop policy if exists "pauta: marcar aprendizaje" on meta_aprendizaje;
create policy "pauta: marcar aprendizaje" on meta_aprendizaje for update to authenticated
  using (crm_opera('inmobiliaria') or crm_opera('desarrolladora') or crm_opera('ranka')) with check (crm_opera('inmobiliaria') or crm_opera('desarrolladora') or crm_opera('ranka'));
drop policy if exists "pauta: editar reglas" on meta_ads_reglas;
create policy "pauta: editar reglas" on meta_ads_reglas for all to authenticated
  using (crm_opera('inmobiliaria') or crm_opera('desarrolladora')) with check (crm_opera('inmobiliaria') or crm_opera('desarrolladora'));
grant select on meta_ads_diario_v, mkt_gastos_otros_v, meta_resultados_inmueble, cnt_piezas_rendimiento to authenticated;
