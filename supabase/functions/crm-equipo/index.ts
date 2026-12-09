// Equipo: un admin da acceso al CRM desde la pantalla Equipo, sin entrar a Supabase.
// - "invitar": crea o actualiza el usuario del CRM, le arma el acceso con una contraseña provisoria
//   y le manda un mail con el link, su mail y esa contraseña. En el primer ingreso elige la suya
//   y recién ahí queda activo (antes no recibe leads ni tareas).
// - "reenviar": nueva contraseña provisoria y el mismo mail.
import { createClient } from "npm:@supabase/supabase-js@2.45.0";

const URL_SB = Deno.env.get("SUPABASE_URL")!;
const sb = createClient(URL_SB, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
const CRM = "https://landing-cire.vercel.app";
const REMITENTE = (Deno.env.get("CRM_REMITENTE") || "").trim() || "CIRE <crm@rankaagency.com>";
const UNIDADES = ["ranka", "ranka_by_cire", "inmobiliaria", "desarrolladora", "wholesaling"];
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const resp = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });
const esc = (s: unknown) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]!));
const clave = (nombre: string) => nombre.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");
function provisoria() {
  const abc = "ABCDEFGHJKMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789";
  const b = crypto.getRandomValues(new Uint8Array(12));
  return Array.from(b, (x) => abc[x % abc.length]).join("");
}
async function idDeAuth(email: string) {
  for (let page = 1; page <= 10; page++) {
    const { data } = await sb.auth.admin.listUsers({ page, perPage: 200 });
    const u = data?.users.find((x) => (x.email || "").toLowerCase() === email);
    if (u) return u.id;
    if (!data || data.users.length < 200) return null;
  }
  return null;
}
async function mailAcceso(email: string, nombre: string, pass: string, quien: string) {
  const { data: k } = await sb.rpc("crm_secreto", { p_nombre: "resend_api_key" });
  const html = `<div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.5;color:#1d2629;max-width:560px">
<p>Hola ${esc(nombre.split(" ")[0])}, ${esc(quien)} te dio acceso al CRM de CIRE.</p>
<p>Entrá desde <a href="${CRM}" style="color:#d9430f">${CRM}</a> con:</p>
<p>Email: <b>${esc(email)}</b><br>Contraseña provisoria: <b>${esc(pass)}</b></p>
<p>Al entrar por primera vez te pide elegir tu propia contraseña.</p>
<p style="margin:18px 0"><a href="${CRM}" style="background:#ff551a;color:#fff;padding:12px 18px;border-radius:6px;text-decoration:none;font-weight:bold;display:inline-block">Entrar al CRM</a></p></div>`;
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST", headers: { Authorization: `Bearer ${k}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: REMITENTE, to: [email], subject: "Tu acceso al CRM de CIRE", html }),
  });
  return r.ok;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  // Solo un admin del CRM
  const comoUsuario = createClient(URL_SB, Deno.env.get("SUPABASE_ANON_KEY")!, { global: { headers: { Authorization: req.headers.get("Authorization") || "" } } });
  const { data: yo } = await comoUsuario.rpc("crm_yo");
  if (!yo?.admin) return resp({ error: "Solo un admin puede dar accesos." }, 403);

  const b = await req.json().catch(() => ({}));
  const email = String(b.email || "").trim().toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return resp({ error: "Mail inválido." }, 400);

  if (b.accion === "invitar") {
    const nombre = String(b.nombre || "").trim();
    if (!nombre) return resp({ error: "Falta el nombre." }, 400);
    const unidades = (Array.isArray(b.unidades) ? b.unidades : []).filter((u: string) => UNIDADES.includes(u));
    if (!unidades.length) return resp({ error: "Elegí al menos una unidad." }, 400);
    const k = String(b.clave || "").trim() || clave(nombre);
    const porMail = (await sb.from("crm_usuarios").select("clave,activo").ilike("email", email).maybeSingle()).data;
    const previo = porMail || (await sb.from("crm_usuarios").select("clave,activo").eq("clave", k).maybeSingle()).data;
    const fila = { email, nombre, unidades, whatsapp: String(b.whatsapp || "").trim() || null };
    const r = previo ? await sb.from("crm_usuarios").update(fila).eq("clave", previo.clave) : await sb.from("crm_usuarios").insert({ ...fila, clave: k, admin: false, activo: false });
    if (r.error) return resp({ error: "No se pudo guardar el usuario: " + r.error.message }, 400);
  } else if (b.accion !== "reenviar") return resp({ error: "Acción desconocida." }, 400);

  const { data: u } = await sb.from("crm_usuarios").select("nombre,activo").ilike("email", email).maybeSingle();
  if (!u) return resp({ error: "Ese mail no está en el equipo." }, 404);
  const pass = provisoria();
  const id = await idDeAuth(email);
  const a = id ? await sb.auth.admin.updateUserById(id, { password: pass, email_confirm: true }) : await sb.auth.admin.createUser({ email, password: pass, email_confirm: true });
  if (a.error) return resp({ error: "No se pudo crear el acceso: " + a.error.message }, 400);
  // Hasta que entre y elija su contraseña queda "invitado"; si nunca entró, sigue inactivo hasta ese primer ingreso
  await sb.from("crm_usuarios").update({ invitado_at: new Date().toISOString() }).ilike("email", email);
  const ok = await mailAcceso(email, u.nombre, pass, yo.nombre);
  return resp({ ok: true, mail: ok, provisoria: ok ? null : pass });
});
