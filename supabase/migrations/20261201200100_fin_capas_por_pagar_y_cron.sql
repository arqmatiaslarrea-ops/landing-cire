-- Etapa 2a (segunda parte): por pagar en las capas y cron mensual/diario. Requiere 20261201200000.
-- 6. Capas: lo que hay que pagar en los próximos 30 días (o ya vencido) sale de la caja libre
create or replace view fin_v_capas with (security_invoker = true) as
 WITH u AS (
         SELECT unidad FROM fin_cuentas
        UNION SELECT unidad FROM fin_movimientos
        UNION SELECT unidad FROM fin_cobros_esperados
        UNION SELECT unidad FROM fin_partidas
        UNION SELECT unidad FROM fin_pagos_esperados
        ), caja AS (
         SELECT unidad, sum(saldo) AS v FROM fin_v_saldo_cuenta GROUP BY unidad
        ), cust AS (
         SELECT c.unidad,
            (sum(c.custodia_apertura) + COALESCE(( SELECT sum(((m.signo)::numeric * m.monto))
                   FROM (fin_movimientos m JOIN fin_cuentas c2 ON ((c2.id = m.cuenta_id)))
                  WHERE ((c2.unidad = c.unidad) AND (m.tipo = ANY (ARRAY['custodia_entra'::text, 'custodia_sale'::text])) AND (m.estado = ANY (ARRAY['aprobado'::text, 'conciliado'::text])) AND (m.fecha >= c2.fecha_apertura))), (0)::numeric)) AS v
           FROM fin_cuentas c GROUP BY c.unidad
        ), cob AS (
         SELECT unidad,
            sum(monto) FILTER (WHERE estado = ANY (ARRAY['a_cobrar'::text, 'vencido'::text])) AS total,
            sum(monto) FILTER (WHERE estado = 'vencido'::text) AS venc
           FROM fin_cobros_esperados GROUP BY unidad
        ), soc AS (
         SELECT unidad, sum(GREATEST(deuda_con_socio, (0)::numeric)) AS v FROM fin_v_cuenta_socio GROUP BY unidad
        ), res AS (
         SELECT unidad, sum(monto) FILTER (WHERE activa) AS v FROM fin_partidas GROUP BY unidad
        ), pag AS (
         SELECT unidad,
            sum(monto) AS total,
            sum(monto) FILTER (WHERE vence IS NULL OR vence <= current_date + 30) AS a30
           FROM fin_pagos_esperados WHERE estado = 'a_pagar' GROUP BY unidad
        )
 SELECT u.unidad,
    COALESCE(caja.v, 0::numeric) AS caja,
    COALESCE(cust.v, 0::numeric) AS custodia,
    COALESCE(cob.total, 0::numeric) AS por_cobrar,
    COALESCE(cob.venc, 0::numeric) AS por_cobrar_vencido,
    COALESCE(soc.v, 0::numeric) AS deuda_socios,
    COALESCE(res.v, 0::numeric) AS reserva,
    COALESCE(caja.v, 0::numeric) - COALESCE(cust.v, 0::numeric) - COALESCE(soc.v, 0::numeric) - COALESCE(pag.a30, 0::numeric) AS caja_libre,
    COALESCE(caja.v, 0::numeric) - COALESCE(cust.v, 0::numeric) - COALESCE(soc.v, 0::numeric) - COALESCE(pag.a30, 0::numeric) - COALESCE(res.v, 0::numeric) AS caja_libre_post_reserva,
    COALESCE(pag.total, 0::numeric) AS por_pagar,
    COALESCE(pag.a30, 0::numeric) AS por_pagar_30
   FROM u
     LEFT JOIN caja USING (unidad)
     LEFT JOIN cust USING (unidad)
     LEFT JOIN cob USING (unidad)
     LEFT JOIN soc USING (unidad)
     LEFT JOIN res USING (unidad)
     LEFT JOIN pag USING (unidad);

-- 7. Cron: el día 1 genera el mes (09:05 BA) y todos los días marca los cobros vencidos (09:10 BA)
select cron.schedule('fin-generar-mes', '5 12 1 * *', $$select fin_generar_mes((now() at time zone 'America/Argentina/Buenos_Aires')::date)$$);
select cron.schedule('fin-marcar-vencidos', '10 12 * * *', $$select fin_marcar_vencidos()$$);
