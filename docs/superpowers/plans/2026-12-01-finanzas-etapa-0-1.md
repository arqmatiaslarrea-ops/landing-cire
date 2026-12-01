# Finanzas del holding — Etapas 0 y 1 (seguridad + modelo común con Ranka migrado) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Dejar el CRM seguro para cargar plata de cualquier unidad y reemplazar las tablas `crm_ranka_*` por un modelo financiero común por unidad (`fin_*`), con los datos de Ranka migrados y la página Finanzas Ranka leyendo de ahí sin cambiar sus números.

**Architecture:** Todo en Supabase (`dhbyfrjkeecuvlkqlbne`): tablas `fin_*` con RLS por unidad vía `crm_opera(unidad)`, vistas con `security_invoker` para las capas, una Edge Function que carga el dólar blue diario por pg_cron. El front (React + Vite en `crm/`) solo cambia la fuente de datos de `FinanzasRanka.tsx`. Las etapas 2 en adelante (ingesta, WhatsApp, alertas, cierre, agentes) van en planes siguientes.

**Tech Stack:** Postgres 15 (Supabase), Supabase Edge Functions (Deno), pg_cron + pg_net, React 18 + TypeScript 5.5 + supabase-js 2.45, Supabase MCP (`apply_migration`, `execute_sql`, `deploy_edge_function`, `get_edge_function`).

**Spec:** `docs/superpowers/specs/2026-11-30-sistema-financiero-design.md` (copia de `cerebro/34-diseno-sistema-financiero.md`, aprobado por Mati el 30/11/2026).

## Global Constraints

- Proyecto Supabase: `dhbyfrjkeecuvlkqlbne`. Toda migración se aplica con `apply_migration` **y** se guarda en `supabase/migrations/<version>_<nombre>.sql` con el mismo nombre (el repo tiene que quedar igual a lo desplegado).
- Permisos: toda tabla `fin_*` tiene RLS `to authenticated` con `using (crm_opera(unidad)) with check (crm_opera(unidad))`. Ningún rol de una unidad lee datos financieros de otra.
- Las vistas `fin_v_*` se crean con `with (security_invoker = true)`.
- Montos: `monto numeric > 0` siempre, el sentido va en `signo smallint` ∈ {-1, 0, 1}. Moneda original en `moneda` (`'ARS'` o `'USD'`).
- Dolarización: dólar blue **venta** del día real de pago; sábados, domingos y feriados toman el último día anterior con cotización. Fuente: Bluelytics.
- Ranka se muestra en ARS; el USD se guarda para el consolidado.
- El MP de Mati no es cuenta de ninguna unidad: lo pagado o cobrado por ahí lleva `cuenta_id null`, `socio = 'mati'` (cuenta corriente del socio, capa 8).
- Fechas en `America/Argentina/Buenos_Aires`.
- La agencia se escribe "Ranka Agency". En este plan no se cargan CUIT ni CBU.
- Los agentes de IA nunca escriben movimientos `aprobado`/`conciliado` (no aplica todavía, pero ningún default lo puede permitir: el default de `estado` es `'bandeja'`).
- Tests de base: archivos `supabase/tests/finanzas/NN_nombre.sql` que empiezan con `begin;`, terminan con `rollback;` y fallan con `raise exception`. Se corren con `execute_sql` (o `psql "$SUPABASE_DB_URL" -v ON_ERROR_STOP=1 -f archivo`). Pasa = sin error.

## Review Focus

1. Movimientos viejos con `bolsillo = 'Mercado Pago'`: no pueden mover la caja de Ualá; pasan a la cuenta corriente de Mati (test en Task 6).
2. Movimiento en fin de semana, feriado o antes de la primera cotización cargada: toma la cotización anterior; si no hay ninguna, `monto_usd` queda `null` sin error (test en Task 4).
3. Sofi (activa, solo Ranka) no lee filas `fin_*` de desarrolladora ni `crm_ofertas`/`crm_propiedades`; un usuario inactivo (hoy Sol) no lee nada financiero (tests en Tasks 2 y 3).
4. Correr dos veces la migración de datos viejos no duplica nada (test en Task 6).
5. Un alta desde el front con una unidad que el usuario no opera es rechazada por `with check` (test en Task 3).

