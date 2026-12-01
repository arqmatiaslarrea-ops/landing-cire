-- fin_*: cada unidad ve y opera solo lo suyo; montos positivos; cuenta o socio; estado por defecto 'bandeja'.
begin;
do $$
declare cr uuid; cd uuid; ccr uuid; ccd uuid; n int; e text;
begin
  insert into fin_cuentas (unidad, nombre, tipo, fecha_apertura) values ('ranka','T-Ualá','billetera','2026-09-01') returning id into cr;
  insert into fin_cuentas (unidad, nombre, tipo, fecha_apertura) values ('desarrolladora','T-Obra','banco','2026-09-01') returning id into cd;
  insert into fin_centros (unidad, tipo, nombre) values ('ranka','cliente','T-Cliente') returning id into ccr;
  insert into fin_centros (unidad, tipo, nombre) values ('desarrolladora','obra','T-Obra') returning id into ccd;
  insert into fin_movimientos (unidad, centro_id, cuenta_id, fecha, tipo, monto, signo, origen) values ('ranka', ccr, cr, '2026-11-10', 'cobro', 1000, 1, 'manual');
  insert into fin_movimientos (unidad, centro_id, cuenta_id, fecha, tipo, monto, signo, origen) values ('desarrolladora', ccd, cd, '2026-11-10', 'gasto', 500, -1, 'manual');
  select estado into e from fin_movimientos where centro_id = ccr;
  if e <> 'bandeja' then raise exception 'estado por defecto = %', e; end if;

  begin
    insert into fin_movimientos (unidad, centro_id, cuenta_id, fecha, tipo, monto, signo, origen) values ('ranka', ccr, cr, '2026-11-10', 'gasto', -5, -1, 'manual');
    raise exception 'aceptó monto negativo';
  exception when check_violation then null; end;
  begin
    insert into fin_movimientos (unidad, centro_id, fecha, tipo, monto, signo, origen) values ('ranka', ccr, '2026-11-10', 'gasto', 5, -1, 'manual');
    raise exception 'aceptó movimiento sin cuenta ni socio';
  exception when check_violation then null; end;

  perform set_config('role', 'authenticated', true);
  perform set_config('request.jwt.claims', '{"email":"sofi.abril.alberto@gmail.com"}', true);
  select count(*) into n from fin_movimientos where centro_id in (ccr, ccd);
  if n <> 1 then raise exception 'Sofi ve % movimientos de prueba (esperado 1)', n; end if;
  begin
    insert into fin_movimientos (unidad, centro_id, cuenta_id, fecha, tipo, monto, signo, origen) values ('desarrolladora', ccd, cd, '2026-11-11', 'gasto', 5, -1, 'manual');
    raise exception 'Sofi pudo cargar en desarrolladora';
  exception when insufficient_privilege then null; end;

  perform set_config('request.jwt.claims', '{"email":"ms.kasianczuk@gmail.com"}', true);
  select count(*) into n from fin_movimientos;
  if n <> 0 then raise exception 'usuaria inactiva ve % movimientos', n; end if;
end $$;
rollback;
