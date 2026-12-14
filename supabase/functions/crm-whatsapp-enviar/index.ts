// Envío de WhatsApp desde la ficha del CRM por la API oficial (Cloud API).
// - Texto libre: solo si el contacto escribió en las últimas 24 h (ventana de atención de Meta).
// - Fuera de la ventana: solo plantillas aprobadas, y solo a quien dio su consentimiento en el formulario.
// - GET ?contact_id=: estado de la ventana y si se puede usar plantilla, para que la ficha muestre la opción correcta.
// Lo que sale queda en crm_mensajes (historial de la ficha) y como gestión "whatsapp" del usuario.
import { createClient } from "npm:@supabase/supabase-js@2.45.0";
import { configurado, enviar, tieneConsentimiento, ventanaAbierta } from "../_shared/whatsapp.ts";

const URL_SB = Deno.env.get("SUPABASE_URL")!;
const sb = createClient(URL_SB, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info", "Access-Control-Allow-Methods": "GET, POST, OPTIONS" };
const resp = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });
// Plantillas que se pueden mandar a mano desde la ficha (las de secuencias salen solas desde crm-automatizaciones)
const PLANTILLAS_FICHA = new Set(["cire_retomar_conversacion", "cire_vendedor_bienvenida"]);

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  // El usuario tiene que estar logueado en el CRM y poder ver el contacto (RLS)
  const comoUsuario = createClient(URL_SB, Deno.env.get("SUPABASE_ANON_KEY")!, { global: { headers: { Authorization: req.headers.get("Authorization") || "" } } });
  const { data: yo } = await comoUsuario.rpc("crm_yo");
  if (!yo?.clave || yo.activo === false) return resp({ error: "Tenés que estar logueado en el CRM." }, 401);

  const u = new URL(req.url);
  const b = req.method === "POST" ? await req.json().catch(() => ({})) : {};
  const contactId = String(b.contact_id || u.searchParams.get("contact_id") || "");
  if (!contactId) return resp({ error: "Falta el contacto." }, 400);
  const { data: c } = await comoUsuario.from("crm_contacts").select("id,nombre,telefono").eq("id", contactId).maybeSingle();
  if (!c) return resp({ error: "No tenés acceso a este contacto." }, 403);

  const ventana = await ventanaAbierta(sb, contactId);
  const consentimiento = await tieneConsentimiento(sb, contactId);
  if (req.method === "GET") return resp({ configurado: configurado(), ventana, consentimiento, telefono: !!c.telefono });
  if (req.method !== "POST") return resp({ error: "Método no permitido." }, 405);
  if (!configurado()) return resp({ error: "La API de WhatsApp todavía no está conectada." }, 503);
  if (!c.telefono) return resp({ error: "El contacto no tiene teléfono." }, 400);

  const texto = String(b.texto || "").trim();
  const plantilla = String(b.plantilla || "").trim();
  if (!texto && !plantilla) return resp({ error: "Escribí el mensaje o elegí una plantilla." }, 400);
  if (texto && !ventana.abierta) return resp({ error: "Pasaron más de 24 h desde su último mensaje: solo se puede mandar una plantilla.", ventana }, 409);
  if (plantilla && !PLANTILLAS_FICHA.has(plantilla)) return resp({ error: "Esa plantilla no se manda desde la ficha." }, 400);
  if (plantilla && !ventana.abierta && !consentimiento) return resp({ error: "No dio su consentimiento para recibir WhatsApp: escribile desde tu celular o esperá a que te escriba." }, 409);

  const primerNombre = String(c.nombre || "").trim().split(/\s+/)[0] || "¿cómo estás?";
  const r = await enviar(sb, { contactId, telefono: c.telefono, enviadoPor: yo.clave, texto: texto || undefined, plantilla: plantilla || undefined, parametros: plantilla ? [primerNombre] : undefined });
  if (r.ok) {
    const { data: rel } = await sb.from("crm_relations").select("id,unidad").eq("contact_id", contactId).neq("estado", "descartado").order("updated_at", { ascending: false }).limit(1).maybeSingle();
    await sb.from("crm_activities").insert({ contact_id: contactId, unidad: rel?.unidad || null, tipo: "whatsapp", autor: yo.clave, detalle: { resultado: plantilla ? `Plantilla ${plantilla} enviada por la API` : "Mensaje enviado por la API", texto: texto || null } });
    // Respondió una persona: la tarea de "contestar en 5 minutos" queda hecha
    await sb.from("crm_tareas").update({ hecha: true, hecha_at: new Date().toISOString() }).eq("contact_id", contactId).eq("origen", "whatsapp").eq("hecha", false);
  }
  return resp(r.ok ? { ok: true, id: r.id } : { error: `Meta no lo aceptó: ${r.error}` }, r.ok ? 200 : 502);
});
