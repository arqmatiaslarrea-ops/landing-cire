-- Formulario v2 de cireinmobiliaria.com (06/12/2026)
-- Alineado con el bot de WhatsApp: el formulario pregunta lo que el bot y el comercial necesitan
-- (titularidad, publicación, afectaciones, plazo 30-45 días) para no volver a preguntarlo.
-- Solo AGREGA columnas y reemplaza funciones de trigger. No borra ni modifica datos existentes.

alter table public.inmo_leads
  add column if not exists version_form        text,      -- 'v2' para el formulario nuevo; null = formulario viejo
  add column if not exists relacion_propiedad  text,      -- unico_dueno | copropietario | heredero_declaratoria | heredero_sin_declaratoria | familiar | otro
  add column if not exists cantidad_duenos     text,      -- '2', '3', '4 o más'
  add column if not exists acuerdo_duenos      text,      -- si | no | no_se  (copropietarios / familiar)
  add column if not exists afectaciones        text[],    -- hipoteca, embargo, deudas, juicio, ocupada, ninguna, no_se
  add column if not exists publicada           text,      -- si | no
  add column if not exists link_publicacion    text,
  add column if not exists avanza_30_45        text,      -- si | con_restriccion | no
  add column if not exists restriccion_tiempo  text,
  add column if not exists angulo              text,      -- código de ángulo del anuncio (?a= o utm_content)
  add column if not exists codigo_ref          text,      -- referencia corta que viaja en el WhatsApp (ej. L-7F3K)
  add column if not exists calificacion        text,      -- califica | revisar | no_califica (lo calcula la base)
  add column if not exists calificacion_motivos text[];

create index if not exists inmo_leads_codigo_ref_idx on public.inmo_leads (codigo_ref);
create index if not exists inmo_leads_calificacion_idx on public.inmo_leads (calificacion);

comment on column public.inmo_leads.calificacion is
  'Calificación automática del formulario v2 (trg_inmo_lead_calificar). Criterio de Mati 06/12/2026: CABA + dueño, copropietario o heredero con declaratoria; ocupada no compra.';

-- 1) Calificación automática (antes de insertar). Una sola fuente de verdad para landing, bot y CRM.
create or replace function public.trg_inmo_lead_calificar() returns trigger
language plpgsql set search_path = public as $$
declare m_no text[] := '{}'; m_rev text[] := '{}';
begin
  if new.version_form is distinct from 'v2' then return new; end if;

  if new.codigo_ref is null then
    new.codigo_ref := 'L-' || upper(substr(replace(new.id::text, '-', ''), 1, 4));
  end if;

  if lower(coalesce(new.barrio, '')) = 'fuera de caba' then m_no := m_no || 'Fuera de CABA'; end if;
  if 'ocupada' = any (coalesce(new.afectaciones, '{}')) then m_no := m_no || 'Ocupada'; end if;
  if new.relacion_propiedad = 'heredero_sin_declaratoria' then m_no := m_no || 'Heredero sin declaratoria'; end if;

  if new.relacion_propiedad = 'familiar' then m_rev := m_rev || 'Escribe un familiar: confirmar que los titulares quieren vender'; end if;
  if new.relacion_propiedad = 'otro' then m_rev := m_rev || 'Relación con la propiedad a confirmar'; end if;
  if new.acuerdo_duenos in ('no', 'no_se') then m_rev := m_rev || 'Dueños sin acuerdo confirmado'; end if;
  if new.avanza_30_45 = 'no' then m_rev := m_rev || 'No avanzaría en 30-45 días'; end if;
  if new.avanza_30_45 = 'con_restriccion' then m_rev := m_rev || 'Avanza con restricción de tiempo'; end if;
  if new.expectativa_precio ilike '%máximo%' or new.expectativa_precio ilike '%maximo%' then m_rev := m_rev || 'Busca precio máximo de mercado'; end if;
  if 'juicio' = any (coalesce(new.afectaciones, '{}')) then m_rev := m_rev || 'Tiene juicio: revisar con abogado'; end if;

  new.calificacion := case when cardinality(m_no) > 0 then 'no_califica'
                           when cardinality(m_rev) > 0 then 'revisar'
                           else 'califica' end;
  new.calificacion_motivos := m_no || m_rev;
  return new;
