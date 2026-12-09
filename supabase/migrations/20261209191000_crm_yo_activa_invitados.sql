-- Arreglo 09/12: Juan entró con su acceso nuevo y quedó "sin acceso" (probablemente con una versión vieja
-- del CRM guardada en el navegador de WhatsApp, que no llama a crm_activar_invitado).
-- Ahora la activación ocurre también en el servidor: crm_yo() activa al invitado que entra,
-- sin depender de qué versión de la pantalla tenga. invitado_at queda puesto para que la pantalla
-- nueva le pida elegir su contraseña.
create or replace function crm_yo()
returns crm_usuarios language plpgsql volatile security definer set search_path = public as $$
declare r crm_usuarios;
begin
  -- Solo escribe si hay un invitado pendiente (crm_yo también se usa en políticas de lectura,
  -- que corren en transacciones de solo lectura: ahí nunca entra a este update)
  if exists (select 1 from crm_usuarios where lower(email) = lower(auth.jwt()->>'email') and invitado_at is not null and not activo) then
    update crm_usuarios set activo = true
    where lower(email) = lower(auth.jwt()->>'email') and invitado_at is not null and not activo;
  end if;
  select * into r from crm_usuarios where lower(email) = lower(auth.jwt()->>'email') and activo limit 1;
  return r;
end $$;

-- crm_activar_invitado: devuelve true si todavía tenía que elegir contraseña (aunque crm_yo ya lo haya activado)
create or replace function crm_activar_invitado()
returns boolean language plpgsql security definer set search_path = public as $$
declare n int;
begin
  update crm_usuarios set activo = true, invitado_at = null
  where lower(email) = lower(auth.jwt()->>'email') and invitado_at is not null;
  get diagnostics n = row_count;
  return n > 0;
end $$;
