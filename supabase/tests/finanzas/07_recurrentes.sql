-- Fees recurrentes → cobros del mes; costos recurrentes → pagos del mes; registrar pago; por pagar en capas; vencidos.
begin;
do $$
declare ca uuid; cb uuid; ce uuid; p uuid; n int; r record; s numeric;
begin
  insert into fin_tc_blue (fecha, venta, oficial_venta) values ('2020-03-31', 100, 80) on conflict (fecha) do update set oficial_venta = 80;
  insert into fin_centros (unidad, tipo, nombre) values ('wholesaling','cliente','T-A') returning id into ca;
  insert into fin_centros (unidad, tipo, nombre) values ('wholesaling','cliente','T-B') returning id into cb;
  insert into fin_centros (unidad, tipo, nombre) values ('wholesaling','estructura','Estructura wholesaling') returning id into ce;
  insert into fin_fees_recurrentes (unidad, centro_id, concepto, monto, moneda, modalidad, dia_cobro, desde) values
    ('wholesaling', ca, 'Fee', 1000000, 'ARS', 'mes_vencido', 10, '2020-01-01'),
    ('wholesaling', cb, 'Fee', 500000, 'ARS', 'mes_en_curso', 10, '2020-01-01'),
    ('wholesaling', cb, 'Fee USD', 10, 'USD', 'mes_vencido', 5, '2020-01-01'),
    ('wholesaling', ca, 'Fee futuro', 7, 'ARS', 'mes_vencido', 10, '2020-04-01');
  insert into fin_costos_recurrentes (unidad, centro_id, tipo, proveedor, categoria, monto, desde, hasta) values
    ('wholesaling', ca, 'directo', 'T-Tomi', 'Implementación', 210000, '2020-01-01', null),
    ('wholesaling', cb, 'directo', 'T-Tomi', 'Implementación', 310000, '2020-01-01', null),
    ('wholesaling', ca, 'directo', 'T-Viejo', 'Diseño', 999, '2019-01-01', '2020-02-28'),
    ('wholesaling', ce, 'fijo', 'T-Sueldo', 'Sueldo', 3000000, '2020-01-01', null);

  perform fin_generar_mes('2020-03-01');
  perform fin_generar_mes('2020-03-01'); -- idempotente
  select count(*) into n from fin_cobros_esperados where unidad = 'wholesaling' and periodo = '2020-03-01';
  if n <> 3 then raise exception 'cobros generados %', n; end if;
  select * into r from fin_cobros_esperados where centro_id = ca and periodo = '2020-03-01';
  if r.monto <> 1000000 or r.vence <> '2020-04-10' or r.concepto <> 'Fee marzo 2020' or r.estado <> 'a_cobrar' then raise exception 'cobro A % % %', r.monto, r.vence, r.concepto; end if;
  select * into r from fin_cobros_esperados where centro_id = cb and periodo = '2020-03-01' and concepto like 'Fee marzo%';
  if r.vence <> '2020-03-10' then raise exception 'mes en curso vence %', r.vence; end if;
  select * into r from fin_cobros_esperados where centro_id = cb and concepto like 'Fee USD%';
  if r.monto <> 800 or r.vence <> '2020-04-05' then raise exception 'USD % %', r.monto, r.vence; end if;

  select count(*) into n from fin_pagos_esperados where unidad = 'wholesaling' and periodo = '2020-03-01';
  if n <> 2 then raise exception 'pagos generados %', n; end if;
  select * into r from fin_pagos_esperados where proveedor = 'T-Tomi' and periodo = '2020-03-01';
  if r.monto <> 520000 or r.vence <> '2020-04-05' or r.estado <> 'a_pagar' then raise exception 'pago Tomi % % %', r.monto, r.vence, r.estado; end if;

  -- capas: por pagar vencido o a 30 días resta de la caja libre
  select * into r from fin_v_capas where unidad = 'wholesaling';
  if r.por_pagar <> 3520000 or r.caja_libre <> r.caja - r.custodia - r.deuda_socios - 3520000 then raise exception 'capas por_pagar % libre %', r.por_pagar, r.caja_libre; end if;

  -- registrar el pago de Tomi: un movimiento por cliente, desde la cuenta corriente del socio de prueba (no hay cuenta)
  select id into p from fin_pagos_esperados where proveedor = 'T-Tomi' and periodo = '2020-03-01';
  perform fin_registrar_pago(p, '2020-04-02', 'mati', 'mati');
  select count(*), sum(monto) into n, s from fin_movimientos where unidad = 'wholesaling' and contraparte = 'T-Tomi' and signo = -1 and tipo = 'gasto';
  if n <> 2 or s <> 520000 then raise exception 'movimientos del pago % %', n, s; end if;
  select * into r from fin_pagos_esperados where id = p;
  if r.estado <> 'pagado' or r.movimiento_id is null then raise exception 'pago no quedó pagado'; end if;
  select * into r from fin_v_capas where unidad = 'wholesaling';
  if r.por_pagar <> 3000000 then raise exception 'por pagar después de pagar %', r.por_pagar; end if;

  -- vencidos
  perform fin_marcar_vencidos();
  select count(*) into n from fin_cobros_esperados where unidad = 'wholesaling' and periodo = '2020-03-01' and estado = 'vencido';
  if n <> 3 then raise exception 'vencidos %', n; end if;
end $$;
rollback;