end $$;

drop trigger if exists inmo_lead_calificar on public.inmo_leads;
create trigger inmo_lead_calificar before insert on public.inmo_leads
  for each row execute function public.trg_inmo_lead_calificar();

-- 2) Volcado al CRM: todos los datos del formulario v2 van al perfil vendedor_motivado
--    y la calificación se ve como semáforo en la relación.
create or replace function public.trg_inmo_lead_to_crm() returns trigger language plpgsql security definer set search_path = public as $$
declare v_id uuid; v_rel uuid; v_nueva boolean; v_resp text; v_etapa text := 'nuevo'; v_estado crm_estado_rel := 'prospecto'; e text := lower(coalesce(new.estado_importado,''));
  v_asignar text := case when exists (select 1 from crm_usuarios where clave = 'juan_buceta' and activo) then 'juan_buceta' else 'mati' end;
  v_semaforo text := case new.calificacion when 'califica' then 'verde' when 'revisar' then 'amarillo' when 'no_califica' then 'rojo' end;
  v_relacion text := case new.relacion_propiedad
      when 'unico_dueno' then 'Único dueño' when 'copropietario' then 'Copropietario'
      when 'heredero_declaratoria' then 'Heredero con declaratoria' when 'heredero_sin_declaratoria' then 'Heredero sin declaratoria'
      when 'familiar' then 'Familiar de los dueños' when 'otro' then 'Otra relación' end;
