-- Procesos comerciales de captación (manual "Procesos comerciales CRM CIRE", 13/12/2026). Cambios 1 a 8 y parte del 11 y 14.
-- 1) Etapas nuevas en Vendedores motivados: intentando_contactar, reunion_familiar, propuesta_exclusiva, nutricion (con carril y próximo toque).
-- 2) Avatar A1 a A6 en la oportunidad, asignado solo desde la situación del formulario, el ángulo o quién carga, y editable.
-- 3) Tiempo máximo por etapa (crm_etapas_sla) y vista de vencimientos; las tareas rojas y el aviso a Mati los arma crm-automatizaciones.
-- 4) Secuencias por avatar como WhatsApp asistido desde la Tanda (crm_guiones_wa); se apaga la secuencia de mails de vendedores.
-- 5) Nutrición en 5 carriles + red + archivo, y la baja (opt-out) en el contacto.
-- 6) Rutina 5+5+5: las gestiones llevan detalle.rutina = oferta | recontacto | frio; crm_rutina() las cuenta.
-- 7) Lista del barrido único de los vendedores que quedaron en "Nuevo" (25 por día hábil desde el 18/01/2027).
-- 8) Rangos de sonda por zona y tipo (crm_sondas_rangos) que Mati carga cada lunes, y material para los mensajes (crm_material).
-- No borra datos. No manda mensajes: todo envío lo hace una persona desde su WhatsApp.

-- ── 1, 2, 5: columnas nuevas ─────────────────────────────────────────────
alter table crm_relations add column if not exists avatar text;
alter table crm_relations add column if not exists avatar_manual boolean not null default false;
alter table crm_relations add column if not exists carril text;
alter table crm_relations add column if not exists carril_desde timestamptz;
alter table crm_relations add column if not exists toques_hechos integer not null default 0;
alter table crm_relations add column if not exists secuencia_paso integer not null default 0;
alter table crm_relations add column if not exists secuencia_desde timestamptz;
alter table crm_relations drop constraint if exists crm_relations_avatar_check;
alter table crm_relations add constraint crm_relations_avatar_check check (avatar is null or avatar in ('A1','A2','A3','A4','A5','A6'));
alter table crm_relations drop constraint if exists crm_relations_carril_check;
alter table crm_relations add constraint crm_relations_carril_check check (carril is null or carril in ('N1','N2','N3','N4','N5','R','archivo'));
alter table crm_contacts add column if not exists baja_at timestamptz; -- pidió que no le escribamos más (BAJA), por ningún canal

-- Fecha desde la que corren los tiempos máximos por etapa (AAAAMMDD). Lo anterior lo limpia el barrido.
insert into crm_parametros (clave, valor, descripcion) values
  ('sla_desde', 20270118, 'Desde qué fecha (AAAAMMDD) las etapas vencidas generan tarea roja y aviso a Mati. Antes de esa fecha no se avisa nada.')
on conflict (clave) do nothing;

-- ── 3: tiempo máximo por etapa ──────────────────────────────────────────
create table if not exists crm_etapas_sla (
  embudo text not null,
  etapa text not null,
  cantidad numeric not null,
  unidad_tiempo text not null check (unidad_tiempo in ('min_laborales','horas','dias','habiles')),
  responsable text not null default 'captador' check (responsable in ('captador','mati')),
  sale_cuando text,
  primary key (embudo, etapa)
);
alter table crm_etapas_sla enable row level security;
drop policy if exists "lectura usuarios activos" on crm_etapas_sla;
create policy "lectura usuarios activos" on crm_etapas_sla for select to authenticated using (crm_activo());
drop policy if exists "sla: admin" on crm_etapas_sla;
create policy "sla: admin" on crm_etapas_sla for all to authenticated using (crm_es_admin()) with check (crm_es_admin());

insert into crm_etapas_sla (embudo, etapa, cantidad, unidad_tiempo, responsable, sale_cuando) values
  ('vendedores_motivados','nuevo',5,'min_laborales','captador','Primer WhatsApp y llamada'),
  ('vendedores_motivados','intentando_contactar',72,'horas','captador','Responde (Contactado) o 3 intentos sin respuesta (Nutrición fría)'),
  ('vendedores_motivados','contactado',48,'horas','captador','Guion de descubrimiento completo con semáforo'),
  ('vendedores_motivados','descubrimiento',5,'habiles','captador','Semáforo cerrado: verde Calificado, amarillo Nutrición, rojo Descarte o abogado'),
  ('vendedores_motivados','reunion_familiar',14,'dias','captador','Charla hecha con quien decide'),
  ('vendedores_motivados','calificado',48,'horas','captador','Visita agendada'),
  ('vendedores_motivados','visita',72,'horas','mati','Bifurcación cargada: oferta, exclusiva, abogado o nutrición'),
  ('vendedores_motivados','oferta_enviada',48,'horas','mati','Acepta, contraoferta o rechaza (propuesta de exclusiva)'),
  ('vendedores_motivados','propuesta_exclusiva',7,'dias','mati','Autorización firmada o Nutrición'),
  ('vendedores_motivados','negociacion',5,'habiles','mati','Acuerdo dentro de la oferta máxima, o se suelta'),
  ('vendedores_motivados','reserva',90,'dias','mati','Escritura firmada')
on conflict (embudo, etapa) do update set cantidad = excluded.cantidad, unidad_tiempo = excluded.unidad_tiempo, responsable = excluded.responsable, sale_cuando = excluded.sale_cuando;

-- Día hábil: lunes a viernes que no sea feriado
create or replace function crm_es_habil(d date) returns boolean language sql stable set search_path = public as $$
  select extract(isodow from d) < 6 and not exists (select 1 from crm_feriados f where f.fecha = d)
$$;

-- Suma días hábiles manteniendo la hora
create or replace function crm_sumar_habiles(desde timestamptz, dias integer) returns timestamptz language plpgsql stable set search_path = public as $$
declare t timestamptz := desde; n integer := 0;
begin
  while n < dias loop
    t := t + interval '1 day';
    if crm_es_habil((t at time zone 'America/Argentina/Buenos_Aires')::date) then n := n + 1; end if;
  end loop;
  return t;
end $$;

