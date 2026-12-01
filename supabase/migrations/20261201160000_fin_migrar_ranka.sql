-- Pasa Ranka de crm_ranka_* al modelo común fin_* (doc 34, etapa 1). Idempotente: se puede volver a correr
-- y solo agrega lo nuevo. Las tablas viejas no se tocan.
create or replace function fin_migrar_ranka() returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  cfg record; cuenta uuid; est uuid; nm int := 0; nc int := 0; np int := 0; raro text;
begin
  select bolsillo into raro from crm_ranka_movimientos where bolsillo not in ('Ualá','Mercado Pago') limit 1;
  if found then raise exception 'Bolsillo sin regla de migración: %', raro; end if;
  select tipo into raro from crm_ranka_movimientos where tipo not in ('Cobro de cliente','Pago a proveedor','Gasto de estructura','Sueldo','Devolución a cliente','Pauta de terceros — entra','Pauta de terceros — sale','Aporte de capital','Retiro de socio','Movimiento interno') limit 1;
  if found then raise exception 'Tipo sin regla de migración: %', raro; end if;

  select * into cfg from crm_ranka_config limit 1;
  insert into fin_cuentas (unidad, nombre, tipo, moneda, titular, saldo_apertura, custodia_apertura, fecha_apertura)
    values ('ranka', 'Ualá', 'billetera', 'ARS', 'Matías Larrea', coalesce(cfg.saldo_apertura, 0), coalesce(cfg.custodia_apertura, 0), coalesce(cfg.fecha_apertura, '2026-09-06'))
    on conflict (unidad, nombre) do nothing;
  select id into cuenta from fin_cuentas where unidad = 'ranka' and nombre = 'Ualá';

  insert into fin_centros (unidad, tipo, nombre) values ('ranka', 'estructura', 'Estructura Ranka'), ('ranka', 'estructura', 'Varios') on conflict (unidad, nombre) do nothing;
  select id into est from fin_centros where unidad = 'ranka' and nombre = 'Estructura Ranka';
  insert into fin_centros (unidad, tipo, nombre)
    select distinct 'ranka'::crm_unidad, 'cliente', cliente from (
      select cliente from crm_ranka_movimientos union select cliente from crm_ranka_cobros) x
    where cliente is not null and cliente not in ('Ranka','Varios')
    on conflict (unidad, nombre) do nothing;

  insert into fin_movimientos (unidad, centro_id, cuenta_id, socio, a_reintegrar, fecha, tipo, categoria, contraparte_tipo, contraparte, monto, signo,
                               descripcion, origen, estado, aprobado_por, aprobado_en, cargado_por, legacy_id, created_at)
  select 'ranka',
         coalesce((select id from fin_centros c where c.unidad = 'ranka' and c.nombre = m.cliente and m.cliente <> 'Ranka'), est),
         case when m.bolsillo = 'Ualá' then cuenta end,
         case when m.bolsillo = 'Mercado Pago' then 'mati' end,
         m.bolsillo = 'Mercado Pago',
         m.fecha,
         case m.tipo when 'Cobro de cliente' then 'cobro' when 'Pago a proveedor' then 'gasto' when 'Gasto de estructura' then 'gasto'
                     when 'Sueldo' then 'sueldo' when 'Devolución a cliente' then 'devolucion'
                     when 'Pauta de terceros — entra' then 'custodia_entra' when 'Pauta de terceros — sale' then 'custodia_sale'
                     when 'Aporte de capital' then 'aporte_socio' when 'Retiro de socio' then 'retiro_socio' else 'pase_interno' end,
         m.categoria,
         case m.tipo when 'Pago a proveedor' then 'proveedor' when 'Cobro de cliente' then 'cliente' when 'Devolución a cliente' then 'cliente'
                     when 'Aporte de capital' then 'socio' when 'Retiro de socio' then 'socio' else 'otro' end,
         m.contraparte, m.monto, m.signo, m.descripcion, 'migracion',
         case when m.bolsillo = 'Ualá' then 'conciliado' else 'aprobado' end,
         coalesce(m.cargado_por, 'migracion'), now(), m.cargado_por, m.id, m.created_at
  from crm_ranka_movimientos m
  on conflict (legacy_id) do nothing;
  get diagnostics nm = row_count;
  -- Lo que se borró en la página vieja después de migrar, se borra acá (solo filas que vinieron de la migración)
  delete from fin_movimientos f where f.origen = 'migracion' and f.unidad = 'ranka'
    and not exists (select 1 from crm_ranka_movimientos m where m.id = f.legacy_id)
    and not exists (select 1 from fin_cobros_esperados k where k.movimiento_id = f.id);

  insert into fin_cobros_esperados (unidad, centro_id, concepto, monto, vence, estado, movimiento_id, nota, legacy_id, created_at)
  select 'ranka',
         coalesce((select id from fin_centros c where c.unidad = 'ranka' and c.nombre = k.cliente), est),
         coalesce(k.concepto, 'Cobro'), k.monto, k.vence, k.estado,
         (select id from fin_movimientos f where f.legacy_id = k.movimiento_id), k.nota, k.id, k.created_at
  from crm_ranka_cobros k
  on conflict (legacy_id) do update set estado = excluded.estado, movimiento_id = excluded.movimiento_id,
    nota = excluded.nota, vence = excluded.vence, monto = excluded.monto
    where (fin_cobros_esperados.estado, fin_cobros_esperados.movimiento_id, fin_cobros_esperados.nota, fin_cobros_esperados.vence, fin_cobros_esperados.monto)
      is distinct from (excluded.estado, excluded.movimiento_id, excluded.nota, excluded.vence, excluded.monto);
  get diagnostics nc = row_count;

  insert into fin_partidas (unidad, id, orden, nombre, monto, grupo, descripcion, activa)
  select 'ranka', p.id, p.orden, p.nombre, p.monto, p.grupo, p.descripcion, coalesce(p.activa, true) from crm_ranka_partidas p
  on conflict (unidad, id) do nothing;
  get diagnostics np = row_count;

  return jsonb_build_object('movimientos', nm, 'cobros', nc, 'partidas', np);
end $$;
revoke all on function fin_migrar_ranka() from public, anon, authenticated;

select fin_migrar_ranka();
