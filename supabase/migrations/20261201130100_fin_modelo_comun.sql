-- Modelo financiero común por unidad (doc 34, sección 5.1). RLS: cada unidad ve y opera solo lo suyo.
create table fin_cuentas (
  id uuid primary key default gen_random_uuid(),
  unidad crm_unidad not null,
  nombre text not null,
  tipo text not null check (tipo in ('banco','billetera','caja_chica')),
  moneda text not null default 'ARS' check (moneda in ('ARS','USD')),
  titular text,
  saldo_apertura numeric not null default 0,
  custodia_apertura numeric not null default 0,
  fecha_apertura date not null,
  activa boolean not null default true,
  unique (unidad, nombre)
);

create table fin_centros (
  id uuid primary key default gen_random_uuid(),
  unidad crm_unidad not null,
  tipo text not null check (tipo in ('cliente','obra','operacion','mandato','estructura')),
  nombre text not null,
  contact_id uuid references crm_contacts(id),
  activo boolean not null default true,
  unique (unidad, nombre)
);

create table fin_movimientos (
  id uuid primary key default gen_random_uuid(),
  unidad crm_unidad not null,
  centro_id uuid not null references fin_centros(id),
  cuenta_id uuid references fin_cuentas(id),
  fecha date not null,
  tipo text not null check (tipo in ('cobro','gasto','gasto_trasladable','sueldo','devolucion','reintegro','aporte_socio','retiro_socio','custodia_entra','custodia_sale','pase_interno')),
  categoria text,
  contraparte_tipo text check (contraparte_tipo in ('cliente','proveedor','inversor','socio','acreedor','unidad','otro')),
  contraparte text,
  contact_id uuid references crm_contacts(id),
  socio text references crm_usuarios(clave),
  a_reintegrar boolean not null default false,
  moneda text not null default 'ARS' check (moneda in ('ARS','USD')),
  monto numeric not null check (monto > 0),
  signo smallint not null check (signo in (-1,0,1)),
  tc_blue numeric,
  tc_fecha date,
  monto_usd numeric,
  descripcion text,
  comprobante_url text,
  origen text not null check (origen in ('whatsapp','drive','extracto','manual','migracion')),
  estado text not null default 'bandeja' check (estado in ('bandeja','aprobado','conciliado')),
  aprobado_por text,
  aprobado_en timestamptz,
  cargado_por text,
  legacy_id uuid unique,
  created_at timestamptz not null default now(),
  constraint fin_mov_cuenta_o_socio check (cuenta_id is not null or socio is not null)
);
create index fin_mov_unidad_fecha on fin_movimientos (unidad, fecha);
create index fin_mov_centro on fin_movimientos (centro_id);
create index fin_mov_socio on fin_movimientos (socio) where socio is not null;

create table fin_cobros_esperados (
  id uuid primary key default gen_random_uuid(),
  unidad crm_unidad not null,
  centro_id uuid not null references fin_centros(id),
  concepto text not null,
  moneda text not null default 'ARS' check (moneda in ('ARS','USD')),
  monto numeric not null check (monto > 0),
  vence date,
  estado text not null default 'a_cobrar' check (estado in ('a_cobrar','vencido','cobrado','anulado')),
  movimiento_id uuid references fin_movimientos(id),
  nota text,
  legacy_id uuid unique,
  created_at timestamptz not null default now()
);

create table fin_partidas (
  id text not null,
  unidad crm_unidad not null,
  orden int,
  nombre text not null,
  monto numeric not null,
  grupo int,
  descripcion text,
  activa boolean not null default true,
  primary key (unidad, id)
);

do $$
declare t text;
begin
  foreach t in array array['fin_cuentas','fin_centros','fin_movimientos','fin_cobros_esperados','fin_partidas'] loop
    execute format('alter table %I enable row level security', t);
    execute format('create policy %I on %I for all to authenticated using (crm_opera(unidad)) with check (crm_opera(unidad))', t || '_por_unidad', t);
  end loop;
end $$;
