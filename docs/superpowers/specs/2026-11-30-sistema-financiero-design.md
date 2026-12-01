# 34 — Diseño: sistema financiero del holding en el CRM (Ranka como primera unidad)

> 30/11/2026 · Sale de la sesión de diseño en el proyecto CIRE · Reemplaza las secciones 5 a 7 del handoff "HANDOFF — Sistema financiero del ecosistema (CRM)" del mismo día.
> Estado: **aprobado por Mati el 30/11/2026.** Próximo paso: plan de implementación para Claude Code (repo `arqmatiaslarrea-ops/landing-cire`) y registro en bitácora y mapa de documentos.
> Convenciones del Cerebro: [H] = hipótesis o decisión de Claude, no validada por Mati. [V] = dato a verificar. Lo demás lo dijo o decidió Mati.

## 1. Para qué y por qué

Mati quiere poder consultar en cualquier momento el estado financiero de todas las unidades del holding desde un tablero dentro del CRM de CIRE, con datos que entren solos, una sesión de cierre periódica y alertas cuando hay que cobrar, ajustar o actualizar algo. Ranka Agency es la primera unidad que se conecta. La estructura tiene que servir para todas las demás (desarrolladora / Fix & Flip, wholesaling, inmobiliaria) y alinearse después con el tablero del Cerebro.

Lo que más plata y tiempo le costó, en sus palabras, y que este sistema tiene que resolver:
- **Vergüenza** por no saber qué pagó cada cliente y tener que preguntar quién hizo qué movimiento o a quién reclamar.
- **Plata** por cargar a mano los movimientos de las cajas de obra: se desordena, y si no lo lleva bien termina poniendo de su bolsillo y se le comen los excedentes (en Amenábar su aporte llegó a $11,9 M sin aviso).
- **Plata** por no saber cuándo delegar o automatizar: ser lento sale caro.
- **Plata** por no estar arriba de ventas y seguimientos. Eso ya lo cubre el pulso comercial del CRM; acá solo se tiende el puente (ver 6.4).
- El tiempo en obra se trata desde estrategia, no en este sistema.

Contexto de negocio: la administración es una función transversal que Mati quiere delegar a un operador administrativo part-time (piloto previsto en marzo 2027, `16-admin-finanzas.md`). Objetivo 2027 [H del Cerebro]: Mati dedica como máximo 4 h por semana a esto.

## 2. Objetivos, no-objetivos y anti-objetivos

**Objetivos**
1. Una sola fuente de verdad financiera para todas las unidades: el CRM de CIRE (Supabase `dhbyfrjkeecuvlkqlbne`).
2. Ingesta de comprobantes sin tipear: foto, PDF o captura → IA → bandeja → aprobación.
3. Cada cobro de cliente cruzado con su cliente; lo que no cruza queda a la vista hasta que alguien lo asigne.
4. Alertas que **le llegan** a la persona, sin depender de que abra el CRM.
5. Cierre mensual con control de integridad que cierra en cero, y foto mensual guardada.
6. Tablero por unidad y consolidado del holding, con las 8 capas de la sección 5.
7. Que la parte manual que quede (subir el extracto mensual, aprobar la bandeja) la pueda hacer el operador, no Mati.

**No-objetivos (por ahora)**
- Leer el banco en tiempo real. Ualá no tiene API oficial; se usa extracto mensual (sección 4.1).
- Mudar cuentas: ni Ualá → otra cuenta, ni Canva y otras herramientas de Mercado Pago a tarjeta Ualá. Queda para cuando el contador defina la figura jurídica.
- Contabilidad formal o fiscal (libros, IVA, monotributo). El sistema es de gestión. Lo fiscal, a validar con profesional matriculado.
- Conectar las unidades distintas de Ranka en esta primera etapa. El modelo las contempla; se conectan en etapas siguientes.
- Duplicar el pulso comercial.

**Anti-objetivos (aunque funcione técnicamente, sería un fracaso si…)**
- …es un procedimiento manual disfrazado de sistema (planillas que alguien tiene que mantener a mano para que el tablero sea verdad).
- …la carga o la aprobación dependen de Mati.
- …una alerta importante solo existe en la campana del CRM y nadie la ve.
- …un agente de IA escribe movimientos de plata sin que una persona los apruebe, o el mismo comprobante da resultados distintos en dos corridas.
- …el rol de una unidad puede leer datos financieros de otra.
- …el tablero muestra caja sin descontar la plata que no es de la unidad (custodia de pauta, aportes de inversores sin usar).

