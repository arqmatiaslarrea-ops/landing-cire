-- 15/12/2026 (ok de Mati: "Aplicar todo"):
-- 1) Los compradores nuevos de Meta quedan a cargo de Juan (antes: Mati). El aviso por mail va al responsable y a Mati.
-- 2) Regla de Mati del 14/12: nunca llamamos nosotros (salvo vendedor en distress coordinado con Mati).
--    Las tareas automáticas de "llamar" pasan a WhatsApp.

create or replace function public.crm_alta_lead_meta(p jsonb)
 returns text
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
declare v_c uuid; v_r uuid; v_id text := p->>'lead_id'; v_nueva boolean; v_inm text := p->>'inmueble'; v_nom text;
begin
  if v_id is null or exists (select 1 from crm_leads_meta where lead_id = v_id) then return 'existente'; end if;
  v_c := crm_upsert_contact(coalesce(nullif(p->>'nombre',''), 'Sin nombre'), nullif(p->>'email',''), nullif(p->>'telefono',''));
  select nombre into v_nom from crm_inmuebles_venta where slug = v_inm;
  insert into crm_contact_profiles (contact_id, perfil, datos)
  values (v_c, 'comprador', jsonb_strip_nulls(jsonb_build_object('inmueble_interes', v_nom, 'etapa_compra', p->>'etapa_compra', 'capital', p->>'capital', 'interes_visita', p->>'interes_visita')))
  on conflict (contact_id, perfil) do update set datos = crm_contact_profiles.datos || excluded.datos
    || jsonb_build_object('otros_inmuebles', coalesce(crm_contact_profiles.datos->>'otros_inmuebles','') || case when crm_contact_profiles.datos->>'inmueble_interes' is distinct from v_nom then ' ' || coalesce(v_nom,'') else '' end), updated_at = now();
  insert into crm_relations (contact_id, unidad, embudo, etapa, responsable, origen, created_at)
  values (v_c, 'inmobiliaria', 'compradores', 'nuevo', 'juan_buceta', 'Meta · ' || coalesce(v_nom, 'formulario'), coalesce((p->>'creado')::timestamptz, now()))
  on conflict (contact_id, unidad, embudo) do update set updated_at = now()
  returning id, (xmax = 0) into v_r, v_nueva;
  insert into crm_leads_meta (lead_id, creado, inmueble, campana, conjunto, anuncio, formulario, plataforma, organico, nombre, email, telefono, etapa_compra, capital, interes_visita, contact_id, relation_id)
  values (v_id, coalesce((p->>'creado')::timestamptz, now()), v_inm, p->>'campana', p->>'conjunto', p->>'anuncio', p->>'formulario', p->>'plataforma', (p->>'organico')::boolean,
    p->>'nombre', p->>'email', p->>'telefono', p->>'etapa_compra', p->>'capital', p->>'interes_visita', v_c, v_r);
  insert into crm_activities (contact_id, unidad, tipo, detalle, created_at)
  values (v_c, 'inmobiliaria', 'formulario_meta', jsonb_strip_nulls(jsonb_build_object('inmueble', v_nom, 'anuncio', p->>'anuncio', 'conjunto', p->>'conjunto', 'lead_id', v_id)), coalesce((p->>'creado')::timestamptz, now()));
  return case when v_nueva then 'nuevo' else 'repetido' end;
end $function$;

create or replace function public.trg_rel_lead_nuevo()
 returns trigger
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
begin
  if (new.origen like any (array['cireinmobiliaria.com%','cireinversores.com%','cireinversores.org%','rankaagency.com%','Meta · %'])) and new.created_at > now() - interval '1 day' then
    if new.semaforo = 'rojo' then
      insert into crm_tareas (contact_id, relation_id, unidad, tipo, titulo, vence, responsable, prioridad, origen)
      values (new.contact_id, new.id, new.unidad, 'revisar', 'Lead que no califica (ver motivos en la ficha): responder y cerrar', now() + interval '1 day',
              case when exists (select 1 from crm_usuarios where clave = new.responsable and activo) then new.responsable else 'mati' end, 'normal', 'sistema');
    else
      insert into crm_tareas (contact_id, relation_id, unidad, tipo, titulo, vence, responsable, prioridad, origen)
      values (new.contact_id, new.id, new.unidad, 'whatsapp', 'Primer contacto por WhatsApp: lead nuevo de ' || new.origen, now() + interval '5 minutes',
              case when exists (select 1 from crm_usuarios where clave = new.responsable and activo) then new.responsable else 'mati' end, 'alta', 'sistema');
      perform public.crm_llamar_funcion('crm-notificar', jsonb_build_object('tipo','lead_nuevo','relation_id', new.id));
    end if;
  end if;
  return new;
end $function$;

