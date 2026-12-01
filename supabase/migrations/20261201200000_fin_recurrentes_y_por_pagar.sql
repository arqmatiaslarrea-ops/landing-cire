-- Etapa 2a del sistema financiero (Ranka primero): fees recurrentes que generan los cobros de cada mes,
-- pagos esperados generados desde los costos recurrentes, registro de pagos y "por pagar" en las capas.

-- 1. Fees por cliente
create table fin_fees_recurrentes (
  id uuid primary key default gen_random_uuid(),
  unidad crm_unidad not null,
  centro_id uuid not null references fin_centros(id),
  concepto text not null default 'Fee',
  monto numeric not null check (monto > 0),
  moneda text not null default 'ARS' check (moneda in ('ARS','USD')),
  modalidad text not null default 'mes_vencido' check (modalidad in ('mes_vencido','mes_en_curso')),
  dia_cobro int not null default 10 check (dia_cobro between 1 and 28),
  desde date not null,
  hasta date,
  proximo_ajuste date,
  nota text,
  created_at timestamptz not null default now()
);
alter table fin_fees_recurrentes enable row level security;
create policy fin_fees_recurrentes_por_unidad on fin_fees_recurrentes for all to authenticated
  using (crm_opera(unidad)) with check (crm_opera(unidad));

alter table fin_cobros_esperados add column fee_id uuid references fin_fees_recurrentes(id);
create unique index fin_cobros_fee_periodo on fin_cobros_esperados (fee_id, periodo) where fee_id is not null;

-- 2. Pagos esperados (uno por proveedor y mes)
alter table fin_costos_recurrentes add column dia_pago int not null default 5 check (dia_pago between 1 and 28);
create table fin_pagos_esperados (
  id uuid primary key default gen_random_uuid(),
  unidad crm_unidad not null,
  proveedor text not null,
  categoria text,
  monto numeric not null check (monto > 0),
  periodo date not null,
  vence date,
  estado text not null default 'a_pagar' check (estado in ('a_pagar','pagado','anulado')),
  detalle text,
  movimiento_id uuid references fin_movimientos(id),
  nota text,
  created_at timestamptz not null default now(),
  unique (unidad, proveedor, periodo)
);
alter table fin_pagos_esperados enable row level security;
create policy fin_pagos_esperados_por_unidad on fin_pagos_esperados for all to authenticated
  using (crm_opera(unidad)) with check (crm_opera(unidad));

-- 3. Generación del mes (idempotente). Corre el día 1 por cron y se puede correr a mano.
create or replace function fin_nombre_mes(p date) returns text language sql immutable as $$
  select (array['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'])[extract(month from p)::int]
         || ' ' || extract(year from p)::int
$$;

create or replace function fin_generar_mes(p_periodo date) returns json language plpgsql as $$
declare
  per date := date_trunc('month', p_periodo)::date;
  sig date := (date_trunc('month', p_periodo) + interval '1 month')::date;
  tc numeric := fin_tc_oficial(least(current_date, (sig - 1)));
  nc int; np int;
begin
  insert into fin_cobros_esperados (unidad, centro_id, concepto, moneda, monto, vence, estado, periodo, fee_id, nota)
  select f.unidad, f.centro_id, f.concepto || ' ' || fin_nombre_mes(per), 'ARS',
         case when f.moneda = 'USD' then round(f.monto * tc) else f.monto end,
         case when f.modalidad = 'mes_en_curso' then per else sig end + (f.dia_cobro - 1),
         'a_cobrar', per, f.id,
         case when f.moneda = 'USD' then 'USD ' || f.monto || ' al oficial vendedor del día de pago (estimado a ' || tc || ')' end
    from fin_fees_recurrentes f
   where f.desde < sig and (f.hasta is null or f.hasta >= per)
     and (f.moneda = 'ARS' or tc is not null)
  on conflict (fee_id, periodo) where fee_id is not null do nothing;
  get diagnostics nc = row_count;

  insert into fin_pagos_esperados (unidad, proveedor, categoria, monto, periodo, vence, detalle)
  select c.unidad, c.proveedor, min(c.categoria), sum(c.monto), per, sig + (min(c.dia_pago) - 1),
         string_agg(coalesce(ce.nombre, '') || ' ' || to_char(c.monto, 'FM999G999G999'), ' · ' order by ce.nombre)
    from fin_costos_recurrentes c
    left join fin_centros ce on ce.id = c.centro_id
   where c.desde < sig and (c.hasta is null or c.hasta >= per)
   group by c.unidad, c.proveedor
  on conflict (unidad, proveedor, periodo) do nothing;
  get diagnostics np = row_count;
  return json_build_object('cobros', nc, 'pagos', np);
