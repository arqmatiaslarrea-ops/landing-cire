-- Facturación mensual en USD al oficial vendedor y margen por cliente con costos directos vigentes.
begin;
do $$
declare cc uuid; ce uuid; r record;
begin
  insert into fin_tc_blue (fecha, venta, oficial_venta) values ('2020-03-31', 100, 80) on conflict (fecha) do update set oficial_venta = 80;
  insert into fin_centros (unidad, tipo, nombre) values ('wholesaling','cliente','T-Cliente') returning id into cc;
  insert into fin_centros (unidad, tipo, nombre) values ('wholesaling','estructura','T-Estructura') returning id into ce;
  insert into fin_cobros_esperados (unidad, centro_id, concepto, monto, estado, periodo) values
    ('wholesaling', cc, 'Fee', 800000, 'cobrado', '2020-03-01'),
    ('wholesaling', cc, 'Adicional', 150000, 'a_cobrar', '2020-03-01'),
    ('wholesaling', cc, 'Anulado', 99999, 'anulado', '2020-03-01');
  insert into fin_costos_recurrentes (unidad, centro_id, tipo, proveedor, categoria, monto, desde, hasta) values
    ('wholesaling', cc, 'directo', 'Tomi', 'Implementación', 210000, '2020-01-01', null),
    ('wholesaling', cc, 'directo', 'Viejo', 'Diseño', 999, '2019-01-01', '2020-02-01'),
    ('wholesaling', ce, 'fijo', 'Sueldo', 'Sueldo', 500000, '2020-01-01', null);
  select * into r from fin_v_facturacion where unidad = 'wholesaling' and periodo = '2020-03-01';
  if r.facturado_ars <> 950000 then raise exception 'facturado %', r.facturado_ars; end if;
  if r.tc_oficial <> 80 or r.facturado_usd <> 11875 then raise exception 'usd % tc %', r.facturado_usd, r.tc_oficial; end if;
  select * into r from fin_v_margen_cliente where unidad = 'wholesaling' and periodo = '2020-03-01';
  if r.costos_directos <> 210000 or r.margen <> 740000 then raise exception 'margen % costos %', r.margen, r.costos_directos; end if;
end $$;
rollback;