-- Minutos laborales (9 a 18, días hábiles, hora de Buenos Aires): fuera de horario arranca a las 9 del próximo hábil
create or replace function crm_sumar_min_laborales(desde timestamptz, minutos numeric) returns timestamptz language plpgsql stable set search_path = public as $$
declare l timestamp := desde at time zone 'America/Argentina/Buenos_Aires';
begin
  if not crm_es_habil(l::date) or l::time >= time '18:00' then
    l := l::date + 1 + time '09:00';
    while not crm_es_habil(l::date) loop l := l + interval '1 day'; end loop;
  elsif l::time < time '09:00' then
    l := l::date + time '09:00';
  end if;
  return (l + make_interval(mins => minutos::int)) at time zone 'America/Argentina/Buenos_Aires';
end $$;

create or replace function crm_sumar_tiempo(desde timestamptz, cantidad numeric, unidad text) returns timestamptz language sql stable set search_path = public as $$
  select case unidad
    when 'min_laborales' then crm_sumar_min_laborales(desde, cantidad)
    when 'horas' then desde + make_interval(hours => cantidad::int)
    when 'dias' then desde + make_interval(days => cantidad::int)
    when 'habiles' then crm_sumar_habiles(desde, cantidad::int)
  end
$$;

-- Vencimiento de la etapa actual. vence2 = segundo vencimiento (otro período igual): ahí se avisa a Mati.
create or replace view crm_vista_sla with (security_invoker = true) as
select r.id as relation_id, r.contact_id, r.unidad, r.embudo, r.etapa, r.etapa_desde, r.responsable,
  s.responsable as responsable_sla, s.sale_cuando, v.vence,
  crm_sumar_tiempo(v.vence, s.cantidad, s.unidad_tiempo) as vence2,
  now() > v.vence as vencida,
  now() > crm_sumar_tiempo(v.vence, s.cantidad, s.unidad_tiempo) as vencida2
from crm_relations r
join crm_etapas_sla s on s.embudo = r.embudo and s.etapa = r.etapa
cross join lateral (select crm_sumar_tiempo(coalesce(r.etapa_desde, r.created_at), s.cantidad, s.unidad_tiempo) as vence) v
where r.estado <> 'descartado';

-- ── 2: avatar ───────────────────────────────────────────────────────────
-- Solo con lo que dijo el formulario, el anuncio o el bot. "Otra situación compleja" no es un avatar: se reclasifica en el descubrimiento.
create or replace function crm_avatar_sugerido(d jsonb, origen text) returns text language sql immutable as $$
  select case
    when coalesce(d->>'quien_carga', '') = 'inmobiliaria' then 'A6'
    when concat_ws(' ', d->>'angulo', d->>'situacion', origen) ~* '(casa de (tus|mis) viejos|mis padres|propietario mayor)' then 'A2'
    when coalesce(d->>'situacion', '') ~* '(hered|herenc|suces)' then 'A1'
    when coalesce(d->>'situacion', '') ~* '(legal|deuda|embarg|vender r[aá]pido|urgen)' then 'A3'
    when concat_ws(' ', d->>'angulo', origen) ~* '48 ?h' then 'A3'
    when coalesce(d->>'situacion', '') ~* '(mal estado|mucha obra|deterior)' then 'A4'
    when coalesce(d->>'situacion', '') ~* '(inversi[oó]n que no funcion|no se vende|publicada)' then 'A5'
    else null end
$$;

create or replace function trg_rel_avatar() returns trigger language plpgsql security definer set search_path = public as $$
declare d jsonb;
begin
  if new.embudo = 'vendedores_motivados' and new.avatar is null and not new.avatar_manual then
    select p.datos into d from crm_contact_profiles p where p.contact_id = new.contact_id and p.perfil = 'vendedor_motivado';
    new.avatar := crm_avatar_sugerido(coalesce(d, '{}'::jsonb), new.origen);
  end if;
  return new;
end $$;
drop trigger if exists rel_avatar on crm_relations;
create trigger rel_avatar before insert on crm_relations for each row execute function trg_rel_avatar();

-- El formulario a veces carga el perfil después de la oportunidad: se completa el avatar si sigue vacío
create or replace function trg_perfil_avatar() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.perfil = 'vendedor_motivado' then
    update crm_relations r set avatar = crm_avatar_sugerido(new.datos, r.origen)
     where r.contact_id = new.contact_id and r.embudo = 'vendedores_motivados' and r.avatar is null and not r.avatar_manual
       and crm_avatar_sugerido(new.datos, r.origen) is not null;
  end if;
  return new;
end $$;
drop trigger if exists perfil_avatar on crm_contact_profiles;
create trigger perfil_avatar after insert or update of datos on crm_contact_profiles for each row execute function trg_perfil_avatar();

-- Avatar de los vendedores que ya están en la base
update crm_relations r set avatar = crm_avatar_sugerido(coalesce(p.datos, '{}'::jsonb), r.origen)
from crm_contact_profiles p
where p.contact_id = r.contact_id and p.perfil = 'vendedor_motivado' and r.embudo = 'vendedores_motivados' and r.avatar is null and not r.avatar_manual;

-- ── 5: nutrición ────────────────────────────────────────────────────────
-- Días desde la entrada al carril en los que toca un mensaje (máximo 6 meses; después pasa a archivo con chequeo trimestral)
create or replace function crm_nutricion_dias(carril text) returns integer[] language sql immutable as $$
  select case carril
    when 'N1' then array[7,21,45,75,105,135,165]
    when 'N2' then array[15,30,45,60,90,120,150,180]
    when 'N3' then array[15,30,45,60,75,90,120,150,180]
    when 'N4' then array[0,2,5,10,20,30,60,90,120,150,180]
    when 'N5' then array[15,30,60,90]
    else array[]::integer[] end
$$;

-- Fecha del próximo toque (a las 10 de Buenos Aires). Red de inmobiliarias: uno por mes; archivo: uno cada 3 meses. Null = terminó el carril.
create or replace function crm_proximo_toque(carril text, desde timestamptz, hechos integer) returns timestamptz language sql stable set search_path = public as $$
  select (((desde at time zone 'America/Argentina/Buenos_Aires')::date + case
      when carril = 'R' then 30 * (hechos + 1)
      when carril = 'archivo' then 90 * (hechos + 1)
      else (crm_nutricion_dias(carril))[hechos + 1] end) + time '10:00') at time zone 'America/Argentina/Buenos_Aires'
