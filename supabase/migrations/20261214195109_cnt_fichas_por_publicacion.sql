alter table public.cnt_piezas add column if not exists inmueble_slug text;
alter table public.cnt_piezas add column if not exists meta_nombre text;
comment on column public.cnt_piezas.inmueble_slug is 'Propiedad (crm_inmuebles_venta.slug) de la publicación o anuncio. Lo detecta cnt-captura por texto/nombre del anuncio; se puede corregir a mano. Define qué ficha se manda por privado.';
comment on column public.cnt_piezas.meta_nombre is 'Nombre del anuncio / conjunto / campaña cuando la pieza viene de un anuncio.';
insert into public.asis_ajustes(clave, valor, descripcion) values
 ('fichas_modo','0','Ficha por privado a quien comenta en publicaciones/anuncios de una propiedad: 0 simulación (solo registra), 1 prueba (solo usuarios de fichas_prueba_usuarios), 2 todos'),
 ('fichas_desde', to_char(now() at time zone 'utc','YYYY-MM-DD"T"HH24:MI:SS"Z"'), 'Solo contesta comentarios posteriores a esta fecha (los anteriores quedan listados como pendientes)'),
 ('fichas_prueba_usuarios','larrea.matias.i','Usuarios de Instagram o nombres de Facebook en modo prueba, separados por coma')
on conflict (clave) do nothing;