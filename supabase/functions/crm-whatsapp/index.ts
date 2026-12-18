// Webhook de la API oficial de WhatsApp (vía 360dialog o Meta Cloud API directo) → CRM.
// - GET: verificación del webhook de Meta (hub.verify_token = secreto WHATSAPP_VERIFY_TOKEN). 360dialog no la usa.
// - POST: se acepta si trae la firma de Meta (x-hub-signature-256) o el encabezado x-crm-wa-secreto que se carga en el Hub
//   de 360dialog (secreto WHATSAPP_WEBHOOK_SECRETO). Procesa mensajes entrantes, ecos de lo que se manda desde la app del
//   celular o un dispositivo vinculado (coexistencia), estados de entrega y, una sola vez al conectar, el historial de chats
//   (hasta 6 meses) y la agenda de la app.
//   Cada mensaje queda en crm_mensajes, en la ficha del contacto (por teléfono). Las fotos y documentos se bajan,
//   se guardan en el bucket crm-archivos con la ruta de la operación y se copian a Drive (crm-drive-espejo).
//   Si la persona responde: se pausa su secuencia de nutrición y se crea la tarea de contestar en 5 minutos.
// Pasos completos: docs/whatsapp-cloud-api.md
import { createClient } from "npm:@supabase/supabase-js@2.45.0";
import { bajarMedia } from "../_shared/whatsapp.ts";

const URL = Deno.env.get("SUPABASE_URL")!;
const sb = createClient(URL, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
const slug = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-zA-Z0-9]+/g, "-").replace(/^-|-$/g, "").toLowerCase().slice(0, 60);
const LEGAL = /escritur|reglament|declarator|sucesi|titulo|título|deuda|abl|expensa|libre deuda|informe de dominio|plano/i;

// La firma se calcula sobre los bytes tal cual llegaron (no sobre el JSON releído) y se compara en tiempo constante.
async function firmaValida(req: Request, crudo: ArrayBuffer) {
  const secreto = Deno.env.get("WHATSAPP_APP_SECRET");
  const hex = (req.headers.get("x-hub-signature-256") || "").replace(/^sha256=/, "");
  if (!secreto || !/^[0-9a-f]{64}$/.test(hex)) return false;
  const clave = await crypto.subtle.importKey("raw", new TextEncoder().encode(secreto), { name: "HMAC", hash: "SHA-256" }, false, ["verify"]);
  const firma = new Uint8Array(hex.match(/../g)!.map((h) => parseInt(h, 16)));
  return crypto.subtle.verify("HMAC", clave, firma, crudo);
}

// 360dialog no firma: manda el encabezado fijo que se cargó en su Hub. Se compara en tiempo constante.
function secretoValido(req: Request) {
  const esperado = (Deno.env.get("WHATSAPP_WEBHOOK_SECRETO") || "").trim();
  const recibido = (req.headers.get("x-crm-wa-secreto") || "").trim();
  if (esperado.length < 16 || recibido.length !== esperado.length) return false;
  let dif = 0;
  for (let i = 0; i < esperado.length; i++) dif |= esperado.charCodeAt(i) ^ recibido.charCodeAt(i);
  return dif === 0;
}

// Busca el contacto por los últimos 10 dígitos; si no existe lo crea y deja la tarea de clasificarlo
// (salvo al importar el historial: ahí solo se crea, para no llenar el CRM de tareas viejas).
async function contactoDe(tel: string, nombre?: string, historico = false) {
  const norm = tel.replace(/\D/g, "").slice(-10);
  const { data } = await sb.from("crm_contacts").select("id,nombre,created_at").eq("telefono_norm", norm).order("created_at").limit(1);
  if (data?.[0]) return { ...data[0], nuevo: false };
  const { data: c } = await sb.from("crm_contacts").insert({ nombre: nombre || `WhatsApp ${norm}`, telefono: "+" + tel.replace(/\D/g, "") }).select("id,nombre,created_at").single();
  if (!historico) await sb.from("crm_tareas").insert({ contact_id: c!.id, unidad: "inmobiliaria", tipo: "whatsapp", titulo: `Contacto nuevo por WhatsApp: clasificar — ${c!.nombre}`, vence: new Date(Date.now() + 5 * 6e4).toISOString(), responsable: "mati", prioridad: "alta", origen: "whatsapp" });
  return { ...c!, nuevo: true };
}

