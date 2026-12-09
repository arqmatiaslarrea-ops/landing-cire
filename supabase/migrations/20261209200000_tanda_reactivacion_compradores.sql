-- Tanda de reactivación (pedido de Mati, 09/12/2026): compradores que consultaron por inmuebles ya archivados
-- (Amenábar, Emilio Mitre, Gaona, Bogotá) reciben por WhatsApp lo que está en venta (Acoyte y Honorio).
-- Solo los que buscaban activamente o estaban listos y con capital o financiación parcial.
-- Primero listos y con capital propio; dentro de cada grupo, los más recientes.
-- Antes de mandar: cruzar contra el Registro No Llame y validar con profesional matriculado (Ley 25.326 y 26.951).
alter table crm_lista_miembros add column if not exists orden integer;
-- Estados de una tanda: pendiente → enviado (o baja si pidió no recibir más mensajes)
alter table crm_lista_miembros drop constraint if exists crm_lista_miembros_estado_check;
alter table crm_lista_miembros add constraint crm_lista_miembros_estado_check check (estado in ('invitado','interesado','inscripto','asistio','compro','no_interesado','pendiente','enviado','baja'));

with lista as (
  insert into crm_listas (nombre, unidad, tipo, descripcion, filtros, excluir_clientes_activos, creado_por)
  values ('Reactivación compradores: Acoyte y Honorio', 'inmobiliaria', 'lista',
    'Compradores de inmuebles vendidos o dados de baja que buscaban activamente o estaban listos, con capital o financiación parcial. Se contactan por WhatsApp de a 25 por día hábil desde la Tanda.',
    '{"inmuebles_archivados":["amenabar","mitre","bogota","gaona"],"excluye":"consultaron por Acoyte u Honorio, descartados, sin teléfono","segmento":"listo o buscando activamente + capital propio o financia una parte"}'::jsonb,
    true, 'claude')
  returning id
), pc as (
  select m.contact_id,
    bool_or(m.inmueble in ('acoyte','honorio')) en_activos,
    bool_or(m.etapa_compra ilike '%listo%') listo,
    bool_or(m.etapa_compra ilike '%activamente%') activo,
    bool_or(m.capital ilike '%listo%') capital_propio,
    bool_or(m.capital ilike '%una parte%') financia_parte,
    max(m.creado) ultimo,
    bool_or(r.estado = 'descartado') descartado
  from crm_leads_meta m join crm_contacts c on c.id = m.contact_id left join crm_relations r on r.id = m.relation_id
  where length(regexp_replace(coalesce(c.telefono, ''), '\D', '', 'g')) >= 10 and not coalesce(c.interno, false)
  group by 1
  having bool_or(m.inmueble in ('amenabar','mitre','bogota','gaona'))
)
insert into crm_lista_miembros (lista_id, contact_id, estado, orden, updated_at)
select (select id from lista), contact_id, 'pendiente',
  row_number() over (order by (listo and capital_propio) desc, ultimo desc), now()
from pc
where not en_activos and not descartado and (listo or activo) and (capital_propio or financia_parte);
