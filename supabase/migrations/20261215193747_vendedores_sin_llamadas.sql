-- Regla de Mati (14/12): nunca llamamos nosotros, salvo un vendedor en distress coordinado con Mati.
-- 1) Lead de vendedor que vuelve a dejar sus datos: tarea de WhatsApp, no de llamar.
do $$
declare d text;
begin
  select pg_get_functiondef('public.trg_inmo_lead_to_crm'::regproc) into d;
  if position('''llamar'', ''Volvió a dejar sus datos en la landing: llamar ya''' in d) = 0 then
    raise exception 'trg_inmo_lead_to_crm no tiene el texto esperado';
  end if;
  d := replace(d, '''llamar'', ''Volvió a dejar sus datos en la landing: llamar ya''',
                  '''whatsapp'', ''Volvió a dejar sus datos en la landing: escribirle por WhatsApp ya''');
  execute d;
end $$;

-- 2) Tareas abiertas de llamar en vendedores: pasan a WhatsApp.
-- El handoff de distress pasa a Mati para coordinar la llamada.
update crm_tareas t
   set tipo = 'revisar', responsable = 'mati',
       titulo = 'Vendedor en distress (urgencia, sucesión, deuda u ocupación): coordinar la llamada con Mati'
  from crm_relations r
 where r.id = t.relation_id and r.embudo = 'vendedores_motivados' and not t.hecha and t.tipo = 'llamar'
   and t.titulo like 'Handoff: urgencia, sucesión, deuda u ocupación%';

update crm_tareas t
   set tipo = 'whatsapp',
       titulo = case
         when t.titulo = 'Primer contacto pendiente (lead importado)' then 'Primer contacto por WhatsApp pendiente (lead importado)'
         when t.titulo like 'Primer contacto:%' then regexp_replace(t.titulo, '^Primer contacto:', 'Primer contacto por WhatsApp:')
         when t.titulo like 'Llamar: acompaña el primer WhatsApp%' then regexp_replace(t.titulo, '^Llamar: acompaña el primer WhatsApp', 'Seguir por WhatsApp si no responde')
         when t.titulo like 'Respondió: llamar y hacer el descubrimiento%' then 'Respondió: seguir por WhatsApp y hacer el descubrimiento'
         when t.titulo like 'Dos mensajes sin respuesta: llamar%' then 'Dos mensajes sin respuesta: tercer WhatsApp'
         when t.titulo like 'Volvió a dejar sus datos en la landing: llamar ya%' then 'Volvió a dejar sus datos en la landing: escribirle por WhatsApp ya'
         else t.titulo end
  from crm_relations r
 where r.id = t.relation_id and r.embudo = 'vendedores_motivados' and not t.hecha and t.tipo = 'llamar';
