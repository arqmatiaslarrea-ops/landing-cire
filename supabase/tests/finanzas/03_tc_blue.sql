-- Dólar blue: el día sin cotización toma la anterior; sin ninguna, monto_usd queda null sin error.
begin;
do $$
declare cr uuid; cc uuid; v numeric; t numeric; u numeric;
begin
  delete from fin_tc_blue where fecha between '2019-12-01' and '2020-02-01' or fecha between '2026-11-27' and '2026-12-03';
  insert into fin_tc_blue (fecha, venta) values ('2026-11-27', 1230), ('2026-11-30', 1240)
    on conflict (fecha) do update set venta = excluded.venta;
  if fin_tc_de('2026-11-29') <> 1230 then raise exception 'domingo: %', fin_tc_de('2026-11-29'); end if;
  if fin_tc_de('2026-11-30') <> 1240 then raise exception 'lunes: %', fin_tc_de('2026-11-30'); end if;
  if fin_tc_de('2020-01-01') is not null then raise exception 'sin cotización debería ser null'; end if;

  insert into fin_cuentas (unidad, nombre, tipo, fecha_apertura) values ('ranka','T-Ualá','billetera','2026-09-01') returning id into cr;
  insert into fin_centros (unidad, tipo, nombre) values ('ranka','estructura','T-Estructura') returning id into cc;

  insert into fin_movimientos (unidad, centro_id, cuenta_id, fecha, tipo, monto, signo, origen)
    values ('ranka', cc, cr, '2026-11-29', 'gasto', 123000, -1, 'manual') returning tc_blue, monto_usd into t, u;
  if t <> 1230 or u <> 100 then raise exception 'ARS 29/11: tc % usd %', t, u; end if;

  insert into fin_movimientos (unidad, centro_id, cuenta_id, fecha, tipo, monto, signo, origen)
    values ('ranka', cc, cr, '2020-01-01', 'gasto', 1000, -1, 'manual') returning monto_usd into u;
  if u is not null then raise exception 'sin cotización: usd %', u; end if;

  insert into fin_movimientos (unidad, centro_id, cuenta_id, fecha, tipo, moneda, monto, signo, origen)
    values ('ranka', cc, cr, '2026-11-29', 'gasto', 'USD', 50, -1, 'manual') returning monto_usd into u;
  if u <> 50 then raise exception 'USD: %', u; end if;

  -- Cargado el 02/12 antes de que llegue la cotización del día: queda provisoria y se corrige al cargarla
  insert into fin_movimientos (unidad, centro_id, cuenta_id, fecha, tipo, monto, signo, origen)
    values ('ranka', cc, cr, '2026-12-02', 'gasto', 125000, -1, 'manual') returning tc_blue into t;
  if t <> 1240 then raise exception 'provisoria: %', t; end if;
  insert into fin_tc_blue (fecha, venta) values ('2026-12-02', 1250);
  perform fin_completar_tc();
  select tc_blue, monto_usd into t, u from fin_movimientos where centro_id = cc and fecha = '2026-12-02';
  if t <> 1250 or u <> 100 then raise exception 'corregida: tc % usd %', t, u; end if;
end $$;
rollback;