---

## Etapa 0 — Seguridad

### Task 1: Repo igual a lo desplegado (I1)

**Files:**
- Create: `supabase/migrations/<version>_<name>.sql` × 35 (una por fila de `supabase_migrations.schema_migrations`)
- Delete: `supabase/migrations/20261123_auditoria.sql`, `20261123_mails_internos.sql`, `20261123_tanda2.sql` (quedan reemplazados por sus versiones exportadas)
- Move: `supabase/migraciones/2026-11-21_tanda1.sql` → `archivo-2026-01/supabase-migraciones-viejas/`
- Modify: `supabase/functions/*/index.ts` donde difieran de lo desplegado
- Create: `supabase/README.md`

**Interfaces:**
- Produces: convención `supabase/migrations/<version>_<name>.sql`, que usan todas las tasks siguientes.

- [ ] **Step 1: Exportar migraciones.** Con `execute_sql`: `select version, name, array_to_string(statements, E';\n') from supabase_migrations.schema_migrations order by version;`. Escribir cada una en `supabase/migrations/<version>_<name>.sql` con el contenido tal cual.
- [ ] **Step 2: Verificar.** `ls supabase/migrations/*.sql | wc -l` → `35`. Ningún archivo vacío: `find supabase/migrations -name '*.sql' -empty` → nada.
- [ ] **Step 3: Exportar funciones.** Para cada función de `list_edge_functions`, `get_edge_function` y comparar con `supabase/functions/<nombre>/`. Si difiere, gana lo desplegado: sobrescribir el archivo del repo. Si existe desplegada y no en el repo, agregarla.
- [ ] **Step 4: Verificar.** Repetir la comparación: 0 diferencias. Listar en `supabase/README.md` cada función con su cron (de `cron.job`) y la regla: "toda migración se aplica con MCP y se guarda acá con el mismo nombre; toda función se despliega desde este repo".
- [ ] **Step 5: Commit**

```bash
git add supabase archivo-2026-01
git commit -m "chore(supabase): repo igual a lo desplegado (migraciones y funciones)"
```

### Task 2: Cerrar la lectura cruzada de datos de plata (I11)

Decisión del plan [H]: se cierran solo las tablas con montos de CIRE. El resto sigue "todos ven todo" hasta que Mati resuelva el pendiente #27 de la bitácora.

**Files:**
- Create: `supabase/migrations/20261201120000_rls_dinero_por_unidad.sql`
- Test: `supabase/tests/finanzas/01_rls_dinero_cire.sql`

**Interfaces:**
- Consumes: `crm_opera(u crm_unidad) returns boolean`, `crm_activo()`, `crm_es_admin()` (ya existen).
- Produces: helper de tests `fin_test_como(email text)` (en el archivo de test, no en la base): `set local role authenticated; select set_config('request.jwt.claims', json_build_object('email', email)::text, true);`

- [ ] **Step 1: Escribir el test que falla.** Como `sofi.abril.alberto@gmail.com`: `select count(*) from crm_ofertas` = 0, `crm_propiedades` = 0, `crm_propiedad_inversores` = 0, `crm_campanas_gasto` = 0. Como `arqmatiaslarrea@gmail.com`: cada una > 0 (o igual al conteo como `postgres`). Políticas de `crm_ranka_*`: `select count(*) from pg_policy p join pg_class c on c.oid=p.polrelid where c.relname like 'crm_ranka%' and p.polroles = '{0}'` = 0.
- [ ] **Step 2: Correrlo.** Expected: FAIL (Sofi ve ofertas).
- [ ] **Step 3: Migración.** Reemplazar la política de lectura de esas 4 tablas por `using (crm_opera('inmobiliaria') or crm_opera('desarrolladora'))`, `to authenticated`. Recrear las 16 políticas de `crm_ranka_*` con `to authenticated` (misma condición). No tocar escrituras existentes salvo el rol.
- [ ] **Step 4: Correr el test.** Expected: PASS. Correr también `get_advisors` (security): sin alertas nuevas.
- [ ] **Step 5: Verificar que el CRM no se rompe para Sofi.** `npm --prefix crm run build` pasa; en las páginas MiDia, Agenda e Inicio las consultas a `crm_ofertas` devuelven listas vacías, no errores (revisar que el código no haga `.single()` sobre esas tablas: `grep -n "crm_ofertas\|crm_propiedades" crm/src -r | grep single`).
- [ ] **Step 6: Commit**

