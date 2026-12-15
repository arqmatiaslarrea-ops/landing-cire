// Radar v2: copia el video de un post del radar desde el CDN de Instagram al storage público cnt-radar,
// para que el análisis de video (Higgsfield) lo pueda leer. Lo llama la rutina del radar vía pg_net.
// POST {post_id, video_url, portada_url?} con header x-agenda-token. Devuelve {storage_url}.
import { createClient } from "npm:@supabase/supabase-js@2.45.0";
const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
Deno.serve(async (req) => {
  const { data: tok } = await sb.rpc("crm_secreto", { p_nombre: "agenda_token" });
  if (!tok || req.headers.get("x-agenda-token") !== tok) return new Response("no autorizado", { status: 401 });
  const { post_id, video_url, portada_url } = await req.json();
  const okHost = (u: string) => { try { const h = new URL(u).hostname; return h.endsWith(".cdninstagram.com") || h.endsWith(".fbcdn.net"); } catch { return false; } };
  if (!post_id || !video_url || !okHost(video_url)) return Response.json({ error: "post_id y video_url de Instagram requeridos" }, { status: 400 });
  const r = await fetch(video_url);
  if (!r.ok) return Response.json({ error: `descarga ${r.status}` }, { status: 502 });
  const buf = new Uint8Array(await r.arrayBuffer());
  if (buf.byteLength > 50 * 1024 * 1024) return Response.json({ error: "video > 50 MB" }, { status: 413 });
  const ruta = `videos/${post_id}.mp4`;
  const up = await sb.storage.from("cnt-radar").upload(ruta, buf, { contentType: "video/mp4", upsert: true });
  if (up.error) return Response.json({ error: up.error.message }, { status: 500 });
  const url = sb.storage.from("cnt-radar").getPublicUrl(ruta).data.publicUrl;
  await sb.from("cnt_posts_radar").update({ video_url, video_storage: url, portada_url: portada_url || null }).eq("id", post_id);
  return Response.json({ storage_url: url, bytes: buf.byteLength });
});