## 3. Restricciones

1. **Sin dato bancario automático.** Ualá no tiene API oficial para cuentas personales; leer el banco con usuario y clave (bots o agregadores) está descartado por seguridad y por las condiciones de Ualá.
2. **WhatsApp:** no se puede leer un grupo común por la vía oficial. Mati ya tiene WhatsApp Business. Para la ingesta y las alertas hace falta ese número dado de alta en la **API de WhatsApp Cloud** (app de Meta, token, webhook). [V] Confirmar si el número queda en la app de WhatsApp Business en modo coexistencia o pasa a ser solo API: cambia cómo Mati sigue usando ese número a mano.
3. **Seguridad del CRM (auditoría 23/11):** hoy el rol de Ranka puede leer toda la base de CIRE (I11) y el repo no coincide con lo deployado en `crm-automatizaciones` (I1). Se resuelve **antes** de cargar CUIT, CBU o montos de otras unidades (etapa 0). Además: las políticas de las tablas `crm_ranka_*` hoy están asignadas al rol `public` y las de insert no tienen condición visible [V: revisar `with check`].
4. **Fiscal:** la cuenta de Ranka está a nombre de Mati y la facturación superó la categoría del monotributo. Las unidades hoy no son personas jurídicas separadas. A validar con contador matriculado.
5. **Calendario de cobro:** los clientes de Ranka pagan en los primeros días hábiles del mes siguiente. Alertas y cierres respetan días hábiles y `crm_feriados`.
6. **Permisos:** Sofi y Sol tienen la misma jerarquía que Mati, con alcance limitado a las unidades donde participan (no para esconder, sino para no marear).
7. **Reporting a socias y clientes:** siempre mensual.
8. **Comprobantes:** se guardan en Drive `RANKA/Finanzas/Comprobantes/AAAA-MM` (decisión previa). La planilla `AA-VIGENTE Ranka_Tablero_Gestion_2026` queda como modelo y export, no como fuente de verdad.
9. **Moneda:** el holding mide en USD; cada movimiento se dolariza al blue del día real de pago (regla 5.2).
10. **Tiempo de Mati:** lunes a viernes de 9 a 18. Lo que no entra no se hace.

## 4. Decisiones tomadas en esta sesión

### 4.1 Dato bancario: opción C
Hoy: Ualá + **extracto mensual** (CSV o PDF) que sube el operador a Drive; la IA lo lee y lo cruza con cobros esperados y comprobantes. Cuando el contador defina la figura jurídica (lo que el monotributo excedido va a obligar igual), se abre una cuenta con API y se reemplaza la entrada. **La entrada bancaria se diseña como pieza reemplazable** (adaptador): el resto del sistema no sabe si el dato vino de un extracto o de una API. Mientras tanto, entre cierres el tablero muestra **caja estimada** (rotulada así) y en cada cierre, **caja conciliada**.

Descartadas: A (mudarse ya a Mercado Pago: cambia la cuenta de cobro de todos los clientes, rompe "Ualá es la única cuenta" y la cuenta sigue a nombre de Mati) y B pura (sin prever el reemplazo).

### 4.2 Primera unidad: Ranka
Aunque el dolor más caro es la caja de obra, se arranca por Ranka porque está más ordenada y sirve de piloto. Las obras se conectan en una etapa posterior y su diseño se valida contra el arqueo de Amenábar (sección 8).

### 4.3 Arquitectura: A (todo en Supabase) con C (agentes de Claude) arriba
Ver sección 7.

### 4.4 Mercado Pago de Mati: es exclusivamente suyo
El MP es cuenta personal de Mati, "exclusiva y celosamente" suya. No se concilia ni se sube su extracto. Cuando Mati paga algo de una unidad desde MP (ej. Canva), es **financiamiento del socio a la unidad**: se registra como gasto de la unidad + aporte de Mati **a reintegrar**, en la cuenta corriente del socio (capa 8). Ese saldo es una deuda de la unidad con Mati: aparece en "por pagar" del tablero y dispara la alerta "socio financiando la unidad" cuando crece. Lo que entra por MP para una unidad (ej. un cobro en efectivo) se registra recién cuando llega a la cuenta de la unidad (Ualá); si queda en MP, también es saldo a favor de la unidad en la cuenta corriente de Mati.

## 5. Qué es "estado financiero absoluto": las 8 capas