```bash
git add supabase/migrations/20261201120000_rls_dinero_por_unidad.sql supabase/tests/finanzas/01_rls_dinero_cire.sql
git commit -m "fix(rls): datos de plata de CIRE solo para quien opera la unidad"
```

---

## Etapa 1 — Modelo común

### Task 3: Tablas `fin_*` con RLS por unidad

**Files:**
- Create: `supabase/migrations/20261201130000_fin_unidad_wholesaling.sql` (solo `alter type crm_unidad add value if not exists 'wholesaling';` — va sola porque no puede compartir transacción)
- Create: `supabase/migrations/20261201130100_fin_modelo_comun.sql`
- Test: `supabase/tests/finanzas/02_fin_rls.sql`

**Interfaces — Produces (tablas):**
- `fin_cuentas(id uuid pk default gen_random_uuid(), unidad crm_unidad not null, nombre text not null, tipo text not null check (tipo in ('banco','billetera','caja_chica')), moneda text not null default 'ARS', titular text, saldo_apertura numeric not null default 0, custodia_apertura numeric not null default 0, fecha_apertura date not null, activa boolean not null default true, unique (unidad, nombre))`
- `fin_centros(id uuid pk, unidad crm_unidad not null, tipo text not null check (tipo in ('cliente','obra','operacion','mandato','estructura')), nombre text not null, contact_id uuid references crm_contacts(id), activo boolean not null default true, unique (unidad, nombre))`
- `fin_movimientos(id uuid pk, unidad crm_unidad not null, centro_id uuid not null references fin_centros, cuenta_id uuid references fin_cuentas, fecha date not null, tipo text not null check (tipo in ('cobro','gasto','gasto_trasladable','sueldo','devolucion','reintegro','aporte_socio','retiro_socio','custodia_entra','custodia_sale','pase_interno')), categoria text, contraparte_tipo text check (contraparte_tipo in ('cliente','proveedor','inversor','socio','acreedor','unidad','otro')), contraparte text, contact_id uuid references crm_contacts(id), socio text references crm_usuarios(clave), a_reintegrar boolean not null default false, moneda text not null default 'ARS' check (moneda in ('ARS','USD')), monto numeric not null check (monto > 0), signo smallint not null check (signo in (-1,0,1)), tc_blue numeric, monto_usd numeric, descripcion text, comprobante_url text, origen text not null check (origen in ('whatsapp','drive','extracto','manual','migracion')), estado text not null default 'bandeja' check (estado in ('bandeja','aprobado','conciliado')), aprobado_por text, aprobado_en timestamptz, cargado_por text, legacy_id uuid unique, created_at timestamptz not null default now())` + check: `cuenta_id is not null or socio is not null` (si no mueve una cuenta de la unidad, tiene que ser de un socio).
- `fin_cobros_esperados(id uuid pk, unidad crm_unidad not null, centro_id uuid not null references fin_centros, concepto text not null, moneda text not null default 'ARS', monto numeric not null check (monto > 0), vence date, estado text not null default 'a_cobrar' check (estado in ('a_cobrar','vencido','cobrado','anulado')), movimiento_id uuid references fin_movimientos, nota text, legacy_id uuid unique, created_at timestamptz default now())`
- `fin_partidas(id text, unidad crm_unidad not null, orden int, nombre text not null, monto numeric not null, grupo int, descripcion text, activa boolean not null default true, primary key (unidad, id))`
- Índices: `fin_movimientos (unidad, fecha)`, `(centro_id)`, `(socio) where socio is not null`.

