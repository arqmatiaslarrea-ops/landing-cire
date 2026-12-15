-- Motor de aprendizaje de la pauta: corre después de cada lectura de Meta. Solo escribe recomendaciones; no toca Meta.
create or replace function meta_aprendizaje_generar() returns integer language plpgsql security definer set search_path = public as $$
declare
  sem text := to_char(current_date, 'IYYY-IW');
  n integer := 0; r record; cpl_cuenta numeric; ctr_cuenta numeric;
begin
  -- CPL medio de la cuenta (30 días, solo anuncios con leads)
  select sum(gasto_usd) / nullif(sum(leads), 0), 100.0 * sum(clics_link) / nullif(sum(impresiones), 0)
    into cpl_cuenta, ctr_cuenta from meta_ads_diario_v where fecha >= current_date - 30;

  -- 1. Anuncio ganador por propiedad (30 días): el de menor costo por lead con al menos 3 leads.
  for r in
    with a as (
      select inmueble_slug, ad_id, max(anuncio) anuncio, max(conjunto) conjunto, sum(gasto_usd) g, sum(leads) l, sum(mensajes) m,
             sum(impresiones) imp, sum(clics_link) cl
      from meta_ads_diario_v where fecha >= current_date - 30 and inmueble_slug is not null group by 1, 2),
    p as (select inmueble_slug, sum(g) / nullif(sum(l), 0) cpl_p, count(*) n_ads from a group by 1),
    w as (select distinct on (a.inmueble_slug) a.*, p.cpl_p, p.n_ads from a join p using (inmueble_slug) where a.l >= 3 order by a.inmueble_slug, a.g / a.l)
    select * from w
  loop
    insert into meta_aprendizaje (clave, fuente, tipo, prioridad, inmueble_slug, titulo, detalle, accion, evidencia, vence)
    values ('ganador:' || r.inmueble_slug || ':' || sem, 'reglas', 'ganador', 2, r.inmueble_slug,
      'Anuncio ganador en ' || meta_ads_inmueble_nombre(r.inmueble_slug) || ': ' || r.anuncio,
      format('En los últimos 30 días trajo %s leads a USD %s cada uno, contra USD %s de promedio en la propiedad (%s anuncios). CTR %s%%.',
        r.l, round(r.g / r.l, 2), coalesce(round(r.cpl_p, 2)::text, '-'), r.n_ads, round(100.0 * r.cl / nullif(r.imp, 0), 2)),
      'Darle más peso a este anuncio y reusar su gancho y su imagen en la próxima tanda de creativos de la propiedad.',
      jsonb_build_object('ad_id', r.ad_id, 'conjunto', r.conjunto, 'gasto_usd', round(r.g, 2), 'leads', r.l, 'cpl_usd', round(r.g / r.l, 2), 'cpl_propiedad', round(r.cpl_p, 2)),
      current_date + 7)
    on conflict (clave) do update set titulo = excluded.titulo, detalle = excluded.detalle, evidencia = excluded.evidencia, generado_at = now();
    n := n + 1;
  end loop;

  -- 2. Anuncios que gastan sin traer leads ni conversaciones (7 días).
  for r in
    select ad_id, max(anuncio) anuncio, max(conjunto) conjunto, max(inmueble_slug) inm, max(objetivo) obj, sum(gasto_usd) g, sum(leads) l, sum(mensajes) m, sum(clics_link) cl
    from meta_ads_diario_v where fecha >= current_date - 7 group by ad_id
    having sum(leads) + sum(mensajes) = 0 and max(objetivo) in ('OUTCOME_LEADS', 'OUTCOME_ENGAGEMENT', 'LEAD_GENERATION', 'MESSAGES')
       and sum(gasto_usd) >= greatest(5, 2 * coalesce(cpl_cuenta, 5))
  loop
    insert into meta_aprendizaje (clave, fuente, tipo, prioridad, inmueble_slug, titulo, detalle, accion, evidencia, vence)
    values ('sin_resultado:' || r.ad_id || ':' || sem, 'reglas', 'sin_resultado', 1, r.inm,
      'Gasta sin traer leads: ' || r.anuncio,
      format('En 7 días gastó USD %s sin leads ni conversaciones (el costo por lead medio de la cuenta es USD %s). Conjunto: %s.', round(r.g, 2), coalesce(round(cpl_cuenta, 2)::text, '-'), r.conjunto),
      'Revisar el creativo o pausarlo desde Meta. El CRM no cambia nada en Meta.',
      jsonb_build_object('ad_id', r.ad_id, 'gasto_usd', round(r.g, 2), 'clics_link', r.cl), current_date + 7)
    on conflict (clave) do update set detalle = excluded.detalle, evidencia = excluded.evidencia, generado_at = now();
    n := n + 1;
  end loop;

  -- 3. Fatiga: frecuencia alta y CTR en caída contra la semana anterior.
  for r in
    with s as (
      select ad_id, max(anuncio) anuncio, max(inmueble_slug) inm,
        sum(impresiones) filter (where fecha >= current_date - 7) i1, sum(clics_link) filter (where fecha >= current_date - 7) c1,
        sum(impresiones) filter (where fecha < current_date - 7 and fecha >= current_date - 14) i0, sum(clics_link) filter (where fecha < current_date - 7 and fecha >= current_date - 14) c0,
        sum(frecuencia * impresiones) filter (where fecha >= current_date - 7) / nullif(sum(impresiones) filter (where fecha >= current_date - 7), 0) fr
      from meta_ads_diario_v where fecha >= current_date - 14 group by ad_id)
    select * from s where i1 >= 1000 and i0 >= 1000 and fr >= 2.5 and (c1::numeric / i1) < 0.7 * (c0::numeric / i0)
  loop
    insert into meta_aprendizaje (clave, fuente, tipo, prioridad, inmueble_slug, titulo, detalle, accion, evidencia, vence)
    values ('fatiga:' || r.ad_id || ':' || sem, 'reglas', 'fatiga', 2, r.inm,
      'Señal de cansancio: ' || r.anuncio,
      format('La gente lo vio %s veces en promedio en el día y el CTR bajó de %s%% a %s%% contra la semana anterior.', round(r.fr, 1), round(100.0 * r.c0 / r.i0, 2), round(100.0 * r.c1 / r.i1, 2)),
      'Preparar una variante nueva (otro gancho u otra foto) antes de que suba el costo por lead.',
      jsonb_build_object('ad_id', r.ad_id, 'frecuencia', round(r.fr, 2)), current_date + 7)
    on conflict (clave) do update set detalle = excluded.detalle, evidencia = excluded.evidencia, generado_at = now();
    n := n + 1;
  end loop;

  -- 4. Pauta activa en propiedades vendidas o dadas de baja (3 días).
  for r in
    select d.inmueble_slug, iv.estado, sum(d.gasto_usd) g from meta_ads_diario_v d join crm_inmuebles_venta iv on iv.slug = d.inmueble_slug
    where d.fecha >= current_date - 3 and iv.estado in ('vendido', 'baja') group by 1, 2 having sum(d.gasto_usd) > 0
  loop
    insert into meta_aprendizaje (clave, fuente, tipo, prioridad, inmueble_slug, titulo, detalle, accion, evidencia, vence)
    values ('inactiva:' || r.inmueble_slug || ':' || sem, 'reglas', 'propiedad_inactiva', 1, r.inmueble_slug,
      'Se sigue pautando ' || meta_ads_inmueble_nombre(r.inmueble_slug) || ', que figura como ' || r.estado,
      format('Gastó USD %s en los últimos 3 días.', round(r.g, 2)),
      'Apagar esos anuncios desde Meta o pasar el presupuesto a una propiedad activa.',
      jsonb_build_object('gasto_usd', round(r.g, 2)), current_date + 7)
    on conflict (clave) do update set detalle = excluded.detalle, evidencia = excluded.evidencia, generado_at = now();
    n := n + 1;
  end loop;

  -- 5. Leads que Meta cuenta y no están en el CRM (30 días).
  for r in
    with m as (select inmueble_slug, sum(leads) l from meta_ads_diario_v where fecha >= current_date - 30 and inmueble_slug is not null group by 1)
    select m.inmueble_slug, m.l, coalesce(x.leads_crm_30, 0) c from m left join meta_resultados_inmueble x using (inmueble_slug)
    where m.l - coalesce(x.leads_crm_30, 0) >= 5 and m.l > 1.3 * coalesce(x.leads_crm_30, 0)
  loop
    insert into meta_aprendizaje (clave, fuente, tipo, prioridad, inmueble_slug, titulo, detalle, accion, evidencia, vence)
    values ('faltan_leads:' || r.inmueble_slug || ':' || sem, 'reglas', 'faltan_leads', 1, r.inmueble_slug,
      'Faltan leads de ' || meta_ads_inmueble_nombre(r.inmueble_slug) || ' en el CRM',
      format('Meta cuenta %s leads en 30 días y el CRM tiene %s. Pueden ser leads de formularios que no entraron o leads de la web.', r.l, r.c),
      'Revisar la carga de leads de Meta al CRM.',
      jsonb_build_object('leads_meta', r.l, 'leads_crm', r.c), current_date + 7)
    on conflict (clave) do update set detalle = excluded.detalle, evidencia = excluded.evidencia, generado_at = now();
    n := n + 1;
  end loop;

  -- 6. Leads sin trabajar: la pauta cumple, el seguimiento no.
  for r in select * from meta_resultados_inmueble where leads_crm_30 >= 10 and contactados::numeric / nullif(leads_crm, 0) < 0.2 loop
    insert into meta_aprendizaje (clave, fuente, tipo, prioridad, inmueble_slug, titulo, detalle, accion, evidencia, vence)
    values ('seguimiento:' || r.inmueble_slug || ':' || sem, 'reglas', 'seguimiento', 1, r.inmueble_slug,
      meta_ads_inmueble_nombre(r.inmueble_slug) || ': la pauta trae leads que no se contactan',
      format('%s leads en el CRM (%s en 30 días), %s contactados y %s quieren visitar. Bajar el costo por lead rinde menos que contactar los que ya hay.', r.leads_crm, r.leads_crm_30, r.contactados, r.quieren_visitar),
      'Contactar primero a los que pidieron visita y medir cuántos llegan a visita antes de subir presupuesto.',
      to_jsonb(r), current_date + 7)
    on conflict (clave) do update set detalle = excluded.detalle, evidencia = excluded.evidencia, generado_at = now();
    n := n + 1;
  end loop;

  -- 7. Calidad por conjunto (leads del CRM): barato pero flojo, o calidad alta.
  for r in
    with q as (
      select conjunto, max(inmueble) inm, count(*) n, avg((interes_visita ~* 'visita')::int) v
      from crm_leads_meta where creado >= current_date - 60 and conjunto is not null group by conjunto having count(*) >= 15),
    g as (select conjunto, sum(gasto_usd) g, sum(leads) l from meta_ads_diario_v where fecha >= current_date - 60 group by conjunto),
    t as (select avg(v) vm from q)
    select q.*, t.vm, g.g / nullif(g.l, 0) cpl from q cross join t left join g using (conjunto)
  loop
    if r.v >= 1.3 * r.vm or r.v <= 0.6 * r.vm then
      insert into meta_aprendizaje (clave, fuente, tipo, prioridad, inmueble_slug, titulo, detalle, accion, evidencia, vence)
      values ('calidad:' || md5(r.conjunto) || ':' || sem, 'reglas', 'calidad', 2, r.inm,
        case when r.v >= 1.3 * r.vm then 'Leads de mejor calidad: ' else 'Leads flojos: ' end || r.conjunto,
        format('%s%% de sus %s leads pidió visita, contra %s%% de promedio entre conjuntos. Costo por lead: %s.', round(100 * r.v), r.n, round(100 * r.vm), coalesce('USD ' || round(r.cpl, 2), 'sin dato')),
        case when r.v >= 1.3 * r.vm then 'Usar este público como base de los próximos conjuntos de la propiedad.' else 'Revisar público y preguntas del formulario: un lead barato que no visita no suma.' end,
        jsonb_build_object('conjunto', r.conjunto, 'leads', r.n, 'pct_visita', round(100 * r.v), 'pct_promedio', round(100 * r.vm)), current_date + 7)
      on conflict (clave) do update set detalle = excluded.detalle, evidencia = excluded.evidencia, generado_at = now();
      n := n + 1;
    end if;
  end loop;

  -- 8. Ritmo de gasto: esta semana contra el promedio de las 4 anteriores.
  for r in
    with w as (select date_trunc('week', fecha)::date s, sum(gasto_usd) g from meta_ads_diario_v where fecha >= date_trunc('week', current_date)::date - 28 group by 1)
    select (select g from w where s = date_trunc('week', current_date - 1)::date) actual,
           (select avg(g) from w where s < date_trunc('week', current_date - 1)::date) prom
  loop
    if r.actual is not null and r.prom > 0 and abs(r.actual - r.prom) / r.prom >= 0.4 then
      insert into meta_aprendizaje (clave, fuente, tipo, prioridad, titulo, detalle, accion, evidencia, vence)
      values ('ritmo:' || sem, 'reglas', 'ritmo_gasto', 3,
        case when r.actual > r.prom then 'La pauta de esta semana viene más alta' else 'La pauta de esta semana viene más baja' end,
        format('Van USD %s esta semana contra USD %s de promedio semanal en el último mes.', round(r.actual), round(r.prom)),
        'Confirmar que el cambio es buscado.', jsonb_build_object('semana_usd', round(r.actual, 2), 'promedio_usd', round(r.prom, 2)), current_date + 7)
      on conflict (clave) do update set titulo = excluded.titulo, detalle = excluded.detalle, evidencia = excluded.evidencia, generado_at = now();
      n := n + 1;
    end if;
  end loop;

  -- 9. Orgánico: la pieza publicada que más valor generó (guardados + compartidos + comentarios sobre alcance), para probarla como anuncio.
  for r in
    select * from cnt_piezas_rendimiento where publicado_at >= now() - interval '30 days' and coalesce(alcance, 0) >= 80 and coalesce(origen, '') <> 'anuncio'
    order by tasa_valor desc nulls last limit 1
  loop
    insert into meta_aprendizaje (clave, fuente, tipo, prioridad, inmueble_slug, titulo, detalle, accion, evidencia, vence)
    values ('organico:' || r.id || ':' || sem, 'organico', 'organico_ganador', 2, r.inmueble_slug,
      'Pieza orgánica para probar como anuncio (' || r.cuenta || ')',
      format('«%s». Alcance %s, %s guardados, %s compartidos, %s comentarios: %s%% de valor sobre alcance.', r.caption, r.alcance, coalesce(r.guardados, 0), coalesce(r.compartidos, 0), coalesce(r.comentarios, 0), r.tasa_valor),
      'Probarla como anuncio con poco presupuesto: lo que la gente guarda y comparte suele abaratar el lead.',
      jsonb_build_object('pieza_id', r.id, 'url', r.url, 'origen', r.origen, 'formato', r.formato), current_date + 7)
    on conflict (clave) do update set detalle = excluded.detalle, evidencia = excluded.evidencia, generado_at = now();
    n := n + 1;
  end loop;

  -- 10. Carruseles automáticos del sistema contra el resto de las piezas (60 días).
  for r in
    select avg(tasa_valor) filter (where origen = 'sistema') sis, avg(tasa_valor) filter (where origen is distinct from 'sistema' and origen is distinct from 'anuncio') otr,
           count(*) filter (where origen = 'sistema' and tasa_valor is not null) n_sis, count(*) filter (where origen is distinct from 'sistema' and origen is distinct from 'anuncio' and tasa_valor is not null) n_otr
    from cnt_piezas_rendimiento where publicado_at >= now() - interval '60 days'
  loop
    if r.n_sis >= 2 and r.n_otr >= 2 then
      insert into meta_aprendizaje (clave, fuente, tipo, prioridad, titulo, detalle, accion, evidencia, vence)
      values ('carruseles:' || sem, 'organico', 'carruseles_sistema', 3,
        'Carruseles automáticos: ' || case when r.sis >= r.otr then 'rinden igual o mejor que el resto' else 'rinden menos que el resto' end,
        format('Valor medio sobre alcance: %s%% en %s carruseles del sistema contra %s%% en %s piezas hechas a mano.', round(r.sis, 2), r.n_sis, round(r.otr, 2), r.n_otr),
        case when r.sis >= r.otr then 'Mantener la cadencia y usar los mejores como anuncio.' else 'Revisar ganchos y temas de la cola automática con lo que mejor anda a mano.' end,
        jsonb_build_object('sistema', round(r.sis, 2), 'resto', round(r.otr, 2)), current_date + 7)
      on conflict (clave) do update set titulo = excluded.titulo, detalle = excluded.detalle, evidencia = excluded.evidencia, generado_at = now();
      n := n + 1;
    end if;
  end loop;

  -- 11. Monitor de referentes (radar): un gancho que funcionó afuera para probar en un anuncio.
  for r in select * from cnt_patrones where gancho is not null order by created_at desc limit 1 loop
    insert into meta_aprendizaje (clave, fuente, tipo, prioridad, titulo, detalle, accion, evidencia, vence)
    values ('radar:' || r.id || ':' || sem, 'radar', 'gancho_radar', 3,
      'Gancho del radar para probar en un anuncio: «' || r.gancho || '»',
      coalesce(r.por_que_funciono, '') || coalesce(' Formato: ' || r.formato || '.', ''),
      'Armar una variante de anuncio de la propiedad activa con este gancho y compararla contra el ganador.',
      jsonb_build_object('patron_id', r.id, 'angulo', r.angulo), current_date + 7)
    on conflict (clave) do nothing;
    n := n + 1;
  end loop;

  update meta_aprendizaje set estado = 'vencida', estado_at = now() where estado = 'nueva' and vence < current_date;
  return n;
end $$;
revoke execute on function meta_aprendizaje_generar() from public, anon, authenticated;

-- La página de Campañas calcula el costo por lead con crm_campanas_gasto: ahora se llena sola desde la API.
create or replace function meta_ads_volcar_gasto_conjuntos() returns integer language sql security definer set search_path = public as $$
  with s as (select conjunto, round(sum(gasto_usd), 2) g, sum(impresiones) i, sum(clics_link) c from meta_ads_diario_v where conjunto is not null group by conjunto),
  u as (insert into crm_campanas_gasto (conjunto, gasto_usd, impresiones, clics, actualizado) select conjunto, g, i, c, now() from s
        on conflict (conjunto) do update set gasto_usd = excluded.gasto_usd, impresiones = excluded.impresiones, clics = excluded.clics, actualizado = now() returning 1)
  select count(*)::int from u
$$;
revoke execute on function meta_ads_volcar_gasto_conjuntos() from public, anon, authenticated;