| # | Capa | Pregunta | Ranka | Desarrolladora / obras |
|---|---|---|---|---|
| 1 | Caja | ¿Cuánta plata hay y dónde? | Ualá (única cuenta de Ranka; el MP de Mati **no** es caja de Ranka, ver 4.4) | Caja de cada obra, caja chica |
| 2 | Custodia de terceros | ¿Qué parte no es nuestra? | Pauta que los clientes pagan por adelantado | Aportes de inversores no aplicados |
| 3 | Por cobrar | ¿Qué nos deben y desde cuándo? | Fees del mes con IPC | Cuotas, honorarios, saldo de venta |
| 4 | Por pagar | ¿Qué debemos y cuándo vence? | Sueldos, Tomi, editores, herramientas | Gremios (pago de los viernes), proveedores |
| 5 | Resultado del mes | ¿Ganamos o perdimos? | Margen por cliente | Costo por partida y rubro |
| 6 | Inversores | Capital + rendimiento pactado devengado, por proyecto e inversor | — | Ej. Amenábar: 9 participantes, 5 con 7 % o 5 % |
| 7 | Deuda financiera | Préstamos o hipotecas con interés que corre o se capitaliza | — | Ej. Koury: 140.800 → 162.551,25 |
| 8 | Cuenta corriente de socios | Aportes, retiros, reintegros, reparto por equity | Gastos pagados por Mati desde su MP (Canva, etc.) = "pagado por socio, a reintegrar"; saldos entre socios | Aporte de Mati en Amenábar; pool 50/33/17 |

**Número síntesis del tablero:** `caja libre = caja − custodia − por pagar a 30 días`. Es la respuesta a "¿cómo estamos?".

**Caja personal de Mati:** fuera del sistema (regla del Cerebro). Solo entra lo que cruza entre Mati y una unidad (capa 8). En el grupo "Ranka Comprobantes" **no hay gastos personales** (corrige al handoff anterior). Los gastos de equipo (viáticos, almuerzos, salidas) **son gasto de Ranka**, con categoría propia.

### 5.1 Granularidad [H, propuesta sin objeción de Mati]
`unidad → centro → movimiento`.
- **Centro:** cliente (Ranka), obra o proyecto (desarrolladora), operación (wholesaling), mandato o propiedad (inmobiliaria). Además un centro "estructura" por unidad para gastos que no son de ningún cliente u obra.
- Cada **movimiento** lleva: fecha real de pago, monto en moneda original, TC blue del día, monto USD, cuenta o medio (Ualá, MP de Mati, caja chica…), **categoría** (partida/rubro), **contraparte** (cliente, proveedor, inversor, socio, acreedor), capa(s) que afecta, comprobante (link a Drive), origen (WhatsApp, Drive, extracto, manual), estado (bandeja / aprobado / conciliado) y quién lo aprobó.
- El consolidado muestra capas por unidad y permite bajar al centro y al movimiento.

### 5.2 Reglas comunes (salen del arqueo de Amenábar, validado por Mati)
1. **Dolarización fila por fila** al dólar blue del día real de pago (fuente histórica: Bluelytics [V]). Nunca un TC único ni el cargado a mano.
2. **Pases internos** (entrega de caja chica, depósito a cuenta en un proveedor) no son gasto: se descuentan de ambos lados; el gasto se reconoce cuando se consume. La diferencia entre lo depositado y lo consumido es gasto real (caso Corralón Echeverría).
3. **Sin asientos de ajuste** ni aportes simulados: solo plata que existió.
4. **Orden cronológico real** por fecha de pago, no por orden de carga.
5. **Control de integridad en cada cierre:** costo − aportes = saldo de caja, diferencia **0**. Si no da cero, el cierre no se puede marcar como cerrado.
6. **IPC** (INDEC) aplicado fecha por fecha, tanto para fees de Ranka como para ajustes de déficit.
7. Lo que no se pueda clasificar va a "movimientos sin dueño", nunca a una categoría "varios".

Piezas **exclusivas de desarrolladora** (no se generalizan): cascada de reparto de la venta, gastos de escrituración, sensibilidad de tasas de inversores, recambio de acreedor.

## 6. Comportamiento