- [ ] **Step 1: Test que falla.** Insertar como `postgres` una cuenta y un centro de `ranka` y otro de `desarrolladora`, con un movimiento cada uno. Como Sofi: ve 1 movimiento (ranka), 0 de desarrolladora; `insert` de un movimiento con `unidad='desarrolladora'` → debe fallar (atrapar `insufficient_privilege`/`check_violation` de RLS en un bloque `begin … exception when others then … end` y `raise` si NO falló). Como Sol (`ms.kasianczuk@gmail.com`, inactiva): ve 0. Insert con `monto = -5` → falla por check. Insert con `cuenta_id null` y `socio null` → falla. Default de `estado` = `'bandeja'`.
- [ ] **Step 2: Correrlo.** Expected: FAIL (tablas no existen).
- [ ] **Step 3: Migraciones** con las definiciones de arriba, `enable row level security` y una política `for all to authenticated using (crm_opera(unidad)) with check (crm_opera(unidad))` por tabla.
- [ ] **Step 4: Correr el test.** Expected: PASS.
- [ ] **Step 5: Commit**

```bash
git add supabase/migrations/20261201130000_fin_unidad_wholesaling.sql supabase/migrations/20261201130100_fin_modelo_comun.sql supabase/tests/finanzas/02_fin_rls.sql
git commit -m "feat(finanzas): modelo común fin_* con RLS por unidad"
```

### Task 4: Dólar blue diario y dolarización

**Files:**
- Create: `supabase/migrations/20261201140000_fin_tc_blue.sql`
- Create: `supabase/functions/fin-tc-blue/index.ts`, `supabase/functions/fin-tc-blue/parse.ts`, `supabase/functions/fin-tc-blue/parse_test.ts`
- Test: `supabase/tests/finanzas/03_tc_blue.sql`

**Interfaces:**
- Produces: tabla `fin_tc_blue(fecha date primary key, venta numeric not null, compra numeric, fuente text not null default 'bluelytics', cargado timestamptz default now())` — RLS: `select to authenticated using (crm_activo())`, sin políticas de escritura (solo service role).
- Produces: `fin_tc_de(f date) returns numeric` — `venta` de la mayor `fecha <= f`; `null` si no hay. `stable`.
- Produces: trigger `before insert or update of fecha, monto, moneda, tc_blue on fin_movimientos` → si `moneda='ARS'` y `tc_blue is null` → `tc_blue := fin_tc_de(fecha)`; `monto_usd := case moneda when 'USD' then monto else monto / nullif(tc_blue,0) end`.
- Produces: `fin_completar_tc() returns int` — recalcula `tc_blue`/`monto_usd` de las filas ARS con `tc_blue is null`; devuelve cuántas tocó. La llama la función al terminar de cargar.
- Produces: `parseBluelytics(json: unknown): { fecha: string; venta: number; compra: number }[]` en `parse.ts` — se queda solo con `source === 'Blue'`, fecha `YYYY-MM-DD`.

- [ ] **Step 1: Test de parse que falla** (`parse_test.ts`, `deno test`): con `[{"date":"2026-11-27","source":"Blue","value_sell":1230,"value_buy":1210},{"date":"2026-11-27","source":"Oficial","value_sell":1050,"value_buy":1000}]` → `[{fecha:"2026-11-27",venta:1230,compra:1210}]`; con `{}` o basura → `[]` sin tirar.
- [ ] **Step 2: Test SQL que falla** (`03_tc_blue.sql`): cargar `('2026-11-27', 1230)` y `('2026-11-30', 1240)`. `fin_tc_de('2026-11-29')` (domingo) = 1230. `fin_tc_de('2026-11-30')` = 1240. `fin_tc_de('2020-01-01')` es null. Movimiento ARS 123000 del 29/11 → `tc_blue`=1230 y `monto_usd`=100. Movimiento ARS del 2020 → `monto_usd` null, sin error. Movimiento USD 50 → `monto_usd`=50.
- [ ] **Step 3: Correr ambos.** Expected: FAIL.
- [ ] **Step 4: Implementar** migración + `parse.ts` + `index.ts` (GET a `https://api.bluelytics.com.ar/v2/evolution.json` [V: confirmar forma del JSON antes de escribir el parser], upsert en `fin_tc_blue` con service role, `select fin_completar_tc()`, responde `{cargadas, completadas}`). Cron: `'15 22 * * 1-5'` llamando a la función con `net.http_post`, igual que `crm-alertas-diarias`.
- [ ] **Step 5: Correr ambos tests.** Expected: PASS.
- [ ] **Step 6: Desplegar y cargar histórico.** `deploy_edge_function fin-tc-blue`, invocarla una vez; verificar `select min(fecha), max(fecha), count(*) from fin_tc_blue` cubre desde `2026-09-01` hasta el último día hábil.
- [ ] **Step 7: Commit**

