-- APLICAR SOLO DESPUÉS de publicar el CRM que lee de fin_* (PR de finanzas etapas 0 y 1).
-- Antes de aplicarla: select fin_migrar_ranka(); para traer lo que se haya cargado en la página vieja.
select fin_migrar_ranka();
revoke insert, update, delete on crm_ranka_config, crm_ranka_partidas, crm_ranka_movimientos, crm_ranka_cobros from authenticated;
