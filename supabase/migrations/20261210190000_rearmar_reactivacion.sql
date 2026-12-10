-- Mati (10/12/2026): rearmar la lista de reactivación desde un botón del CRM (solo admin), sin entrar a Supabase.
-- Criterio de Mati (09/12): solo compradores de Caballito (Acoyte, Bogotá, Emilio Mitre); Amenábar no; Gaona afuera.
-- Conserva el mensaje guardado de la lista y a los que ya fueron enviados o pidieron la baja.
create or replace function public.crm_rearmar_reactivacion()
returns integer language plpgsql security definer set search_path = public as $$
declare v_lista uuid; v_n integer;
begin
  if not coalesce((select admin from crm_usuarios where clave = crm_yo()), false) then
    raise exception 'Solo un admin puede rearmar la lista';
  end if;
  select id into v_lista from crm_listas where nombre = 'Reactivación compradores: Acoyte y Honorio';
  if v_lista is null then raise exception 'No existe la lista de reactivación'; end if;

  update crm_listas set
    descripcion = 'Compradores que consultaron por Acoyte, Bogotá o Emilio Mitre (Caballito), listos o buscando activamente, con capital o financiación parcial. Se les ofrece lo que está en venta cerca (Honorio y Acoyte). 25 por día hábil desde la Tanda.',
    filtros = (coalesce(filtros, '{}'::jsonb) - 'desde') || '{"inmuebles_origen":["acoyte","bogota","mitre"],"excluye":"consultaron por Honorio, descartados, sin teléfono, solo Amenábar o Gaona","segmento":"listo o buscando activamente + capital propio o financia una parte"}'::jsonb
  where id = v_lista;

  delete from crm_lista_miembros where lista_id = v_lista and estado = 'pendiente';

  with pc as (
    select m.contact_id,
      bool_or(m.inmueble = 'honorio') vio_honorio,
      bool_or(m.inmueble in ('acoyte','bogota','mitre')) caballito,
      bool_or(m.etapa_compra ilike '%listo%') listo,
      bool_or(m.etapa_compra ilike '%activamente%') activo,
      bool_or(m.capital ilike '%listo%') capital_propio,
      bool_or(m.capital ilike '%una parte%') financia_parte,
      max(m.creado) filter (where m.inmueble in ('acoyte','bogota','mitre')) ultimo,
      bool_or(r.estado = 'descartado') descartado
    from crm_leads_meta m join crm_contacts c on c.id = m.contact_id left join crm_relations r on r.id = m.relation_id
    where length(regexp_replace(coalesce(c.telefono, ''), '\D', '', 'g')) >= 10 and not coalesce(c.interno, false)
    group by 1
  )
  insert into crm_lista_miembros (lista_id, contact_id, estado, orden, updated_at)
  select v_lista, contact_id, 'pendiente', row_number() over (order by (listo and capital_propio) desc, ultimo desc), now()
  from pc
  where caballito and not vio_honorio and not descartado and (listo or activo) and (capital_propio or financia_parte)
  on conflict do nothing;
  get diagnostics v_n = row_count;
  return v_n;
end $$;
revoke all on function public.crm_rearmar_reactivacion() from public, anon;
grant execute on function public.crm_rearmar_reactivacion() to authenticated;
