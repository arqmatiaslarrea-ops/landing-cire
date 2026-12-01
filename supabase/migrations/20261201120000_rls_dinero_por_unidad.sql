-- Etapa 0 del sistema financiero (doc 34): los datos con plata de CIRE solo los lee quien opera esa unidad.
-- Las políticas "for all" que ya existen cubren la lectura de quien opera; se saca la lectura general.
drop policy if exists "lectura usuarios activos" on crm_ofertas;
drop policy if exists "lectura usuarios activos" on crm_propiedades;
drop policy if exists "lectura usuarios activos" on crm_propiedad_inversores;
drop policy if exists "lectura usuarios activos" on crm_campanas_gasto;
create policy "dinero cire: lectura inmobiliaria o desarrolladora" on crm_ofertas
  for select to authenticated using (crm_opera('inmobiliaria') or crm_opera('desarrolladora'));
create policy "dinero cire: lectura inmobiliaria o desarrolladora" on crm_propiedades
  for select to authenticated using (crm_opera('inmobiliaria') or crm_opera('desarrolladora'));
create policy "dinero cire: lectura inmobiliaria o desarrolladora" on crm_propiedad_inversores
  for select to authenticated using (crm_opera('inmobiliaria') or crm_opera('desarrolladora'));
-- El gasto de campañas de CIRE (sale del plan de medios de Ranka) también lo ve Ranka.
create policy "gasto campañas: lectura cire y ranka" on crm_campanas_gasto
  for select to authenticated using (crm_opera('inmobiliaria') or crm_opera('desarrolladora') or crm_opera('ranka'));

-- Políticas de crm_ranka_*: mismo criterio, rol authenticated en lugar de public.
do $$
declare t text; c text;
begin
  foreach t in array array['crm_ranka_config','crm_ranka_partidas','crm_ranka_movimientos','crm_ranka_cobros'] loop
    foreach c in array array['sel','ins','upd','del'] loop
      execute format('drop policy if exists %I on %I', t || '_' || c, t);
    end loop;
    execute format('create policy %I on %I for select to authenticated using (crm_opera(''ranka''))', t || '_sel', t);
    execute format('create policy %I on %I for insert to authenticated with check (crm_opera(''ranka''))', t || '_ins', t);
    execute format('create policy %I on %I for update to authenticated using (crm_opera(''ranka'')) with check (crm_opera(''ranka''))', t || '_upd', t);
    execute format('create policy %I on %I for delete to authenticated using (crm_opera(''ranka''))', t || '_del', t);
  end loop;
end $$;