$$;

create or replace function crm_clave_yo() returns text language sql stable security definer set search_path = public as $$
  select clave from crm_usuarios where lower(email) = lower(auth.jwt()->>'email')
$$;

-- Pasa una oportunidad a un carril de nutrición: no se descarta, se le escribe con la cadencia del carril
create or replace function crm_a_nutricion(p_relation uuid, p_carril text, p_motivo text default null) returns void language plpgsql security definer set search_path = public as $$
declare r crm_relations;
begin
  select * into r from crm_relations where id = p_relation;
  if r.id is null then raise exception 'Oportunidad no encontrada'; end if;
  if not (crm_opera(r.unidad) or auth.role() = 'service_role') then raise exception 'No operás esa unidad'; end if;
  if p_carril not in ('N1','N2','N3','N4','N5','R','archivo') then raise exception 'Carril desconocido'; end if;
  update crm_relations set etapa = 'nutricion', estado = 'prospecto', carril = p_carril, carril_desde = now(), toques_hechos = 0,
    proximo_paso = 'Toque de nutrición (' || p_carril || ')', proximo_paso_fecha = crm_proximo_toque(p_carril, now(), 0), updated_at = now()
   where id = p_relation;
  update crm_tareas set hecha = true, hecha_at = now() where relation_id = p_relation and not hecha;
  update crm_inscripciones set estado = 'baja', motivo_fin = 'Pasó a nutrición por WhatsApp' where relation_id = p_relation and estado in ('activa','pausada_humano');
  insert into crm_activities (contact_id, unidad, tipo, autor, detalle)
  values (r.contact_id, r.unidad, 'nutricion', coalesce(crm_clave_yo(), 'sistema'), jsonb_build_object('carril', p_carril, 'motivo', p_motivo, 'etapa_previa', r.etapa));
end $$;

-- Toque de nutrición enviado desde la Tanda: cuenta como recontacto del 5+5+5 y deja el próximo
create or replace function crm_toque_hecho(p_relation uuid, p_texto text) returns timestamptz language plpgsql security definer set search_path = public as $$
declare r crm_relations; v_prox timestamptz;
begin
  select * into r from crm_relations where id = p_relation;
  if r.id is null or r.etapa <> 'nutricion' then raise exception 'No está en nutrición'; end if;
  if not crm_opera(r.unidad) then raise exception 'No operás esa unidad'; end if;
  insert into crm_activities (contact_id, unidad, tipo, autor, detalle)
  values (r.contact_id, r.unidad, 'whatsapp', coalesce(crm_clave_yo(), 'sistema'), jsonb_build_object('resultado', 'Toque de nutrición enviado', 'carril', r.carril, 'toque', r.toques_hechos + 1, 'texto', p_texto, 'rutina', 'recontacto', 'relation_id', r.id));
  v_prox := crm_proximo_toque(r.carril, r.carril_desde, r.toques_hechos + 1);
  if v_prox is null then
    -- A los 6 meses sin respuesta pasa a archivo con chequeo trimestral. No se descarta.
    update crm_relations set carril = 'archivo', carril_desde = now(), toques_hechos = 0, proximo_paso = 'Chequeo trimestral (archivo)',
      proximo_paso_fecha = crm_proximo_toque('archivo', now(), 0), updated_at = now() where id = p_relation;
    return crm_proximo_toque('archivo', now(), 0);
  end if;
  update crm_relations set toques_hechos = toques_hechos + 1, proximo_paso_fecha = v_prox, updated_at = now() where id = p_relation;
  return v_prox;
end $$;

-- Paso de la secuencia por avatar enviado desde la Tanda (WhatsApp asistido). El paso 0 es el primer contacto.
create or replace function crm_paso_secuencia(p_relation uuid, p_paso integer, p_texto text, p_llamada boolean default false) returns void language plpgsql security definer set search_path = public as $$
declare r crm_relations; v_yo text := coalesce(crm_clave_yo(), 'sistema'); v_resp text;
begin
  select * into r from crm_relations where id = p_relation;
  if r.id is null then raise exception 'Oportunidad no encontrada'; end if;
  if not crm_opera(r.unidad) then raise exception 'No operás esa unidad'; end if;
  v_resp := case when exists (select 1 from crm_usuarios where clave = r.responsable and activo) then r.responsable else v_yo end;
  insert into crm_activities (contact_id, unidad, tipo, autor, detalle)
  values (r.contact_id, r.unidad, 'whatsapp', v_yo, jsonb_build_object('resultado', 'Mensaje enviado', 'secuencia', coalesce(r.avatar, 'GEN'), 'paso', p_paso, 'texto', p_texto, 'relation_id', r.id)
    || case when p_paso > 0 then jsonb_build_object('rutina', 'recontacto')
            when r.origen ilike 'frío%' then jsonb_build_object('rutina', 'frio') else '{}'::jsonb end);
  update crm_relations set
    etapa = case when etapa = 'nuevo' then 'intentando_contactar' else etapa end,
    secuencia_desde = case when p_paso = 0 or secuencia_desde is null then now() else secuencia_desde end,
    secuencia_paso = p_paso + 1, updated_at = now()
   where id = p_relation;
  if p_paso = 0 then
    -- Regla de las primeras 72 h: llamada a los 5 minutos y segunda llamada a las 4 horas
    insert into crm_tareas (contact_id, relation_id, unidad, tipo, titulo, vence, responsable, prioridad, origen) values
      (r.contact_id, r.id, r.unidad, 'llamar', 'Llamar: acompaña el primer WhatsApp', now() + interval '5 minutes', v_resp, 'alta', 'secuencia'),
      (r.contact_id, r.id, r.unidad, 'llamar', 'Segunda llamada (4 h después del primer WhatsApp)', now() + interval '4 hours', v_resp, 'normal', 'secuencia');
    update crm_tareas set hecha = true, hecha_at = now() where relation_id = r.id and not hecha and titulo like 'Primer contacto:%';
  elsif p_llamada then
    insert into crm_tareas (contact_id, relation_id, unidad, tipo, titulo, vence, responsable, prioridad, origen)
    values (r.contact_id, r.id, r.unidad, 'llamar', 'Llamar: acompaña el mensaje de hoy', now() + interval '5 minutes', v_resp, 'normal', 'secuencia');
  end if;