create or replace function public.crm_paso_secuencia(p_relation uuid, p_paso integer, p_texto text, p_llamada boolean default false)
 returns void
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
declare r crm_relations; v_yo text := coalesce(crm_clave_yo(), 'sistema'); v_resp text;
begin
  select * into r from crm_relations where id = p_relation;
  if r.id is null then raise exception 'Oportunidad no encontrada'; end if;
  if not crm_opera(r.unidad) then raise exception 'No operás esa unidad'; end if;
  v_resp := case when exists (select 1 from crm_usuarios where clave = r.responsable and activo) then r.responsable else v_yo end;
  insert into crm_activities (contact_id, unidad, tipo, autor, detalle)
  values (r.contact_id, r.unidad, 'whatsapp', v_yo, jsonb_build_object('resultado', 'Mensaje enviado', 'secuencia', coalesce(r.avatar, 'GEN'), 'paso', p_paso, 'texto', p_texto, 'relation_id', r.id)
    || case when p_paso > 0 then jsonb_build_object('rutina', 'recontacto')
            when r.origen ilike 'frío%' then jsonb_build_object('rutina', 'frio') else '{}'::jsonb end);
  update crm_relations set
    etapa = case when etapa = 'nuevo' then 'intentando_contactar' else etapa end,
    secuencia_desde = case when p_paso = 0 or secuencia_desde is null then now() else secuencia_desde end,
    secuencia_paso = p_paso + 1, updated_at = now()
   where id = p_relation;
  if p_paso = 0 then
    -- Sin llamadas (regla de Mati, 14/12): el seguimiento es el próximo WhatsApp de la secuencia.
    update crm_tareas set hecha = true, hecha_at = now() where relation_id = r.id and not hecha and titulo like 'Primer contacto%';
  elsif p_llamada and r.embudo = 'vendedores_motivados' then
    -- Única excepción: un vendedor en distress, con la llamada coordinada con Mati.
    insert into crm_tareas (contact_id, relation_id, unidad, tipo, titulo, vence, responsable, prioridad, origen)
    values (r.contact_id, r.id, r.unidad, 'revisar', 'Si es un vendedor en distress, coordinar la llamada con Mati', now() + interval '1 hour', 'mati', 'normal', 'secuencia');
  end if;
end $function$;

create or replace function public.crm_respondio(p_relation uuid, p_nota text default null::text)
 returns void
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
declare r crm_relations; v_yo text := coalesce(crm_clave_yo(), 'sistema'); v_resp text;
begin
  select * into r from crm_relations where id = p_relation;
  if r.id is null then raise exception 'Oportunidad no encontrada'; end if;
  if not crm_opera(r.unidad) then raise exception 'No operás esa unidad'; end if;
  v_resp := case when exists (select 1 from crm_usuarios where clave = r.responsable and activo) then r.responsable else v_yo end;
  update crm_relations set etapa = case when etapa in ('nuevo','intentando_contactar','nutricion') then 'contactado' else etapa end,
    estado = 'prospecto', carril = null, carril_desde = null, toques_hechos = 0,
    proximo_paso = 'Hacer el descubrimiento', proximo_paso_fecha = now() + interval '5 minutes', updated_at = now()
   where id = p_relation;
  insert into crm_activities (contact_id, unidad, tipo, autor, detalle)
  values (r.contact_id, r.unidad, 'whatsapp', v_yo, jsonb_build_object('resultado', 'Respondió', 'texto', p_nota, 'etapa_previa', r.etapa, 'carril_previo', r.carril, 'relation_id', r.id));
  insert into crm_tareas (contact_id, relation_id, unidad, tipo, titulo, vence, responsable, prioridad, origen)
  values (r.contact_id, r.id, r.unidad, 'whatsapp', 'Respondió: seguir por WhatsApp y hacer el descubrimiento', now() + interval '5 minutes', v_resp, 'alta', 'secuencia');
end $function$;

-- Datos: los compradores con "Primer contacto" abierto pasan a Juan (relación y tarea), y las tareas
-- automáticas de llamar abiertas de compradores pasan a WhatsApp.
update crm_relations r set responsable = 'juan_buceta', updated_at = now()
 where r.embudo = 'compradores' and r.responsable = 'mati'
   and exists (select 1 from crm_tareas t where t.relation_id = r.id and not t.hecha and t.titulo like 'Primer contacto%');
update crm_relations r set responsable = 'juan_buceta', updated_at = now()
 where r.embudo = 'compradores' and r.responsable = 'mati'
   and exists (select 1 from crm_tareas t where t.relation_id = r.id and not t.hecha and t.responsable = 'juan_buceta');
update crm_tareas t set responsable = 'juan_buceta'
  from crm_relations r
 where r.id = t.relation_id and r.embudo = 'compradores' and not t.hecha and t.responsable = 'mati' and t.titulo like 'Primer contacto%';
update crm_tareas t set tipo = 'whatsapp',
       titulo = regexp_replace(regexp_replace(t.titulo, '^Primer contacto:', 'Primer contacto por WhatsApp:'), '^Llamar:', 'WhatsApp:')
  from crm_relations r
 where r.id = t.relation_id and r.embudo = 'compradores' and not t.hecha and t.tipo = 'llamar';
