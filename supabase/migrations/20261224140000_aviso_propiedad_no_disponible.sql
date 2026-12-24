-- 24/12/2026 (Mati: Honorio ya no se vende). Aviso único por persona de "ya no está disponible". Queda APAGADO (modo 0).
-- PENDIENTE de aplicar en producción: espera la aprobación de Mati.
create table if not exists public.asis_no_disponible (
  red text not null, persona text not null, slug text not null, via text, created_at timestamptz not null default now(),
  primary key (red, persona, slug)
);
alter table public.asis_no_disponible enable row level security;
revoke all on public.asis_no_disponible from anon, authenticated;
insert into public.asis_ajustes (clave, valor, descripcion) values
 ('no_disponible_modo','0','Aviso a quien pregunta por una propiedad dada de baja: 0 apagado, 1 prueba (usuarios de fichas_prueba_usuarios), 2 todos'),
 ('no_disponible_desde','2026-12-24T13:20:00Z','Solo se avisa a quien preguntó después de esta fecha'),
 ('no_disponible_texto_honorio','¡Hola! Gracias por escribirnos. El PH de Honorio Pueyrredón ya no está disponible. Si tenés una propiedad para vender en CABA, escribinos OFERTA por acá. ¡Saludos!','Texto propuesto a Mati el 24/12/2026. Una sola vez por persona')
on conflict (clave) do nothing;

-- meta-sync no abre tareas "Responder ... (Honorio)" si lo único que nombra la conversación son propiedades dadas de baja con aviso cargado.
create or replace function public.trg_tarea_meta_inmueble_baja() returns trigger language plpgsql security definer set search_path = public as $$
declare v_lista text;
begin
  v_lista := substring(new.titulo from '^Responder (?:Messenger|Instagram).* \(([^()]*)\)$');
  if v_lista is null then return new; end if;
  if not exists (
    select 1 from unnest(string_to_array(v_lista, ', ')) n
    where not exists (select 1 from crm_inmuebles_venta i join asis_ajustes a on a.clave = 'no_disponible_texto_' || i.slug
                      where i.estado in ('vendido','baja') and split_part(i.nombre,' ',1) = split_part(n,' ',1))
  ) then return null; end if;
  return new;
end $$;
revoke all on function public.trg_tarea_meta_inmueble_baja() from public, anon, authenticated;
drop trigger if exists tarea_meta_inmueble_baja on public.crm_tareas;
create trigger tarea_meta_inmueble_baja before insert on public.crm_tareas for each row when (new.origen = 'meta-sync') execute function public.trg_tarea_meta_inmueble_baja();