end $$;

-- Respondió (a la secuencia, a un toque de nutrición o al barrido): vuelve a Contactado con tarea a 5 minutos
create or replace function crm_respondio(p_relation uuid, p_nota text default null) returns void language plpgsql security definer set search_path = public as $$
declare r crm_relations; v_yo text := coalesce(crm_clave_yo(), 'sistema'); v_resp text;
begin
  select * into r from crm_relations where id = p_relation;
  if r.id is null then raise exception 'Oportunidad no encontrada'; end if;
  if not crm_opera(r.unidad) then raise exception 'No operás esa unidad'; end if;
  v_resp := case when exists (select 1 from crm_usuarios where clave = r.responsable and activo) then r.responsable else v_yo end;
  update crm_relations set etapa = case when etapa in ('nuevo','intentando_contactar','nutricion') then 'contactado' else etapa end,
    estado = 'prospecto', carril = null, carril_desde = null, toques_hechos = 0,
    proximo_paso = 'Hacer el descubrimiento', proximo_paso_fecha = now() + interval '5 minutes', updated_at = now()
   where id = p_relation;
  insert into crm_activities (contact_id, unidad, tipo, autor, detalle)
  values (r.contact_id, r.unidad, 'whatsapp', v_yo, jsonb_build_object('resultado', 'Respondió', 'texto', p_nota, 'etapa_previa', r.etapa, 'carril_previo', r.carril, 'relation_id', r.id));
  insert into crm_tareas (contact_id, relation_id, unidad, tipo, titulo, vence, responsable, prioridad, origen)
  values (r.contact_id, r.id, r.unidad, 'llamar', 'Respondió: llamar y hacer el descubrimiento', now() + interval '5 minutes', v_resp, 'alta', 'secuencia');
end $$;

-- El descarte ahora también marca la baja (opt-out) y saca la oportunidad de nutrición
create or replace function public.crm_descartar(p_relation uuid, p_motivo text)
 returns void language plpgsql security definer set search_path to 'public' as $function$
declare r crm_relations; v_autor text;
begin
  select * into r from crm_relations where id = p_relation;
  if r.id is null then raise exception 'Oportunidad no encontrada'; end if;
  if not crm_opera(r.unidad) then raise exception 'No operás esa unidad'; end if;
  select clave into v_autor from crm_usuarios where lower(email) = lower(auth.jwt()->>'email');
  update crm_relations set estado = 'descartado',
    etapa = case when embudo in ('inmobiliarias','clientes_ranka') then 'perdido' else 'descartado' end,
    carril = null, carril_desde = null, proximo_paso = null, proximo_paso_fecha = null, updated_at = now() where id = p_relation;
  if p_motivo ilike 'baja%' then update crm_contacts set baja_at = coalesce(baja_at, now()) where id = r.contact_id; end if;
  update crm_tareas set hecha = true, hecha_at = now() where relation_id = p_relation and not hecha;
  update crm_tareas set hecha = true, hecha_at = now() where contact_id = r.contact_id and relation_id is null and unidad = r.unidad and not hecha;
  update crm_inscripciones set estado = 'baja', motivo_fin = 'Descartado: ' || coalesce(p_motivo, '') where relation_id = p_relation and estado in ('activa','pausada_humano');
  update crm_envios set estado = 'descartado' where contact_id = r.contact_id and estado in ('pendiente_aprobacion','aprobado');
  insert into crm_activities (contact_id, unidad, tipo, autor, detalle) values (r.contact_id, r.unidad, 'descarte', coalesce(v_autor, 'sistema'), jsonb_build_object('motivo', p_motivo, 'embudo', r.embudo, 'etapa_previa', r.etapa));
end $function$;

-- Sin respuesta: los que terminaron la secuencia de su avatar (un día después del último mensaje) o el barrido (72 h)
-- pasan solos a Nutrición fría; las inmobiliarias (A6), a la red con recontacto mensual. Lo corre crm-automatizaciones.
create or replace function crm_nutricion_automatica() returns integer language plpgsql security definer set search_path = public as $$
declare x record; n integer := 0;
begin
  for x in
    with ult as (select grupo, max(dia) as d, max(paso) as p from crm_guiones_wa where tipo = 'secuencia' group by grupo)
    select r.id, case when r.avatar = 'A6' then 'R' else 'N1' end as carril,
           case when r.secuencia_paso >= 99 then 'Sin respuesta al barrido en 72 h' else 'Terminó la secuencia de su avatar sin respuesta' end as motivo
      from crm_relations r left join ult u on u.grupo = coalesce(r.avatar, 'GEN')
     where r.embudo = 'vendedores_motivados' and r.etapa = 'intentando_contactar' and r.estado <> 'descartado' and r.secuencia_desde is not null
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

-- ── 6: rutina 5+5+5 ─────────────────────────────────────────────────────
-- Cuenta por persona, entre dos fechas de Buenos Aires (inclusive): ofertas (sondas con número y ofertas escritas),
-- recontactos (gestiones marcadas como recontacto) y contactos en frío (marcados como frío + pedidos de producto a inmobiliarias).
create or replace function crm_rutina(p_desde date, p_hasta date) returns table (usuario text, ofertas bigint, recontactos bigint, frio bigint)
language sql stable security definer set search_path = public as $$
  with rango as (
    select (p_desde + time '00:00') at time zone 'America/Argentina/Buenos_Aires' as ini,
           (p_hasta + 1 + time '00:00') at time zone 'America/Argentina/Buenos_Aires' as fin
  ), a as (
    select x.autor as usuario, x.detalle->>'rutina' as rutina from crm_activities x, rango
     where x.created_at >= rango.ini and x.created_at < rango.fin and x.detalle ? 'rutina' and x.autor <> 'sistema'
  ), o as (
    select coalesce(responsable, 'mati') as usuario from crm_ofertas, rango
     where fecha between p_desde and p_hasta and monto_usd is not null
  ), f as (
    select d.autor as usuario from crm_difusiones d, rango
     where d.created_at >= rango.ini and d.created_at < rango.fin and d.motivo = 'pedido_producto' and d.autor is not null
  ), todo as (
    select usuario, 'oferta' as rutina from a where rutina = 'oferta'
    union all select usuario, 'recontacto' from a where rutina = 'recontacto'
    union all select usuario, 'frio' from a where rutina = 'frio'
    union all select usuario, 'oferta' from o
    union all select usuario, 'frio' from f
  )
  select usuario, count(*) filter (where rutina = 'oferta'), count(*) filter (where rutina = 'recontacto'), count(*) filter (where rutina = 'frio')
  from todo where crm_activo() or auth.role() = 'service_role' group by usuario
