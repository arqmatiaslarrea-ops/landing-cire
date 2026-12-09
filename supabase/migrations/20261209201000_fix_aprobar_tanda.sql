-- Arreglo 09/12: "column reference pasos is ambiguous" al aprobar una tanda.
-- La variable se llamaba igual que la columna crm_secuencias.pasos.
create or replace function public.crm_aprobar_tanda(p_secuencia text, p_ids uuid[])
returns jsonb language plpgsql security definer set search_path to 'public' as $function$
declare n int; v_pasos int[]; v_cuenta boolean;
begin
  if not crm_es_admin() then raise exception 'Solo un admin aprueba tandas'; end if;
  update crm_envios e set estado = 'aprobado'
    from crm_inscripciones i
   where e.id = any(p_ids) and e.estado = 'pendiente_aprobacion' and i.id = e.inscripcion_id and i.secuencia_id = p_secuencia;
  get diagnostics n = row_count;
  select array_agg(distinct paso) into v_pasos from crm_envios where id = any(p_ids) and estado = 'aprobado';
  v_cuenta := n >= 3;
  update crm_secuencias s
     set pasos_revisados = (select array(select distinct unnest(s.pasos_revisados || coalesce(v_pasos, '{}')) order by 1)),
         tandas_aprobadas = s.tandas_aprobadas + case when v_cuenta then 1 else 0 end
   where s.id = p_secuencia;
  return jsonb_build_object('aprobados', n, 'cuenta', v_cuenta);
end $function$;
