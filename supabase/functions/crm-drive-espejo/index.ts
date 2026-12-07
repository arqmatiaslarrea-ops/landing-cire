// Copia a Drive un archivo del CRM (bucket crm-archivos) con la misma estructura de carpetas:
// CIRE CRM - Archivos / Unidad / Embudo / Año / Operación / Categoría / archivo.
// Lo hace el script de Google de Mati (acción "archivo"); si el script no está instalado, el archivo queda solo en el CRM.
// La llaman la ficha (usuario logueado) y crm-whatsapp (secreto interno).
import { createClient } from "npm:@supabase/supabase-js@2.45.0";
import { encodeBase64 } from "jsr:@std/encoding@1/base64";

const URL = Deno.env.get("SUPABASE_URL")!;
const admin = createClient(URL, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-crm-secreto" };
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...cors, "Content-Type": "application/json" } });

const UNIDADES: Record<string, string> = { inmobiliaria: "Inmobiliaria CIRE", desarrolladora: "Desarrolladora CIRE", ranka: "Ranka Agency", "ranka-by-cire": "Ranka by CIRE", "sin-unidad": "Sin unidad" };
const EMBUDOS: Record<string, string> = { "vendedores-motivados": "Vendedores motivados", compradores: "Compradores", inversores: "Inversores", inmobiliarias: "Inmobiliarias", "clientes-ranka": "Clientes Ranka", general: "General" };
const CATEGORIAS: Record<string, string> = { legal: "01 Documentación legal", fotos: "02 Fotos y videos", ofertas: "03 Ofertas y negociación", tecnico: "04 Planos y técnico", otros: "05 Otros" };
const LIMITE = 20 * 1024 * 1024; // más grande que esto queda solo en el CRM

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const { data: sec } = await admin.rpc("crm_secreto", { p_nombre: "crm_secreto_interno" });
  const interno = !!sec && req.headers.get("x-crm-secreto") === sec;
  if (!interno) {
    const usuario = createClient(URL, Deno.env.get("SUPABASE_ANON_KEY")!, { global: { headers: { Authorization: req.headers.get("Authorization") || "" } } });
    const { data: activo } = await usuario.rpc("crm_activo");
    if (!activo) return json({ error: "no autorizado" }, 401);
  }
  const { archivo_id } = await req.json().catch(() => ({}));
  const { data: a } = await admin.from("crm_archivos").select("*").eq("id", archivo_id).single();
  if (!a) return json({ error: "archivo inexistente" }, 404);
  if (a.drive_url) return json({ ok: true, url: a.drive_url });

  const [{ data: script }, { data: token }] = await Promise.all([admin.rpc("crm_secreto", { p_nombre: "oferta_script_url" }), admin.rpc("crm_secreto", { p_nombre: "agenda_token" })]);
  if (!script) return json({ pendiente: "Falta instalar el script de Google: el archivo queda guardado en el CRM." });
  if ((a.tamano || 0) > LIMITE) return json({ pendiente: "Archivo de más de 20 MB: queda solo en el CRM." });

  const { data: blob, error } = await admin.storage.from("crm-archivos").download(a.ruta);
  if (error || !blob) return json({ error: "no se pudo leer el archivo" }, 500);
  const [unidad, embudo, anio, operacion, categoria] = String(a.ruta).split("/");
  const carpeta = ["CIRE CRM - Archivos", UNIDADES[unidad] || unidad, EMBUDOS[embudo] || embudo, anio, operacion, CATEGORIAS[categoria] || categoria];
  const r = await fetch(script, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ token, accion: "archivo", carpeta, nombre: a.nombre, mime: a.mime || "application/octet-stream", datos: encodeBase64(new Uint8Array(await blob.arrayBuffer())) }),
  }).then((x) => x.json()).catch((e) => ({ error: String(e) }));
  if (!r?.id) return json({ error: r?.error || "el script no respondió" }, 502);
  await admin.from("crm_archivos").update({ drive_file_id: r.id, drive_url: r.url }).eq("id", a.id);
  return json({ ok: true, url: r.url });
});
