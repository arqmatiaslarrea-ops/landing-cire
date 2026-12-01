-- La migración de Ranka da los mismos números que la página vieja, no duplica y saca Mercado Pago de la caja de Ualá.
begin;
do $$
declare cfg record; r record; j jsonb; caja_v numeric; cust_v numeric; cob_v numeric; ovh_v numeric; mp_v numeric; n int;
begin
  perform fin_migrar_ranka();
  j := fin_migrar_ranka();
  if j <> '{"movimientos":0,"cobros":0,"partidas":0}'::jsonb then raise exception 'segunda corrida no es cero: %', j; end if;

  select * into cfg from crm_ranka_config limit 1;
  select coalesce(cfg.saldo_apertura, 0) + coalesce(sum(signo * monto) filter (where bolsillo = 'Ualá' and fecha >= cfg.fecha_apertura), 0),
         coalesce(cfg.custodia_apertura, 0) + coalesce(sum(signo * monto) filter (where tipo like 'Pauta de terceros%' and fecha >= cfg.fecha_apertura), 0),
         coalesce(sum(-signo * monto) filter (where bolsillo = 'Mercado Pago'), 0)
    into caja_v, cust_v, mp_v from crm_ranka_movimientos;
  select coalesce(sum(monto) filter (where estado in ('a_cobrar','vencido')), 0) into cob_v from crm_ranka_cobros;
  select coalesce(sum(monto), 0) into ovh_v from crm_ranka_partidas;

  select * into r from fin_v_capas where unidad = 'ranka';
  if r.caja <> caja_v then raise exception 'caja % vs vieja %', r.caja, caja_v; end if;
  if r.custodia <> cust_v then raise exception 'custodia % vs vieja %', r.custodia, cust_v; end if;
  if r.por_cobrar <> cob_v then raise exception 'por cobrar % vs viejo %', r.por_cobrar, cob_v; end if;
  if r.reserva <> ovh_v then raise exception 'reserva % vs vieja %', r.reserva, ovh_v; end if;
  if r.deuda_socios <> greatest(mp_v, 0) then raise exception 'deuda socios % vs MP %', r.deuda_socios, mp_v; end if;

  select count(*) into n from fin_movimientos where unidad = 'ranka' and legacy_id is not null;
  if n <> (select count(*) from crm_ranka_movimientos) then raise exception 'movimientos %', n; end if;
  select count(*) into n from fin_cobros_esperados where unidad = 'ranka' and legacy_id is not null;
  if n <> (select count(*) from crm_ranka_cobros) then raise exception 'cobros %', n; end if;
  select count(*) into n from fin_partidas where unidad = 'ranka';
  if n <> (select count(*) from crm_ranka_partidas) then raise exception 'partidas %', n; end if;

  select count(*) into n from fin_movimientos f join crm_ranka_movimientos m on m.id = f.legacy_id
   where m.bolsillo = 'Mercado Pago' and f.cuenta_id is not null;
  if n > 0 then raise exception '% movimientos de Mercado Pago quedaron en la cuenta Ualá', n; end if;

  -- Si en la página vieja marcan un cobro como cobrado después de migrar, re-correr lo propaga
  update crm_ranka_cobros set estado = 'cobrado' where id = (select id from crm_ranka_cobros where estado in ('a_cobrar','vencido') limit 1);
  perform fin_migrar_ranka();
  select count(*) into n from fin_cobros_esperados f join crm_ranka_cobros k on k.id = f.legacy_id where f.estado <> k.estado;
  if n > 0 then raise exception '% cobros con estado distinto al de la página vieja', n; end if;
  -- Y si borran un movimiento viejo, desaparece del modelo nuevo
  delete from crm_ranka_movimientos where id = (select m.id from crm_ranka_movimientos m where not exists (select 1 from crm_ranka_cobros k where k.movimiento_id = m.id) limit 1);
  perform fin_migrar_ranka();
  select count(*) into n from fin_movimientos where unidad = 'ranka' and origen = 'migracion';
  if n <> (select count(*) from crm_ranka_movimientos) then raise exception 'tras borrar: % migrados vs % viejos', n, (select count(*) from crm_ranka_movimientos); end if;
end $$;
rollback;
