# Backend del holding (Supabase `dhbyfrjkeecuvlkqlbne`)

## Reglas
- Toda migración se aplica con el MCP de Supabase (`apply_migration`) **y** se guarda en `supabase/migrations/<version>_<nombre>.sql` con el mismo nombre.
- Toda Edge Function se despliega desde este repo (`supabase/functions/<nombre>/`). Si se cambia algo en el panel de Supabase, se trae acá el mismo día.
- Lo recurrente corre en pg_cron + funciones, no en tareas de IA.

## Historial de migraciones
Las 35 migraciones aplicadas hasta el 23/11/2026 están registradas en la base (`supabase_migrations.schema_migrations`, columna `statements`). En el repo solo hay copia de algunas (`migrations/20261123_*.sql`, `migraciones/2026-11-21_tanda1.sql`). Desde el 01/12/2026 cada migración nueva va con su archivo acá. Pendiente: exportar el historial completo al repo.

## Edge Functions (estado al 01/12/2026)
| Función | En repo | Desplegada | Nota |
|---|---|---|---|
| crm-agenda, crm-automatizaciones, crm-calendario, crm-confirmar, crm-fathom, crm-lead-meta, crm-lead-ranka, crm-notificar, crm-oferta, crm-reservas, inmo-followup, inmo-submit-lead, inv-submit-lead, inv-track-visit | Sí | Sí | crm-automatizaciones verificada contra lo desplegado (v5) el 01/12 |
| fin-tc-blue | Sí | Sí | Dólar blue y oficial vendedor diario (finanzas), v2 |
| fin-alertas | Sí | Sí | Mail diario de finanzas: cobros vencidos, por vencer, pagos y ajustes. Prueba: body `{"hoy":"AAAA-MM-DD","solo_a":"mail"}` |
| inv-admin-stats | Sí | No | Sin uso conocido |
| crm-import, save-to-sheets, send-followup-alert | No | Sí | Heredadas de Lovable / importación inicial; candidatas a baja |

## Cron (pg_cron)
| Job | Horario (UTC) | Qué hace |
|---|---|---|
| crm-automatizaciones | `*/5 * * * *` | Secuencias, envíos aprobados, recordatorios |
| crm-calendario | `*/10 * * * *` | Sync iCal de Google Calendar |
| crm-alertas-diarias | `30 11 * * 1-5` | Alertas del día |
| crm-aviso-tanda | `55 11 * * 1-5` | Mail de la tanda de 5 |
| crm-snapshot-semanal | `5 10 * * 1` | Foto semanal del pulso |
| crm-reporte-semanal | `0 11 * * 1` | Reporte del equipo a Mati |
| fin-tc-blue | `15 22 * * 1-5` | Carga el dólar blue y el oficial del día |
| fin-generar-mes | `5 12 1 * *` | Genera los cobros (fees) y pagos (costos recurrentes) del mes |
| fin-marcar-vencidos | `10 12 * * *` | Pasa a vencidos los cobros con vencimiento pasado |
| fin-alertas | `15 12 * * 1-5` | Mail de finanzas a quien opera cada unidad (solo si hay algo para avisar) |

## Tests de base
`supabase/tests/finanzas/*.sql`: cada archivo abre `begin;`, termina en `rollback;` y falla con `raise exception`. Se corren con `execute_sql` del MCP o `psql "$SUPABASE_DB_URL" -v ON_ERROR_STOP=1 -f <archivo>`.
`crm/pruebas/*_test.ts`: lógica pura del front, con `deno test --no-check crm/pruebas/`.

## Datos
`supabase/datos/*.sql`: cargas puntuales de datos (una sola vez, en orden de fecha). Se corren con `execute_sql` después de las migraciones que nombran.
