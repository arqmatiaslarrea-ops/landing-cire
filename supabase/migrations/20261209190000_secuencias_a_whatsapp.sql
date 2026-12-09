-- Mati (09/12/2026): no seguimos conversaciones por mail; todas van a WhatsApp.
-- Se sacan los "respondé este mail" de las secuencias y se reemplazan por el WhatsApp.
-- Compradores: el de Juan (botón). Resto: el WhatsApp de CIRE.
update crm_secuencias set pasos = jsonb_set(pasos, '{0,cuerpo}', to_jsonb(replace(pasos->0->>'cuerpo',
  'Si preferís, respondé este mail: ¿qué es lo primero que querés saber de la propiedad?',
  'Cualquier pregunta, mandásela a {{asesor}} por WhatsApp: es por donde respondemos.')))
where id = 'compradores';

update crm_secuencias set pasos = jsonb_set(pasos, '{2,cuerpo}', to_jsonb(replace(pasos->2->>'cuerpo',
  'Respondé este mail o escribinos: https://wa.me/5491154950446',
  'Mandalo por WhatsApp: https://wa.me/5491154950446')))
where id = 'inmobiliarias';

update crm_secuencias set pasos = jsonb_set(pasos, '{2,cuerpo}', to_jsonb(replace(pasos->2->>'cuerpo',
  'respondé este mail con el capital aproximado que evaluás y en qué plazo.',
  'escribinos por WhatsApp con el capital aproximado que evaluás y en qué plazo: https://wa.me/5491154950446.')))
where id = 'inversores';

update crm_secuencias set pasos = jsonb_set(jsonb_set(pasos, '{1,cuerpo}', to_jsonb(replace(pasos->1->>'cuerpo',
  'Podés responder este mail o escribirnos por WhatsApp: https://wa.me/5491154950446',
  'Escribinos por WhatsApp y lo coordinamos: https://wa.me/5491154950446'))),
  '{3,cuerpo}', to_jsonb(replace(pasos->3->>'cuerpo',
  'Si cambió algo, contanos y lo vemos. Si ya no te interesa, respondé "no" y no te escribimos más.',
  'Si cambió algo, contanos por WhatsApp y lo vemos: https://wa.me/5491154950446')))
where id = 'vendedores';

-- Los mails pendientes con el texto viejo se descartan y el ciclo los rearma con el nuevo
update crm_envios set estado = 'descartado', respuesta = 'Texto viejo: se rearma sin "respondé este mail" (09/12)'
where estado = 'pendiente_aprobacion';
