-- Tablas viejas de Finanzas Ranka en solo lectura (Mati, 01/12). El CRM lee y escribe en fin_* desde el PR #2.
-- No se re-ejecuta fin_migrar_ranka(): las tablas viejas no tienen cambios desde el 21/11 y re-migrar pisaría ajustes hechos en fin_*.
revoke insert, update, delete on crm_ranka_config, crm_ranka_partidas, crm_ranka_movimientos, crm_ranka_cobros from authenticated;
