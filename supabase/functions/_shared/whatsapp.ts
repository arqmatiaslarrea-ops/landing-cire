// WhatsApp (API oficial): lo que comparten el webhook, el envío desde la ficha, las secuencias y los avisos.
// Dos formas de conectarse, según los secretos cargados en Supabase (Edge Functions → Secrets), nunca en el código ni en el chat:
//   A) 360dialog (partner oficial de Meta; permite coexistencia: el mismo número en la app WhatsApp Business del celu y en el CRM).
//      WHATSAPP_360_API_KEY (la API key del número en el Hub de 360dialog) y WHATSAPP_WEBHOOK_SECRETO (el valor del encabezado
//      x-crm-wa-secreto que se carga junto con la URL del webhook en el Hub).
//   B) Meta directo (Cloud API): WHATSAPP_TOKEN (token permanente del usuario del sistema), WHATSAPP_PHONE_ID (ID del número),
//      WHATSAPP_APP_SECRET y WHATSAPP_VERIFY_TOKEN (webhook). Opcional GRAPH_API_VERSION (si falta, v26.0).
//   Si está la key de 360dialog, se usa 360dialog; WHATSAPP_PROVEEDOR ("360dialog" o "meta") lo fuerza.
//   Opcional para los dos: WHATSAPP_IDIOMA (idioma con el que se aprobaron las plantillas; si falta, es_AR).
import type { SupabaseClient } from "npm:@supabase/supabase-js@2.45.0";

export const GRAPH = () => `https://graph.facebook.com/${(Deno.env.get("GRAPH_API_VERSION") || "v26.0").trim()}`;
export const TOKEN = () => (Deno.env.get("WHATSAPP_TOKEN") || "").trim();
export const PHONE_ID = () => (Deno.env.get("WHATSAPP_PHONE_ID") || "").trim();
export const IDIOMA = () => (Deno.env.get("WHATSAPP_IDIOMA") || "es_AR").trim();
const KEY_360 = () => (Deno.env.get("WHATSAPP_360_API_KEY") || "").trim();
const BASE_360 = "https://waba-v2.360dialog.io";
export const PROVEEDOR = (): "360dialog" | "meta" => {
  const p = (Deno.env.get("WHATSAPP_PROVEEDOR") || "").trim().toLowerCase();
  if (p === "meta" || p === "360dialog") return p;
  return KEY_360() ? "360dialog" : "meta";
};
export const configurado = () => (PROVEEDOR() === "360dialog" ? !!KEY_360() : !!TOKEN() && !!PHONE_ID());
const urlMensajes = () => (PROVEEDOR() === "360dialog" ? `${BASE_360}/messages` : `${GRAPH()}/${PHONE_ID()}/messages`);
const cabeceras = (): Record<string, string> => (PROVEEDOR() === "360dialog" ? { "D360-API-KEY": KEY_360() } : { Authorization: `Bearer ${TOKEN()}` });

