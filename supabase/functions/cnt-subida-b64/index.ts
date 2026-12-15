// Variante de cnt-subida para sesiones que no pueden hacer el PUT al link firmado (red bloqueada).
// Sube una placa JPEG a cnt-publico/cola/<pieza>/<archivo>.jpg desde: b64 (base64) o drive_id (archivo de Drive compartido por link).
// Mismo control que cnt-subida: header x-agenda-token. Solo JPEG, solo dentro de cola/, max. 4 MB.
// Creada el 13/12/2026 con el ok de Mati.
import { createClient } from "npm:@supabase/supabase-js@2.45.0";
import { decodeBase64 } from "jsr:@std/encoding@1/base64";
const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
Deno.serve(async (req) => {
  const { data: tok } = await sb.rpc("crm_secreto", { p_nombre: "agenda_token" });
  if (!tok || req.headers.get("x-agenda-token") !== tok) return new Response("no autorizado", { status: 401 });
  const { ruta, b64, drive_id } = await req.json();
  const r = String(ruta ?? "");
  if (!/^cola\/[a-z0-9-]{3,60}\/[a-z0-9_-]{1,80}\.jpg$/i.test(r)) return Response.json({ error: "ruta invalida (cola/<pieza>/<archivo>.jpg)" }, { status: 400 });
  let bytes: Uint8Array;
  if (drive_id) {
    const id = String(drive_id);
    if (!/^[A-Za-z0-9_-]{20,80}$/.test(id)) return Response.json({ error: "drive_id invalido" }, { status: 400 });
    const res = await fetch(`https://drive.usercontent.google.com/download?id=${id}&export=download`);
    if (!res.ok) return Response.json({ error: `drive ${res.status}` }, { status: 502 });
    bytes = new Uint8Array(await res.arrayBuffer());
  } else {
    try { bytes = decodeBase64(String(b64 ?? "")); } catch { return Response.json({ error: "base64 invalido" }, { status: 400 }); }
  }
  if (bytes.length < 1000 || bytes.length > 4_000_000) return Response.json({ error: "tamano fuera de rango" }, { status: 400 });
  if (bytes[0] !== 0xFF || bytes[1] !== 0xD8) return Response.json({ error: "no es JPEG" }, { status: 400 });
  const { error } = await sb.storage.from("cnt-publico").upload(r, bytes, { contentType: "image/jpeg", upsert: true });
  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json({ ruta: r, bytes: bytes.length, publica: `${Deno.env.get("SUPABASE_URL")}/storage/v1/object/public/cnt-publico/${r}` });
});