async function guardarMedia(media: any, tipo: string, contacto: any, rel: any, mensajeId: string) {
  const bajado = await bajarMedia(media);
  if (!bajado) return null;
  const { bin, mime } = bajado;
  const ext = (media.filename?.split(".").pop() || mime.split("/")[1] || "bin").split(";")[0].toLowerCase();
  const nombre = media.filename || `${tipo === "image" ? "foto" : tipo}-${new Date().toISOString().slice(0, 10)}.${ext}`;
  const categoria = ["image", "video", "sticker"].includes(tipo) ? "fotos" : LEGAL.test(`${media.filename || ""} ${media.caption || ""}`) ? "legal" : "otros";
  const { data: prof } = await sb.from("crm_contact_profiles").select("datos").eq("contact_id", contacto.id).eq("perfil", "vendedor_motivado").maybeSingle();
  const dir = prof?.datos?.direccion && !/no especif/i.test(prof.datos.direccion) ? prof.datos.direccion : contacto.nombre;
  const anio = new Date(rel?.created_at || contacto.created_at).getFullYear();
  const ruta = [slug(rel?.unidad || "sin-unidad"), slug(rel?.embudo || "general"), anio, `${slug(dir)}-${String(contacto.id).slice(0, 6)}`, categoria, `${Date.now()}-${slug(nombre.replace(/\.[^.]+$/, "")) || "archivo"}.${ext}`].join("/");
  const { error } = await sb.storage.from("crm-archivos").upload(ruta, new Uint8Array(bin), { contentType: mime });
  if (error) return null;
  const { data: a } = await sb.from("crm_archivos").insert({ contact_id: contacto.id, relation_id: rel?.id || null, unidad: rel?.unidad || null, categoria, nombre, ruta, mime, tamano: bin.byteLength, origen: "whatsapp", subido_por: "whatsapp" }).select("id").single();
  if (a) {
    const { data: sec } = await sb.rpc("crm_secreto", { p_nombre: "crm_secreto_interno" });
    fetch(`${URL}/functions/v1/crm-drive-espejo`, { method: "POST", headers: { "Content-Type": "application/json", "x-crm-secreto": String(sec || "") }, body: JSON.stringify({ archivo_id: a.id }) }).catch(() => null);
  }
  return a?.id || null;
}

function textoDe(m: any) {
  return m.text?.body || m.image?.caption || m.document?.caption || m.video?.caption
    || m.button?.text || m.interactive?.button_reply?.title || m.interactive?.list_reply?.title
    || (m.location ? `Ubicación: ${m.location.name || ""} ${m.location.address || ""} (${m.location.latitude}, ${m.location.longitude})`.trim() : null)
    || m.reaction?.emoji || (m.type === "media_placeholder" ? "[Foto o archivo del historial]" : null) || null;
}

async function procesarMensaje(m: any, perfilNombre: string | undefined, direccion: "entrante" | "saliente", telCliente: string | undefined, historico = false) {
  // Sin número (personas que solo usan nombre de usuario en WhatsApp) no hay con qué atarlo a una ficha.
  if (!telCliente || !String(telCliente).replace(/\D/g, "")) { console.warn("mensaje sin teléfono", m?.id); return; }
  const { data: ya } = await sb.from("crm_mensajes").select("id,tipo").eq("wa_message_id", m.id).maybeSingle();
  // En el historial, una foto o archivo llega primero como aviso sin contenido y después (si es de las últimas 2 semanas) con el archivo.
  if (ya && !(ya.tipo === "media_placeholder" && m.type !== "media_placeholder")) return;
  const contacto = await contactoDe(telCliente, perfilNombre, historico);
  const { data: rels } = await sb.from("crm_relations").select("id,unidad,embudo,responsable,created_at,estado").eq("contact_id", contacto.id).order("updated_at", { ascending: false });
  const rel = rels?.find((r: any) => r.estado !== "descartado") || rels?.[0] || null;
  const media = m.image || m.document || m.video || m.audio || m.sticker;
  const archivo_id = media ? await guardarMedia(media, m.type, contacto, rel, m.id) : null;
  if (ya) {
    await sb.from("crm_mensajes").update({ tipo: m.type, texto: textoDe(m), archivo_id, payload: m }).eq("id", ya.id);
    return;
  }
  await sb.from("crm_mensajes").insert({
    contact_id: contacto.id, direccion, wa_message_id: m.id, telefono: telCliente, tipo: m.type || "text", texto: textoDe(m), archivo_id,
    estado: historico ? (m.history_context?.status || (direccion === "entrante" ? "recibido" : "enviado")) : direccion === "entrante" ? "recibido" : "enviado",
    enviado_por: direccion === "saliente" ? (historico ? "historial" : "celular") : null, payload: m,
    created_at: m.timestamp ? new Date(Number(m.timestamp) * 1000).toISOString() : new Date().toISOString(),
  });
  if (historico || direccion !== "entrante" || contacto.nuevo) return;
  // Respondió: se corta la nutrición automática y alguien contesta en 5 minutos (una sola tarea abierta por vez).
  await sb.from("crm_inscripciones").update({ estado: "pausada_humano", motivo_fin: "Respondió por WhatsApp" }).eq("contact_id", contacto.id).eq("estado", "activa");
  const { data: abierta } = await sb.from("crm_tareas").select("id").eq("contact_id", contacto.id).eq("hecha", false).eq("origen", "whatsapp").limit(1);
  if (!abierta?.length) await sb.from("crm_tareas").insert({ contact_id: contacto.id, relation_id: rel?.id || null, unidad: rel?.unidad || "inmobiliaria", tipo: "whatsapp", titulo: `Respondió por WhatsApp: contestar — ${contacto.nombre}`, vence: new Date(Date.now() + 5 * 6e4).toISOString(), responsable: rel?.responsable || "mati", prioridad: "alta", origen: "whatsapp" });
}