$$;

-- ── 4: guiones de WhatsApp por avatar (aprobados por Mati el 13/12) ─────
create table if not exists crm_guiones_wa (
  id text primary key,
  grupo text not null,       -- A1..A6, GEN (sin avatar), N1..N5, R, archivo, postvisita, barrido
  tipo text not null default 'secuencia' check (tipo in ('secuencia','nutricion','charla','objecion','postvisita','barrido')),
  paso integer not null default 0,
  dia integer not null default 0, -- días desde el primer mensaje (secuencias) o número de toque (nutrición)
  llamada boolean not null default false,
  texto text not null,
  nota text,
  actualizado timestamptz not null default now()
);
alter table crm_guiones_wa enable row level security;
drop policy if exists "lectura usuarios activos" on crm_guiones_wa;
create policy "lectura usuarios activos" on crm_guiones_wa for select to authenticated using (crm_activo());
drop policy if exists "guiones: admin" on crm_guiones_wa;
create policy "guiones: admin" on crm_guiones_wa for all to authenticated using (crm_es_admin()) with check (crm_es_admin());

insert into crm_guiones_wa (id, grupo, tipo, paso, dia, llamada, texto, nota) values
  ('A1-0','A1','secuencia',0,0,true,'Hola {nombre}, soy {captador}, de CIRE. Vi que nos dejaste los datos por la propiedad de {barrio}. Antes de hablar de números, ¿me contás en qué está la sucesión? ¿Ya tienen la declaratoria?',null),
  ('A1-1','A1','secuencia',1,1,false,'Te dejo una guía corta para herederos: qué se puede hacer antes, durante y después de la declaratoria. {link:guia_herederos}. ¿Cuántos herederos son y están todos de acuerdo en vender?',null),
  ('A1-2','A1','secuencia',2,3,true,'{nombre}, compramos propiedades en sucesión y tenemos abogados en el equipo que ayudan a destrabarlas. ¿Te llamo 10 minutos hoy o mañana?',null),
  ('A1-ob1','A1','objecion',0,0,false,'Pasa mucho más de lo que parece. A veces un número concreto ordena la charla. ¿Querés que armemos una llamada con todos?','Si dice que un hermano no quiere vender'),
  ('A2-0','A2','secuencia',0,0,true,'Hola {nombre}, soy {captador}, de CIRE. Te mando la guía ''Qué hacer con la casa de tus viejos'': {link:guia_casa_viejos}. ¿Te puedo hacer 3 preguntas cortas para ver si te sirve algo más?',null),
  ('A2-ch','A2','charla',0,0,false,'¿La propiedad es de tus papás? ¿Ellos saben que estás averiguando? ¿Quién más decide en la familia?','En la charla'),
  ('A2-1','A2','secuencia',1,2,false,'Te comparto un video cortito de Mati: cómo hablar de la casa con tus viejos sin que termine en pelea. {link:video_hablar_viejos}',null),
  ('A2-2','A2','secuencia',2,5,false,'Armamos una hoja para que se la muestres a tus papás: quiénes somos, los dos caminos (te la compramos o te la vendemos) y cómo es el proceso. {link:hoja_padres}. Si te sirve, armamos una charla con ellos.',null),
  ('A3-0','A3','secuencia',0,0,true,'Hola {nombre}, soy {captador}, de CIRE. Recibí tu consulta. Así trabajamos: vemos la propiedad y en 48 h tenés una oferta por escrito en dólares. ¿Hay alguna fecha que te esté apurando?',null),
  ('A3-1','A3','secuencia',1,1,false,'Por si te preocupa: compramos también propiedades con embargo o con deudas, y se resuelve al escriturar. ¿Qué deuda tiene hoy la propiedad, más o menos?',null),
  ('A3-2','A3','secuencia',2,2,true,'¿Te sirve que vayamos a verla esta semana? Tengo {día} a las {hora} o {día} a las {hora}.',null),
  ('A3-3','A3','secuencia',3,4,false,'{nombre}, ¿seguimos? Si cambió algo, contame y lo vemos.',null),
  ('A4-0','A4','secuencia',0,0,true,'Hola {nombre}, soy {captador}, de CIRE. Vi que la propiedad necesita obra. No hace falta arreglar nada para venderla: la compramos como está. ¿Qué es lo que más te preocupa del estado?',null),
  ('A4-1','A4','secuencia',1,1,false,'Si igual querés evaluar arreglarla, acá tenés qué conviene y qué no antes de vender: {link:guia_arreglo}.',null),
  ('A4-2','A4','secuencia',2,3,true,'Mati, que es arquitecto, la mira y en 48 h tenés la oferta por escrito. ¿Te queda bien {día} a las {hora}?',null),
  ('A5-0','A5','secuencia',0,0,true,'Hola, ¿cómo estás? Vi el aviso de la propiedad de {calle}, en {barrio}. Somos CIRE, compradores directos. ¿Sigue disponible? ¿La vende el dueño o una inmobiliaria?','En frío, avisos con 6 meses o más'),
  ('A5-1','A5','secuencia',1,2,false,'Te pregunto sin vueltas: si después de verla te hacemos una oferta en dólares en 48 h, ¿la evaluarías?',null),
  ('A5-2','A5','secuencia',2,7,false,'Si preferís venderla a precio de mercado, tenemos otro camino: la publicamos con video y pauta. Nuestros avisos llegan a 2.400 a 4.200 vistas sin pagar destacados. ¿Te cuento cómo es?',null),
  ('A6-0','A6','secuencia',0,0,false,'Hola {nombre}, ¿cómo va? Soy {captador}, de CIRE. Compramos en CABA deptos, PH y casas para reciclar, con o sin problemas (sucesión, deudas, mucha obra). Si tenés algo en cartera que no rota, mandame el link: la vemos y en 48 h tenés oferta. Tu comisión la respetamos.',null),
  ('A6-1','A6','secuencia',1,14,false,'¿Entró algo nuevo estas semanas? Buscamos sobre todo en {barrio}.','Después, un recontacto por mes (carril Red)'),
  -- Sin avatar ("Otra situación compleja"): regla de las 72 h con texto neutro, hasta reclasificar en el descubrimiento
  ('GEN-0','GEN','secuencia',0,0,true,'Hola {nombre}, soy {captador}, de CIRE. Vi que nos dejaste los datos de tu propiedad{en_barrio}. ¿Tenés 5 minutos para que te haga unas preguntas cortas y ver cómo te podemos ayudar?','Texto armado por Claude a partir del primer WhatsApp que ya usaba el CRM: revisar'),
  ('GEN-1','GEN','secuencia',1,1,false,'{nombre}, te escribo de nuevo por la propiedad{en_barrio}. Compramos directo, como esté, y en 48 h después de verla tenés una oferta por escrito. ¿Cuándo te queda bien hablar?','Texto armado por Claude: revisar'),
  ('GEN-2','GEN','secuencia',2,3,true,'{nombre}, ¿seguís pensando en vender? Si cambió algo, contame y lo vemos.','Texto armado por Claude: revisar'),
  -- Después de la visita (lo hace Mati)
  ('PV-0','postvisita','postvisita',0,0,false,'{nombre}, te mando la oferta por escrito, como quedamos. Tiene validez hasta el {fecha}.',null),
  ('PV-1','postvisita','postvisita',1,1,false,'¿Pudiste verla? ¿Qué te pareció el número?',null),
  ('PV-2','postvisita','postvisita',2,0,false,'Si el número no te cierra, tenemos el otro camino: la vendemos nosotros con video y pauta. ¿Lo hablamos?','Cuando vence la oferta'),
  -- Barrido único de los que quedaron en Nuevo
  ('BAR-0','barrido','barrido',0,0,false,'Hola {nombre}, soy {captador}, de CIRE. Hace un tiempo nos dejaste los datos de tu propiedad{en_barrio} y no llegamos a hablar, perdón la demora. ¿Seguís pensando en vender? Respondé SÍ y te llamo, o BAJA y no te escribimos más.',null),
  -- Nutrición: un mensaje por toque, una sola pregunta fácil y la baja. Textos armados por Claude con lo que dice el manual: revisar.
  ('N1-1','N1','nutricion',0,1,false,'Hola {nombre}, soy {captador}, de CIRE. Te escribo cortito: ¿seguís con la idea de vender la propiedad{en_barrio}? Si no querés que te escribamos más, respondé BAJA.','Revisar'),
  ('N1-2','N1','nutricion',1,2,false,'{nombre}, te dejo algo que puede servirte: {link:pieza_cire}. ¿Cambió algo con la propiedad desde que hablamos? Respondé BAJA si no querés más mensajes.','Revisar'),
  ('N1-3','N1','nutricion',2,3,false,'Hola {nombre}, ¿cómo va? Seguimos comprando en {barrio}. ¿Te sirve que la veamos sin compromiso? Respondé BAJA si preferís que no te escribamos.','Revisar: se repite cada mes hasta los 6 meses'),
  ('N2-1','N2','nutricion',0,1,false,'Hola {nombre}, soy {captador}, de CIRE. Si en algún momento querés saber cuánto vale hoy tu propiedad, te la tasamos sin costo. ¿Te interesa? Respondé BAJA si no querés más mensajes.','Revisar'),
  ('N2-2','N2','nutricion',1,2,false,'{nombre}, te comparto un caso real parecido al tuyo: {link:caso_real}. ¿Te gustaría ver cómo quedaría con tu propiedad? Respondé BAJA si no querés más mensajes.','Revisar'),
  ('N2-3','N2','nutricion',2,3,false,'Hola {nombre}, ¿sabías cuánto cuesta por mes tener una casa vacía entre ABL, expensas y servicios? {link:costo_casa_vacia}. ¿Seguís evaluando vender? Respondé BAJA si no querés más mensajes.','Revisar: se repite cada mes hasta los 6 meses'),
  ('N3-1','N3','nutricion',0,1,false,'Hola {nombre}, soy {captador}, de CIRE. Te dejo la guía ''Heredé una propiedad'': {link:guia_herederos}. ¿En qué está la declaratoria? Respondé BAJA si no querés más mensajes.','Revisar'),
  ('N3-2','N3','nutricion',1,2,false,'{nombre}, así avanza una declaratoria y qué se puede ir haciendo mientras tanto: {link:como_avanza_declaratoria}. ¿Ya tienen fecha? Respondé BAJA si no querés más mensajes.','Revisar'),
  ('N3-3','N3','nutricion',2,3,false,'Hola {nombre}, si les sirve, nuestros abogados pueden ayudar a destrabar la sucesión. ¿Querés que te llamen? Respondé BAJA si no querés más mensajes.','Revisar: se repite hasta los 6 meses'),
  ('N4-1','N4','nutricion',0,1,false,'Hola {nombre}, soy {captador}, de CIRE. Te mando la guía ''Qué hacer con la casa de tus viejos'': {link:guia_casa_viejos}. ¿Te sirvió para pensarlo?','Revisar'),
  ('N4-2','N4','nutricion',1,2,false,'{nombre}, te comparto un video cortito de Mati sobre cómo hablar de la casa con tus viejos: {link:video_hablar_viejos}.','Revisar'),
  ('N4-3','N4','nutricion',2,3,false,'Te dejo la hoja para tus papás, por si querés mostrársela: {link:hoja_padres}. Si te sirve, armamos una charla con ellos.','Revisar'),
  ('N4-4','N4','nutricion',3,4,false,'{nombre}, un caso real de una familia que estaba igual: {link:caso_real}. ¿Te parece que les puede servir a tus viejos?','Revisar'),
  ('N4-5','N4','nutricion',4,5,false,'¿Sabías cuánto cuesta por mes mantener una casa grande que casi no se usa? {link:costo_casa_vacia}. ¿Lo charlaron en tu familia?','Revisar'),
  ('N4-6','N4','nutricion',5,6,false,'Hola {nombre}, ¿pudiste hablarlo con tus viejos? Si querés, armamos una charla todos juntos. Respondé BAJA si no querés más mensajes.','Revisar: se repite cada mes hasta los 6 meses'),
  ('N5-1','N5','nutricion',0,1,false,'Hola {nombre}, soy {captador}, de CIRE. ¿Cambió algo con la propiedad desde la visita?','Revisar'),
  ('N5-2','N5','nutricion',1,2,false,'{nombre}, te cuento cómo se están moviendo los precios en {barrio}: {link:precios_zona}. ¿Lo volvemos a mirar?','Revisar'),
  ('N5-3','N5','nutricion',2,3,false,'Hola {nombre}, si el mercado cambió, podemos hacerte una segunda propuesta. ¿Te interesa?','Revisar'),
  ('N5-4','N5','nutricion',3,4,false,'{nombre}, último mensaje de nuestra parte: si en algún momento querés retomar, acá estamos. ¿Querés que te avisemos si cambia algo en {barrio}?','Revisar'),
  ('R-1','R','nutricion',0,1,false,'Hola {nombre}, ¿cómo va? Soy {captador}, de CIRE. ¿Entró algo nuevo este mes? Buscamos sobre todo en {barrio}. Tu comisión la respetamos.','Recontacto mensual a inmobiliarias y colegas'),
  ('archivo-1','archivo','nutricion',0,1,false,'Hola {nombre}, soy {captador}, de CIRE. Hace un tiempo hablamos por tu propiedad{en_barrio}. ¿Seguís con ganas de vender? Respondé BAJA si no querés más mensajes.','Chequeo trimestral')