begin
  v_id := crm_upsert_contact(new.nombre, new.email, new.telefono);
  update crm_contacts set barrio = coalesce(barrio, new.barrio) where id = v_id;
  insert into crm_contact_profiles (contact_id, perfil, datos)
  values (v_id, 'vendedor_motivado', jsonb_strip_nulls(jsonb_build_object(
    'direccion', new.direccion, 'barrio', new.barrio, 'tipo_propiedad', new.tipo_propiedad,
    'ambientes', new.ambientes, 'situacion', new.situacion, 'urgencia', new.urgencia,
    'expectativa_precio', new.expectativa_precio, 'precio_pretendido', new.precio_pretendido,
    'paga_expensas', new.paga_expensas, 'tamanio_m2', new.tamanio_m2, 'consent_whatsapp', new.consent_whatsapp,
    'info_adicional', new.info_adicional,
    -- v2: lo que el bot ya no tiene que preguntar
    'titularidad', v_relacion, 'cantidad_duenos', new.cantidad_duenos,
    'acuerdo_duenos', case new.acuerdo_duenos when 'si' then 'Sí' when 'no' then 'No' when 'no_se' then 'No sabe' end,
    'afectaciones', case when new.afectaciones is not null then array_to_string(new.afectaciones, ', ') end,
    'publicada', case new.publicada when 'si' then 'Sí' when 'no' then 'No' end,
    'link_publicacion', new.link_publicacion,
    'avanza_30_45', case new.avanza_30_45 when 'si' then 'Sí' when 'con_restriccion' then 'Sí, con restricción' when 'no' then 'No' end,
    'restriccion_tiempo', new.restriccion_tiempo,
    'calificacion', new.calificacion,
    'calificacion_motivos', case when cardinality(new.calificacion_motivos) > 0 then array_to_string(new.calificacion_motivos, ' · ') end,
    'angulo', new.angulo, 'codigo_ref', new.codigo_ref,
    'fuente_datos', case when new.version_form = 'v2' then 'formulario_web_v2' end)))
  on conflict (contact_id, perfil) do update set datos = crm_contact_profiles.datos || excluded.datos, updated_at = now();
  if e <> '' then
    v_etapa := case
      when e like 'descartado%' then 'descartado'
      when e like 'referido a abogado%' then 'derivado_abogado'
      when e like 'referido%' then 'derivado_inmobiliaria'
      when e like 'cerrado%' then 'cerrado'
      when e like 'propuesta%' then 'oferta_enviada'
      when e like 'calificado%' then 'calificado'
      when e like 'contactado%' then 'contactado'
      when e like 'por contactar%' or e = 'nuevo' then 'nuevo'
      else 'contactado' end;
    if v_etapa = 'descartado' then v_estado := 'descartado'; end if;
  end if;
  insert into crm_relations (contact_id, unidad, embudo, responsable, origen, etapa, estado, semaforo, created_at)
  values (v_id, 'inmobiliaria', 'vendedores_motivados', v_asignar, coalesce(new.origen_importacion, 'cireinmobiliaria.com'), v_etapa, v_estado, v_semaforo, new.created_at)
  on conflict (contact_id, unidad, embudo) do update set updated_at = now(), semaforo = coalesce(excluded.semaforo, crm_relations.semaforo)
  returning id, (xmax = 0), responsable into v_rel, v_nueva, v_resp;
  if not v_nueva and new.origen_importacion is null then
    update crm_relations set estado = case when estado = 'descartado' then 'prospecto' else estado end where id = v_rel;
    insert into crm_tareas (contact_id, relation_id, unidad, tipo, titulo, vence, responsable, prioridad, origen)
    values (v_id, v_rel, 'inmobiliaria', 'llamar', 'Volvió a dejar sus datos en la landing: llamar ya', now(),
      case when exists (select 1 from crm_usuarios where clave = v_resp and activo) then v_resp else 'mati' end, 'alta', 'automatizacion');
  end if;
  insert into crm_activities (contact_id, unidad, tipo, detalle, created_at)
  values (v_id, 'inmobiliaria', case when new.origen_importacion is null then 'formulario_web' else 'importado' end,
    jsonb_strip_nulls(jsonb_build_object('landing','cireinmobiliaria.com','lead_id',new.id,'fuente',new.origen_importacion,'estado_original',new.estado_importado,'repetido', not v_nueva,
      'version_form', new.version_form, 'calificacion', new.calificacion, 'motivos', new.calificacion_motivos,
      'codigo_ref', new.codigo_ref, 'angulo', new.angulo, 'utm_campaign', new.utm_campaign, 'utm_content', new.utm_content)), new.created_at);
  return new;
end $$;

-- 3) Primer contacto: los que no califican no generan "llamar ya", generan una revisión normal
create or replace function public.trg_rel_lead_nuevo() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if (new.origen like any (array['cireinmobiliaria.com%','cireinversores.com%','cireinversores.org%','rankaagency.com%','Meta · %'])) and new.created_at > now() - interval '1 day' then
    if new.semaforo = 'rojo' then
      insert into crm_tareas (contact_id, relation_id, unidad, tipo, titulo, vence, responsable, prioridad, origen)
      values (new.contact_id, new.id, new.unidad, 'revisar', 'Lead que no califica (ver motivos en la ficha): responder y cerrar', now() + interval '1 day',
              case when exists (select 1 from crm_usuarios where clave = new.responsable and activo) then new.responsable else 'mati' end, 'normal', 'sistema');
    else
      insert into crm_tareas (contact_id, relation_id, unidad, tipo, titulo, vence, responsable, prioridad, origen)
      values (new.contact_id, new.id, new.unidad, 'llamar', 'Primer contacto: lead nuevo de ' || new.origen, now() + interval '5 minutes',
              case when exists (select 1 from crm_usuarios where clave = new.responsable and activo) then new.responsable else 'mati' end, 'alta', 'sistema');
      perform public.crm_llamar_funcion('crm-notificar', jsonb_build_object('tipo','lead_nuevo','relation_id', new.id));
    end if;
  end if;
  return new;
end $$;
