# WhatsApp Cloud API en el CRM de CIRE

Número propio de CIRE (línea Tuenti 011 7313-3170) conectado a la API oficial de WhatsApp.
Todo lo que entra y sale queda en la ficha del contacto (`crm_mensajes`).

**Desde el 18/12/2026 el camino elegido es la coexistencia vía 360dialog** (ver la sección siguiente): el número
vive en la app WhatsApp Business del celular (Mati, y Juan como dispositivo vinculado) y a la vez en el CRM.
Meta solo habilita la coexistencia a través de un partner oficial o de una app aprobada como proveedor de tecnología;
con la app propia de Meta el número tendría que salir de la app del celular. La puesta en marcha "Meta directo"
de más abajo queda como alternativa.

## Coexistencia vía 360dialog (camino elegido)

Costo: USD 59 / EUR 49 por número por mes (plan Regular) más las tarifas de Meta por mensaje. Lo que se manda desde
la app del celular sigue siendo gratis. Fuentes: documentación de Meta "Onboard WhatsApp Business app users"
(7/12/2026) y de 360dialog "Coexistence Onboarding".

Límites de la coexistencia:
- La app del celular principal se tiene que abrir al menos una vez cada 13 días; si no, Meta desconecta el número de la API (ojo en viajes).
- Hasta 4 dispositivos vinculados; Windows y WearOS no sirven. Al conectar se desvinculan todos y hay que volver a vincularlos.
- En los chats individuales se apagan mensajes temporales, "ver una vez" y ubicación en vivo; las listas de difusión pasan a solo lectura. Los grupos no llegan al CRM.
- 20 mensajes por segundo como máximo.
- El historial (hasta 6 meses) y la agenda llegan una sola vez, al webhook, dentro de las 24 h del alta. 360dialog no guarda copia.

Pasos (en orden):
1. **App en el celular** (Mati): WhatsApp Business con la línea Tuenti, nombre "CIRE", versión al día.
2. **CRM listo antes del alta**: desplegar `crm-whatsapp` con este código (acepta el encabezado `x-crm-wa-secreto`, el historial y la agenda).
3. **Secreto del webhook** (Mati, Supabase → Edge Functions → Secrets): `WHATSAPP_WEBHOOK_SECRETO`, un valor largo inventado (16 caracteres o más).
4. **Cuenta en 360dialog** (Mati: abre la cuenta, acepta términos y carga la tarjeta): Hub → "Add channel" → plan → número → "Yes, Business App" → portfolio "CIRE - Inmobiliaria" → escanear el QR desde la app del celular → aceptar compartir historial y contactos.
5. **Webhook** (Mati, en el Hub → número → API Settings): URL `https://dhbyfrjkeecuvlkqlbne.supabase.co/functions/v1/crm-whatsapp` y encabezado `x-crm-wa-secreto` con el mismo valor del paso 3. Al guardar empieza la sincronización del historial.
6. **API key** (Mati): generarla en el Hub (API Keys) y cargarla como secreto `WHATSAPP_360_API_KEY`. Con eso el CRM manda por 360dialog.
7. **Plantillas**: crearlas en WhatsApp Manager (mismo portfolio) o en el Hub con `docs/whatsapp-plantillas.json`.
8. **Prueba**: escribir desde otro celular → aparece en la ficha; contestar desde la app → aparece como enviado desde el celular; contestar desde la ficha → llega y se ve en la app.


## Qué hace el código

| Pieza | Qué hace |
|---|---|
| `supabase/functions/_shared/whatsapp.ts` | Envío (texto o plantilla), formato de celular 549…, ventana de 24 h, consentimiento. Registra todo en `crm_mensajes`. |
| `crm-whatsapp` (webhook) | Recibe mensajes, fotos y documentos; actualiza estados (entregado, leído, fallido con el código de Meta); pausa la secuencia y crea la tarea "contestar en 5 minutos". Con coexistencia, también lo que se manda desde la app del celular (ecos), el historial de chats al conectar (sin crear tareas) y los nombres de la agenda. Acepta la firma de Meta o el encabezado `x-crm-wa-secreto` de 360dialog y procesa en segundo plano. |
| `crm-whatsapp-enviar` (nueva) | Botón "Enviar" de la ficha. Texto libre dentro de las 24 h desde el último mensaje del contacto; fuera de eso, solo plantilla y solo con consentimiento. |
| `crm-automatizaciones` | Un paso de secuencia con `wa_plantilla` sale por WhatsApp (plantilla) si la API está conectada, hay celular y consentimiento (y no pidió la baja). Si no, sigue por mail. Misma regla de aprobación (3 tandas y paso revisado). Hoy la secuencia de vendedores está apagada: desde el 13/12 va como WhatsApp asistido desde la Tanda (`crm_guiones_wa`), así que este canal queda listo pero sin uso hasta que se decida mandar esos guiones por la API. |
| `crm-notificar` | Aviso interno de lead nuevo con la plantilla `lead_nuevo_cire` y botón a la ficha. |
| Migración `20261213200000_whatsapp_cloud_api.sql` | Columnas `crm_mensajes.error` y `crm_envios.plantilla`; plantilla por paso en la secuencia de vendedores. |
| `docs/whatsapp-plantillas.json` | Las 7 plantillas para mandar a revisión de Meta. |