on conflict (id) do nothing;

-- ── 8: rangos de sonda y material de los mensajes ───────────────────────
create table if not exists crm_sondas_rangos (
  id uuid primary key default gen_random_uuid(),
  barrio text not null,
  tipo text not null check (tipo in ('departamento','ph','casa')),
  usd_m2_min numeric not null check (usd_m2_min > 0),
  usd_m2_max numeric not null check (usd_m2_max >= usd_m2_min),
  semana date not null default current_date,
  nota text,
  cargado_por text,
  updated_at timestamptz not null default now(),
  unique (barrio, tipo)
);
alter table crm_sondas_rangos enable row level security;
drop policy if exists "lectura usuarios activos" on crm_sondas_rangos;
create policy "lectura usuarios activos" on crm_sondas_rangos for select to authenticated using (crm_activo());
drop policy if exists "rangos: admin" on crm_sondas_rangos;
create policy "rangos: admin" on crm_sondas_rangos for all to authenticated using (crm_es_admin()) with check (crm_es_admin());

create table if not exists crm_material (
  clave text primary key,
  titulo text not null,
  url text,
  nota text,
  updated_at timestamptz not null default now()
);
alter table crm_material enable row level security;
drop policy if exists "lectura usuarios activos" on crm_material;
create policy "lectura usuarios activos" on crm_material for select to authenticated using (crm_activo());
drop policy if exists "material: admin" on crm_material;
create policy "material: admin" on crm_material for all to authenticated using (crm_es_admin()) with check (crm_es_admin());
insert into crm_material (clave, titulo, nota) values
  ('guia_herederos','Guía "Heredé una propiedad"','A1 y nutrición por trámite'),
  ('guia_casa_viejos','Guía "Qué hacer con la casa de tus viejos"','A2 y nutrición familiar'),
  ('video_hablar_viejos','Video de Mati: cómo hablar de la casa con tus viejos','A2 y nutrición familiar'),
  ('hoja_padres','Hoja para los padres (quiénes somos, los dos caminos, el proceso)','A2 y nutrición familiar'),
  ('guia_arreglo','Guía "Arreglo antes de vender"','A4'),
  ('pieza_cire','Pieza de Cire_ar sobre su dolor','Nutrición fría'),
  ('caso_real','Caso real','Nutrición tibia y familiar'),
  ('costo_casa_vacia','Cuánto cuesta tener la casa vacía','Nutrición tibia y familiar'),
  ('como_avanza_declaratoria','Cómo avanza una declaratoria','Nutrición por trámite'),
  ('precios_zona','Movimientos de precio en la zona','Nutrición post-visita')
