-- Asistente automático de descubrimiento para vendedores (CIRE Inmobiliaria), 13/12/2026.
-- Conversaciones y mensajes del asistente (Instagram y WhatsApp), banco de preguntas frecuentes editable y ajustes.
-- Solo el servicio (funciones) lee y escribe: RLS activo sin políticas públicas.

create table if not exists public.asis_conversaciones (
  id uuid primary key default gen_random_uuid(),
  canal text not null check (canal in ('instagram', 'whatsapp')),
  cuenta text not null,
  externo_id text not null,                 -- id de Instagram de la persona o teléfono de WhatsApp
  ig_usuario text,
  ig_conversacion_id text,
  contact_id uuid references public.crm_contacts(id) on delete set null,
  nodo text not null default 'INICIO',
  estado jsonb not null default '{}'::jsonb, -- estado del motor (nodo, respuestas, preguntas hechas)
  modo text not null default 'bot' check (modo in ('bot', 'humano', 'cerrado', 'baja')),
  prueba boolean not null default false,
  humano_at timestamptz,
  ultimo_saliente_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (canal, cuenta, externo_id)
);

create table if not exists public.asis_mensajes (
  id uuid primary key default gen_random_uuid(),
  conversacion_id uuid not null references public.asis_conversaciones(id) on delete cascade,
  direccion text not null check (direccion in ('entrante', 'saliente')),
  autor text not null check (autor in ('persona', 'asistente', 'equipo', 'sistema')),
  mid text unique,
  texto text,
  payload text,
  nodo text,
  error text,
  created_at timestamptz not null default now()
);
create index if not exists asis_mensajes_conv_idx on public.asis_mensajes (conversacion_id, created_at);

create table if not exists public.asis_faq (
  id text primary key,
  pregunta text not null,
  claves text[] not null default '{}',
  respuesta text not null,
  activa boolean not null default true,
  orden int not null default 100,
  updated_at timestamptz not null default now()
);

create table if not exists public.asis_ajustes (
  clave text primary key,
  valor text,
  descripcion text
);

alter table public.asis_conversaciones enable row level security;
alter table public.asis_mensajes enable row level security;
alter table public.asis_faq enable row level security;
alter table public.asis_ajustes enable row level security;

insert into public.asis_ajustes (clave, valor, descripcion) values
  ('ig_modo', '1', 'Instagram @cire_ar: 0 apagado, 1 prueba (solo palabra de prueba o usuarios de la lista), 2 todos'),
  ('wa_modo', '0', 'WhatsApp: 0 apagado, 1 prueba (teléfonos de la lista), 2 todos'),
  ('palabra_prueba', 'PRUEBACIRE', 'Palabra que pone una conversación de Instagram en modo prueba'),
  ('ig_prueba_usuarios', '', 'Usuarios de Instagram en modo prueba, separados por coma'),
  ('wa_prueba_telefonos', '', 'Teléfonos de WhatsApp en modo prueba (formato 549...), separados por coma'),
  ('espera_otro_minutos', '2', 'Minutos que espera antes del primer mensaje, por si contesta ManyChat o el equipo'),
  ('silencio_humano_horas', '72', 'Horas que se calla en una conversación después de que contestó una persona del equipo')
on conflict (clave) do nothing;

