-- Atribución de leads de cireinmobiliaria.com (04/12/2026)
-- Solo agrega columnas opcionales: no modifica ni borra datos existentes.
alter table public.inmo_leads
  add column if not exists utm_source   text,
  add column if not exists utm_medium   text,
  add column if not exists utm_campaign text,
  add column if not exists utm_content  text,
  add column if not exists utm_term     text,
  add column if not exists gclid        text,
  add column if not exists fbclid       text,
  add column if not exists referrer     text,
  add column if not exists landing_page text,
  add column if not exists atribucion   jsonb;

comment on column public.inmo_leads.atribucion is
  'Primer y último toque (UTMs, click ids, referrer, página de entrada) capturados en el navegador';

create index if not exists inmo_leads_utm_campaign_idx on public.inmo_leads (utm_campaign);