```bash
git add supabase/migrations/20261201140000_fin_tc_blue.sql supabase/functions/fin-tc-blue supabase/tests/finanzas/03_tc_blue.sql
git commit -m "feat(finanzas): dólar blue diario y dolarización por movimiento"
```

### Task 5: Vistas de capas

**Files:**
- Create: `supabase/migrations/20261201150000_fin_vistas_capas.sql`
- Test: `supabase/tests/finanzas/04_capas.sql`

**Interfaces — Produces:**
- `fin_v_saldo_cuenta(unidad, cuenta_id, nombre, saldo)` = `saldo_apertura + Σ(signo·monto)` de movimientos de esa cuenta con `fecha >= fecha_apertura` y `estado in ('aprobado','conciliado')`.
- `fin_v_cuenta_socio(unidad, socio, deuda_con_socio)` — positivo = la unidad le debe al socio:
  `Σ(cuenta_id is null and socio = s: −signo·monto)` + `Σ(tipo='aporte_socio' and cuenta_id is not null and a_reintegrar and socio = s: +monto)` − `Σ(tipo='reintegro' and socio = s: monto)`. Los `retiro_socio` no generan deuda. Solo `estado in ('aprobado','conciliado')`.
- `fin_v_capas(unidad, caja, custodia, por_cobrar, por_cobrar_vencido, deuda_socios, reserva, caja_libre, caja_libre_post_reserva)`:
  - `caja` = Σ `fin_v_saldo_cuenta.saldo`
  - `custodia` = Σ `custodia_apertura` + Σ(signo·monto de tipos `custodia_entra`/`custodia_sale` con cuenta) 
  - `por_cobrar` = Σ monto de `fin_cobros_esperados` en `a_cobrar`/`vencido`; `por_cobrar_vencido` = solo `vencido`
  - `deuda_socios` = Σ positivos de `fin_v_cuenta_socio`
  - `reserva` = Σ `fin_partidas.monto` activas
  - `caja_libre` = `caja − custodia − deuda_socios` (el "por pagar a 30 días" completo entra en la etapa 2; hoy la única deuda modelada es con socios)
  - `caja_libre_post_reserva` = `caja_libre − reserva`
- Todas `with (security_invoker = true)`.

- [ ] **Step 1: Test que falla.** Con datos de prueba en `ranka`: cuenta apertura 1.000.000 y custodia apertura 100.000; cobro +500.000 (Ualá, conciliado); gasto −200.000 (Ualá, aprobado); gasto −50.000 en `bandeja` (no cuenta); Canva −30.000 con `cuenta_id null, socio 'mati'`; `custodia_entra` +80.000 (Ualá); reintegro a mati −10.000 (Ualá); cobro esperado 300.000 vencido; partida 400.000. Esperado: caja = 1.000.000+500.000−200.000+80.000−10.000 = **1.370.000**; custodia = **180.000**; deuda_socios = 30.000−10.000 = **20.000**; caja_libre = **1.170.000**; post reserva = **770.000**; por_cobrar_vencido = **300.000**. Como Sofi ve la fila de ranka; ninguna de desarrolladora.
- [ ] **Step 2: Correrlo.** Expected: FAIL.
- [ ] **Step 3: Migración** con las vistas.
- [ ] **Step 4: Correr el test.** Expected: PASS.
- [ ] **Step 5: Commit**

```bash
git add supabase/migrations/20261201150000_fin_vistas_capas.sql supabase/tests/finanzas/04_capas.sql
git commit -m "feat(finanzas): vistas de capas, cuenta corriente de socios y caja libre"
```

### Task 6: Migrar los datos de `crm_ranka_*`

**Files:**
- Create: `supabase/migrations/20261201160000_fin_migrar_ranka.sql` (función `fin_migrar_ranka() returns jsonb` + su llamada)
- Test: `supabase/tests/finanzas/05_migracion_ranka.sql`

