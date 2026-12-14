-- Proceso comercial del avatar inversor (Doc "Proceso comercial del avatar inversor", 13/12/2026).
-- 1) inv_leads guarda las respuestas nuevas del formulario (datos jsonb) y las pasa al perfil inversor del CRM.
-- 2) Avatar inversor I1 a I4 y semáforo pre-calculado desde el formulario (Mati lo confirma en la llamada).
-- 3) Etapas nuevas en Inversores: intentando_contactar, lista_espera, nutricion. Tiempo máximo por etapa (responsable Mati).
-- 4) Guiones de WhatsApp por avatar inversor, objeciones, mensajes de lista de espera y carril de nutrición NI.
-- 5) Nutrición automática también para inversores que terminan su secuencia sin responder (carril NI).
-- 6) Se apaga la secuencia de mails de inversores (las conversaciones van por WhatsApp) y se corrige su texto:
--    el link apuntaba a cireinversores.org, que hoy no es de CIRE, y prometía "salida máxima de 90 días".
-- No borra datos. No manda mensajes: todo envío lo hace Mati desde su WhatsApp.

-- ── 1: respuestas nuevas del formulario ─────────────────────────────────
alter table inv_leads add column if not exists datos jsonb not null default '{}'::jsonb;

-- ── 2: avatar y semáforo ────────────────────────────────────────────────
alter table crm_relations drop constraint if exists crm_relations_avatar_check;
alter table crm_relations add constraint crm_relations_avatar_check
  check (avatar is null or avatar in ('A1','A2','A3','A4','A5','A6','I1','I2','I3','I4'));
alter table crm_relations drop constraint if exists crm_relations_carril_check;
alter table crm_relations add constraint crm_relations_carril_check
  check (carril is null or carril in ('N1','N2','N3','N4','N5','NI','R','archivo'));

-- I4: colega que trae clientes (referidor). I3: invierte por un grupo, empresa o tercero. I2: primera inversión o ticket chico. I1: el resto con capital.
create or replace function crm_avatar_inversor(d jsonb) returns text language sql immutable as $$
  select case
    when coalesce(d->>'decision', '') ~* '(asesor|inmobiliari|traigo clientes|colega)' then 'I4'
    when coalesce(d->>'decision', '') ~* '(tercero|grupo|empresa|family|sociedad)' then 'I3'
    when coalesce(d->>'experiencia', '') ~* '(primera|sin experiencia)'
      or coalesce(d->>'capital', '') ~* '(menos de|10k|20k - 50k|10\.000|20\.000)' then 'I2'
    when coalesce(d->>'capital', '') <> '' then 'I1'
    else null end
$$;

-- Semáforo con lo que contestó en el formulario. Rojo con un criterio en rojo; verde con todos en verde; si no, amarillo.
-- Sin datos (anuncios de Meta, guía PDF) queda sin semáforo: se califica en la llamada.
create or replace function crm_semaforo_inversor(d jsonb) returns text language sql immutable as $$
  select case
    when coalesce(d->>'capital', '') = '' and coalesce(d->>'disponibilidad', '') = '' then null
    when coalesce(d->>'capital', '') ~* 'menos de'
      or coalesce(d->>'plazo_inmoviliza', '') ~* 'menos de 6'
      or coalesce(d->>'si_se_estira', '') ~* 'no puedo'
      or coalesce(d->>'contrato_a_su_nombre', '') ~* '^no' then 'rojo'
    when coalesce(d->>'capital', '') ~* '(20k|50k|100k|200k)'
      and coalesce(d->>'disponibilidad', '') ~* '(ahora|menos de 30)'
      and coalesce(d->>'plazo_inmoviliza', '') ~* '12 meses o m'
      and coalesce(d->>'si_se_estira', '') ~* 'puedo esperar'
      and coalesce(d->>'contrato_a_su_nombre', '') ~* '^s[ií]' then 'verde'
    else 'amarillo' end
$$;