## Límites que pone Meta

- **Ventana de 24 h:** cada mensaje del contacto la abre. Adentro, texto libre. Afuera, solo plantilla aprobada.
- **Consentimiento:** solo se le escribe primero (plantilla) a quien aceptó en el formulario. El formulario de vendedores lo pide desde el 23/11/2026; los leads anteriores no lo tienen.
- **Prospección en frío:** no sale por este número (rompe la política de Meta y baja la calidad del número). Sigue manual.
- **Calidad y límite de envíos:** arranca en 250 personas distintas por día fuera de la ventana; sube con la verificación del negocio y buena calidad.
- **Costos:** Meta cobra por mensaje entregado; lo que entra es gratis; 1.000 respuestas gratis por mes y por número; las plantillas se cobran por categoría (marketing es la más cara). Tarifa de Argentina: tabla de precios de Meta.

## Puesta en marcha con Meta directo (alternativa, sin coexistencia)

1. **Línea nueva** (Mati): chip Tuenti con número nuevo, sin instalar WhatsApp en ese número. Mantenerla con saldo: si la línea se da de baja, el número puede reasignarse.
2. **Portfolio de Meta** (Mati + Tomi Capiello): acceso de administrador a "CIRE - Inmobiliaria" e iniciar la verificación del negocio.
3. **App y número** (Mati): developers.facebook.com → app con caso de uso WhatsApp, asociada al portfolio. En WhatsApp Manager, agregar el número con el nombre visible "CIRE", verificar con el código por SMS y registrar con PIN de 6 dígitos (guardarlo en el gestor de contraseñas). Cargar el medio de pago.
4. **Token permanente** (Mati): configuración del negocio → Usuarios del sistema → asignar app y cuenta de WhatsApp con control total → generar token sin vencimiento con `business_management`, `whatsapp_business_management` y `whatsapp_business_messaging`.
5. **Migración**: aplicar `20261213200000_whatsapp_cloud_api.sql`.
6. **Secretos** (Mati, en Supabase → Edge Functions → Secrets, nunca en el chat):
   - `WHATSAPP_TOKEN`, `WHATSAPP_APP_SECRET` (configuración básica de la app), `WHATSAPP_VERIFY_TOKEN` (uno largo inventado)
   - `WHATSAPP_PHONE_ID` (ID del número, no el teléfono), `GRAPH_API_VERSION` (la versión vigente según la doc de Meta)
   - `WHATSAPP_DESTINO` (celulares del equipo para el aviso de lead nuevo, separados por coma)
   - `WHATSAPP_PUBLICO` (el número nuevo, para los links de los mails), cuando se decida pasar los mails al número nuevo
7. **Desplegar** `crm-whatsapp` (sin verificación de JWT, la llama Meta), `crm-whatsapp-enviar` (con JWT), `crm-notificar` y `crm-automatizaciones`.
8. **Plantillas**: crear las de `docs/whatsapp-plantillas.json` (`POST /{WABA_ID}/message_templates`, sin los campos `uso` y `paso`). Quedan en revisión; mirar el estado en WhatsApp Manager.
9. **Webhook** (Mati, panel de la app → WhatsApp → Configuración): URL `https://dhbyfrjkeecuvlkqlbne.supabase.co/functions/v1/crm-whatsapp`, el verify token del paso 6, suscribir `messages`. Comprobar con `GET /{WABA_ID}/subscribed_apps`. Pasar la app a modo publicado (pide URL de política de privacidad).
10. **Prueba**: escribir desde un celular → aparece en la ficha y se crea la tarea; responder desde la ficha; mandar una plantilla a un contacto de prueba con consentimiento; un POST con firma falsa tiene que dar 401.

## Cuando algo falla

El error de Meta queda en `crm_mensajes.error` y se ve en la ficha ("No se entregó: …"). Los más comunes:
131047 (pasaron 24 h: usar plantilla), 131026 (el número no tiene WhatsApp), 132000/132001 (parámetros o idioma distintos de la plantilla aprobada), 133010 (número sin registrar), 190 (token vencido o sin permisos).