insert into public.asis_faq (id, pregunta, claves, respuesta, orden) values
  ('que_es_cire', '¿Qué es CIRE? ¿Quiénes son?', array['que es cire', 'quienes son', 'que hacen', 'a que se dedican', 'son una inmobiliaria', 'son inmobiliaria']::text[], 'CIRE compra propiedades en Capital Federal, sobre todo las que tienen alguna complicación: herencias, deudas, mucha obra o apuro por vender. Las compramos como están, hacemos la obra y las volvemos a vender. Compramos con un equipo de inversores, por eso podemos ofertar en dólares.', 10),
  ('precio_oferta', '¿Cuánto me pagan? ¿Cuánto vale mi propiedad?', array['cuanto (me )?(pagan|pagarian|ofrecen|darian|dan)', 'cuanto vale', 'cuanto sale', 'que precio', 'precio', 'valor', 'tasacion', 'tasar', 'cotiz']::text[], 'La oferta la hacemos después de ver la propiedad, porque el estado real cambia los números. Te llega por escrito, en dólares y dentro de las 48 horas de la visita. Por eso primero te hago estas preguntas: con eso Mati ya sabe si vale la pena ir a verla.', 20),
  ('menos_que_mercado', '¿Pagan menos que el precio de mercado?', array['menos que (el )?(mercado|lo que vale)', 'precio de mercado', 'regalar', 'malvender', 'por debajo', 'muy bajo', 'ofertas bajas']::text[], 'Sí, compramos con descuento: asumimos el riesgo, la obra y los trámites, y a cambio te damos rapidez y certeza. Si tu propiedad está en buen estado, con los papeles en orden y podés esperar meses, probablemente te convenga más publicarla.', 30),
  ('comision', '¿Cobran comisión?', array['comision', 'cobran algo', 'cuanto cobran', 'honorarios', 'tengo que pagar algo', 'me cobran']::text[], 'No. Somos compradores directos, no intermediarios: de nuestro lado no hay comisión inmobiliaria. El precio que acordamos es el que se paga. Los gastos de escritura e impuestos se reparten como dice la ley y quedan detallados en la oferta.', 40),
  ('dolares', '¿Pagan en dólares? ¿Cómo pagan?', array['dolar', 'dolares', 'usd', 'en pesos', 'forma de pago', 'como pagan', 'al contado', 'contado', 'efectivo', 'financiad', 'cuotas']::text[], 'Sí, la oferta es en dólares y queda por escrito, con el precio, la forma de pago y los plazos. Los detalles de cada operación los vemos en la oferta.', 50),
  ('plazos', '¿Cuánto tardan? ¿Cuándo me pagan?', array['cuanto (tardan|demora|tiempo)', 'en cuanto tiempo', 'que tan rapido', 'cuando (me )?pagan', 'cuando escritur', 'plazo']::text[], 'Si el caso aplica, coordinamos la visita y la oferta te llega por escrito dentro de las 48 horas. Lo que más define cuándo se escritura son los papeles: con todo en orden se puede ir rápido. Los tiempos de cada caso los charlás con Mati.', 60),
  ('visita', '¿La visita tiene costo? ¿Cómo sigue?', array['visita', 'vienen a ver', 'cuando vienen', 'tiene costo', 'es gratis', 'sin cargo', 'como sigue', 'proximo paso', 'como es el proceso', 'como funciona']::text[], 'La visita es sin cargo y sin compromiso. El camino es: estas preguntas, una llamada corta con Mati, la visita si aplica y la oferta escrita dentro de las 48 horas.', 70),
  ('zonas', '¿Compran en provincia? ¿En qué barrios?', array['provincia', 'gba', 'conurbano', 'zona (norte|sur|oeste)', 'fuera de (caba|capital)', 'que barrios', 'en que zona', 'compran en', 'la plata', 'tigre', 'pilar', 'quilmes', 'moron', 'lanus', 'avellaneda']::text[], 'Compramos solo en Capital Federal, en la mayoría de los barrios. Fuera de CABA, por ahora no.', 80),
  ('que_compran', '¿Qué tipo de propiedades compran?', array['que (tipo de )?propiedades', 'que compran', 'compran (casas|ph|departamentos|deptos|locales|lotes|terrenos)', 'compran cualquier']::text[], 'Departamentos, PH y casas en Capital Federal, sobre todo los que el mercado tradicional rechaza: herencias, deudas o embargos, mucha obra o dueños que necesitan vender rápido. Locales y lotes los miramos caso por caso.', 90),
  ('arreglos', '¿Tengo que arreglarla antes de vender?', array['arreglar', 'reparar', 'refaccionar', 'pintar', 'como esta', 'en el estado', 'mal estado', 'humedad', 'esta destruid']::text[], 'No. La compramos como está: no te pedimos que pintes ni que arregles humedades o instalaciones. La obra la hacemos nosotros y ya está considerada en la oferta.', 100),
  ('herencia_declaratoria', '¿Puedo vender si todavía no hay declaratoria de herederos?', array['declaratoria', 'sin declaratoria', 'sucesion (abierta|sin terminar|en tramite)', 'no terminamos la sucesion']::text[], 'Para comprar necesitamos la declaratoria de herederos y que vendan todos los herederos, o una resolución judicial que lo permita. Si todavía no llegaron a esa etapa, igual seguí con las preguntas: Mati te orienta sobre cómo avanzar.', 110),
  ('herencia_desacuerdo', '¿Qué pasa si un heredero o dueño no quiere vender?', array['(un|uno de los|mi) (hermano|hermana|heredero|socio|ex) no quiere', 'no estan (todos )?de acuerdo', 'no se ponen de acuerdo', 'no quiere vender']::text[], 'Para vender tienen que estar de acuerdo todos los dueños. Muchas veces el desacuerdo es por el precio o por los tiempos, y una oferta concreta, por escrito y en dólares, ayuda a ordenar la charla familiar.', 120),
  ('deudas_embargo', '¿Compran con deudas o embargo?', array['embarg', 'inhibi', 'deuda', 'debe (expensas|abl)', 'expensas atrasadas', 'hipoteca', 'se descuenta']::text[], 'Sí, analizamos cada caso. En general la operación se arma para cancelar las deudas con parte del precio, así la propiedad se escritura libre. El embargo lo revisan nuestros abogados antes de ofertar.', 130),
  ('ocupada', '¿Compran propiedades ocupadas?', array['ocupad', 'intrus', 'usurp', 'inquilino que no se va', 'no se quiere ir']::text[], 'No compramos propiedades ocupadas por alguien que no se quiere ir. Si la persona se va sin problema o la situación cambia, la miramos.', 140),
  ('documentos', '¿Qué papeles necesito?', array['papeles', 'documentacion', 'documentos', 'que necesito', 'que hace falta', 'escritura']::text[], 'Lo básico es la escritura, el DNI de todos los titulares y las últimas boletas de ABL, AySA y expensas. Si es una herencia, la declaratoria de herederos. Si falta algo, no frena la primera charla: Mati te dice qué pedir y dónde.', 150),
  ('familiar', '¿Puedo consultar yo por la casa de mis padres?', array['mis (padres|viejos|abuelos)', 'de mi (mama|papa|madre|padre|abuela|abuelo)', 'no esta a mi nombre', 'consultar por un familiar']::text[], 'Sí, podés consultar vos. Para vender tienen que firmar los titulares, así que si el caso avanza vemos cómo sumarlos. Para esta primera charla no hace falta que estén.', 160),
  ('publicada_no_vende', 'La tengo publicada hace meses y no se vende', array['no se vende', 'no la venden', 'no llegan ofertas', 'hace (meses|un ano) (que )?(esta )?publicada', 'nadie (la )?(llama|consulta)']::text[], 'Te damos dos caminos: te la compramos nosotros o la vendemos con pauta y video, en exclusiva. En la visita miramos la propiedad, el precio y cómo se está mostrando, y elegís lo que más te sirva.', 170),
  ('inmobiliaria_comision', 'Soy inmobiliaria: ¿respetan mi comisión?', array['soy (inmobiliaria|corredor|martillero|colega|broker)', 'respetan (mi|la) comision', 'comision (compartida|del colega)', 'les acerco', 'tengo un cliente']::text[], 'Sí. Si nos traés la propiedad de un cliente, respetamos tu comisión y lo dejamos claro desde la primera charla. No necesitás exclusiva, pero sí que el dueño esté al tanto y quiera vender.', 180),
  ('confianza', '¿Cómo sé que es serio? ¿No es una estafa?', array['estafa', 'es serio', 'es real', 'confiar', 'chanta', 'truch', 'verso', 'son reales']::text[], 'Entiendo la duda. Para analizar o visitar tu propiedad no te vamos a pedir plata. Todo lo que acordemos queda por escrito y se firma en escribanía. Nuestros canales son @cire_ar y cireinmobiliaria.com.', 190),
  ('es_bot', '¿Sos un bot? ¿Sos Mati?', array['sos (un )?(bot|robot|maquina|ia|inteligencia)', 'es (un )?(bot|automatico)', 'sos mati', 'sos matias', 'hablo con (una )?persona']::text[], 'Soy el asistente automático de CIRE, no Mati. Mati ve todo lo que charlamos y, si tu caso aplica, te escribe él.', 200),
  ('alquiler', '¿Alquilan? ¿Puedo alquilar?', array['alquil', 'alquiler']::text[], 'No, no alquilamos: compramos y vendemos propiedades.', 210)
on conflict (id) do nothing;

-- Cada minuto: lee y contesta los mensajes directos de Instagram (la función sale enseguida si ig_modo = 0)
select cron.unschedule('crm-asistente') where exists (select 1 from cron.job where jobname = 'crm-asistente');
select cron.schedule('crm-asistente', '* * * * *', $$select net.http_post(url:='https://dhbyfrjkeecuvlkqlbne.supabase.co/functions/v1/crm-asistente', headers:=jsonb_build_object('Content-Type','application/json','x-agenda-token',public.crm_secreto('agenda_token')), body:='{}'::jsonb, timeout_milliseconds:=55000)$$);
