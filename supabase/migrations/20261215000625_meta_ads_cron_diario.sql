select cron.unschedule('meta-ads-diario') where exists (select 1 from cron.job where jobname = 'meta-ads-diario');
-- Lectura diaria de la pauta de Meta (solo lectura) a las 6:40 de Buenos Aires: últimos 4 días, porque Meta ajusta los números para atrás.
select cron.schedule('meta-ads-diario', '40 9 * * *', $c$select net.http_post(url:='https://dhbyfrjkeecuvlkqlbne.supabase.co/functions/v1/meta-ads', headers:=jsonb_build_object('Content-Type','application/json','x-agenda-token',public.crm_secreto('agenda_token')), body:='{"dias":4}'::jsonb, timeout_milliseconds:=300000)$c$);