Deno.serve(async (req) => {
  const u = new globalThis.URL(req.url);
  if (req.method === "GET") {
    const ok = u.searchParams.get("hub.mode") === "subscribe" && !!Deno.env.get("WHATSAPP_VERIFY_TOKEN") && u.searchParams.get("hub.verify_token") === Deno.env.get("WHATSAPP_VERIFY_TOKEN");
    return ok ? new Response(u.searchParams.get("hub.challenge") || "", { status: 200 }) : new Response("no", { status: 403 });
  }
  if (req.method !== "POST") return new Response("no", { status: 405 });
  const crudo = await req.arrayBuffer();
  if (!secretoValido(req) && !(await firmaValida(req, crudo))) return new Response("firma inválida", { status: 401 });
  const b = JSON.parse(new TextDecoder().decode(crudo) || "{}");
  // Se responde 200 enseguida y se procesa en segundo plano: si Meta espera, reintenta y duplica
  // (igual hay filtro por wa_message_id).
  const procesar = async () => {
    for (const entry of b.entry || []) {
      for (const ch of entry.changes || []) {
        const v = ch.value || {};
        if (ch.field === "messages") {
          const nombres = Object.fromEntries((v.contacts || []).map((c: any) => [c.wa_id, c.profile?.name]));
          for (const m of v.messages || []) await procesarMensaje(m, nombres[m.from], "entrante", m.from).catch((e) => console.error("mensaje", e));
          for (const s of v.statuses || []) {
            // Los fallidos traen el código de error de Meta: queda en el mensaje para verlo desde la ficha
            const cambio: Record<string, unknown> = { estado: s.status };
            if (s.status === "failed") { console.error("whatsapp failed", JSON.stringify(s.errors || []).slice(0, 300)); cambio.error = (s.errors || []).map((e: any) => `${e.code} ${e.title || e.message || ""}`.trim()).join("; ") || null; }
            await sb.from("crm_mensajes").update(cambio).eq("wa_message_id", s.id);
          }
        }
        // Coexistencia (app del celular + API en el mismo número): lo que Mati manda desde el celular llega como eco [V]
        if (ch.field === "smb_message_echoes") {
          for (const m of v.message_echoes || []) await procesarMensaje(m, undefined, "saliente", m.to).catch((e) => console.error("eco", e));
        }
        // Historial de la app (una sola vez, al conectar): llega en tandas y en desorden. Lo que mandó el negocio
        // viene con "from" = el número de la línea. Si se apagó compartir historial, llega un error 2593109.
        if (ch.field === "history") {
          const propio = String(v.metadata?.display_phone_number || "").replace(/\D/g, "");
          const esPropio = (n: unknown) => !!propio && String(n || "").replace(/\D/g, "").slice(-10) === propio.slice(-10);
          for (const h of v.history || []) {
            if (h.errors?.length) { console.warn("historial", JSON.stringify(h.errors).slice(0, 300)); continue; }
            console.log("historial", JSON.stringify(h.metadata || {}));
            for (const t of h.threads || []) {
              const tel = t.id || t.context?.wa_id;
              for (const m of t.messages || []) await procesarMensaje(m, undefined, esPropio(m.from) ? "saliente" : "entrante", tel, true).catch((e) => console.error("historial msg", e));
            }
          }
          // Las fotos y archivos de las últimas 2 semanas llegan aparte, con el mismo id del aviso
          for (const m of v.message_echoes || []) {
            const saliente = esPropio(m.from);
            await procesarMensaje(m, undefined, saliente ? "saliente" : "entrante", saliente ? m.to : m.from, true).catch((e) => console.error("historial media", e));
          }
        }
        // Agenda de la app: solo completa el nombre de fichas que existen con nombre genérico; no crea contactos.
        if (ch.field === "smb_app_state_sync") {
          for (const s of v.state_sync || []) {
            if (s.type !== "contact" || s.action !== "add" || !s.contact?.phone_number || !s.contact?.full_name) continue;
            const norm = String(s.contact.phone_number).replace(/\D/g, "").slice(-10);
            await sb.from("crm_contacts").update({ nombre: s.contact.full_name }).eq("telefono_norm", norm).like("nombre", "WhatsApp %");
          }
        }
        if (ch.field === "account_update") console.warn("whatsapp account_update", JSON.stringify(v).slice(0, 500));
      }
    }
  };
  const tarea = procesar().catch((e) => console.error("webhook", e));
  // deno-lint-ignore no-explicit-any
  const rt = (globalThis as any).EdgeRuntime;
  if (rt?.waitUntil) rt.waitUntil(tarea); else await tarea;
  return new Response("ok");
});
