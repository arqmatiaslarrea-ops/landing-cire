# Asistente automático de descubrimiento para vendedores

Responde las preguntas frecuentes de los vendedores, hace las preguntas de calificación, carga el caso en el CRM y se lo pasa a Mati con un resumen. Se presenta siempre como **asistente automático de CIRE, no Mati**. No da precios ni promete plazos que dependan de la visita.

## Piezas

| Pieza | Qué hace |
| --- | --- |
| `supabase/functions/_shared/asistente.ts` | Motor sin red ni base: flujo de preguntas, banco de FAQ, semáforo, resumen y datos del lead. |
| `supabase/functions/_shared/asistente-faq.ts` | Copia inicial del banco de preguntas. **La tabla `asis_faq` manda** (el deploy lleva el banco vacío y lee la tabla). |
| `supabase/functions/crm-asistente` | Lee y contesta Instagram (cron cada minuto), recibe WhatsApp desde `crm-whatsapp`, carga todo en el CRM y avisa por mail. |
| `asis_conversaciones`, `asis_mensajes` | Estado y registro de cada conversación. |
| `asis_faq` | Banco editable: `claves` son expresiones sobre el texto sin tildes y en minúscula; gana la FAQ con más claves que coinciden. |
| `asis_ajustes` | Interruptores (ver abajo). |
| `scripts/asistente-simular.ts` | Conversaciones de ejemplo: `node --experimental-strip-types scripts/asistente-simular.ts [caso]`. |

## Interruptores (`asis_ajustes`)

| Clave | Valores |
| --- | --- |
| `ig_modo` | 0 apagado · **1 prueba** (solo conversaciones de @cire_ar que escriben `PRUEBACIRE` o usuarios de `ig_prueba_usuarios`) · 2 todos |
| `wa_modo` | **0 apagado** · 1 prueba (teléfonos de `wa_prueba_telefonos`) · 2 todos |
| `espera_otro_minutos` | 2: antes del primer mensaje espera por si contesta ManyChat o el equipo |
| `silencio_humano_horas` | 72: si alguien del equipo (o ManyChat) escribió en la conversación, el asistente se calla |

Prender Instagram para todos: `update asis_ajustes set valor = '2' where clave = 'ig_modo';` (solo con el ok de Mati).

## Flujo

1. Bienvenida. Si el primer mensaje ya es una pregunta del banco, la responde.
2. Vendedor: CABA → dirección → tipo → dueño (único, varios, herencia con declaratoria, familiar, inmobiliaria) → estado → situación (deudas, embargo, hipoteca, juicio, ocupada) → publicada (link) → plazo → avanza en 30-45 días → algo más → nombre y WhatsApp.
3. Cierre: verde o amarillo con las mismas reglas que `trg_inmo_lead_calificar`. Inserta en `inmo_leads` (versión v2, origen `asistente_instagram` o `asistente_whatsapp`), lo que dispara la calificación, el contacto, la relación y el aviso de lead nuevo. Suma una tarea para Mati con el resumen.
4. Fuera de CABA u ocupada por alguien que no se va: cierra con un mensaje amable, sin lead.
5. Pregunta que no está en el banco: le avisa a Mati por mail y tarea, y sigue con las preguntas.
6. Pide hablar con una persona: pide dirección y dueño y pasa el caso. Dos respuestas que no entiende o dos audios: pasa a Mati y se calla.
7. "No me escriban": baja.
8. WhatsApp con el mensaje del formulario (trae `Ficha: L-XXXX`): no vuelve a preguntar nada; avisa que Mati revisa la ficha y queda respondiendo dudas.
9. Comprador: pide la propiedad y el WhatsApp y se lo pasa a Juan.

En **modo prueba** no carga nada en el CRM: le manda a Mati un mail `[PRUEBA asistente]` con lo que habría cargado.

## WhatsApp: lo que falta para prenderlo

1. Línea nueva y Cloud API configurada (ver `docs/whatsapp-cloud-api.md`, PR #26): `WHATSAPP_TOKEN` y `WHATSAPP_PHONE_ID` en los secretos de las funciones.
2. En `crm-whatsapp`, después de guardar un mensaje entrante de texto o de botón, reenviarlo al asistente:

```ts
fetch(`${Deno.env.get("SUPABASE_URL")}/functions/v1/crm-asistente`, {
  method: "POST",
  headers: { "Content-Type": "application/json", "x-crm-secreto": secretoInterno },
  body: JSON.stringify({ telefono: msg.from, texto: msg.text?.body || msg.interactive?.button_reply?.title || msg.interactive?.list_reply?.title || "",
    payload: msg.interactive?.button_reply?.id || msg.interactive?.list_reply?.id, wa_message_id: msg.id, nombre: contacto?.profile?.name }),
}).catch(() => null);
```

3. Los mensajes que mande una persona del equipo desde el CRM tienen que quedar en `crm_mensajes` con `enviado_por` distinto de `asistente`: así el asistente se calla en esa conversación.
4. `wa_modo = 1` con el teléfono de Mati en `wa_prueba_telefonos`, probar, y recién ahí `wa_modo = 2`.
5. El formulario de cireinmobiliaria.com tiene que mandar a la línea nueva (`WHATSAPP_NUMBER` en `inmobiliaria/src/data/formulario.ts`).

## Límites conocidos

- Por reglas, no por IA: entiende opciones, sinónimos y las preguntas del banco. Lo que no reconoce lo pasa a Mati.
- Instagram se lee cada minuto (no hay webhook propio); la primera respuesta a una conversación nueva tarda entre 2 y 3 minutos.
- @arq_matilarrea no se puede leer por mensajes directos con el token actual (error #10 de Meta).
