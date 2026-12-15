// Devuelve links firmados de un solo uso (2 h) para subir imágenes al bucket público cnt-publico,
// solo dentro de cola/<pieza>/ (placas) o banco/<carpeta>/ (banco de fotos). Se llama por pg_net con el agenda_token.
import { createClient } from "npm:@supabase/supabase-js@2.45.0";
const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
Deno.serve(async (req) => {
  const { data: tok } = await sb.rpc("crm_secreto", { p_nombre: "agenda_token" });
  if (!tok || req.headers.get("x-agenda-token") !== tok) return new Response("no autorizado", { status: 401 });
  const { rutas } = await req.json();
  if (!Array.isArray(rutas) || !rutas.length || rutas.length > 40) return Response.json({ error: "rutas: 1 a 40" }, { status: 400 });
  const out = [];
  for (const r of rutas) {
    const ruta = String(r);
    if (!/^(cola|banco)\/[a-z0-9-]{3,60}\/[a-z0-9_-]{1,80}\.jpg$/i.test(ruta)) { out.push({ ruta, error: "ruta inválida (cola|banco/<carpeta>/<archivo>.jpg)" }); continue; }
    const { data, error } = await sb.storage.from("cnt-publico").createSignedUploadUrl(ruta, { upsert: true });
    out.push(error ? { ruta, error: error.message } : { ruta, url: data.signedUrl, publica: `${Deno.env.get("SUPABASE_URL")}/storage/v1/object/public/cnt-publico/${ruta}` });
  }
  return Response.json({ links: out });
});