### 6.1 Ingesta de comprobantes (motor único para todas las unidades)
1. Entradas: mensaje al número de WhatsApp Business (foto, PDF, captura, texto o **audio**), archivo en la carpeta de Drive del mes, extracto bancario mensual.
2. La IA extrae fecha, monto, moneda, contraparte, concepto, medio y propone unidad, centro, categoría y capa. **No depende de que el mensaje tenga texto** (la mayoría de los adjuntos del grupo van sin texto). Los audios se transcriben.
3. Todo cae en una **bandeja** con la propuesta y el comprobante. Una persona de la unidad aprueba, corrige o descarta. Cada corrección queda registrada (alimenta 6.5).
4. Al aprobar: se guarda el comprobante en Drive `…/Comprobantes/AAAA-MM`, se dolariza y se crea el movimiento.
5. Deduplicación: el mismo comprobante enviado dos veces (o por WhatsApp y Drive) no genera dos movimientos.
6. El extracto mensual se cruza contra movimientos aprobados y cobros esperados: lo que cruza pasa a "conciliado"; lo que está en el extracto y no en el sistema entra a la bandeja; lo que está en el sistema y no en el extracto se marca para revisar.

### 6.2 Cobros esperados y "quién pagó qué"
- Cada cliente de Ranka tiene su compromiso recurrente (fee, moneda, ajuste por IPC, día de vencimiento en días hábiles). El sistema genera el cobro esperado de cada mes.
- Un ingreso aprobado o conciliado se asigna a su cobro esperado. Lo que no se puede asignar va a **"movimientos sin dueño"**.
- El cliente ve (en el reporte mensual) y Mati ve (en el tablero) qué pagó, cuándo y qué falta.
- Cuando una oportunidad del CRM pasa a ganada en Ranka, se crea su compromiso recurrente (puente con el pulso comercial, 6.4).

### 6.3 Alertas
Canales: **campana del CRM para todo + mail (Resend, ya operativo) para lo urgente + WhatsApp cuando la API esté activa**. Ninguna alerta importante depende de que alguien abra el CRM. Destinatarios: quienes participan en la unidad (Ranka: Mati, Sofi, Sol).

| Alerta | Cuándo | Urgente |
|---|---|---|
| Cobro vencido | N días hábiles después del vencimiento: "Cliente X, cobro vencido hace N días, reclamar a [contacto], monto con IPC" | Sí |
| Ajuste por IPC | Cuando corresponde actualizar el fee de un cliente | No |
| Comprobantes sin clasificar | La bandeja tiene ítems con más de N días | No (sí si bloquea el cierre) |
| Movimientos sin dueño | Hay ingresos sin asignar | Sí si es un ingreso |
| Socio financiando la unidad | La cuenta corriente de un socio con la unidad crece: "estás financiando esta caja: tu aporte va en USD X" | Sí |
| Cierre pendiente | Se acerca la sesión de cierre y falta el extracto o hay bandeja sin resolver | Sí |
| Caja libre baja | Caja libre por debajo de un umbral por unidad | Sí |
| Vencimiento de deuda o rendimiento pactado | (obras, etapa posterior) | Sí |

Los umbrales N y los montos se configuran por unidad.

### 6.4 Puente con el pulso comercial
No se duplica el pulso. El tablero muestra embudo y caja juntos: oportunidades ganadas → cobros esperados; pipeline ponderado → ingreso proyectado [H]. El pulso financiero semanal sigue el patrón de la tarea "Pulso comercial: CRM → Cerebro" (lunes 7:21).

### 6.5 Métrica de delegación y automatización
Se registra cada carga, corrección o aprobación manual: quién, qué tipo, cuánto tiempo pasó en la bandeja. En el cierre mensual aparece una tabla "tareas manuales que se repiten" con candidatas a automatizar o a pasar al operador. Es métrica, no alerta.

### 6.6 Cadencia
- **Cierre mensual en todas las unidades.** Ranka: primer jueves de cada mes, 11:00 (ya agendado desde el 3/12/2026).
- **Obras:** además, chequeo semanal de caja alineado al pago de los viernes (etapa posterior).
- **Reporte a socias y clientes:** mensual.
- **Pulso financiero:** semanal, automático (lunes), solo lectura y notificaciones.

### 6.7 Cierre mensual
1. Antes: alerta de cierre pendiente (extracto, bandeja, sin dueño).
2. El agente prepara el borrador: conciliación, capas, control de integridad, margen por cliente, desvíos contra el mes anterior, tareas manuales repetidas, y una lectura con 3 a 5 puntos [H marcados].
3. En la sesión se revisa y una persona lo **marca como cerrado** (solo si la integridad da 0).
4. Se guarda la foto del mes (snapshot) y se genera el reporte mensual para socias. El mes cerrado queda bloqueado: un cambio posterior entra como movimiento del mes siguiente con nota.