-- El formulario carga el lead en inv_leads y este disparador lo pasa al CRM al instante.
create or replace function public.trg_inv_lead_to_crm() returns trigger language plpgsql security definer set search_path = public as $$
declare v_id uuid; d jsonb;
begin
  v_id := crm_upsert_contact(new.nombre, new.email, new.telefono);
  d := jsonb_strip_nulls(jsonb_build_object(
    'capital', nullif(new.capital, ''), 'condicion_fiscal', nullif(new.perfil, ''), 'experiencia', nullif(new.experiencia, ''),
    'plazo', nullif(new.plazo, ''), 'objetivo', new.objetivo, 'decision', new.decision,
    'ciudad', new.ciudad, 'score', new.score, 'fuente', new.fuente)) || coalesce(new.datos, '{}'::jsonb);
  insert into crm_contact_profiles (contact_id, perfil, datos)
  values (v_id, 'inversor', d)
  on conflict (contact_id, perfil) do update set datos = crm_contact_profiles.datos || excluded.datos, updated_at = now();
  insert into crm_relations (contact_id, unidad, embudo, responsable, origen, semaforo, created_at)
  values (v_id, 'desarrolladora', 'inversores', 'mati', coalesce(new.origen_importacion, 'cireinversores.com'), crm_semaforo_inversor(d), new.created_at)
  on conflict (contact_id, unidad, embudo) do update set updated_at = now(),
    semaforo = coalesce(crm_relations.semaforo, excluded.semaforo);
  insert into crm_activities (contact_id, unidad, tipo, detalle, created_at)
  values (v_id, 'desarrolladora', case when new.origen_importacion is null then 'formulario_web' else 'importado' end,
    jsonb_strip_nulls(jsonb_build_object('landing','cireinversores.com','tipo_lead',new.tipo_lead,'lead_id',new.id,'fuente',new.origen_importacion,
      'semaforo', crm_semaforo_inversor(d))), new.created_at);
  return new;
end $$;

-- El avatar se asigna al crear la oportunidad (vendedores ya lo hacía; ahora también inversores)
create or replace function trg_rel_avatar() returns trigger language plpgsql security definer set search_path = public as $$
declare d jsonb;
begin
  if new.avatar is null and not new.avatar_manual then
    if new.embudo = 'vendedores_motivados' then
      select p.datos into d from crm_contact_profiles p where p.contact_id = new.contact_id and p.perfil = 'vendedor_motivado';
      new.avatar := crm_avatar_sugerido(coalesce(d, '{}'::jsonb), new.origen);
    elsif new.embudo = 'inversores' then
      select p.datos into d from crm_contact_profiles p where p.contact_id = new.contact_id and p.perfil = 'inversor';
      new.avatar := crm_avatar_inversor(coalesce(d, '{}'::jsonb));
    end if;
  end if;
  return new;
end $$;

create or replace function trg_perfil_avatar() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.perfil = 'vendedor_motivado' then
    update crm_relations r set avatar = crm_avatar_sugerido(new.datos, r.origen)
     where r.contact_id = new.contact_id and r.embudo = 'vendedores_motivados' and r.avatar is null and not r.avatar_manual
       and crm_avatar_sugerido(new.datos, r.origen) is not null;
  elsif new.perfil = 'inversor' then
    update crm_relations r set avatar = crm_avatar_inversor(new.datos)
     where r.contact_id = new.contact_id and r.embudo = 'inversores' and r.avatar is null and not r.avatar_manual
       and crm_avatar_inversor(new.datos) is not null;
  end if;
  return new;
end $$;

-- Avatar de los inversores que ya están en la base (los de Meta quedan sin avatar: se define en la llamada)
update crm_relations r set avatar = crm_avatar_inversor(p.datos)
from crm_contact_profiles p
where p.contact_id = r.contact_id and p.perfil = 'inversor' and r.embudo = 'inversores' and r.avatar is null and not r.avatar_manual
  and crm_avatar_inversor(p.datos) is not null;

