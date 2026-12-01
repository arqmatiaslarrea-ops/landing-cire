-- Datos con plata de CIRE: solo los ve quien opera inmobiliaria o desarrolladora.
begin;
do $$
declare n int; total int;
begin
  -- Sofi (activa, solo Ranka) no ve nada
  perform set_config('role', 'authenticated', true);
  perform set_config('request.jwt.claims', '{"email":"sofi.abril.alberto@gmail.com"}', true);
  select count(*) into n from crm_ofertas;              if n > 0 then raise exception 'Sofi ve % ofertas', n; end if;
  select count(*) into n from crm_propiedades;          if n > 0 then raise exception 'Sofi ve % propiedades', n; end if;
  select count(*) into n from crm_propiedad_inversores; if n > 0 then raise exception 'Sofi ve % inversores por propiedad', n; end if;
  -- El gasto de campañas de CIRE sí lo ve Ranka (Mati, 01/12)
  select count(*) into n from crm_campanas_gasto;
  perform set_config('role', 'none', true); select count(*) into total from crm_campanas_gasto; perform set_config('role', 'authenticated', true);
  if n <> total then raise exception 'Sofi ve % de % filas de gasto de campañas', n, total; end if;

  -- Un operador solo de inmobiliaria (no admin) sigue viendo ofertas, propiedades e inversores por propiedad
  perform set_config('role', 'none', true);
  insert into crm_usuarios (email, nombre, clave, unidades, admin, activo) values ('t.inmo@prueba', 'T Inmo', 't_inmo', '{inmobiliaria}', false, true);
  select count(*) into total from crm_ofertas;
  perform set_config('role', 'authenticated', true);
  perform set_config('request.jwt.claims', '{"email":"t.inmo@prueba"}', true);
  select count(*) into n from crm_ofertas; if n <> total then raise exception 'operador de inmobiliaria ve % de % ofertas', n, total; end if;
  perform set_config('role', 'none', true); select count(*) into total from crm_propiedad_inversores;
  perform set_config('role', 'authenticated', true);
  select count(*) into n from crm_propiedad_inversores; if n <> total then raise exception 'operador de inmobiliaria ve % de % inversores por propiedad', n, total; end if;

  -- Mati (admin) ve todo
  perform set_config('request.jwt.claims', '{"email":"arqmatiaslarrea@gmail.com"}', true);
  select count(*) into n from crm_ofertas;
  perform set_config('role', 'none', true); select count(*) into total from crm_ofertas;
  if n <> total then raise exception 'Mati ve % de % ofertas', n, total; end if;

  -- Políticas de crm_ranka_* sin rol public
  select count(*) into n from pg_policy p join pg_class c on c.oid = p.polrelid
   where c.relname like 'crm_ranka%' and p.polroles = '{0}';
  if n > 0 then raise exception '% políticas de crm_ranka_* siguen en rol public', n; end if;
end $$;
rollback;