### 6.8 Agente de consulta ("¿cómo estamos?")
Responde sobre vistas de solo lectura de las capas, respetando el alcance de quien pregunta. No escribe movimientos.

## 7. Enfoques considerados

| | A. Todo en Supabase | B. n8n como motor | C. Agentes de Claude |
|---|---|---|---|
| Cómo | WhatsApp y Drive → Edge Functions → IA → bandeja; alertas = vistas SQL + pg_cron | Extender el n8n del CIRE Expense Tracker; Supabase solo guarda | Tareas programadas leen Drive y Gmail, concilian y escriben |
| A favor | Un sistema, del lado del servidor, con RLS por unidad; es el stack que ya corre | Reusa flujos existentes; edición visual | Poco código; tolera desorden y audios |
| En contra | Más código en el repo | Dos sistemas, credenciales duplicadas, entra con service key y saltea RLS; no se sabe dónde corre [V] | En tandas; no determinístico con plata; costo por corrida |

**Elegido: A como base + C arriba solo para criterio** (decidido por Mati).
- A hace todo lo que es plata con reglas fijas: ingesta, extracción (la llamada a la IA vive dentro de la función y su salida es siempre una *propuesta* en la bandeja), conciliación, capas, alertas, cierre, permisos.
- C: preparar la lectura del cierre, responder "¿cómo estamos?", proponer asignaciones para "sin dueño", pulso financiero semanal. **Nunca escribe movimientos aprobados.**
- El n8n del CIRE Expense Tracker se da de baja cuando se conecten las obras; hasta entonces sigue como está.
- Las piezas `ranka-panel` y el artifact «Reserva de Overhead» se absorben en el tablero y se dan de baja.

## 8. Etapas [H]

0. **Seguridad primero:** cerrar I11 (rol Ranka lee toda la base) e I1 (repo ≠ deployado); revisar políticas `crm_ranka_*`. Sin esto no se cargan datos de otras unidades ni CUIT/CBU.
1. **Modelo común:** tablas genéricas por unidad/centro/movimiento/compromisos/capas, con RLS por unidad. Migrar los 14 movimientos y la config de `crm_ranka_*` (y la lógica validada del modelo financiero de Ranka: supuestos, margen por cliente, escenarios). Decidir si las tablas `crm_ranka_*` quedan como vistas de compatibilidad o se reemplazan (lo decide el builder).
2. **Ranka en vivo:** compromisos de clientes con IPC, cobros esperados, bandeja, ingesta por Drive y por WhatsApp Cloud API, alertas por campana + mail, tablero Ranka, extracto mensual.
3. **Cierre y agentes:** cierre mensual con integridad y snapshot, reporte mensual, pulso financiero semanal, agente de consulta.
4. **Consolidado del holding** y alineación con el tablero del Cerebro.
5. **Obras (desarrolladora):** validar el modelo contra el arqueo de Amenábar v6 (cargar sus 658 movimientos o una muestra y verificar que reproduce costo, aportes, saldo de caja e integridad = 0, sin capa faltante); luego conectar la obra activa y reemplazar el n8n.
6. Wholesaling e inmobiliaria.

Mientras tanto, Ranka sigue operando con la sesión del 3/12 (cierre de noviembre, sueldos e IPC) sobre el modelo vigente.

## 9. Lo que queda para el builder

- Esquema concreto de tablas, vistas y funciones; nombres; si las capas son vistas o tablas materializadas.
- Estructura de las Edge Functions y del webhook de WhatsApp; modelo de IA y prompt de extracción; manejo de audios.
- Fuente y cacheo del TC blue histórico e IPC.
- Diseño visual del tablero y de la bandeja (mobile primero, como el resto del CRM).
- Algoritmo de conciliación y de deduplicación.
- Migraciones, tests y orden de deploy dentro de cada etapa.

## 10. Precisiones tras la revisión de un tercero