**Interfaces:**
- Consumes: tablas de Task 3, vistas de Task 5, `crm_ranka_config/partidas/movimientos/cobros` (no se modifican).
- Produces: `fin_migrar_ranka() returns jsonb` → `{"movimientos": n, "cobros": n, "partidas": n}` de lo insertado; idempotente (`on conflict (legacy_id) do nothing`, `on conflict (unidad, nombre)` / `(unidad, id)` do nothing).

Reglas de mapeo (decididas):
| `crm_ranka_movimientos.tipo` | `fin_movimientos.tipo` |
|---|---|
| Cobro de cliente | cobro |
| Pago a proveedor, Gasto de estructura | gasto |
| Sueldo | sueldo |
| Devolución a cliente | devolucion |
| Pauta de terceros — entra / — sale | custodia_entra / custodia_sale |
| Aporte de capital | aporte_socio |
| Retiro de socio | retiro_socio |
| Movimiento interno | pase_interno |

- Cuenta: `fin_cuentas` "Ualá" (`unidad 'ranka'`, `tipo 'billetera'`, titular "Matías Larrea", `saldo_apertura`, `custodia_apertura`, `fecha_apertura` de `crm_ranka_config`).
- `bolsillo = 'Ualá'` → `cuenta_id` Ualá, `estado 'conciliado'`. `bolsillo = 'Mercado Pago'` → `cuenta_id null`, `socio 'mati'`, `a_reintegrar true`, `estado 'aprobado'`. Cualquier otro bolsillo → abortar la migración con `raise exception` nombrando el valor.
- Centro: `cliente` no nulo y distinto de 'Ranka'/'Varios' → centro `tipo 'cliente'` con ese nombre; si no → centro "Estructura Ranka" (`tipo 'estructura'`).
- `origen 'migracion'`, `legacy_id = id` viejo, `contraparte`, `categoria`, `descripcion`, `monto`, `signo`, `fecha`, `cargado_por` se copian.
- Cobros: `estado` igual, `legacy_id`, centro por `cliente`, `movimiento_id` traducido por `legacy_id` si existe.
- Partidas: copia directa con `unidad 'ranka'`.

- [ ] **Step 1: Test que falla.** Dentro de `begin … rollback`: correr `fin_migrar_ranka()` dos veces; la segunda devuelve todos ceros. Calcular con la fórmula vieja (desde `crm_ranka_*`): `caja_vieja = saldo_apertura + Σ(signo·monto where bolsillo='Ualá' and fecha >= fecha_apertura)`, `custodia_vieja = custodia_apertura + Σ(signo·monto where tipo like 'Pauta de terceros%' and fecha >= fecha_apertura)`, `por_cobrar_viejo`, `overhead_viejo = Σ partidas.monto`. Assert: `fin_v_capas` de ranka da `caja = caja_vieja`, `custodia = custodia_vieja`, `por_cobrar = por_cobrar_viejo`, `reserva = overhead_viejo`. Assert: `count(fin_movimientos where unidad='ranka') = 14`, `fin_cobros_esperados = 7`, `fin_partidas = 9`. Assert: ningún movimiento con `cuenta_id` Ualá proviene de un `bolsillo='Mercado Pago'` (join por `legacy_id`), y `deuda_socios` = Σ(−signo·monto) de los de Mercado Pago.
- [ ] **Step 2: Correrlo.** Expected: FAIL.
- [ ] **Step 3: Migración** con la función y su llamada; después de aplicarla, `revoke insert, update, delete on crm_ranka_config, crm_ranka_partidas, crm_ranka_movimientos, crm_ranka_cobros from authenticated` (quedan de solo lectura hasta el primer cierre en el modelo nuevo; se borran en la etapa 3).
- [ ] **Step 4: Correr el test.** Expected: PASS. Correr también `fin_migrar_ranka()` en real y guardar el JSON que devuelve en el mensaje del commit.
- [ ] **Step 5: Commit**

```bash
git add supabase/migrations/20261201160000_fin_migrar_ranka.sql supabase/tests/finanzas/05_migracion_ranka.sql
git commit -m "feat(finanzas): migrar Ranka a fin_* (movimientos, cobros, partidas)"
```

### Task 7: Finanzas Ranka lee del modelo nuevo