end $$;

-- 4. Registrar un pago: un movimiento por costo del proveedor en ese mes (queda imputado a cada cliente).
-- Sin p_socio sale de la cuenta principal de la unidad; con p_socio lo pagó ese socio y queda a reintegrar.
create or replace function fin_registrar_pago(p_pago uuid, p_fecha date, p_yo text, p_socio text default null)
returns uuid language plpgsql as $$
declare
  pg fin_pagos_esperados; cu uuid; est uuid; primero uuid; total numeric;
  sig date;
begin
  select * into pg from fin_pagos_esperados where id = p_pago for update;
  if pg.id is null then raise exception 'Pago inexistente'; end if;
  if pg.estado <> 'a_pagar' then raise exception 'El pago ya está %', pg.estado; end if;
  sig := (pg.periodo + interval '1 month')::date;
  if p_socio is null then
    select id into cu from fin_cuentas where unidad = pg.unidad and activa order by (nombre = 'Ualá') desc, id limit 1;
    if cu is null then raise exception 'La unidad no tiene cuenta activa'; end if;
  end if;
  select coalesce(sum(monto), 0) into total from fin_costos_recurrentes
   where unidad = pg.unidad and proveedor = pg.proveedor and desde < sig and (hasta is null or hasta >= pg.periodo);
  if total = pg.monto then
    with ins as (
      insert into fin_movimientos (unidad, centro_id, cuenta_id, socio, a_reintegrar, fecha, tipo, categoria, contraparte_tipo, contraparte, monto, signo, descripcion, origen, estado, aprobado_por, aprobado_en, cargado_por)
      select c.unidad, c.centro_id, cu, p_socio, p_socio is not null, p_fecha,
             case when c.categoria = 'Sueldo' then 'sueldo' else 'gasto' end, c.categoria,
             case when c.categoria = 'Sueldo' then 'socio' else 'proveedor' end, pg.proveedor, c.monto, -1,
             pg.proveedor || ': ' || fin_nombre_mes(pg.periodo), 'manual', 'aprobado', p_yo, now(), p_yo
        from fin_costos_recurrentes c
       where c.unidad = pg.unidad and c.proveedor = pg.proveedor and c.desde < sig and (c.hasta is null or c.hasta >= pg.periodo)
      returning id)
    select id into primero from ins limit 1;
  else
    -- Monto corregido a mano: un solo movimiento a estructura
    select id into est from fin_centros where unidad = pg.unidad and tipo = 'estructura' order by (nombre like 'Estructura%') desc limit 1;
    insert into fin_movimientos (unidad, centro_id, cuenta_id, socio, a_reintegrar, fecha, tipo, categoria, contraparte_tipo, contraparte, monto, signo, descripcion, origen, estado, aprobado_por, aprobado_en, cargado_por)
    values (pg.unidad, est, cu, p_socio, p_socio is not null, p_fecha,
            case when pg.categoria = 'Sueldo' then 'sueldo' else 'gasto' end, pg.categoria,
            case when pg.categoria = 'Sueldo' then 'socio' else 'proveedor' end, pg.proveedor, pg.monto, -1,
            pg.proveedor || ': ' || fin_nombre_mes(pg.periodo), 'manual', 'aprobado', p_yo, now(), p_yo)
    returning id into primero;
  end if;
  update fin_pagos_esperados set estado = 'pagado', movimiento_id = primero where id = pg.id;
  return primero;
end $$;

-- 5. Cobros con vencimiento pasado quedan vencidos
create or replace function fin_marcar_vencidos() returns int language sql as $$
  with u as (update fin_cobros_esperados set estado = 'vencido'
              where estado = 'a_cobrar' and vence is not null and vence < current_date returning 1)
  select count(*)::int from u
$$;

