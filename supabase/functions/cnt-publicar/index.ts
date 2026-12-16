// CIRE Publisher: arma y publica carruseles en Instagram (@cire_ar y @arq_matilarrea).
// accion "preparar": crea los contenedores y devuelve creation_id (no publica).
// accion "publicar": publica un creation_id ya preparado y devuelve el permalink.
// ia: true pone la etiqueta de IA de Meta (is_ai_generated) en el carrusel. Va en el contenedor, no en cada imagen.
import { createClient } from "npm:@supabase/supabase-js@2.45.0";
const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
// v21.0 deja de funcionar el 21/01/2027 (changelog de Meta). Se puede fijar con GRAPH_API_VERSION.
const G = "https://graph.facebook.com/" + (Deno.env.get("GRAPH_API_VERSION") || "v26.0").trim();
const CUENTAS: Record<string, string> = { cire_ar: "17841447677358043", arq_matilarrea: "17841474129443100" };
const PREFIJO = Deno.env.get("SUPABASE_URL") + "/storage/v1/object/public/cnt-publico/";
const espera = (ms: number) => new Promise((r) => setTimeout(r, ms));
Deno.serve(async (req) => {
  const { data: tok } = await admin.rpc("crm_secreto", { p_nombre: "agenda_token" });
  if (!tok || req.headers.get("x-agenda-token") !== tok) return new Response("no autorizado", { status: 401 });
  const t = Deno.env.get("META_PUBLISHER_TOKEN");
  if (!t) return Response.json({ error: "Falta META_PUBLISHER_TOKEN" }, { status: 500 });
  const b = await req.json();
  const ig = CUENTAS[b.cuenta];
  if (!ig) return Response.json({ error: "cuenta no habilitada" }, { status: 400 });
  const post = async (p: string, params: Record<string, string>) => (await fetch(`${G}${p}`, { method: "POST", body: new URLSearchParams({ ...params, access_token: t }) })).json();
  const get = async (p: string) => (await fetch(`${G}${p}${p.includes("?") ? "&" : "?"}access_token=${t}`)).json();
  if (b.accion === "preparar") {
    const urls: string[] = b.imagenes || [];
    if (urls.length < 2 || urls.length > 10 || urls.some((u) => !u.startsWith(PREFIJO))) return Response.json({ error: "imagenes invalidas (2 a 10, solo del bucket cnt-publico)" }, { status: 400 });
    const hijos: string[] = [];
    for (const u of urls) {
      const r = await post(`/${ig}/media`, { image_url: u, is_carousel_item: "true" });
      if (!r.id) return Response.json({ error: "hijo", detalle: r.error?.message, url: u }, { status: 502 });
      hijos.push(r.id);
    }
    const c = await post(`/${ig}/media`, { media_type: "CAROUSEL", children: hijos.join(","), caption: b.caption || "", ...(b.ia === true ? { is_ai_generated: "true" } : {}) });
    if (!c.id) return Response.json({ error: "carrusel", detalle: c.error?.message }, { status: 502 });
    let estado = "";
    for (let i = 0; i < 10; i++) { estado = (await get(`/${c.id}?fields=status_code`)).status_code; if (estado === "FINISHED" || estado === "ERROR") break; await espera(3000); }
    return Response.json({ cuenta: b.cuenta, creation_id: c.id, estado, hijos: hijos.length });
  }
  if (b.accion === "publicar") {
    if (!b.creation_id) return Response.json({ error: "falta creation_id" }, { status: 400 });
    const p = await post(`/${ig}/media_publish`, { creation_id: b.creation_id });
    if (!p.id) return Response.json({ error: "publicar", detalle: p.error?.message }, { status: 502 });
    const info = await get(`/${p.id}?fields=permalink,timestamp`);
    return Response.json({ cuenta: b.cuenta, media_id: p.id, permalink: info.permalink, timestamp: info.timestamp });
  }
  return Response.json({ error: "accion invalida" }, { status: 400 });
});
