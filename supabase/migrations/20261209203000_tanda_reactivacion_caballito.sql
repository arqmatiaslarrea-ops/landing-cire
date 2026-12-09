-- Mati (09/12/2026): la reactivación va solo a quienes consultaron por Caballito (Acoyte, Bogotá, Emilio Mitre),
-- cerca de Honorio. Amenábar no (buscan en Belgrano). Gaona (Flores) queda afuera hasta que Mati diga.
-- Los de Acoyte reciben Honorio; los de Bogotá y Emilio Mitre, Acoyte y Honorio. Quien ya consultó por Honorio no entra.
-- Nadie de la lista anterior había sido contactado: se rearma.
update crm_listas set
  descripcion = 'Compradores que consultaron por Acoyte, Bogotá o Emilio Mitre (Caballito), listos o buscando activamente, con capital o financiación parcial. Se les ofrece lo que está en venta cerca (Honorio y Acoyte). 25 por día hábil desde la Tanda.',
  filtros = '{"inmuebles_origen":["acoyte","bogota","mitre"],"excluye":"consultaron por Honorio, descartados, sin teléfono, solo Amenábar o Gaona","segmento":"listo o buscando activamente + capital propio o financia una parte"}'::jsonb
where nombre = 'Reactivación compradores: Acoyte y Honorio';

delete from crm_lista_miembros where lista_id = (select id from crm_listas where nombre = 'Reactivación compradores: Acoyte y Honorio') and estado = 'pendiente';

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
select (select id from crm_listas where nombre = 'Reactivación compradores: Acoyte y Honorio'), contact_id, 'pendiente',
  row_number() over (order by (listo and capital_propio) desc, ultimo desc), now()
from pc
where caballito and not vio_honorio and not descartado and (listo or activo) and (capital_propio or financia_parte)
on conflict do nothing;
