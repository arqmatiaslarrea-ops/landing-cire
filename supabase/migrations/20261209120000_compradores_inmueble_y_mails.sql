-- Compradores de campañas: datos del inmueble para los mails automáticos y derivación al WhatsApp de quien atiende (Juan Buceta).

-- 1. Ficha de cada inmueble en venta (la carga quien opera la inmobiliaria desde Compradores)
alter table crm_inmuebles_venta
  add column if not exists precio_usd numeric,
  add column if not exists ambientes text,
  add column if not exists m2_totales numeric,
  add column if not exists expensas_ars numeric,
  add column if not exists destacados text,
  add column if not exists link_ficha text,
  add column if not exists link_fotos text,
  add column if not exists link_video text,
  add column if not exists atiende text default 'juan_buceta';
update crm_inmuebles_venta set atiende = 'juan_buceta' where atiende is null;

-- 2. WhatsApp de cada usuario del CRM (para derivar a quien atiende)
alter table crm_usuarios add column if not exists whatsapp text;

-- 3. Secuencia de compradores: más datos del inmueble y objetivo = conversación con Juan por WhatsApp.
--    Variables: {{nombre}} {{inmueble}} {{barrio}} {{ficha}} {{destacados}} {{links}} {{otros}} {{asesor}} {{asesor_completo}} {{wa}}
--    Una línea "[boton] Texto | URL" se dibuja como botón. Si el inmueble no está activo se usa "si_vendido".
update crm_secuencias set
  pasos = $j$[
    {"dia":0,
     "asunto":"{{nombre}}, la info de {{inmueble}} que pediste",
     "cuerpo":"Hola {{nombre}}, ¿cómo estás?\nSoy Matías Larrea, de CIRE. Viste el aviso de {{inmueble}} en {{barrio}} y te dejo la info completa:\n{{ficha}}\n{{destacados}}\n{{links}}\nLa visita y todas tus preguntas las atiende {{asesor_completo}}, corredor de nuestro equipo. Escribile directo y coordinan:\n[boton] Escribirle a {{asesor}} por WhatsApp | {{wa}}\n{{otros}}\nSi preferís, respondé este mail: ¿qué es lo primero que querés saber de la propiedad?\nMatías",
     "si_vendido":{"asunto":"{{nombre}}, sobre {{inmueble}}",
       "cuerpo":"Hola {{nombre}}, gracias por tu consulta por {{inmueble}}.\nTe cuento que ya no está disponible. Si buscás algo parecido en {{barrio}}, contale a {{asesor_completo}}, corredor de nuestro equipo, qué necesitás (zona, ambientes y presupuesto) y te avisa cuando entre algo que encaje.\n[boton] Escribirle a {{asesor}} por WhatsApp | {{wa}}\nMatías"}},
    {"dia":2,
     "asunto":"¿Qué te pareció {{inmueble}}?",
     "cuerpo":"Hola {{nombre}}, ¿pudiste ver las fotos y el video de {{inmueble}}?\nTe hago una sola pregunta para no hacerte perder tiempo: ¿buscás para vivir o para invertir, y para cuándo?\nCon eso {{asesor}} te dice si encaja o te muestra otra opción.\n[boton] Hablar con {{asesor}} por WhatsApp | {{wa}}\nMatías"},
    {"dia":6,
     "asunto":"{{nombre}}, ¿seguís buscando en {{barrio}}?",
     "cuerpo":"Hola {{nombre}}, quería saber si {{inmueble}} sigue siendo una opción para vos.\nSi no es exactamente lo que buscás, contale a {{asesor}} zona, ambientes y presupuesto y te avisa cuando entre algo que encaje.\n[boton] Escribirle a {{asesor}} | {{wa}}\nMatías"},
    {"dia":14,
     "asunto":"Última consulta sobre {{inmueble}}",
     "cuerpo":"Hola {{nombre}}, no quiero llenarte de mensajes.\nSi más adelante retomás la búsqueda, el WhatsApp de {{asesor}} queda acá:\n[boton] WhatsApp de {{asesor}} | {{wa}}\nMatías"}
  ]$j$::jsonb,
  pasos_revisados = '{}'   -- el texto cambió: cada paso vuelve a pasar por revisión
where id = 'compradores';

-- 4. Los mails de compradores que esperaban aprobación tenían el texto viejo: se descartan y el ciclo los vuelve a armar con el nuevo
update crm_envios e set estado = 'descartado', respuesta = 'Texto viejo: se rearma con la secuencia nueva (09/12)'
from crm_inscripciones i
where e.inscripcion_id = i.id and i.secuencia_id = 'compradores' and e.estado = 'pendiente_aprobacion';
