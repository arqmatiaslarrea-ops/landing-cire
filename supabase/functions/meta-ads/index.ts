// Pauta de Meta para el CRM de CIRE. SOLO LECTURA de la API de anuncios: nunca crea, cambia ni pausa campañas,
// conjuntos, anuncios ni presupuestos. Guarda métricas diarias por anuncio y después corre el motor de aprendizaje.
import { createClient } from "npm:@supabase/supabase-js@2.45.0";
const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
const G = "https://graph.facebook.com/" + (Deno.env.get("GRAPH_API_VERSION") || "v26.0").trim();
async function j(url: string) { try { return await (await fetch(url)).json(); } catch (e) { return { error: { message: String(e) } }; } }
async function todo(url: string, max = 40) {
  const out: any[] = []; let next: string | null = url; let k = 0; let error: string | null = null;
  while (next && k < max) { const r = await j(next); k++; if (r.error) { error = r.error.message; break; } out.push(...(r.data || [])); next = r.paging?.next || null; }
  return { data: out, error };
}
const n = (x: any) => (x == null || x === "" ? 0 : Number(x));
const acc = (arr: any[] | undefined, ...tipos: string[]) => {
  for (const t of tipos) { const a = (arr || []).find((x: any) => x.action_type === t); if (a) return n(a.value); }
  return 0;
};
const ymd = (d: Date) => d.toISOString().slice(0, 10);
const ESTADOS = encodeURIComponent(JSON.stringify(["ACTIVE", "PAUSED", "ARCHIVED", "CAMPAIGN_PAUSED", "ADSET_PAUSED", "WITH_ISSUES", "DISAPPROVED", "IN_PROCESS", "PENDING_REVIEW", "PREAPPROVED", "PENDING_BILLING_INFO"]));

async function cuentas(sys: string) {
  const vistas = new Map<string, any>();
  for (const c of (await todo(`${G}/me/adaccounts?fields=id,name,account_status,currency,timezone_name,amount_spent,business{id,name}&limit=50&access_token=${sys}`)).data) vistas.set(c.id, c);
  const negocios = await todo(`${G}/me/businesses?fields=id,name&limit=50&access_token=${sys}`);
  for (const b of negocios.data) for (const rel of ["owned_ad_accounts", "client_ad_accounts"]) {
    for (const c of (await todo(`${G}/${b.id}/${rel}?fields=id,name,account_status,currency,timezone_name,amount_spent,business{id,name}&limit=50&access_token=${sys}`, 5)).data) if (!vistas.has(c.id)) vistas.set(c.id, c);
  }
  const filas = [...vistas.values()].map((c) => ({ id: c.id, nombre: c.name, moneda: c.currency, zona_horaria: c.timezone_name, negocio: c.business?.name || null, estado: c.account_status, gastado_total: n(c.amount_spent) / 100, actualizado: new Date().toISOString() }));
  if (filas.length) await sb.from("meta_ads_cuentas").upsert(filas, { onConflict: "id", ignoreDuplicates: false });
  const { data } = await sb.from("meta_ads_cuentas").select("id,moneda,incluir");
  return { incluidas: (data || []).filter((c: any) => c.incluir), negocios: negocios.data.map((b: any) => b.name), error_negocios: negocios.error };
}

async function estructura(sys: string, cuenta: string) {
  const camps = await todo(`${G}/${cuenta}/campaigns?fields=id,name,objective,status,effective_status,daily_budget,start_time,stop_time&effective_status=${ESTADOS}&limit=100&access_token=${sys}`);
  if (camps.data.length) await sb.from("meta_ads_campanas").upsert(camps.data.map((c: any) => ({ id: c.id, cuenta_id: cuenta, nombre: c.name, objetivo: c.objective, estado: c.status, estado_efectivo: c.effective_status, presupuesto_diario: c.daily_budget ? n(c.daily_budget) / 100 : null, inicio: c.start_time || null, fin: c.stop_time || null, actualizado: new Date().toISOString() })));
  const sets = await todo(`${G}/${cuenta}/adsets?fields=id,name,campaign_id,status,effective_status,daily_budget,optimization_goal&effective_status=${ESTADOS}&limit=100&access_token=${sys}`);
  if (sets.data.length) await sb.from("meta_ads_conjuntos").upsert(sets.data.map((c: any) => ({ id: c.id, cuenta_id: cuenta, campana_id: c.campaign_id, nombre: c.name, estado: c.status, estado_efectivo: c.effective_status, presupuesto_diario: c.daily_budget ? n(c.daily_budget) / 100 : null, objetivo_optimizacion: c.optimization_goal, actualizado: new Date().toISOString() })));
  const ads = await todo(`${G}/${cuenta}/ads?fields=id,name,campaign_id,adset_id,status,effective_status,created_time,creative{id,title,body,thumbnail_url,image_url,object_type,call_to_action_type,effective_object_story_id,instagram_permalink_url,link_url,object_story_spec,asset_feed_spec}&thumbnail_width=320&thumbnail_height=320&effective_status=${ESTADOS}&limit=50&access_token=${sys}`);
  const filas = ads.data.map((a: any) => {
    const cr = a.creative || {}; const sp = cr.object_story_spec || {}; const ld = sp.link_data || {}; const vd = sp.video_data || {}; const af = cr.asset_feed_spec || {};
    return {
      id: a.id, cuenta_id: cuenta, campana_id: a.campaign_id, conjunto_id: a.adset_id, nombre: a.name, estado: a.status, estado_efectivo: a.effective_status, creado: a.created_time,
      titulo: cr.title || ld.name || vd.title || af.titles?.[0]?.text || null,
      texto: cr.body || ld.message || vd.message || af.bodies?.[0]?.text || null,
      miniatura: cr.thumbnail_url || null, imagen: cr.image_url || ld.picture || vd.image_url || null,
      link_destino: cr.link_url || ld.link || vd.call_to_action?.value?.link || af.link_urls?.[0]?.website_url || null,
      llamado: cr.call_to_action_type || ld.call_to_action?.type || vd.call_to_action?.type || null,
      permalink_ig: cr.instagram_permalink_url || null, post_id: cr.effective_object_story_id || null, tipo: cr.object_type || null, actualizado: new Date().toISOString(),
    };
  });
  for (let i = 0; i < filas.length; i += 200) await sb.from("meta_ads_anuncios").upsert(filas.slice(i, i + 200));
  return { campanas: camps.data.length, conjuntos: sets.data.length, anuncios: filas.length, errores: [camps.error, sets.error, ads.error].filter(Boolean) };
}

