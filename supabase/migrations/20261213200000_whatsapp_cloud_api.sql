-- WhatsApp Cloud API (13/12/2026): envío desde la ficha, secuencias por WhatsApp y errores de Meta visibles.
-- Aplicar antes de desplegar crm-whatsapp-enviar, crm-automatizaciones y crm-whatsapp.

-- 1. Error de Meta por mensaje (envío rechazado o estado "failed" del webhook)
alter table crm_mensajes add column if not exists error text;
create index if not exists ix_crm_mensajes_contacto on crm_mensajes (contact_id, direccion, created_at desc);

-- 2. Envíos de secuencias por WhatsApp: nombre de la plantilla aprobada
alter table crm_envios add column if not exists plantilla text;

-- 3. Secuencia de vendedores: cada paso suma su plantilla. Sale por WhatsApp solo si la API está conectada,
--    hay celular y el vendedor dio su consentimiento en el formulario; si no, sigue por mail.
--    Misma regla de aprobación que los mails (3 tandas aprobadas y paso revisado).
update crm_secuencias set pasos = jsonb_set(jsonb_set(pasos, '{0,wa_plantilla}', to_jsonb('cire_vendedor_bienvenida'::text)), '{0,wa_texto}', to_jsonb('Hola {{nombre}}, soy Matías Larrea, de CIRE. Recibimos los datos de tu propiedad. Somos compradores directos: no la publicamos, analizamos si podemos hacerte una propuesta de compra. ¿Cuándo te queda cómodo hablar 5 minutos?'::text)) where id = 'vendedores' and jsonb_array_length(pasos) > 0;
update crm_secuencias set pasos = jsonb_set(jsonb_set(pasos, '{1,wa_plantilla}', to_jsonb('cire_vendedor_charla'::text)), '{1,wa_texto}', to_jsonb('Hola {{nombre}}, te escribo por la propiedad que nos contaste. Para armarte una propuesta necesitamos 5 minutos de charla: qué te apura, en qué estado está y quién decide. ¿Cuándo te queda cómodo?'::text)) where id = 'vendedores' and jsonb_array_length(pasos) > 1;
update crm_secuencias set pasos = jsonb_set(jsonb_set(pasos, '{2,wa_plantilla}', to_jsonb('cire_vendedor_como_trabajamos'::text)), '{2,wa_texto}', to_jsonb('Hola {{nombre}}, por si te sirve antes de hablar: compramos propiedades como están (herencias, deudas, deterioro o urgencia de venta), sin que tengas que esperar a que aparezca un comprador. No hay ningún compromiso hasta que ambos estemos de acuerdo. ¿Lo vemos juntos?'::text)) where id = 'vendedores' and jsonb_array_length(pasos) > 2;
update crm_secuencias set pasos = jsonb_set(jsonb_set(pasos, '{3,wa_plantilla}', to_jsonb('cire_vendedor_sigue'::text)), '{3,wa_texto}', to_jsonb('Hola {{nombre}}, no supimos más de vos. ¿Seguís evaluando vender la propiedad?'::text)) where id = 'vendedores' and jsonb_array_length(pasos) > 3;
update crm_secuencias set pasos = jsonb_set(jsonb_set(pasos, '{4,wa_plantilla}', to_jsonb('cire_vendedor_cierre'::text)), '{4,wa_texto}', to_jsonb('Hola {{nombre}}, este es nuestro último mensaje para no molestarte. Si más adelante necesitás vender rápido, escribinos por acá. Matías Larrea, CIRE.'::text)) where id = 'vendedores' and jsonb_array_length(pasos) > 4;