**Files:**
- Create: `crm/src/finanzas/datos.ts`
- Modify: `crm/src/paginas/FinanzasRanka.tsx` (carga en líneas ~45-52, cálculos ~56-65, altas y bajas ~90-107)
- Modify: `cerebro/27-sistemas-crm-y-landings.md` vía Projects (una línea: Finanzas Ranka lee de `fin_*`; `crm_ranka_*` de solo lectura)

**Interfaces:**
- Consumes: `fin_movimientos`, `fin_cobros_esperados`, `fin_partidas`, `fin_cuentas`, `fin_centros`, `fin_v_capas`.
- Produces (en `datos.ts`):
  - `type Capas = { caja: number; custodia: number; por_cobrar: number; por_cobrar_vencido: number; deuda_socios: number; reserva: number; caja_libre: number; caja_libre_post_reserva: number }`
  - `cargarFinanzas(unidad: Unidad): Promise<{ capas: Capas; movimientos: Movimiento[]; cobros: CobroEsperado[]; partidas: Partida[]; centros: Centro[]; cuentas: Cuenta[] }>`
  - `altaMovimiento(m: NuevoMovimiento): Promise<void>` — siempre `origen 'manual'`, `estado 'aprobado'` (alta manual por un socio = aprobada por quien la carga; `aprobado_por = yo.clave`). Si el medio elegido es "Pagado por un socio", manda `cuenta_id null`, `socio`, `a_reintegrar true`.
  - `cobrar(c: CobroEsperado, cuentaId: string, yo: string): Promise<void>` — crea el movimiento `cobro` y marca el cobro `cobrado` con su `movimiento_id`.
  - `TIPOS_UI` — los 10 tipos que hoy muestra la página mapeados a `fin_movimientos.tipo` con la tabla de Task 6; el desplegable "Bolsillo" pasa a "Medio" con opciones `Ualá` y `Pagado por un socio (a reintegrar)`.

- [ ] **Step 1: Capturar los números de hoy.** Antes de tocar el front, con la página vieja abierta como Mati: anotar Caja Ualá, Terceros en custodia, Por cobrar, Vencido, Reserva de overhead y Libre después de todo.
- [ ] **Step 2: Implementar `datos.ts`** con las firmas de arriba.
- [ ] **Step 3: Cambiar `FinanzasRanka.tsx`** para usar `cargarFinanzas('ranka')`: los totales salen de `capas` (no se recalculan en el front); resultado del mes y margen por cliente se siguen calculando en el front sobre `movimientos` con los mismos filtros (fuera de resultado: `custodia_entra`, `custodia_sale`, `aporte_socio`, `retiro_socio`, `pase_interno`, `reintegro`). Se suma un renglón "Le debemos a socios" con `deuda_socios`.
- [ ] **Step 4: Build.** `npm --prefix crm run build` → sin errores.
- [ ] **Step 5: Verificar en la página.** `npm --prefix crm run dev`, entrar como Mati: Caja, Custodia, Por cobrar, Vencido y Reserva iguales al Step 1. "Libre" cambia solo por la deuda con socios (lo pagado por MP); la diferencia tiene que ser exactamente `deuda_socios`. Cargar un movimiento de prueba, verlo en la lista y en la caja, borrarlo.
- [ ] **Step 6: Commit**

```bash
git add crm/src/finanzas/datos.ts crm/src/paginas/FinanzasRanka.tsx
git commit -m "feat(crm): Finanzas Ranka lee del modelo común fin_*"
```

- [ ] **Step 7: Publicar.** Push de la rama y PR a `main` (Vercel despliega el CRM al mergear). Avisar a Mati el resultado del Step 5 y el JSON de la migración.

---

## Fuera de este plan (planes siguientes)

Etapa 2: compromisos con IPC, cobros esperados automáticos, bandeja, ingesta por Drive y WhatsApp Cloud API, extracto mensual y conciliación, alertas por campana + mail. Etapa 3: cierre mensual con integridad y snapshot, reporte mensual, pulso financiero, agente de consulta, baja de `crm_ranka_*`. Etapas 4 a 6: consolidado, obras (validación contra Amenábar), wholesaling e inmobiliaria.
