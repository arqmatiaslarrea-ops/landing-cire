// Prueba de lectura del token de CIRE Publisher: lista páginas, cuentas de Instagram y permisos. No publica nada ni devuelve el token.
// Con body {diag_ig: "<ig_user_id>"} lista las últimas publicaciones y sus comentarios (solo lectura) para diagnosticar la captura.
import { createClient } from "npm:@supabase/supabase-js@2.45.0";
const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
// v21.0 deja de funcionar el 21/01/2027 (changelog de Meta). Se puede fijar con GRAPH_API_VERSION.
const G = "https://graph.facebook.com/" + (Deno.env.get("GRAPH_API_VERSION") || "v26.0").trim();
Deno.serve(async (req) => {
  const { data: tok } = await admin.rpc("crm_secreto", { p_nombre: "agenda_token" });
  if (!tok || req.headers.get("x-agenda-token") !== tok) return new Response("no autorizado", { status: 401 });
  const t = Deno.env.get("META_PUBLISHER_TOKEN");
  if (!t) return Response.json({ error: "Falta META_PUBLISHER_TOKEN" });
  const get = async (p: string) => (await fetch(`${G}${p}${p.includes("?") ? "&" : "?"}access_token=${t}`)).json();
  const b = await req.json().catch(() => ({}));
  if (b.diag_ig) {
    const r = await get(`/${b.diag_ig}/media?fields=id,permalink,timestamp,comments_count&limit=6`);
    if (r.error) return Response.json({ error: r.error });
    const out: any[] = [];
    for (const m of r.data || []) {
      const c = await get(`/${m.id}/comments?fields=id,username,timestamp,text,hidden,from&limit=50`);
      out.push({ permalink: m.permalink, ts: m.timestamp, comments_count: m.comments_count, error: c.error?.message || null,
        comentarios: (c.data || []).map((x: any) => ({ id: x.id, u: x.username || x.from?.username || null, ts: x.timestamp, hidden: x.hidden, t: (x.text || "").slice(0, 40) })) });
    }
    return Response.json(out);
  }
  const yo = await get("/me?fields=id,name");
  const permisos = await get("/me/permissions");
  const paginas = await get("/me/accounts?fields=id,name,instagram_business_account{id,username,name,followers_count,media_count}&limit=50");
  return Response.json({ yo, permisos: (permisos.data || []).filter((p: any) => p.status === "granted").map((p: any) => p.permission), error_permisos: permisos.error?.message, paginas: (paginas.data || []).map((p: any) => ({ pagina: p.name, id: p.id, instagram: p.instagram_business_account || null })), error_paginas: paginas.error?.message });
});