-- ── 3: tiempo máximo por etapa en Inversores (los lleva Mati) ───────────
insert into crm_etapas_sla (embudo, etapa, cantidad, unidad_tiempo, responsable, sale_cuando) values
  ('inversores','nuevo',120,'min_laborales','mati','Primer WhatsApp de su avatar y llamada'),
  ('inversores','intentando_contactar',72,'horas','mati','Responde (Contactado) o 3 intentos sin respuesta (Nutrición)'),
  ('inversores','contactado',48,'horas','mati','Llamada de 15 minutos hecha y semáforo puesto'),
  ('inversores','lista_espera',90,'dias','mati','Chequeo trimestral: ¿sigue con el capital y el mismo plazo?'),
  ('inversores','interesado',72,'horas','mati','Responde al brief: Reunión o vuelve a Lista de espera'),
  ('inversores','reunion',7,'dias','mati','Reunión y visita hechas, monto definido'),
  ('inversores','comprometido',14,'dias','mati','Contrato de desarrollo y mutuo firmados, capital transferido')
on conflict (embudo, etapa) do update set cantidad = excluded.cantidad, unidad_tiempo = excluded.unidad_tiempo, responsable = excluded.responsable, sale_cuando = excluded.sale_cuando;

-- ── 5: carril NI (inversores) ───────────────────────────────────────────
create or replace function crm_nutricion_dias(carril text) returns integer[] language sql immutable as $$
  select case carril
    when 'N1' then array[7,21,45,75,105,135,165]
    when 'N2' then array[15,30,45,60,90,120,150,180]
    when 'N3' then array[15,30,45,60,75,90,120,150,180]
    when 'N4' then array[0,2,5,10,20,30,60,90,120,150,180]
    when 'N5' then array[15,30,60,90]
    when 'NI' then array[15,45,90,135,180]
    else array[]::integer[] end
$$;

create or replace function crm_a_nutricion(p_relation uuid, p_carril text, p_motivo text default null) returns void language plpgsql security definer set search_path = public as $$
declare r crm_relations;
begin
  select * into r from crm_relations where id = p_relation;
  if r.id is null then raise exception 'Oportunidad no encontrada'; end if;
  if not (crm_opera(r.unidad) or auth.role() = 'service_role') then raise exception 'No operás esa unidad'; end if;
  if p_carril not in ('N1','N2','N3','N4','N5','NI','R','archivo') then raise exception 'Carril desconocido'; end if;
  update crm_relations set etapa = 'nutricion', estado = 'prospecto', carril = p_carril, carril_desde = now(), toques_hechos = 0,
    proximo_paso = 'Toque de nutrición (' || p_carril || ')', proximo_paso_fecha = crm_proximo_toque(p_carril, now(), 0), updated_at = now()
   where id = p_relation;
  update crm_tareas set hecha = true, hecha_at = now() where relation_id = p_relation and not hecha;
  update crm_inscripciones set estado = 'baja', motivo_fin = 'Pasó a nutrición por WhatsApp' where relation_id = p_relation and estado in ('activa','pausada_humano');
  insert into crm_activities (contact_id, unidad, tipo, autor, detalle)
  values (r.contact_id, r.unidad, 'nutricion', coalesce(crm_clave_yo(), 'sistema'), jsonb_build_object('carril', p_carril, 'motivo', p_motivo, 'etapa_previa', r.etapa));
end $$;