on conflict (clave) do nothing;

-- ── 4: la secuencia de mails de vendedores se apaga (las conversaciones van por WhatsApp desde el 09/12) ──
update crm_secuencias set activa = false where id = 'vendedores';
update crm_inscripciones set estado = 'baja', motivo_fin = 'Secuencia de vendedores pasó a WhatsApp asistido (13/12)'
 where secuencia_id = 'vendedores' and estado in ('activa','pausada_humano');
update crm_envios e set estado = 'descartado', respuesta = 'Secuencia de vendedores pasó a WhatsApp asistido (13/12)'
 from crm_inscripciones i where i.id = e.inscripcion_id and i.secuencia_id = 'vendedores' and e.estado in ('pendiente_aprobacion','aprobado');

-- ── 7: barrido único de los vendedores que quedaron en "Nuevo" ─────────
with lista as (
  insert into crm_listas (nombre, unidad, tipo, descripcion, filtros, excluir_clientes_activos, creado_por)
  select 'Barrido único: vendedores en Nuevo', 'inmobiliaria', 'lista',
    'Vendedores que dejaron sus datos y nunca se contactaron. Un solo mensaje por WhatsApp desde la Tanda, 25 por día hábil. SÍ entra a la secuencia de su avatar; sin respuesta en 72 h pasa a Nutrición fría; BAJA se descarta.',
    '{"desde":"2027-01-18","por_dia":25,"tipo":"barrido_vendedores"}'::jsonb, true, 'claude'
  where not exists (select 1 from crm_listas where nombre = 'Barrido único: vendedores en Nuevo')
  returning id
)
insert into crm_lista_miembros (lista_id, contact_id, estado, orden, updated_at)
select (select id from lista), r.contact_id, 'pendiente', row_number() over (order by r.created_at desc), now()
from crm_relations r join crm_contacts c on c.id = r.contact_id
where (select id from lista) is not null
  and r.embudo = 'vendedores_motivados' and r.etapa = 'nuevo' and r.estado <> 'descartado'
  and length(regexp_replace(coalesce(c.telefono, ''), '\D', '', 'g')) >= 10 and not coalesce(c.interno, false) and c.baja_at is null
