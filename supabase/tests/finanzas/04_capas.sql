-- Capas: caja, custodia, deuda con socios, caja libre y reserva con un caso armado a mano.
-- Corre en una unidad vacía (wholesaling) para no mezclarse con datos reales.
begin;
do $$
declare cr uuid; cc uuid; r record; n int;
begin
  insert into fin_cuentas (unidad, nombre, tipo, saldo_apertura, custodia_apertura, fecha_apertura)
    values ('wholesaling','T-Ualá','billetera', 1000000, 100000, '2026-09-01') returning id into cr;
  insert into fin_centros (unidad, tipo, nombre) values ('wholesaling','cliente','T-Cliente') returning id into cc;
  insert into fin_movimientos (unidad, centro_id, cuenta_id, socio, a_reintegrar, fecha, tipo, monto, signo, origen, estado) values
    ('wholesaling', cc, cr,   null,  false, '2026-11-02', 'cobro',          500000,  1, 'manual', 'conciliado'),
    ('wholesaling', cc, cr,   null,  false, '2026-11-03', 'gasto',          200000, -1, 'manual', 'aprobado'),
    ('wholesaling', cc, cr,   null,  false, '2026-11-04', 'gasto',           50000, -1, 'manual', 'bandeja'),
    ('wholesaling', cc, null, 'mati', true, '2026-11-05', 'gasto',           30000, -1, 'manual', 'aprobado'),
    ('wholesaling', cc, cr,   null,  false, '2026-11-06', 'custodia_entra',  80000,  1, 'manual', 'aprobado'),
    ('wholesaling', cc, cr,   'mati', false,'2026-11-07', 'reintegro',       10000, -1, 'manual', 'aprobado');
  insert into fin_cobros_esperados (unidad, centro_id, concepto, monto, estado) values ('wholesaling', cc, 'Fee', 300000, 'vencido');
  insert into fin_partidas (unidad, id, nombre, monto) values ('wholesaling', 't1', 'Reserva', 400000);

  select * into r from fin_v_capas where unidad = 'wholesaling';
  if r.caja <> 1370000 then raise exception 'caja %', r.caja; end if;
  if r.custodia <> 180000 then raise exception 'custodia %', r.custodia; end if;
  if r.deuda_socios <> 20000 then raise exception 'deuda_socios %', r.deuda_socios; end if;
  if r.caja_libre <> 1170000 then raise exception 'caja_libre %', r.caja_libre; end if;
  if r.caja_libre_post_reserva <> 770000 then raise exception 'post reserva %', r.caja_libre_post_reserva; end if;
  if r.por_cobrar_vencido <> 300000 then raise exception 'vencido %', r.por_cobrar_vencido; end if;

  perform set_config('role', 'authenticated', true);
  perform set_config('request.jwt.claims', '{"email":"sofi.abril.alberto@gmail.com"}', true);
  select count(*) into n from fin_v_capas where unidad = 'wholesaling';
  if n <> 0 then raise exception 'Sofi ve capas de wholesaling'; end if;
end $$;
rollback;
