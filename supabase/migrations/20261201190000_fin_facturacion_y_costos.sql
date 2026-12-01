-- Facturación mensual en USD (dólar oficial vendedor BNA), costos recurrentes por cliente y fijos (sueldos), margen por cliente por mes.
alter table fin_tc_blue add column if not exists oficial_venta numeric;

create or replace function fin_tc_oficial(f date) returns numeric
language sql stable set search_path = public as $$
  select oficial_venta from fin_tc_blue where fecha <= f and oficial_venta is not null order by fecha desc limit 1
$$;

alter table fin_cobros_esperados add column if not exists periodo date;
comment on column fin_cobros_esperados.periodo is 'Mes de servicio que se factura (día 1 del mes)';

create table if not exists fin_costos_recurrentes (
  id uuid primary key default gen_random_uuid(),
  unidad crm_unidad not null,
  centro_id uuid not null references fin_centros(id),
  tipo text not null check (tipo in ('directo','fijo')),
  proveedor text not null,
  categoria text not null,
  monto numeric not null check (monto > 0),
  moneda text not null default 'ARS' check (moneda in ('ARS','USD')),
  desde date not null,
  hasta date,
  nota text,
  created_at timestamptz not null default now()
);
alter table fin_costos_recurrentes enable row level security;
create policy fin_costos_recurrentes_por_unidad on fin_costos_recurrentes for all to authenticated
  using (crm_opera(unidad)) with check (crm_opera(unidad));

-- Facturación devengada por mes (cobros esperados no anulados), en pesos y en USD al oficial vendedor del último día del mes
create view fin_v_facturacion with (security_invoker = true) as
select unidad, periodo,
       sum(monto) as facturado_ars,
       fin_tc_oficial(least((periodo + interval '1 month' - interval '1 day')::date, current_date)) as tc_oficial,
       round(sum(monto) / nullif(fin_tc_oficial(least((periodo + interval '1 month' - interval '1 day')::date, current_date)), 0), 2) as facturado_usd
from fin_cobros_esperados
where estado <> 'anulado' and periodo is not null and moneda = 'ARS'
group by unidad, periodo;

-- Margen por cliente y mes: facturado menos costos directos recurrentes vigentes ese mes
create view fin_v_margen_cliente with (security_invoker = true) as
with fact as (
  select k.unidad, k.periodo, k.centro_id, sum(k.monto) facturado
  from fin_cobros_esperados k join fin_centros c on c.id = k.centro_id
  where k.estado <> 'anulado' and k.periodo is not null and c.tipo = 'cliente'
  group by 1, 2, 3
),
cost as (
  select f.unidad, f.periodo, f.centro_id, coalesce(sum(r.monto), 0) costos,
         string_agg(r.proveedor || ' ' || to_char(r.monto, 'FM999G999G999'), ' · ' order by r.proveedor) detalle
  from fact f left join fin_costos_recurrentes r
    on r.centro_id = f.centro_id and r.tipo = 'directo' and r.desde <= f.periodo and (r.hasta is null or r.hasta >= f.periodo)
  group by 1, 2, 3
)
select f.unidad, f.periodo, f.centro_id, c.nombre as cliente, f.facturado, k.costos as costos_directos, k.detalle, f.facturado - k.costos as margen
from fact f join cost k using (unidad, periodo, centro_id) join fin_centros c on c.id = f.centro_id;