// Baja una foto, audio o documento que llegó por WhatsApp. Con 360dialog, la URL de Meta (lookaside.fbsbx.com)
// se pide a través de 360dialog con la misma ruta y la API key; vale 5 minutos.
export async function bajarMedia(media: { id?: string; url?: string; mime_type?: string }): Promise<{ bin: ArrayBuffer; mime: string } | null> {
  if (!configurado() || !media?.id) return null;
  const h = cabeceras();
  const base = PROVEEDOR() === "360dialog" ? BASE_360 : GRAPH();
  const info = await fetch(`${base}/${media.id}`, { headers: h }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
  let url = String(info?.url || "");
  if (!url) return null;
  if (PROVEEDOR() === "360dialog") {
    const u = new URL(url.replace(/\\\//g, "/"));
    url = `${BASE_360}${u.pathname}${u.search}`;
  }
  const r = await fetch(url, { headers: h }).catch(() => null);
  if (!r?.ok) return null;
  return { bin: await r.arrayBuffer(), mime: info?.mime_type || media.mime_type || "application/octet-stream" };
}
const VENTANA_MS = 24 * 3600e3;

// Celular argentino en el formato que usa WhatsApp: 549 + característica + número, sin 0 ni 15.
export function telefonoWa(tel: string | null | undefined): string | null {
  let d = String(tel || "").replace(/\D/g, "");
  if (!d) return null;
  if (d.startsWith("00")) d = d.slice(2);
  if (d.startsWith("0")) d = d.slice(1);
  if (d.length === 10) d = "549" + d;
  else if (d.startsWith("54") && !d.startsWith("549")) d = "549" + d.slice(2);
  return d.length >= 11 && d.length <= 15 ? d : null;
}

// La ventana de atención de 24 h se abre o renueva con cada mensaje del contacto.
export async function ventanaAbierta(sb: SupabaseClient, contactId: string) {
  const { data } = await sb.from("crm_mensajes").select("created_at").eq("contact_id", contactId).eq("direccion", "entrante").order("created_at", { ascending: false }).limit(1);
  const ultimo = data?.[0]?.created_at ? new Date(data[0].created_at).getTime() : 0;
  return { abierta: Date.now() - ultimo < VENTANA_MS, hasta: ultimo ? new Date(ultimo + VENTANA_MS).toISOString() : null };
}

// Consentimiento para escribirle primero (plantillas): lo marca el formulario de vendedores.
// Si pidió la baja (crm_contacts.baja_at, BAJA por cualquier canal), no hay consentimiento que valga.
export async function tieneConsentimiento(sb: SupabaseClient, contactId: string) {
  const { data: c, error: e } = await sb.from("crm_contacts").select("baja_at").eq("id", contactId).maybeSingle();
  if (!e && c?.baja_at) return false;
  const { data } = await sb.from("crm_contact_profiles").select("datos").eq("contact_id", contactId);
  return (data || []).some((p: any) => p.datos?.consent_whatsapp === true || /^(true|s[ií])$/i.test(String(p.datos?.consent_whatsapp ?? "")));
}

type Envio = {
  contactId: string | null;
  telefono: string;
  enviadoPor: string;            // clave del usuario del CRM, "secuencia" o "sistema"
  texto?: string;                // texto libre: solo dentro de la ventana de 24 h
  plantilla?: string;            // plantilla aprobada en WhatsApp Manager
  parametros?: string[];         // variables del cuerpo, en orden
  botonUrl?: string;             // sufijo del botón URL dinámico, si la plantilla lo tiene
};

// Manda y deja el mensaje en crm_mensajes (aparece en la ficha). Devuelve el error de Meta tal cual si falla.
export async function enviar(sb: SupabaseClient, e: Envio): Promise<{ ok: boolean; id?: string; error?: string }> {
  const to = telefonoWa(e.telefono);
  if (!configurado()) return { ok: false, error: "WhatsApp API sin configurar (falta la key de 360dialog, o WHATSAPP_TOKEN y WHATSAPP_PHONE_ID)" };
  if (!to) return { ok: false, error: "Teléfono inválido para WhatsApp" };
  const limpio = (v: unknown) => String(v ?? "—").replace(/[\n\t]+/g, " ").replace(/ {4,}/g, " ").trim().slice(0, 200) || "—";
  const cuerpo = e.plantilla
    ? {
        messaging_product: "whatsapp", to, type: "template",
        template: {
          name: e.plantilla, language: { code: IDIOMA() },
          components: [
            ...(e.parametros?.length ? [{ type: "body", parameters: e.parametros.map((p) => ({ type: "text", text: limpio(p) })) }] : []),
            ...(e.botonUrl ? [{ type: "button", sub_type: "url", index: "0", parameters: [{ type: "text", text: e.botonUrl }] }] : []),
          ],
        },
      }
    : { messaging_product: "whatsapp", to, type: "text", text: { body: String(e.texto || "").slice(0, 4096), preview_url: true } };
  const r = await fetch(urlMensajes(), {
    method: "POST", headers: { ...cabeceras(), "Content-Type": "application/json" }, body: JSON.stringify(cuerpo),
  }).catch((err) => ({ ok: false, json: async () => ({ error: { message: String(err) } }) } as any));
  const j = await r.json().catch(() => ({}));
  const id = j?.messages?.[0]?.id as string | undefined;
  // Meta devuelve { error: { code, message } }; 360dialog reenvía eso mismo o, si el error es suyo, { error: "texto" }.
  const error = r.ok ? undefined : typeof j?.error === "string" ? j.error : `${j?.error?.code ?? ""} ${j?.error?.message ?? j?.meta?.developer_message ?? "Error de la API de WhatsApp"}`.trim();
  if (!r.ok) console.error("whatsapp enviar", JSON.stringify(j).slice(0, 500));
  await sb.from("crm_mensajes").insert({
    contact_id: e.contactId, direccion: "saliente", wa_message_id: id || null, telefono: to,
    tipo: e.plantilla ? "template" : "text",
    texto: e.plantilla ? `[Plantilla ${e.plantilla}] ${(e.parametros || []).join(" · ")}`.trim() : e.texto,
    estado: r.ok ? "enviado" : "failed", enviado_por: e.enviadoPor, error: error || null, payload: { pedido: cuerpo, respuesta: j },
  });
  return { ok: r.ok, id, error };
}
