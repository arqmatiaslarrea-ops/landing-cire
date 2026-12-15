// meta-enviar: manda un DM de Instagram desde @cire_ar a contactos puntuales, solo cuando Mati aprobó el texto.
// Body: { envios: [{ conversacion_id, usuario_id, ig_username, texto }] }. Antes de mandar confirma que la conversación sea de ese usuario.
// Prueba ventana estándar (RESPONSE); si Meta la rechaza por fuera de las 24 h, reintenta con la etiqueta HUMAN_AGENT (hasta 7 días).
import { createClient } from "npm:@supabase/supabase-js@2.45.0";
const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
// v21.0 deja de funcionar el 21/01/2027 (changelog de Meta). Se puede fijar con GRAPH_API_VERSION.
const G = "https://graph.facebook.com/" + (Deno.env.get("GRAPH_API_VERSION") || "v26.0").trim();
const PAGINA = "1149263084933091", IG = "17841447677358043";
async function j(url: string, init?: RequestInit) { try { return await (await fetch(url, init)).json(); } catch (e) { return { error: { message: String(e) } }; } }
Deno.serve(async (req) => {
  const { data: tok } = await sb.rpc("crm_secreto", { p_nombre: "agenda_token" });
  if (!tok || req.headers.get("x-agenda-token") !== tok) return new Response("no autorizado", { status: 401 });
  const { envios } = await req.json().catch(() => ({ envios: [] }));
  const t = (await j(`${G}/${PAGINA}?fields=access_token&access_token=${Deno.env.get("META_PUBLISHER_TOKEN")}`)).access_token;
  if (!t) return Response.json({ error: "sin token de página" });
  const out: any[] = [];
  for (const e of (envios || []).slice(0, 20)) {
    // El par usuario_id + ig_username viene de los participantes que devuelve Meta en la conversación (meta_contactos).
    const { data: mc } = await sb.from("meta_contactos").select("usuario_id,ig_username").eq("conversacion_id", e.conversacion_id).maybeSingle();
    if (!mc || mc.usuario_id !== e.usuario_id || (mc.ig_username || "").toLowerCase() !== String(e.ig_username).toLowerCase()) { out.push({ u: e.ig_username, ok: false, error: "no coincide con la conversación guardada" }); continue; }
    const otro = { id: e.usuario_id };
    const enviar = (extra: Record<string, unknown>) => j(`${G}/${PAGINA}/messages?access_token=${t}`, { method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ recipient: { id: otro.id }, message: { text: e.texto }, ...extra }) });
    let r = await enviar({ messaging_type: "RESPONSE" });
    let via = "estandar";
    if (r.error) { const r2 = await enviar({ messaging_type: "MESSAGE_TAG", tag: "HUMAN_AGENT" }); via = "human_agent"; if (!r2.error) r = r2; else { out.push({ u: e.ig_username, ok: false, error: r.error.message, error_tag: r2.error.message }); continue; } }
    await sb.from("meta_contactos").update({ ult_out: new Date().toISOString(), ult_de: "cire" }).eq("conversacion_id", e.conversacion_id);
    out.push({ u: e.ig_username, ok: true, via, message_id: r.message_id });
  }
  return Response.json(out);
});