**Ya decidido antes por Mati (sale del trabajo de finanzas de Ranka de sep–oct 2026):**
- **Modelo validado de Ranka** = `Ranka_Tablero_Gestion_2026` (hojas SUPUESTOS, CONTRATOS, MARGEN_X_CLIENTE, RESULTADO_MENSUAL, ESCENARIOS) + `finanzas/HANDOFF-tablero-financiero.md` del proyecto Ranka. Reglas de margen por cliente: overhead como **línea fija por cliente**; prorrateo de estructura **lineal** (partes iguales), no proporcional al fee; imputaciones fijas (Ludmila → MAPRO; Nico 50/50 MAPRO y Ranka); edición con partida tope por cuenta; jornadas de filmación con costo cero en efectivo (horas de Sofi). La migración tiene que reproducir lo que ese modelo ya da.
- **Tipos de movimiento de Ranka ya acordados:** Gasto, Gasto trasladable, Cobro, Reintegro, Aporte de socio, Retiro de socio. El modelo común los incluye.
- **Moneda de Ranka: ARS.** DARLUX se pesificó para el ejercicio a dólar fijo 1.520. → [H] Cada movimiento guarda moneda original + USD al blue del día; las vistas de Ranka se muestran en ARS y el consolidado del holding en USD.
- **Sofi** cobra sueldo de gerente (capa 4 y 5) y además su parte como socia si hay resultado (capa 8). Sol y Mati: solo reparto de resultados y aportes o retiros (capa 8). Los socios no figuran en el tablero salvo por aportes, retiros y reparto.
- **Entre unidades:** CIRE no le paga a Ranka. Lo que Ranka hace para CIRE corre por cuenta de Mati (ej. pagos a Tomi por CIRE = retiro de capital de Mati). → No hay transferencias entre unidades en la primera versión: todo cruce pasa por la cuenta corriente del socio (capa 8). [H] El modelo deja prevista una contraparte de tipo "unidad" para no migrar después.
- **Custodia en Ranka:** pauta de clientes que pasa por la cuenta (ej. fondeo de pauta a Meta, Andre Oliver "trasladable pauta") y plata de un cliente destinada a un proveedor (caso Marcela Koury → Tomi). Sale de custodia cuando se paga a Meta o al proveedor; nunca es ingreso ni gasto de Ranka.
- **Reserva de overhead:** ya existe como criterio (cuánto queda separado, qué cubre cada partida y cuál se toca primero). → [H] El tablero muestra "caja libre" y "caja libre después de reserva"; la reserva no cambia la caja, solo la asigna.

**Decisiones de Claude [H] (Mati puede corregirlas al leer):**
- **Integridad en Ranka:** por cuenta: `saldo de apertura + movimientos aprobados del mes = saldo del extracto`, diferencia 0. La custodia es un sub-saldo dentro de la caja, no otra cuenta. Un gasto pagado por un socio desde su cuenta personal (Canva por MP, decisión 4.4) se registra como gasto + aporte del socio a reintegrar: no mueve la caja de Ranka y no entra en la conciliación del extracto. Cuando se reintegra, sale de Ualá y cancela el saldo.
- **IPC:** se configura por compromiso (si ajusta, cada cuánto, mes base, rezago del índice). Si al vencer no está publicado el índice que corresponde, se cobra con el último publicado y la diferencia se ajusta en el mes siguiente; nunca bloquea el cierre. Qué clientes ajustan y cómo se carga al dar de alta cada contrato.
- **Dónde corren los agentes:** el agente de consulta corre dentro del CRM (Edge Function con el JWT de quien pregunta, respeta RLS). Los agentes programados (pulso financiero, borrador de cierre) leen solo vistas agregadas por unidad y escriben solo notificaciones y borradores, igual que el pulso comercial hoy; nunca movimientos.
- **Blue:** cotización de venta; sábados, domingos y feriados toman la del último día hábil anterior. En la etapa 5 se contrasta contra la columna TC del arqueo de Amenábar y, si difiere, manda el criterio del arqueo.
- **WhatsApp:** el número recibe mensajes directos (no grupo). Cada remitente autorizado está asociado a sus unidades; si tiene una sola (ej. Sofi → Ranka), la unidad se asigna sola; si tiene varias (Mati), la IA propone y la bandeja confirma. Remitente desconocido: no se procesa y se avisa a Mati. El grupo "Ranka Comprobantes" queda como respaldo hasta que el número esté activo.
- **Operador administrativo:** rol transversal que ve y aprueba la bandeja, concilia y prepara cierres en todas las unidades donde se lo habilite; no puede marcar un mes como cerrado ni ver el detalle de cuentas corrientes de socios salvo que se le habilite.

## 11. A validar con profesional matriculado

Encuadre fiscal de Ranka y de cada unidad; tratamiento de la pauta en custodia; registración de aportes y retiros de socios; criterio de IPC y de rendimientos pactados; rendiciones a inversores.
