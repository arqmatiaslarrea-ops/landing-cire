-- Equipo: altas de acceso al CRM desde el propio CRM (sin entrar a Supabase).
-- Quien recibe el acceso queda "invitado" hasta su primer ingreso: recién ahí se activa
-- (así no le llegan leads ni tareas antes de que pueda verlos) y elige su contraseña.
alter table crm_usuarios add column if not exists invitado_at timestamptz;

create or replace function crm_activar_invitado()
returns boolean language plpgsql security definer set search_path = public as $$
declare n int;
begin
  update crm_usuarios set activo = true, invitado_at = null
  where lower(email) = lower(auth.jwt()->>'email') and invitado_at is not null;
  get diagnostics n = row_count;
  return n > 0;
end $$;
revoke all on function crm_activar_invitado() from public, anon;
grant execute on function crm_activar_invitado() to authenticated;

-- Inmuebles que salen de la venta sin venderse (ej. Bogotá, 09/12/2026)
comment on column crm_inmuebles_venta.estado is 'activo | reservado | vendido | pausado | baja';
alter table crm_inmuebles_venta drop constraint if exists crm_inmuebles_venta_estado_check;
alter table crm_inmuebles_venta add constraint crm_inmuebles_venta_estado_check check (estado in ('activo', 'reservado', 'vendido', 'pausado', 'baja'));
