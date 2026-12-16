// Ciclo de contenido de CIRE (lo dispara pg_cron cada hora, sin consumo de IA):
// 1) Aviso de veto: cada pieza nueva en cola le llega a Mati por mail con un link para vetarla (24 h).
// 2) Publicación: lo que está en cola y venció la ventana de veto se publica en Instagram.
// 3) Métricas: estadísticas de cada posteo a las 24 h, 72 h y 7 días.
// 4) Cuenta: seguidores y horas activas una vez por día.
// GET ?vetar=<id>&t=<token> → veta la pieza (link del mail).
import { createClient } from "npm:@supabase/supabase-js@2.45.0";
const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
// v21.0 deja de funcionar el 21/01/2027 (changelog de Meta). Se puede fijar con GRAPH_API_VERSION.
const G = "https://graph.facebook.com/" + (Deno.env.get("GRAPH_API_VERSION") || "v26.0").trim();
const FN = Deno.env.get("SUPABASE_URL") + "/functions/v1/cnt-ciclo";
const IG: Record<string, string> = { cire_ar: "17841447677358043", matias_larrea: "17841474129443100" };
const NOMBRE: Record<string, string> = { cire_ar: "@cire_ar", matias_larrea: "@arq_matilarrea" };
const PREFIJO = Deno.env.get("SUPABASE_URL") + "/storage/v1/object/public/cnt-publico/";
const esc = (s: unknown) => String(s ?? "").replace(/[&<>\"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]!));
const HORA = (d: string) => new Date(d).toLocaleString("es-AR", { timeZone: "America/Argentina/Buenos_Aires", weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }) + " h";
const espera = (ms: number) => new Promise((r) => setTimeout(r, ms));
// Etiqueta de IA de Meta (is_ai_generated): la llevan las piezas marcadas con foto "ia" o "mixta", o con tags.ia = true.
// Desde el 02/12/2026 Meta saca de recomendaciones el contenido realista hecho con IA sin etiqueta. Ver Cumplimiento Meta en el Cerebro.
const conIA = (tags: any) => ["ia", "mixta"].includes(String(tags?.foto ?? "").trim().toLowerCase()) || tags?.ia === true;
const T = () => Deno.env.get("META_PUBLISHER_TOKEN")!;
const post = async (p: string, params: Record<string, string>) => (await fetch(`${G}${p}`, { method: "POST", body: new URLSearchParams({ ...params, access_token: T() }) })).json();
const get = async (p: string) => (await fetch(`${G}${p}${p.includes("?") ? "&" : "?"}access_token=${T()}`)).json();
const html = (t: string) => new Response(`<!doctype html><meta charset=utf-8><meta name=viewport content='width=device-width'><body style="font-family:Arial;background:#1c1c1c;color:#efefef;padding:40px"><h2 style="color:#ff551a">CIRE</h2><p style="font-size:18px">${t}</p></body>`, { headers: { "Content-Type": "text/html; charset=utf-8" } });

async function mail(to: string, asunto: string, cuerpo: string) {
  const { data: clave } = await sb.rpc("crm_secreto", { p_nombre: "resend_api_key" });
  const r = await fetch("https://api.resend.com/emails", { method: "POST", headers: { Authorization: `Bearer ${clave}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: (Deno.env.get("CRM_REMITENTE") || "").trim() || "CIRE <crm@rankaagency.com>", to: [to], subject: asunto, html: `<div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.5;color:#1c1c1c;max-width:600px">${cuerpo}</div>` }) });
  return r.ok;
}

async function avisos() {
  const { data: ps } = await sb.from("cnt_piezas").select("*").eq("estado", "en_cola").is("aviso_veto_at", null).limit(20);
  if (!ps?.length) return 0;
  const { data: u } = await sb.from("crm_usuarios").select("email").eq("clave", "mati").maybeSingle();
  if (!u?.email) return 0;
  for (const p of ps) {
    const imgs = (p.imagenes || []).slice(0, 10).map((s: string) => `<img src="${esc(s)}" width="170" style="margin:0 6px 6px 0;border:0">`).join("");
    const veto = `${FN}?vetar=${p.id}&t=${p.veto_token}`;
    const ok = await mail(u.email, `Sale ${HORA(p.veto_hasta)}: ${NOMBRE[p.cuenta] || p.cuenta} · ${p.tags?.tema || p.formato}`,
      `<p>Esta pieza se publica sola el <b>${HORA(p.veto_hasta)}</b> en <b>${esc(NOMBRE[p.cuenta] || p.cuenta)}</b>. Si está bien, no hagas nada.</p><p><a href="${veto}" style="background:#1c1c1c;color:#fff;padding:10px 16px;text-decoration:none;font-weight:bold">Vetar esta pieza</a></p><div>${imgs}</div><p style="white-space:pre-wrap;background:#f3f3f3;padding:14px">${esc(p.caption)}</p>`);
    if (ok) await sb.from("cnt_piezas").update({ aviso_veto_at: new Date().toISOString() }).eq("id", p.id);
  }
  return ps.length;
}

async function publicar() {
  const ahora = new Date().toISOString();
  const { data: ps } = await sb.from("cnt_piezas").select("*").eq("estado", "en_cola").lte("veto_hasta", ahora).not("aviso_veto_at", "is", null).limit(4);
  let n = 0;
  for (const p of ps || []) {
    if (p.programado_at && p.programado_at > ahora) continue;
    const ig = IG[p.cuenta]; const urls: string[] = p.imagenes || [];
    const falla = async (e: string) => { await sb.from("cnt_piezas").update({ estado: "error", error: e.slice(0, 500) }).eq("id", p.id); };
    if (!ig || !urls.length || urls.some((x) => !x.startsWith(PREFIJO))) { await falla("cuenta o imágenes inválidas"); continue; }
    await sb.from("cnt_piezas").update({ estado: "publicando" }).eq("id", p.id).eq("estado", "en_cola");
    let cid: string;
    if (urls.length === 1) {
      const c = await post(`/${ig}/media`, { image_url: urls[0], caption: p.caption || "", ...(conIA(p.tags) ? { is_ai_generated: "true" } : {}) }); if (!c.id) { await falla(c.error?.message || "contenedor"); continue; } cid = c.id;
    } else {
      const hijos: string[] = []; let mal = "";
      for (const u of urls.slice(0, 10)) { const r = await post(`/${ig}/media`, { image_url: u, is_carousel_item: "true" }); if (!r.id) { mal = r.error?.message || "hijo"; break; } hijos.push(r.id); }
      if (mal) { await falla(mal); continue; }
      const c = await post(`/${ig}/media`, { media_type: "CAROUSEL", children: hijos.join(","), caption: p.caption || "", ...(conIA(p.tags) ? { is_ai_generated: "true" } : {}) }); if (!c.id) { await falla(c.error?.message || "carrusel"); continue; } cid = c.id;
    }
    let st = ""; for (let i = 0; i < 12; i++) { st = (await get(`/${cid}?fields=status_code`)).status_code; if (st === "FINISHED" || st === "ERROR") break; await espera(3000); }
    if (st !== "FINISHED") { await falla(`contenedor ${st}`); continue; }
    const pub = await post(`/${ig}/media_publish`, { creation_id: cid });
    if (!pub.id) { await falla(pub.error?.message || "publicar"); continue; }
    const info = await get(`/${pub.id}?fields=permalink,timestamp`);
    await sb.from("cnt_piezas").update({ estado: "publicada", creation_id: cid, ig_media_id: pub.id, url: info.permalink, publicado_at: info.timestamp || ahora, error: null }).eq("id", p.id);
    n++;
  }
  return n;
}

const VENTANAS: [string, number][] = [["24h", 24], ["72h", 72], ["7d", 168]];
async function metricas() {
  const desde = new Date(Date.now() - 9 * 864e5).toISOString();
  const { data: ps } = await sb.from("cnt_piezas").select("id,ig_media_id,publicado_at").eq("estado", "publicada").not("ig_media_id", "is", null).gte("publicado_at", desde);
  let n = 0;
  for (const p of ps || []) {
    const horas = (Date.now() - new Date(p.publicado_at).getTime()) / 3600e3;
    const { data: ya } = await sb.from("cnt_metricas").select("ventana").eq("pieza_id", p.id);
    const hechas = new Set((ya || []).map((x: any) => x.ventana));
    const ven = VENTANAS.filter(([v, h]) => horas >= h && !hechas.has(v)).pop();
    if (!ven) continue;
    let r = await get(`/${p.ig_media_id}/insights?metric=reach,saved,shares,likes,comments,total_interactions,profile_visits,follows`);
    if (r.error) r = await get(`/${p.ig_media_id}/insights?metric=reach,saved,shares,likes,comments,total_interactions`);
    const m: Record<string, number> = {};
    for (const x of r.data || []) m[x.name] = x.values?.[0]?.value ?? x.total_value?.value ?? 0;
    await sb.from("cnt_metricas").upsert({ pieza_id: p.id, ventana: ven[0], fecha: new Date().toISOString().slice(0, 10), alcance: m.reach ?? null, guardados: m.saved ?? null, compartidos: m.shares ?? null, likes: m.likes ?? null, comentarios: m.comments ?? null, visitas_perfil: m.profile_visits ?? null, seguidores_nuevos: m.follows ?? null, datos: r.error ? { error: r.error.message } : m }, { onConflict: "pieza_id,ventana" });
    n++;
  }
  return n;
}

async function cuentas() {
  const hoy = new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10);
  for (const [cuenta, ig] of Object.entries(IG)) {
    const { data: ya } = await sb.from("cnt_cuenta_metricas").select("id").eq("cuenta", cuenta).eq("fecha", hoy).maybeSingle();
    if (ya) continue;
    const info = await get(`/${ig}?fields=followers_count,media_count`);
    const on = await get(`/${ig}/insights?metric=online_followers&period=lifetime`);
    await sb.from("cnt_cuenta_metricas").insert({ cuenta, fecha: hoy, seguidores: info.followers_count ?? null, horas_activas: on.data?.[0]?.values?.[0]?.value ?? null, datos: { media_count: info.media_count, error_horas: on.error?.message } });
  }
}

Deno.serve(async (req) => {
  const u = new URL(req.url);
  if (req.method === "GET" && u.searchParams.get("vetar")) {
    const { data: p } = await sb.from("cnt_piezas").select("id,estado,veto_token").eq("id", u.searchParams.get("vetar")).maybeSingle();
    if (!p || String(p.veto_token) !== u.searchParams.get("t")) return html("Link inválido.");
    if (p.estado !== "en_cola") return html(`Esta pieza ya no está en cola (estado: ${esc(p.estado)}). Si ya salió, borrala desde el feed.`);
    await sb.from("cnt_piezas").update({ estado: "vetada" }).eq("id", p.id);
    return html("Listo: la pieza quedó vetada y no se publica.");
  }
  const { data: tok } = await sb.rpc("crm_secreto", { p_nombre: "agenda_token" });
  if (!tok || req.headers.get("x-agenda-token") !== tok) return new Response("no autorizado", { status: 401 });
  const res: any = {};
  const correr = async (n: string, f: () => Promise<any>) => { try { res[n] = await f(); } catch (e) { res[n] = `error: ${(e as Error).message}`; } };
  await correr("avisos", avisos); await correr("publicadas", publicar); await correr("metricas", metricas); await correr("cuentas", cuentas);
  return Response.json(res);
});
