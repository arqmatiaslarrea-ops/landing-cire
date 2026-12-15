
create or replace function public.cnt_atribuir_leads_web() returns int
language plpgsql security definer set search_path to 'public' as $$
declare n int := 0; r record;
begin
  for r in
    select distinct on (a.contact_id) a.contact_id, p.id pieza_id, l.utm_term, l.created_at
    from inmo_leads l
    join cnt_piezas p on p.codigo = l.utm_content
    join crm_activities a on a.detalle->>'lead_id' = l.id::text
    where l.utm_content is not null and l.created_at > now() - interval '3 days'
    order by a.contact_id, l.created_at
  loop
    update crm_contacts set origen_pieza_id = r.pieza_id, origen_palabra_clave = coalesce(origen_palabra_clave, upper(r.utm_term)),
      origen_canal = coalesce(origen_canal, 'web'), origen_at = coalesce(origen_at, r.created_at)
    where id = r.contact_id and origen_pieza_id is null;
    if found then n := n + 1; end if;
  end loop;
  return n;
end $$;

do $$ begin
  if not exists (select 1 from vault.secrets where name = 'manychat_token') then
    perform vault.create_secret(encode(gen_random_bytes(24), 'hex'), 'manychat_token', 'Token del header x-manychat-token para cnt-captura (External Request de ManyChat)');
  end if;
end $$;

insert into public.cnt_palabras (cuenta, palabra, embudo, responde_manychat) values
  ('matias_larrea','CAPTADOR','reclutamiento', true),
  ('matias_larrea','CREADOR','reclutamiento', true),
  ('matias_larrea','INVERTIR','inversores', true),
  ('matias_larrea','LISTO','inversores', true)
on conflict do nothing;

select cron.schedule('cnt-captura', '*/10 * * * *', $c$select net.http_post(url:='https://dhbyfrjkeecuvlkqlbne.supabase.co/functions/v1/cnt-captura', headers:=jsonb_build_object('Content-Type','application/json','x-agenda-token',public.crm_secreto('agenda_token')), body:='{}'::jsonb, timeout_milliseconds:=120000)$c$);
