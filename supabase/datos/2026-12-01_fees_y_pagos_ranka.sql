-- Carga inicial de la etapa 2a para Ranka (correr una vez, después de las migraciones 20261201200000 y 20261201200100).
do $$
declare
  c record;
  per_nov date := '2026-11-01';
begin
  insert into fin_fees_recurrentes (unidad, centro_id, concepto, monto, moneda, modalidad, dia_cobro, desde, proximo_ajuste, nota)
  select 'ranka', ce.id, v.concepto, v.monto, v.moneda, v.modalidad, 10, v.desde::date, v.ajuste::date, v.nota
    from (values
      ('Marcela Koury', 'Fee', 1846952, 'ARS', 'mes_vencido', '2026-10-01', '2027-01-01', 'Ajuste trimestral por IPC: el próximo va en la factura de enero. Paga aparte 2,5% de UGC (extraordinario)'),
      ('MAPRO', 'Fee', 865000, 'ARS', 'mes_en_curso', '2026-11-01', null, 'Paga el mes en curso. Propuesta: fijo $1.015.000 con ajuste trimestral'),
      ('MAPRO', 'Adicional creación de contenido', 150000, 'ARS', 'mes_en_curso', '2026-11-01', null, null),
      ('DARLUX', 'Fee', 800, 'USD', 'mes_vencido', '2026-10-01', null, 'USD 800 al oficial vendedor del día de pago'),
      ('LUSINE', 'Fee', 688000, 'ARS', 'mes_vencido', '2026-11-01', null, null),
      ('Endara Cueros', 'Fee', 1350000, 'ARS', 'mes_vencido', '2026-12-01', null, 'Acordado en el grupo. Noviembre fue al 50%. No paga producciones extra'),
      ('Paraty', 'Fee', 1377000, 'ARS', 'mes_vencido', '2026-12-01', null, 'El 8% de UGC se cobra aparte (extraordinario)')
    ) as v(cliente, concepto, monto, moneda, modalidad, desde, ajuste, nota)
    join fin_centros ce on ce.unidad = 'ranka' and ce.nombre = v.cliente;

  -- Vincular los cobros cargados a mano para que la generación no los duplique
  for c in select f.id, f.centro_id, f.concepto, f.modalidad from fin_fees_recurrentes f where f.unidad = 'ranka' loop
    update fin_cobros_esperados e set fee_id = c.id,
           vence = coalesce(e.vence, case when c.modalidad = 'mes_en_curso' then e.periodo else (e.periodo + interval '1 month')::date end + 9)
     where e.unidad = 'ranka' and e.centro_id = c.centro_id and e.fee_id is null and e.estado <> 'anulado'
       and e.periodo >= per_nov
       and (case when c.concepto = 'Fee' then e.concepto ilike 'fee%' else e.concepto ilike c.concepto || '%' end);
  end loop;

  perform fin_generar_mes('2026-11-01');
  perform fin_generar_mes('2026-12-01');

  -- Noviembre ya está pagado (Ualá 01/12)
  update fin_pagos_esperados p set estado = 'pagado',
         movimiento_id = (select m.id from fin_movimientos m where m.unidad = 'ranka' and m.signo = -1 and m.fecha >= '2026-11-01'
                            and (m.contraparte = p.proveedor or (p.proveedor = 'Sueldo Sofi' and m.contraparte = 'Sofi Alberto')
                                 or (p.proveedor = 'Sueldo Mati' and m.contraparte = 'Matías Larrea')
                                 or (p.proveedor = 'Lucas De Luigi' and m.contraparte ilike 'lucas%'))
                          order by m.fecha desc limit 1)
   where p.unidad = 'ranka' and p.periodo = per_nov;

  perform fin_marcar_vencidos();
end $$;
