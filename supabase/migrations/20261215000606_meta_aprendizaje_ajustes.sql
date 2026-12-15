-- Ajustes al motor de aprendizaje: ritmo por tramos de 7 días, orgánico solo con valor real, texto de seguimiento.
do $do$
declare s text := pg_get_functiondef('meta_aprendizaje_generar()'::regprocedure); o text;
begin
  o := s;
  s := replace(s, $q$with w as (select date_trunc('week', fecha)::date s, sum(gasto_usd) g from meta_ads_diario_v where fecha >= date_trunc('week', current_date)::date - 28 group by 1)
    select (select g from w where s = date_trunc('week', current_date - 1)::date) actual,
           (select avg(g) from w where s < date_trunc('week', current_date - 1)::date) prom$q$,
    $q$with w as (select ((current_date - 1 - fecha) / 7) k, sum(gasto_usd) g from meta_ads_diario_v where fecha between current_date - 35 and current_date - 1 group by 1)
    select (select g from w where k = 0) actual, (select sum(g) / 4 from w where k between 1 and 4) prom$q$);
  s := replace(s, $q$'La pauta de esta semana viene más alta' else 'La pauta de esta semana viene más baja'$q$, $q$'La pauta de los últimos 7 días viene más alta' else 'La pauta de los últimos 7 días viene más baja'$q$);
  s := replace(s, $q$'Van USD %s esta semana contra USD %s de promedio semanal en el último mes.'$q$, $q$'Van USD %s en los últimos 7 días contra USD %s de promedio semanal en el mes anterior.'$q$);
  s := replace(s, $q$coalesce(alcance, 0) >= 80 and coalesce(origen, '') <> 'anuncio'$q$, $q$coalesce(alcance, 0) >= 80 and coalesce(tasa_valor, 0) > 0 and coalesce(guardados, 0) + coalesce(compartidos, 0) + coalesce(comentarios, 0) >= 2 and coalesce(origen, '') <> 'anuncio'$q$);
  s := replace(s, $q$'%s leads en el CRM (%s en 30 días), %s contactados y %s quieren visitar.$q$, $q$'%s leads en el CRM (%s en 30 días): %s figuran contactados y %s pidieron visita.$q$);
  if s = o then raise exception 'no se aplicó ningún cambio'; end if;
  execute s;
end $do$;
delete from meta_aprendizaje where tipo in ('ritmo_gasto', 'organico_ganador', 'seguimiento');
