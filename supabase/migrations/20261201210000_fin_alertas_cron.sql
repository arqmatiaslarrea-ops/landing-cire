-- Etapa 3: mail diario de finanzas (fin-alertas), días hábiles 9:15 BA, después de marcar vencidos (9:10).
select cron.schedule('fin-alertas', '15 12 * * 1-5', $$select public.crm_llamar_funcion('fin-alertas', '{}')$$);
