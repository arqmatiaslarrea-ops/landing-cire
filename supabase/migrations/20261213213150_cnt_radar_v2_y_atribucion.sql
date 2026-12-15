
alter table public.cnt_referentes drop constraint if exists cnt_referentes_tipo_check;
alter table public.cnt_referentes add constraint cnt_referentes_tipo_check check (tipo = any (array['competidor','referente','otro_pais','colaboracion','propia','candidato','descartado']));
alter table public.cnt_referentes
  add column if not exists seguidores int,
  add column if not exists mensajero jsonb,
  add column if not exists audiencia jsonb,
  add column if not exists angulos text[],
  add column if not exists descubierto_por text,
  add column if not exists puntaje numeric,
  add column if not exists revisado_at timestamptz;

alter table public.cnt_posts_radar
  add column if not exists tipo_media text,
  add column if not exists duracion_seg numeric,
  add column if not exists video_url text,
  add column if not exists video_storage text,
  add column if not exists portada_url text,
  add column if not exists comentarios_muestra jsonb,
  add column if not exists analisis jsonb,
  add column if not exists analisis_fuente text,
  add column if not exists analizado_at timestamptz;

alter table public.cnt_patrones
  add column if not exists estilo_grafico jsonb,
  add column if not exists mensajero jsonb,
  add column if not exists palabras_clave text[],
  add column if not exists audiencia jsonb,
  add column if not exists metricas jsonb,
  add column if not exists aplica_a text,
  add column if not exists cuenta text;

create table if not exists public.cnt_angulos (
  id uuid primary key default gen_random_uuid(),
  cuenta text not null default 'matias_larrea',
  angulo text not null,
  descripcion text,
  referentes text[],
  ejemplos uuid[],
  rendimiento numeric,
  usado_por_cire boolean default false,
  oportunidad text,
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  unique (cuenta, angulo)
);

create table if not exists public.cnt_radar_corridas (
  id uuid primary key default gen_random_uuid(),
  inicio timestamptz default now(),
  fin timestamptz,
  posts_leidos int, posts_analizados int, voces_nuevas int, ideas int,
  creditos_firecrawl int, creditos_higgsfield numeric,
  resumen text, errores text
);

create table if not exists public.cnt_palabras (
  id uuid primary key default gen_random_uuid(),
  cuenta text not null check (cuenta in ('cire_ar','matias_larrea','ranka','ranka_by_cire')),
  palabra text not null,
  destino_url text,
  mensaje_dm text,
  embudo text,
  activa boolean default true,
  responde_manychat boolean default true,
  created_at timestamptz default now(),
  unique (cuenta, palabra)
);

create table if not exists public.cnt_interacciones (
  id uuid primary key default gen_random_uuid(),
  cuenta text not null,
  red text not null default 'instagram',
  tipo text not null,
  pieza_id uuid references public.cnt_piezas(id) on delete set null,
  ig_media_id text,
  permalink text,
  comment_id text unique,
  ig_user_id text,
  ig_username text,
  texto text,
  palabra_clave text,
  contact_id uuid references public.crm_contacts(id) on delete set null,
  respondido_at timestamptz,
  respuesta_error text,
  datos jsonb,
  created_at timestamptz default now()
);
create index if not exists cnt_interacciones_user on public.cnt_interacciones (ig_username);
create index if not exists cnt_interacciones_pieza on public.cnt_interacciones (pieza_id);

alter table public.crm_contacts
  add column if not exists ig_username text,
  add column if not exists origen_pieza_id uuid references public.cnt_piezas(id) on delete set null,
  add column if not exists origen_palabra_clave text,
  add column if not exists origen_canal text,
  add column if not exists origen_at timestamptz;

alter table public.cnt_piezas add column if not exists origen text default 'sistema';

create or replace view public.cnt_atribucion with (security_invoker = on) as
select p.id as pieza_id, p.cuenta, p.codigo, p.url, p.formato, p.palabra_clave, p.publicado_at, p.origen,
  coalesce(i.comentarios_palabra,0) as comentarios_palabra,
  coalesce(i.personas,0) as personas,
  coalesce(c.contactos,0) as contactos_crm,
  coalesce(w.leads_web,0) as leads_web,
  m.alcance, m.guardados, m.compartidos
from public.cnt_piezas p
left join (select pieza_id, count(*) filter (where palabra_clave is not null) comentarios_palabra, count(distinct ig_username) personas
           from public.cnt_interacciones group by 1) i on i.pieza_id = p.id
left join (select origen_pieza_id, count(*) contactos from public.crm_contacts where origen_pieza_id is not null group by 1) c on c.origen_pieza_id = p.id
left join (select utm_content, count(*) leads_web from public.inmo_leads where utm_content is not null group by 1) w on w.utm_content = p.codigo
left join lateral (select alcance, guardados, compartidos from public.cnt_metricas mm where mm.pieza_id = p.id order by mm.fecha desc limit 1) m on true
where p.estado = 'publicada';

alter table public.cnt_angulos enable row level security;
alter table public.cnt_radar_corridas enable row level security;
alter table public.cnt_palabras enable row level security;
alter table public.cnt_interacciones enable row level security;

insert into storage.buckets (id, name, public) values ('cnt-radar','cnt-radar', true) on conflict (id) do nothing;

insert into public.crm_parametros (clave, valor, descripcion) values ('cnt_respuesta_dm_propia', 0,
  'Si es 1, cnt-captura responde por DM privado los comentarios con palabra clave de cnt_palabras donde responde_manychat = false. 0 = apagado (ManyChat sigue respondiendo).')
on conflict do nothing;
