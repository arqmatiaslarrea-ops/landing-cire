-- 24/12/2026 (Mati): lo que entra por un inmueble que ya no se vende se guarda en el CRM, pero no genera tarea, aviso ni secuencia.
-- Aplicada en producción el 24/12/2026.
create or replace function public.crm_origen_inmueble_inactivo(p_origen text) returns boolean
language sql stable security definer set search_path to 'public' as $$
  select exists (select 1 from crm_inmuebles_venta i where p_origen = 'Meta · ' || i.nombre and i.estado in ('vendido','baja'))
$$;
revoke all on function public.crm_origen_inmueble_inactivo(text) from public, anon;

create or replace function public.trg_rel_inscribir() returns trigger language plpgsql security definer set search_path to 'public' as $function$
begin
  if (new.origen like any (array['cireinmobiliaria.com%','cireinversores.com%','cireinversores.org%','rankaagency.com%','Meta · %'])) and new.created_at > now() - interval '1 day'
     and not crm_origen_inmueble_inactivo(new.origen)
     and exists (select 1 from crm_contacts c where c.id = new.contact_id and c.email is not null) then
    insert into crm_inscripciones (secuencia_id, contact_id, relation_id)
    select s.id, new.contact_id, new.id from crm_secuencias s where s.embudo = new.embudo and s.activa
    on conflict do nothing;
  end if;
  return new;
end $function$;

create or replace function public.trg_rel_lead_nuevo() returns trigger language plpgsql security definer set search_path to 'public' as $function$
begin
  if (new.origen like any (array['cireinmobiliaria.com%','cireinversores.com%','cireinversores.org%','rankaagency.com%','Meta · %'])) and new.created_at > now() - interval '1 day'
     and not crm_origen_inmueble_inactivo(new.origen) then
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
