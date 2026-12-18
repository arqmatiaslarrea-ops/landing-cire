-- Permisos por unidad de negocio (Mati, 18/12/2026): cada usuario ve solo lo de las unidades que opera.
-- Reemplaza el criterio del 21/11 ("todos ven todo, cada uno opera su unidad").
--   CIRE  = inmobiliaria + desarrolladora (Juan).   Ranka = ranka + ranka_by_cire (Sofi).   Admin (Mati) ve todo.
--   Pauta, campañas y Cerebro: solo admin.   Contactos sin oportunidad en ninguna unidad (bases importadas): solo admin.

create or replace function public.crm_ve_contacto(p_contact uuid)
returns boolean language sql stable security definer set search_path to 'public' as $$
  select crm_es_admin()
      or exists (select 1 from crm_relations r where r.contact_id = p_contact and crm_opera(r.unidad));
$$;
create or replace function public.crm_es_cire()
returns boolean language sql stable security definer set search_path to 'public' as $$
  select crm_opera('inmobiliaria'::crm_unidad) or crm_opera('desarrolladora'::crm_unidad);
$$;
create or replace function public.crm_mi_clave()
returns text language sql stable security definer set search_path to 'public' as $$
  select clave from crm_usuarios where lower(email) = lower(auth.jwt()->>'email') and activo limit 1;
$$;

-- Contactos y todo lo que cuelga del contacto
drop policy if exists "lectura usuarios activos" on public.crm_contacts;
create policy "lectura por unidad" on public.crm_contacts for select using (crm_ve_contacto(id));
drop policy if exists "lectura usuarios activos" on public.crm_contact_profiles;
create policy "lectura por unidad" on public.crm_contact_profiles for select using (crm_ve_contacto(contact_id));
drop policy if exists "lectura usuarios activos" on public.crm_descubrimientos;
create policy "lectura por unidad" on public.crm_descubrimientos for select using (crm_ve_contacto(contact_id));
drop policy if exists "lectura usuarios activos" on public.crm_inscripciones;
create policy "lectura por unidad" on public.crm_inscripciones for select using (crm_ve_contacto(contact_id));
drop policy if exists "lectura usuarios activos" on public.crm_envios;
create policy "lectura por unidad" on public.crm_envios for select using (crm_es_admin() or (contact_id is not null and crm_ve_contacto(contact_id)));
drop policy if exists "mensajes_lectura" on public.crm_mensajes;
create policy "lectura por unidad" on public.crm_mensajes for select using (crm_es_admin() or (contact_id is not null and crm_ve_contacto(contact_id)));
drop policy if exists "lectura usuarios activos" on public.crm_activities;
create policy "lectura por unidad" on public.crm_activities for select using (
  case when unidad is not null then crm_opera(unidad) else crm_es_admin() or (contact_id is not null and crm_ve_contacto(contact_id)) end);
drop policy if exists "archivos_lectura" on public.crm_archivos;
create policy "lectura por unidad" on public.crm_archivos for select using (
  case when unidad is not null then crm_opera(unidad) else crm_es_admin() or (contact_id is not null and crm_ve_contacto(contact_id)) end);

-- Oportunidades, reuniones y tareas: las de mi unidad, más las que están a mi nombre
drop policy if exists "lectura usuarios activos" on public.crm_relations;
drop policy if exists "lectura usuarios activos" on public.crm_reuniones;
create policy "lectura por unidad" on public.crm_reuniones for select using (crm_opera(unidad) or responsable = crm_mi_clave());
drop policy if exists "lectura usuarios activos" on public.crm_tareas;
create policy "lectura por unidad" on public.crm_tareas for select using (
  (unidad is not null and crm_opera(unidad)) or (unidad is null and crm_es_admin()) or responsable = crm_mi_clave());

-- Calendario de Google sincronizado: cada uno ve el suyo
drop policy if exists "cal_ev_sel" on public.crm_calendario_eventos;
create policy "cal_ev_sel" on public.crm_calendario_eventos for select using (crm_es_admin() or usuario = crm_mi_clave());

-- Listas, objetivos y secuencias: por unidad
drop policy if exists "lectura usuarios activos" on public.crm_listas;
drop policy if exists "lectura usuarios activos" on public.crm_lista_miembros;
drop policy if exists "lectura usuarios activos" on public.crm_objetivos;
create policy "lectura por unidad" on public.crm_objetivos for select using (crm_opera(unidad));
drop policy if exists "lectura usuarios activos" on public.crm_secuencias;
create policy "lectura por unidad" on public.crm_secuencias for select using (unidad is null or crm_opera(unidad));

-- Solo CIRE (inmobiliaria o desarrolladora)
do $$ declare t text; begin
  foreach t in array array['crm_leads_meta','crm_inmuebles_venta','crm_gremios','crm_difusiones','crm_obra_tareas','crm_obra_plantilla','crm_sondas_rangos','crm_material','crm_guiones_wa'] loop
    execute format('drop policy if exists "lectura usuarios activos" on public.%I', t);
    execute format('drop policy if exists "lectura cire" on public.%I', t);
    execute format('create policy "lectura cire" on public.%I for select using (crm_es_cire())', t);
  end loop;
end $$;
drop policy if exists "bloqueantes_lectura" on public.crm_bloqueantes;
create policy "bloqueantes_lectura" on public.crm_bloqueantes for select using (crm_es_cire());
drop policy if exists "cierre_docs_lectura" on public.crm_cierre_docs;
create policy "cierre_docs_lectura" on public.crm_cierre_docs for select using (crm_es_cire());

-- Solo Mati: Cerebro, pauta y campañas
drop policy if exists "lectura usuarios activos" on public.crm_cerebro;
create policy "lectura admin" on public.crm_cerebro for select using (crm_es_admin());
drop policy if exists "lectura usuarios activos" on public.crm_snapshots;
create policy "lectura admin" on public.crm_snapshots for select using (crm_es_admin());
drop policy if exists "gasto campañas: lectura cire y ranka" on public.crm_campanas_gasto;
do $$ declare t text; begin
  foreach t in array array['meta_ads_cuentas','meta_ads_campanas','meta_ads_conjuntos','meta_ads_anuncios','meta_ads_diario','meta_ads_corridas','meta_ads_reglas','mkt_gastos_otros','meta_aprendizaje'] loop
    execute format('drop policy if exists "pauta: lectura cire y ranka" on public.%I', t);
    execute format('drop policy if exists "pauta: admin" on public.%I', t);
    execute format('create policy "pauta: admin" on public.%I for select using (crm_es_admin())', t);
  end loop;
end $$;
drop policy if exists "pauta: carga manual" on public.mkt_gastos_otros;
create policy "pauta: carga manual" on public.mkt_gastos_otros for all using (crm_es_admin()) with check (crm_es_admin());
drop policy if exists "pauta: editar reglas" on public.meta_ads_reglas;
create policy "pauta: editar reglas" on public.meta_ads_reglas for all using (crm_es_admin()) with check (crm_es_admin());
drop policy if exists "meta_contactos_lectura" on public.meta_contactos;
create policy "meta_contactos_lectura" on public.meta_contactos for select to authenticated using (crm_es_admin());
drop policy if exists "meta_sync_corridas_lectura" on public.meta_sync_corridas;
create policy "meta_sync_corridas_lectura" on public.meta_sync_corridas for select to authenticated using (crm_es_admin());