on conflict do nothing;

-- ── 14: temperatura con las etapas nuevas y el avatar (urgencia y deuda primero; el hijo de mayor madura lento) ──
create or replace function public.crm_temperatura(r crm_relations)
 returns integer language sql stable set search_path to 'public' as $function$
  select (least(100,
    coalesce((select case when d.urgencia >= 8 then 30 when d.urgencia >= 5 then 15 when d.urgencia is not null then 3 end
      from crm_descubrimientos d where d.contact_id = r.contact_id order by d.created_at desc limit 1),
      (select case
        when p.datos->>'urgencia' ilike 'urgente%' or p.datos->>'urgencia' ilike '%menos de 2%' or p.datos->>'urgencia' ilike '%ya%' then 30
        when p.datos->>'urgencia' ilike 'pronto%' or p.datos->>'urgencia' ilike '%2-6%' then 15
        when p.datos->>'urgencia' is not null then 3 end
       from crm_contact_profiles p where p.contact_id = r.contact_id and p.perfil = 'vendedor_motivado'), 0)
    -- recencia: solo gestiones de personas o acciones del propio contacto (no avisos, importaciones ni mails automáticos)
    + coalesce((select case when now() - max(a.created_at) <= interval '2 days' then 25
                            when now() - max(a.created_at) <= interval '7 days' then 15
                            when now() - max(a.created_at) <= interval '30 days' then 5 else 0 end
                from crm_activities a where a.contact_id = r.contact_id
                  and (a.unidad is null or a.unidad = r.unidad)
                  and (a.autor <> 'sistema' or a.tipo in ('formulario_web', 'confirmo_reunion'))), 0)
    + case r.etapa when 'reserva' then 25 when 'negociacion' then 22 when 'oferta_enviada' then 20 when 'visita' then 18
                   when 'propuesta_exclusiva' then 18 when 'calificado' then 15 when 'reunion_familiar' then 12
                   when 'comprometido' then 22 when 'interesado' then 15 when 'propuesta' then 20
                   when 'asistio' then 15 when 'llamada_agendada' then 12 when 'reunion' then 12 when 'descubrimiento' then 10
                   when 'contactado' then 5 when 'intentando_contactar' then 2 else 0 end
    + coalesce((select case d.semaforo when 'verde' then 20 when 'amarillo' then 8 else 0 end
                from crm_descubrimientos d where d.contact_id = r.contact_id order by d.created_at desc limit 1), 0)
    + case when r.proximo_paso_fecha is not null or exists (select 1 from crm_tareas t where t.relation_id = r.id and not t.hecha) then 5 else 0 end
    + case r.avatar when 'A3' then 10 when 'A1' then 5 when 'A4' then 5 when 'A5' then 3 else 0 end
  ) * case when r.estado = 'descartado' or r.etapa = 'nutricion' then 0 else 1 end)::int
$function$;

-- ── Vista de relaciones: suma avatar, carril, secuencia y baja (al final, para no romper a quien ya la lee) ──
create or replace view crm_vista_relaciones with (security_invoker = true) as
 SELECT r.id, r.contact_id, r.unidad, r.embudo, r.estado, r.etapa, r.responsable, r.origen, r.semaforo, r.proximo_paso, r.proximo_paso_fecha,
    r.created_at, r.updated_at, r.primer_contacto_at, r.etapa_desde, c.nombre, c.telefono, c.email, c.barrio,
    crm_temperatura(r.*) AS temperatura,
    vm.datos ->> 'urgencia'::text AS urgencia_form,
    vm.datos ->> 'situacion'::text AS situacion,
    ( SELECT p.datos ->> 'capital'::text FROM crm_contact_profiles p WHERE p.contact_id = r.contact_id AND p.perfil = 'inversor'::crm_perfil) AS capital,
    ( SELECT d.semaforo FROM crm_descubrimientos d WHERE d.contact_id = r.contact_id ORDER BY d.created_at DESC LIMIT 1) AS semaforo_desc,
    ( SELECT max(a.created_at) AS max FROM crm_activities a WHERE a.contact_id = r.contact_id AND a.autor <> 'sistema'::text) AS ultima_gestion,
    ( SELECT count(*) AS count FROM crm_tareas t WHERE t.relation_id = r.id AND NOT t.hecha) AS tareas_abiertas,
    vm.datos ->> 'direccion'::text AS inm_direccion,
    vm.datos ->> 'barrio'::text AS inm_barrio,
    vm.datos ->> 'tamanio_m2'::text AS inm_m2,
    vm.datos ->> 'precio_pretendido'::text AS inm_precio,
    c.empresa, c.interno,
    ( SELECT x.e FROM ( SELECT o.etapa_loacc AS e FROM crm_ofertas o WHERE o.contact_id = r.contact_id AND (o.estado <> ALL (ARRAY['rechazada'::text, 'vencida'::text]))
                UNION ALL SELECT p.etapa_loacc FROM crm_propiedades p WHERE p.vendedor_contact_id = r.contact_id) x
          WHERE x.e IS NOT NULL ORDER BY (array_position(ARRAY['L'::text, 'O'::text, 'A'::text, 'C1'::text, 'C2'::text], x.e)) DESC NULLS LAST LIMIT 1) AS loacc_registrado,
    ( SELECT max(m.created_at) AS max FROM crm_mensajes m WHERE m.contact_id = r.contact_id) AS ultimo_mensaje,
    r.avatar, r.carril, r.carril_desde, r.toques_hechos, r.secuencia_paso, r.secuencia_desde, c.baja_at,
    vm.datos ->> 'tipo_propiedad'::text AS inm_tipo
   FROM crm_relations r
     JOIN crm_contacts c ON c.id = r.contact_id
     LEFT JOIN crm_contact_profiles vm ON vm.contact_id = r.contact_id AND vm.perfil = 'vendedor_motivado'::crm_perfil;

grant execute on function crm_a_nutricion(uuid, text, text), crm_toque_hecho(uuid, text), crm_paso_secuencia(uuid, integer, text, boolean),
  crm_respondio(uuid, text), crm_rutina(date, date), crm_proximo_toque(text, timestamptz, integer), crm_nutricion_dias(text) to authenticated;
