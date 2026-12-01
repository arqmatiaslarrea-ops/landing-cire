-- Dólar blue diario (venta) para dolarizar cada movimiento al día real de pago (doc 34, regla 5.2.1).
create table fin_tc_blue (
  fecha date primary key,
  venta numeric not null check (venta > 0),
  compra numeric,
  fuente text not null default 'bluelytics',
  cargado timestamptz not null default now()
);
alter table fin_tc_blue enable row level security;
create policy fin_tc_blue_lectura on fin_tc_blue for select to authenticated using (crm_activo());

-- Venta del último día con cotización en o antes de f (fines de semana y feriados toman la anterior).
create or replace function fin_tc_de(f date) returns numeric
language sql stable set search_path = public as $$
  select venta from fin_tc_blue where fecha <= f order by fecha desc limit 1
$$;

create or replace function fin_dolarizar() returns trigger
language plpgsql set search_path = public as $$
begin
  if new.moneda = 'ARS' and (new.tc_blue is null or (tg_op = 'UPDATE' and new.fecha is distinct from old.fecha and new.tc_blue = old.tc_blue)) then
    new.tc_blue := fin_tc_de(new.fecha);
  end if;
  new.monto_usd := case new.moneda when 'USD' then new.monto else new.monto / nullif(new.tc_blue, 0) end;
  return new;
end $$;
create trigger fin_movimientos_dolarizar before insert or update of fecha, monto, moneda, tc_blue on fin_movimientos
  for each row execute function fin_dolarizar();

-- Completa los movimientos en pesos que quedaron sin cotización (la llama fin-tc-blue al cargar).
create or replace function fin_completar_tc() returns int
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  update fin_movimientos set tc_blue = fin_tc_de(fecha)
   where moneda = 'ARS' and tc_blue is null and fin_tc_de(fecha) is not null;
  get diagnostics n = row_count;
  return n;
end $$;
revoke all on function fin_completar_tc() from public, anon, authenticated;

select cron.schedule('fin-tc-blue', '15 22 * * 1-5', $$select public.crm_llamar_funcion('fin-tc-blue', '{}')$$);