async function insights(sys: string, cuenta: string, moneda: string, desde: string, hasta: string) {
  const campos = "campaign_id,campaign_name,adset_id,adset_name,ad_id,ad_name,spend,impressions,reach,frequency,clicks,inline_link_clicks,actions,video_thruplay_watched_actions";
  let total = 0; const errores: string[] = [];
  // Tramos de 30 días para no pasar el límite de la API.
  for (let d = new Date(desde + "T00:00:00Z"); ymd(d) <= hasta; d = new Date(d.getTime() + 30 * 864e5)) {
    const fin = new Date(Math.min(d.getTime() + 29 * 864e5, Date.parse(hasta + "T00:00:00Z")));
    const tr = encodeURIComponent(JSON.stringify({ since: ymd(d), until: ymd(fin) }));
    const r = await todo(`${G}/${cuenta}/insights?level=ad&time_increment=1&time_range=${tr}&fields=${campos}&limit=500&access_token=${sys}`, 30);
    if (r.error) errores.push(r.error);
    const filas = r.data.map((x: any) => ({
      fecha: x.date_start, ad_id: x.ad_id, cuenta_id: cuenta, campana_id: x.campaign_id, conjunto_id: x.adset_id,
      campana: x.campaign_name, conjunto: x.adset_name, anuncio: x.ad_name, moneda,
      gasto: n(x.spend), impresiones: n(x.impressions), alcance: n(x.reach), frecuencia: x.frequency ? n(x.frequency) : null,
      clics: n(x.clicks), clics_link: n(x.inline_link_clicks), vistas_landing: acc(x.actions, "landing_page_view", "omni_landing_page_view"),
      leads: acc(x.actions, "lead", "onsite_conversion.lead_grouped", "offsite_conversion.fb_pixel_lead"),
      mensajes: acc(x.actions, "onsite_conversion.messaging_conversation_started_7d"),
      interacciones: acc(x.actions, "post_engagement"), guardados: acc(x.actions, "onsite_conversion.post_save"),
      video_3s: acc(x.actions, "video_view"), thruplays: acc(x.video_thruplay_watched_actions, "video_view"),
      acciones: Object.fromEntries((x.actions || []).map((a: any) => [a.action_type, n(a.value)])), actualizado: new Date().toISOString(),
    }));
    for (let i = 0; i < filas.length; i += 300) {
      const { error } = await sb.from("meta_ads_diario").upsert(filas.slice(i, i + 300), { onConflict: "fecha,ad_id" });
      if (error) errores.push(error.message);
    }
    total += filas.length;
  }
  return { filas: total, errores };
}

Deno.serve(async (req) => {
  const { data: tok } = await sb.rpc("crm_secreto", { p_nombre: "agenda_token" });
  if (!tok || req.headers.get("x-agenda-token") !== tok) return new Response("no autorizado", { status: 401 });
  const sys = Deno.env.get("META_PUBLISHER_TOKEN");
  if (!sys) return Response.json({ error: "Falta META_PUBLISHER_TOKEN" });
  const body = await req.json().catch(() => ({}));
  const hoy = new Date(Date.now() - 3 * 3600e3); // hora de Buenos Aires
  const hasta = body.hasta || ymd(hoy);
  const desde = body.desde || ymd(new Date(hoy.getTime() - (Number(body.dias) || 4) * 864e5));
  const { data: corrida } = await sb.from("meta_ads_corridas").insert({ desde, hasta }).select("id").single();
  const detalle: any = { cuentas: [] };
  let filas = 0, anuncios = 0; const errores: string[] = [];
  try {
    const cs = await cuentas(sys);
    detalle.negocios = cs.negocios; if (cs.error_negocios) detalle.error_negocios = cs.error_negocios;
    for (const c of cs.incluidas) {
      const e = body.sin_estructura ? { anuncios: 0, errores: [] } : await estructura(sys, c.id);
      const i = await insights(sys, c.id, c.moneda, desde, hasta);
      filas += i.filas; anuncios += e.anuncios || 0; errores.push(...e.errores, ...i.errores);
      detalle.cuentas.push({ id: c.id, ...e, filas: i.filas });
    }
    // Gasto por conjunto en dólares para la página de Campañas (costo por lead).
    await sb.rpc("meta_ads_volcar_gasto_conjuntos");
    detalle.aprendizaje = (await sb.rpc("meta_aprendizaje_generar")).data;
  } catch (e) { errores.push(String(e)); }
  await sb.from("meta_ads_corridas").update({ fin: new Date().toISOString(), filas, anuncios, error: errores.length ? errores.join(" | ").slice(0, 2000) : null, detalle }).eq("id", corrida?.id);
  return Response.json({ desde, hasta, filas, anuncios, errores, detalle });
});