-- Los que terminaron la secuencia de su avatar sin responder pasan solos a nutrición:
-- vendedores a N1 (o a la red si son A6) e inversores a NI (los colegas I4 a la red).
create or replace function crm_nutricion_automatica() returns integer language plpgsql security definer set search_path = public as $$
declare x record; n integer := 0;
begin
  for x in
    with ult as (select grupo, max(dia) as d, max(paso) as p from crm_guiones_wa where tipo = 'secuencia' group by grupo)
    select r.id,
           case when r.embudo = 'inversores' then (case when r.avatar = 'I4' then 'R' else 'NI' end)
                when r.avatar = 'A6' then 'R' else 'N1' end as carril,
           case when r.secuencia_paso >= 99 then 'Sin respuesta al barrido en 72 h' else 'Terminó la secuencia de su avatar sin respuesta' end as motivo
      from crm_relations r
      left join ult u on u.grupo = coalesce(r.avatar, case when r.embudo = 'inversores' then 'I1' else 'GEN' end)
     where r.embudo in ('vendedores_motivados','inversores') and r.etapa = 'intentando_contactar' and r.estado <> 'descartado' and r.secuencia_desde is not null
       and ((r.secuencia_paso >= 99 and r.secuencia_desde < now() - interval '72 hours')
         or (r.secuencia_paso < 99 and u.p is not null and r.secuencia_paso > u.p and r.secuencia_desde < now() - make_interval(days => u.d + 1)))
       and not exists (select 1 from crm_mensajes m where m.contact_id = r.contact_id and m.direccion = 'entrante' and m.created_at > r.secuencia_desde)
  loop
    perform crm_a_nutricion(x.id, x.carril, x.motivo);
    n := n + 1;
  end loop;
  return n;
end $$;
revoke all on function crm_nutricion_automatica() from public, anon, authenticated;
grant execute on function crm_nutricion_automatica() to service_role;

