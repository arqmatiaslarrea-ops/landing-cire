-- Capas del estado financiero por unidad (doc 34, sección 5). Solo cuentan movimientos aprobados o conciliados.
create view fin_v_saldo_cuenta with (security_invoker = true) as
select c.unidad, c.id as cuenta_id, c.nombre,
       c.saldo_apertura + coalesce(sum(m.signo * m.monto) filter (where m.estado in ('aprobado','conciliado') and m.fecha >= c.fecha_apertura), 0) as saldo
from fin_cuentas c left join fin_movimientos m on m.cuenta_id = c.id
group by c.id;

-- Positivo = la unidad le debe al socio (lo que pagó de su bolsillo y todavía no se le reintegró).
create view fin_v_cuenta_socio with (security_invoker = true) as
select unidad, socio,
       sum(case
             when cuenta_id is null then -signo * monto
             when tipo = 'aporte_socio' and a_reintegrar then monto
             when tipo = 'reintegro' then -monto
             else 0 end) as deuda_con_socio
from fin_movimientos
where socio is not null and estado in ('aprobado','conciliado')
group by unidad, socio;

create view fin_v_capas with (security_invoker = true) as
with u as (
  select unidad from fin_cuentas union select unidad from fin_movimientos
  union select unidad from fin_cobros_esperados union select unidad from fin_partidas
),
caja as (select unidad, sum(saldo) v from fin_v_saldo_cuenta group by unidad),
cust as (
  select c.unidad, sum(c.custodia_apertura) + coalesce((
    select sum(m.signo * m.monto) from fin_movimientos m join fin_cuentas c2 on c2.id = m.cuenta_id
     where c2.unidad = c.unidad and m.tipo in ('custodia_entra','custodia_sale')
       and m.estado in ('aprobado','conciliado') and m.fecha >= c2.fecha_apertura), 0) v
  from fin_cuentas c group by c.unidad
),
cob as (
  select unidad, sum(monto) filter (where estado in ('a_cobrar','vencido')) total,
         sum(monto) filter (where estado = 'vencido') venc
  from fin_cobros_esperados group by unidad
),
soc as (select unidad, sum(greatest(deuda_con_socio, 0)) v from fin_v_cuenta_socio group by unidad),
res as (select unidad, sum(monto) filter (where activa) v from fin_partidas group by unidad)
select u.unidad,
       coalesce(caja.v, 0) as caja,
       coalesce(cust.v, 0) as custodia,
       coalesce(cob.total, 0) as por_cobrar,
       coalesce(cob.venc, 0) as por_cobrar_vencido,
       coalesce(soc.v, 0) as deuda_socios,
       coalesce(res.v, 0) as reserva,
       coalesce(caja.v, 0) - coalesce(cust.v, 0) - coalesce(soc.v, 0) as caja_libre,
       coalesce(caja.v, 0) - coalesce(cust.v, 0) - coalesce(soc.v, 0) - coalesce(res.v, 0) as caja_libre_post_reserva
from u left join caja using (unidad) left join cust using (unidad) left join cob using (unidad)
       left join soc using (unidad) left join res using (unidad);
