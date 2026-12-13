// Captura de Instagram -> CRM (atribución pieza -> lead). Lo dispara pg_cron cada 10 min. Sin consumo de IA.
// Modo cron (header x-agenda-token):
//   1) Registra en cnt_piezas cada publicación de @cire_ar y @arq_matilarrea que no esté (origen 'externa': Opus, app),
//      así también se miden reels y posteos que no salieron de la cola.
//   2) Lee los comentarios nuevos de las publicaciones de los últimos 30 días y los guarda en cnt_interacciones,
//      marcando la palabra clave (cnt_palabras activas + palabra_clave de la pieza).
//   3) Respuesta propia por DM privado: SOLO si crm_parametros.cnt_respuesta_dm_propia = 1 y la palabra tiene
//      responde_manychat = false. Apagado por defecto: mientras tanto ManyChat sigue contestando.
//   4) Atribuye leads web (inmo_leads.utm_content = codigo de pieza) al contacto del CRM.
// Modo ManyChat (header x-manychat-token): ManyChat "External Request" manda {cuenta, ig_username, ig_id, nombre,
//   telefono, email, palabra, flujo}. Se cruza con el comentario para saber de qué pieza vino y, si trae teléfono
//   o email, entra como lead al CRM (vendedores o inversores) con el origen cargado.
import { createClient } from "npm:@supabase/supabase-js@2.45.0";
const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
const G = "https://graph.facebook.com/v21.0";
const IG: Record<string, string> = { cire_ar: "17841447677358043", matias_larrea: "17841474129443100" };
const PAGINA: Record<string, string> = { cire_ar: "1149263084933091", matias_larrea: "1088815104313595" };
const T = () => Deno.env.get("META_PUBLISHER_TOKEN")!;
const get = async (p: string, tok = T()) => (await fetch(`${G}${p}${p.includes("?") ? "&" : "?"}access_token=${tok}`)).json();
const norm = (s: string) => (s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toUpperCase();
const codigoDe = (permalink?: string) => (permalink || "").match(/\/(?:p|reel|tv)\/([^/?#]+)/)?.[1] || null;

async function palabrasDe(cuenta: string) {
  const { data } = await sb.from("cnt_palabras").select("palabra,mensaje_dm,destino_url,responde_manychat").eq("cuenta", cuenta).eq("activa", true);
  return data || [];
}

async function registrarPiezas(cuenta: string) {
  const r = await get(`/${IG[cuenta]}/media?fields=id,caption,permalink,timestamp,media_type,media_product_type,comments_count&limit=25`);
  if (r.error) throw new Error(`${cuenta} media: ${r.error.message}`);
  const medias = r.data || [];
  const ids = medias.map((m: any) => m.id);
  const { data: ya } = await sb.from("cnt_piezas").select("id,ig_media_id,palabra_clave,codigo").in("ig_media_id", ids.length ? ids : ["-"]);
  const porMedia = new Map((ya || []).map((p: any) => [p.ig_media_id, p]));
  let nuevas = 0;
  for (const m of medias) {
    if (porMedia.has(m.id)) continue;
    const formato = m.media_product_type === "REELS" ? "reel" : m.media_type === "CAROUSEL_ALBUM" ? "carrusel" : m.media_type === "VIDEO" ? "video" : "imagen";
    const { data: p } = await sb.from("cnt_piezas").insert({ cuenta, red: "instagram", formato, estado: "publicada", origen: "externa",
      ig_media_id: m.id, url: m.permalink, codigo: codigoDe(m.permalink), publicado_at: m.timestamp, caption: m.caption || null }).select("id,ig_media_id,palabra_clave,codigo").single();
    if (p) { porMedia.set(m.id, p); nuevas++; }
  }
  return { medias, porMedia, nuevas };
}

async function tokenPagina(cuenta: string): Promise<string | null> {
  const r = await get(`/${PAGINA[cuenta]}?fields=access_token`);
  return r.access_token || null;
}

async function capturar(cuenta: string, activa: boolean) {
  const { medias, porMedia, nuevas } = await registrarPiezas(cuenta);
  const palabras = await palabrasDe(cuenta);
  const desde = Date.now() - 30 * 864e5;
  let leidos = 0, conPalabra = 0, respondidos = 0; let tokPag: string | null = null;
  for (const m of medias) {
    if (!m.comments_count || new Date(m.timestamp).getTime() < desde) continue;
    const { count } = await sb.from("cnt_interacciones").select("id", { count: "exact", head: true }).eq("ig_media_id", m.id).eq("tipo", "comentario");
    if ((count || 0) >= m.comments_count) continue;
    const pieza: any = porMedia.get(m.id);
    const lista = [...palabras];
    if (pieza?.palabra_clave && !lista.some((w: any) => norm(w.palabra) === norm(pieza.palabra_clave))) lista.push({ palabra: pieza.palabra_clave, responde_manychat: true });
    const r = await get(`/${m.id}/comments?fields=id,text,username,timestamp,from&limit=50`);
    for (const c of r.data || []) {
      const txt = norm(c.text);
      // Toma la palabra suelta ("PRUEBACIRE") o el comentario entero escrito con espacios o signos ("prueba cire!").
      const pegado = txt.replace(/[^A-Z0-9]/g, "");
      const hit: any = lista.find((w: any) => { const k = norm(w.palabra).replace(/[^A-Z0-9]/g, "");
        return new RegExp(`(^|[^A-Z0-9])${k}([^A-Z0-9]|$)`).test(txt) || pegado === k; });
      const { data: ins, error } = await sb.from("cnt_interacciones").insert({ cuenta, red: "instagram", tipo: "comentario", pieza_id: pieza?.id || null,
        ig_media_id: m.id, permalink: m.permalink, comment_id: c.id, ig_user_id: c.from?.id || null, ig_username: c.username || c.from?.username || null,
        texto: (c.text || "").slice(0, 1000), palabra_clave: hit ? norm(hit.palabra) : null, created_at: c.timestamp || undefined }).select("id").maybeSingle();
      if (error || !ins) continue; // ya estaba
      leidos++; if (hit) conPalabra++;
      // Respuesta propia (apagada por defecto)
      const reciente = Date.now() - new Date(c.timestamp).getTime() < 6 * 864e5;
      if (activa && hit && hit.responde_manychat === false && hit.mensaje_dm && reciente) {
        tokPag = tokPag || await tokenPagina(cuenta);
        if (!tokPag) continue;
        const link = hit.destino_url ? `${hit.destino_url}${hit.destino_url.includes("?") ? "&" : "?"}utm_source=instagram&utm_medium=dm&utm_content=${encodeURIComponent(pieza?.codigo || "")}&utm_term=${encodeURIComponent(norm(hit.palabra))}` : "";
        const texto = hit.mensaje_dm.replace("{link}", link).replace("{usuario}", c.username || "");
        const resp = await (await fetch(`${G}/${PAGINA[cuenta]}/messages?access_token=${tokPag}`, { method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ recipient: { comment_id: c.id }, message: { text: texto } }) })).json();
        await sb.from("cnt_interacciones").update(resp.error ? { respuesta_error: resp.error.message } : { respondido_at: new Date().toISOString() }).eq("id", ins.id);
        if (!resp.error) respondidos++;
      }
    }
  }
  return { piezas_nuevas: nuevas, comentarios_nuevos: leidos, con_palabra: conPalabra, respondidos };
}

async function manychat(req: Request) {
  const b = await req.json().catch(() => ({}));
  const cuenta = b.cuenta === "matias_larrea" || b.cuenta === "arq_matilarrea" ? "matias_larrea" : "cire_ar";
  const usuario = String(b.ig_username || "").replace(/^@/, "").toLowerCase() || null;
  const palabra = b.palabra ? norm(String(b.palabra)) : null;
  let q = sb.from("cnt_interacciones").select("pieza_id,palabra_clave").eq("cuenta", cuenta).not("pieza_id", "is", null).order("created_at", { ascending: false }).limit(1);
  if (usuario) q = q.ilike("ig_username", usuario);
  const { data: previa } = usuario ? await q : { data: null };
  const pieza_id = previa?.[0]?.pieza_id || null;
  const { data: pz } = pieza_id ? await sb.from("cnt_piezas").select("codigo").eq("id", pieza_id).maybeSingle() : { data: null };
  await sb.from("cnt_interacciones").insert({ cuenta, tipo: "manychat", pieza_id, ig_user_id: b.ig_id || null, ig_username: usuario, palabra_clave: palabra || previa?.[0]?.palabra_clave || null,
    datos: { flujo: b.flujo || null, tiene_telefono: !!b.telefono, tiene_email: !!b.email } });
  const tel = String(b.telefono || "").trim(), mail = String(b.email || "").trim();
  if (!tel && !mail) return Response.json({ ok: true, lead: false, pieza_id });
  const nombre = String(b.nombre || usuario || "Instagram").slice(0, 120);
  const atrib = { canal: "instagram", via: "manychat", cuenta, ig_username: usuario, palabra, pieza_id, codigo: pz?.codigo || null, flujo: b.flujo || null };
  if (cuenta === "cire_ar") {
    if (!tel) return Response.json({ ok: true, lead: false, motivo: "inmo_leads pide teléfono" });
    const { error } = await sb.from("inmo_leads").insert({ nombre, telefono: tel, email: mail || null, origen_importacion: "instagram_manychat",
      utm_source: "instagram", utm_medium: "manychat", utm_content: pz?.codigo || null, utm_term: palabra, atribucion: atrib, consent_whatsapp: true });
    if (error) return Response.json({ ok: false, error: error.message }, { status: 500 });
  } else {
    if (!tel) return Response.json({ ok: true, lead: false, motivo: "inv_leads pide teléfono" });
    const { error } = await sb.from("inv_leads").insert({ nombre, telefono: tel, email: mail || null, fuente: "instagram", origen_importacion: "instagram_manychat", datos: atrib });
    if (error) return Response.json({ ok: false, error: error.message }, { status: 500 });
  }
  const { data: cid } = await sb.rpc("crm_upsert_contact", { p_nombre: nombre, p_email: mail || null, p_tel: tel || null });
  if (cid) await sb.from("crm_contacts").update({ ig_username: usuario, origen_pieza_id: pieza_id, origen_palabra_clave: palabra, origen_canal: "instagram_manychat", origen_at: new Date().toISOString() }).eq("id", cid).is("origen_pieza_id", null);
  return Response.json({ ok: true, lead: true, pieza_id });
}

Deno.serve(async (req) => {
  const mc = req.headers.get("x-manychat-token");
  if (mc) {
    const { data: tokMc } = await sb.rpc("crm_secreto", { p_nombre: "manychat_token" });
    if (!tokMc || mc !== tokMc) return new Response("no autorizado", { status: 401 });
    return await manychat(req);
  }
  const { data: tok } = await sb.rpc("crm_secreto", { p_nombre: "agenda_token" });
  if (!tok || req.headers.get("x-agenda-token") !== tok) return new Response("no autorizado", { status: 401 });
  const { data: par } = await sb.from("crm_parametros").select("valor").eq("clave", "cnt_respuesta_dm_propia").maybeSingle();
  const activa = Number(par?.valor || 0) === 1;
  const res: any = {};
  for (const cuenta of Object.keys(IG)) { try { res[cuenta] = await capturar(cuenta, activa); } catch (e) { res[cuenta] = `error: ${(e as Error).message}`; } }
  try { const { data } = await sb.rpc("cnt_atribuir_leads_web"); res.leads_web_atribuidos = data; } catch (e) { res.leads_web = `error: ${(e as Error).message}`; }
  return Response.json(res);
});