-- ── 4: guiones de WhatsApp del avatar inversor (escritos por Claude el 13/12; Mati los revisa antes de publicar) ──
-- Sin números de rentabilidad por escrito antes de la llamada.
insert into crm_guiones_wa (id, grupo, tipo, paso, dia, llamada, texto, nota) values
  ('I1-0','I1','secuencia',0,0,true,'Hola {nombre}, soy Mati Larrea, arquitecto, de CIRE. Vi que dejaste tus datos para invertir. Te cuento en una línea cómo trabajamos: compramos propiedades con problemas en CABA, las reformamos y las vendemos, y vos participás con contrato y respaldo. ¿Te llamo 15 minutos hoy o mañana?',null),
  ('I1-1','I1','secuencia',1,1,false,'{nombre}, ¿pudiste ver mi mensaje? Decime qué horario te queda cómodo y te llamo.',null),
  ('I1-2','I1','secuencia',2,3,true,'Último mensaje para no llenarte el chat. Cuando quieras retomarlo, respondeme acá y lo vemos.',null),
  ('I2-0','I2','secuencia',0,0,true,'Hola {nombre}, soy Mati Larrea, de CIRE. Gracias por escribirnos. Antes de hablar de números te mando la guía corta con las 3 preguntas que tenemos que responder juntos: {link:guia_inversores}. ¿La leés y te llamo 15 minutos?',null),
  ('I2-1','I2','secuencia',1,1,false,'{nombre}, ¿pudiste ver la guía? Si algo no se entiende, es justo lo que hablamos en la llamada. Decime un horario.',null),
  ('I2-2','I2','secuencia',2,3,true,'Último mensaje para no llenarte el chat. Cuando quieras retomarlo, respondeme acá y lo vemos.',null),
  ('I3-0','I3','secuencia',0,0,true,'Hola {nombre}, soy Mati Larrea, de CIRE. Vi que invertís por un grupo. Trabajamos operaciones de 6 a 12 meses en CABA y buscamos socios para varias por año, no para una. ¿Armamos una llamada de 20 minutos con quien decide?',null),
  ('I3-1','I3','secuencia',1,1,false,'{nombre}, ¿pudiste ver mi mensaje? Decime qué día les queda cómodo y armamos la llamada con todos.',null),
  ('I3-2','I3','secuencia',2,3,true,'Último mensaje para no llenarte el chat. Cuando quieran retomarlo, respondeme acá y lo vemos.',null),
  ('I4-0','I4','secuencia',0,0,true,'Hola {nombre}, soy Mati Larrea, de CIRE. Si tenés clientes con capital buscando dónde ponerlo, tenemos operaciones concretas y reconocemos la gestión a quien los trae. ¿Te llamo y te cuento cómo lo hacemos?',null),
  ('I4-1','I4','secuencia',1,2,false,'{nombre}, ¿pudiste ver mi mensaje? Decime un horario y te cuento en 10 minutos.',null),
  ('INV-ob1','INV','objecion',0,0,false,'Depende de cada operación. Te mando el escenario proyectado de una concreta, con sus supuestos y sus riesgos, y lo mirás vos.','Si pregunta cuánto rinde'),
  ('INV-ob2','INV','objecion',1,0,false,'No hay rentabilidad garantizada. Lo que sí queda escrito es el respaldo de tu capital y qué pasa si algo se estira.','Si pregunta si está garantizado'),
  ('INV-ob3','INV','objecion',2,0,false,'Está previsto en el contrato. El modelo está armado para que no me convenga estirar la obra.','Si pregunta qué pasa si la obra se estira'),
  ('INV-ob4','INV','objecion',3,0,false,'Hay operaciones desde USD 20.000. Si es menos, te aviso cuando armemos algo que te sirva.','Si dice que tiene poco capital'),
  ('INV-ob5','INV','objecion',4,0,false,'Perfecto. Armemos la llamada con los dos así escuchan lo mismo.','Si decide con la pareja o un socio'),
  ('INV-le1','INV','nutricion',0,0,false,'{nombre}, tengo una operación en {barrio}, {plazo} meses, ticket desde {monto}. ¿Te paso el análisis con el escenario proyectado?','Lista de espera: hay operación (mandar en 24 h)'),
  ('INV-le2','INV','nutricion',1,0,false,'{nombre}, te comparto cómo viene la obra este mes: {link:avance_obra}. Si algo se atrasó, te lo cuento ahí también.','Lista de espera: avance mensual de obra'),
  ('INV-le3','INV','nutricion',2,0,false,'{nombre}, ¿seguís con el capital disponible y el mismo plazo? Así te tengo en cuenta para la próxima.','Lista de espera: chequeo cada 90 días'),
  ('NI-1','NI','nutricion',1,1,false,'{nombre}, te cuento cómo terminó una de nuestras operaciones, con lo que salió bien y lo que no: {link:caso_inversor}.',null),
  ('NI-2','NI','nutricion',2,2,false,'{nombre}, una pregunta corta: ¿qué te frena hoy para invertir en algo así?',null),
  ('NI-3','NI','nutricion',3,3,false,'{nombre}, te dejo un video corto sobre cómo se protege el capital del inversor en nuestras operaciones: {link:video_inversor}.',null),
  ('NI-4','NI','nutricion',4,4,false,'{nombre}, estoy armando la próxima operación. ¿Querés que te avise cuando esté?',null),
  ('NI-5','NI','nutricion',5,5,false,'{nombre}, ¿te sigo escribiendo o preferís que no? Cualquiera de las dos está perfecto.',null)
on conflict (id) do nothing;

insert into crm_material (clave, titulo, url, nota) values
  ('guia_inversores', 'Guía para inversores (PDF de la landing)', 'https://cireinversores.com/guia-fix-and-flip-caba.pdf', 'La misma que descarga el formulario de salida'),
  ('avance_obra', 'Avance mensual de la obra en curso', null, 'Link a fotos o video del mes (hoy Benito Juárez)'),
  ('caso_inversor', 'Caso cerrado contado entero', null, 'Con lo que salió bien y lo que salió mal'),
  ('video_inversor', 'Video: cómo se protege al inversor', null, 'Propiedad o mutuo más contrato de desarrollo')
on conflict (clave) do nothing;

-- ── 6: secuencia de mails de inversores apagada y corregida ─────────────
update crm_secuencias set activa = false,
  pasos = (select jsonb_agg(
             jsonb_set(p, '{cuerpo}', to_jsonb(replace(replace(p->>'cuerpo',
               'https://cireinversores.org/', 'https://cireinversores.com/'),
               ' con salida máxima de 90 días', ''))))
           from jsonb_array_elements(pasos) p)
where id = 'inversores';
