// Visitas a propiedades agendadas desde la ficha del CRM.
// GET  ?t=<token>          → página pública de la visita: fecha, lugar, "Agregar a Google Calendar", "Cómo llegar" y "Confirmo".
//      ?t=<token>&a=cal    → lleva directo al evento armado en Google Calendar.
//      ?t=<token>&a=ok     → confirma la asistencia.
// POST { id }              → (usuario logueado, desde la ficha) manda la confirmación: WhatsApp con el botón del calendario
//                            (si la API está conectada y aceptó recordatorios), mail con invitación si dejó mail, e invitación
//                            al calendario de quien va a la visita. Devuelve el texto para mandarlo a mano si no salió.
// POST interno (x-crm-secreto) { accion: "reprogramar"|"cancelar", id } → lo dispara el trigger de crm_reuniones.
// Los recordatorios de 24 h y 1 h salen solos desde crm-automatizaciones.
import { createClient } from "npm:@supabase/supabase-js@2.45.0";
import { configurado as waConfigurado, enviar as enviarWa, telefonoWa, ventanaAbierta } from "../_shared/whatsapp.ts";
import { PLANTILLA, horaLarga, primerNombre, paginaVisita, mapa, linkGoogleCalendar, ics, textoManual } from "../_shared/visita.ts";

const URL_SB = Deno.env.get("SUPABASE_URL")!;
const sb = createClient(URL_SB, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
const CRM = "https://landing-cire.vercel.app";
const REMITENTE = (Deno.env.get("CRM_REMITENTE") || "").trim() || "CIRE <crm@rankaagency.com>";
const MAIL_REMITENTE = REMITENTE.match(/<([^>]+)>/)?.[1] || REMITENTE;
const NO_REPLY = "CIRE <no-reply@rankaagency.com>";
const WHATSAPP = `https://wa.me/${(Deno.env.get("WHATSAPP_PUBLICO") || "5491154950446").replace(/\D/g, "")}`;
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info, x-crm-secreto", "Access-Control-Allow-Methods": "GET, POST, OPTIONS" };
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...cors, "Content-Type": "application/json" } });
const esc = (s: unknown) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]!));
const emailValido = (e: unknown) => typeof e === "string" && /^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/.test(e);
const SELECT = "id,contact_id,relation_id,unidad,inicio,fin,titulo,lugar,estado,responsable,token_confirmacion,secuencia_ics,wa_ok,tipo,crm_contacts(nombre,email,telefono,baja_at)";

let claveResend: string | null = null;
async function mail(to: string, asunto: string, cuerpo: string, lead: boolean, adjunto?: { ics: string; metodo: string }) {
  claveResend ??= (await sb.rpc("crm_secreto", { p_nombre: "resend_api_key" })).data as string | null;
  const pie = lead ? `<p style="color:#777;font-size:12px;margin-top:24px">Este es un mail automático y no recibe respuestas. Para cualquier cosa, escribinos por <a href="${WHATSAPP}" style="color:#777">WhatsApp</a>.</p>` : "";
  const b: any = { from: lead ? NO_REPLY : REMITENTE, to: [to], subject: asunto, html: `<div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.5;color:#1c1c1c;max-width:560px">${cuerpo}${pie}</div>` };
  if (adjunto) b.attachments = [{ filename: "visita.ics", content: btoa(unescape(encodeURIComponent(adjunto.ics))), content_type: `text/calendar; method=${adjunto.metodo}; charset=UTF-8` }];
  const r = await fetch("https://api.resend.com/emails", { method: "POST", headers: { Authorization: `Bearer ${claveResend}`, "Content-Type": "application/json" }, body: JSON.stringify(b) });
  return { ok: r.ok, txt: (await r.text()).slice(0, 200) };
}
const boton = (texto: string, url: string) => `<p style="margin:18px 0"><a href="${esc(url)}" style="background:#ff551a;color:#fff;padding:12px 18px;text-decoration:none;font-weight:bold;display:inline-block">${esc(texto)}</a></p>`;

// ---------- Página pública ----------
function pagina(titulo: string, cuerpo: string) {
  return new Response(`<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(titulo)}</title>
<style>body{margin:0;font-family:Inter,Arial,sans-serif;background:#1c1c1c;color:#efefef;display:grid;place-items:center;min-height:100vh;padding:16px}
.c{background:#efefef;color:#1c1c1c;padding:28px;max-width:440px;width:100%}h1{margin:0 0 6px;font-size:24px;font-weight:800}
.e{font-family:"Space Mono",monospace;text-transform:uppercase;font-size:12px;color:#ff551a;letter-spacing:.06em}
a.b{display:block;text-align:center;margin:10px 0;padding:14px;font-weight:700;text-decoration:none;background:#ff551a;color:#fff}
a.s{background:#1c1c1c;color:#efefef}p{line-height:1.5}</style></head><body><div class="c">${cuerpo}</div></body></html>`,
    { headers: { "Content-Type": "text/html; charset=utf-8" } });
}

async function publico(u: URL) {
  const t = u.searchParams.get("t") || "";
  if (!/^[a-f0-9]{24}$/.test(t)) return pagina("Link inválido", `<h1>Link inválido</h1><p>Revisá que hayas abierto el link completo.</p>`);
  const { data: m } = await sb.from("crm_reuniones").select("id,contact_id,unidad,inicio,fin,titulo,lugar,estado,tipo").eq("token_confirmacion", t).maybeSingle();
  if (!m || m.tipo !== "visita") return pagina("No encontramos la visita", `<h1>No encontramos la visita</h1><p>Puede que se haya reprogramado. <a href="${WHATSAPP}">Escribinos por WhatsApp</a> y lo vemos.</p>`);
  const cal = linkGoogleCalendar(m, `Visita coordinada con CIRE. Si necesitás cambiar el horario, escribinos: ${WHATSAPP}`);
  const a = u.searchParams.get("a");
  if (a === "cal" && m.estado !== "cancelada") return Response.redirect(cal, 302);
  if (m.estado === "cancelada") return pagina("Visita cancelada", `<div class="e">Visita</div><h1>Esta visita se canceló</h1><p>${esc(horaLarga(m.inicio))}${m.lugar ? ` · ${esc(m.lugar)}` : ""}</p><a class="b" href="${WHATSAPP}">Coordinar otra por WhatsApp</a>`);
  if (a === "ok" && m.estado === "agendada") {
    await sb.from("crm_reuniones").update({ estado: "confirmada", confirmo_at: new Date().toISOString() }).eq("id", m.id);
    await sb.from("crm_activities").insert({ contact_id: m.contact_id, unidad: m.unidad, tipo: "confirmo_reunion", detalle: { inicio: m.inicio, tipo: "visita" } });
    m.estado = "confirmada";
  }
  const confirmada = m.estado === "confirmada";
  return pagina("Tu visita", `<div class="e">${confirmada ? "Visita confirmada" : "Visita agendada"}</div>
<h1>${esc(m.lugar || "Visita a la propiedad")}</h1><p><b>${esc(horaLarga(m.inicio))}</b></p>
<a class="b" href="?t=${t}&a=cal">Agregar a Google Calendar</a>
${m.lugar ? `<a class="b s" href="${esc(mapa(m.lugar))}">Cómo llegar</a>` : ""}
${confirmada ? `<p>¡Gracias por confirmar! Te mandamos un recordatorio un día antes y una hora antes.</p>` : `<a class="b s" href="?t=${t}&a=ok">Confirmo que voy</a>`}
<p>¿Necesitás cambiar el horario? <a href="${WHATSAPP}">Escribinos por WhatsApp</a>.</p>`);
}

// ---------- Avisos ----------
async function mailDe(clave: string | null) {
  if (!clave) return null;
  const { data } = await sb.from("crm_usuarios").select("email,nombre,activo").eq("clave", clave).maybeSingle();
  return data && data.activo !== false && emailValido(data.email) && !String(data.email).endsWith("@pendiente") ? { email: data.email as string, nombre: String(data.nombre || "") } : null;
}

async function avisar(id: string, accion: "agendada" | "reprogramar" | "cancelar", autor: string) {
  const { data: m } = await sb.from("crm_reuniones").select(SELECT).eq("id", id).maybeSingle();
  if (!m || m.tipo !== "visita") return { error: "No es una visita." };
  const c: any = m.crm_contacts || {};
  const nombre = primerNombre(c.nombre);
  const seq = (m.secuencia_ics || 0) + 1;
  await sb.from("crm_reuniones").update({ secuencia_ics: seq }).eq("id", m.id);
  const reu = { ...m, secuencia_ics: seq };
  const cancelar = accion === "cancelar";
  const metodo = cancelar ? "CANCEL" : "REQUEST";
  const pagina = paginaVisita(m.token_confirmacion);
  const r: any = { whatsapp: "no", mail_lead: "no", calendario: "no" };

  // 1) WhatsApp al contacto
  const tel = telefonoWa(c.telefono);
  if (!tel) r.whatsapp = "sin_telefono";
  else if (c.baja_at) r.whatsapp = "pidio_baja";
  else if (!waConfigurado()) r.whatsapp = "sin_api";
  else if (cancelar) {
    // No hay plantilla de cancelación: texto libre si escribió en las últimas 24 h; si no, tarea para avisarle a mano
    if ((await ventanaAbierta(sb, m.contact_id)).abierta) {
      const w = await enviarWa(sb, { contactId: m.contact_id, telefono: c.telefono, enviadoPor: autor, texto: `Hola ${nombre}, cancelamos la visita del ${horaLarga(m.inicio)}. Escribinos por acá y coordinamos otro horario.` });
      r.whatsapp = w.ok ? "enviado" : `error: ${w.error}`;
    } else r.whatsapp = "fuera_de_ventana";
  } else if (!m.wa_ok) r.whatsapp = "no_acepto";
  else {
    const w = await enviarWa(sb, { contactId: m.contact_id, telefono: c.telefono, enviadoPor: autor, plantilla: PLANTILLA.agendada, parametros: [nombre, m.lugar || "la propiedad", horaLarga(m.inicio)], botonUrl: m.token_confirmacion });
    r.whatsapp = w.ok ? "enviado" : `error: ${w.error}`;
    if (w.ok) await sb.from("crm_reuniones").update({ wa_confirmacion_at: new Date().toISOString() }).eq("id", m.id);
  }

  // 2) Mail al contacto con la invitación (no-reply: las conversaciones van por WhatsApp)
  if (emailValido(c.email)) {
    const asunto = cancelar ? `${nombre}, cancelamos la visita del ${horaLarga(m.inicio)}` : `${nombre}, quedó agendada la visita: ${horaLarga(m.inicio)}`;
    const cuerpo = cancelar
      ? `<p>Hola ${esc(nombre)}, cancelamos la visita${m.lugar ? ` a <b>${esc(m.lugar)}</b>` : ""} del <b>${esc(horaLarga(m.inicio))}</b>. Escribinos por <a href="${WHATSAPP}">WhatsApp</a> y coordinamos otro horario.</p>`
      : `<p>Hola ${esc(nombre)}, ${accion === "reprogramar" ? "cambiamos el horario de" : "quedó agendada"} la visita${m.lugar ? ` a <b>${esc(m.lugar)}</b>` : ""} para el <b>${esc(horaLarga(m.inicio))}</b>.</p>${boton("Agregar a Google Calendar", `${pagina}&a=cal`)}${m.lugar ? `<p><a href="${esc(mapa(m.lugar))}">Cómo llegar</a></p>` : ""}<p>Te mandamos un recordatorio un día antes y otro una hora antes.</p>`;
    const x = await mail(c.email, asunto, cuerpo, true, { ics: ics(metodo, reu, MAIL_REMITENTE, { email: c.email, nombre: c.nombre || "" }, `Visita coordinada con CIRE. Detalles: ${pagina}`), metodo });
    r.mail_lead = x.ok ? "enviado" : "error";
  } else r.mail_lead = "sin_mail";

  // 3) Invitación al calendario de quien va a la visita
  const resp = await mailDe(m.responsable);
  if (resp) {
    const x = await mail(resp.email, `${cancelar ? "Cancelada" : accion === "reprogramar" ? "Nuevo horario" : "Visita"}: ${c.nombre || "contacto"} · ${horaLarga(m.inicio)}`,
      `<p>${cancelar ? "Se canceló" : accion === "reprogramar" ? "Se movió" : "Agendaste"} la visita${m.lugar ? ` a <b>${esc(m.lugar)}</b>` : ""} con <b>${esc(c.nombre || "")}</b>: ${esc(horaLarga(m.inicio))}.</p><p><a href="${CRM}/contactos/${m.contact_id}">Abrir la ficha</a></p>`,
      false, { ics: ics(metodo, reu, MAIL_REMITENTE, { email: resp.email, nombre: resp.nombre }, `Contacto: ${c.nombre || ""} · ${c.telefono || ""}\nFicha: ${CRM}/contactos/${m.contact_id}`), metodo });
    r.calendario = x.ok ? "enviado" : "error";
  } else r.calendario = "sin_mail";

  // Si el WhatsApp no salió solo, queda una tarea para mandarlo a mano desde el celular
  if (!cancelar && r.whatsapp !== "enviado" && tel && !c.baja_at) {
    await sb.from("crm_tareas").insert({ contact_id: m.contact_id, relation_id: m.relation_id, unidad: m.unidad, tipo: "whatsapp", titulo: `Mandar la visita por WhatsApp (link del calendario) — ${c.nombre || ""}`, vence: new Date().toISOString(), responsable: m.responsable || "mati", prioridad: "alta", origen: "automatizacion" });
  }
  if (cancelar && r.whatsapp !== "enviado" && tel && !c.baja_at) {
    await sb.from("crm_tareas").insert({ contact_id: m.contact_id, relation_id: m.relation_id, unidad: m.unidad, tipo: "whatsapp", titulo: `Avisar por WhatsApp que se canceló la visita — ${c.nombre || ""}`, vence: new Date().toISOString(), responsable: m.responsable || "mati", prioridad: "alta", origen: "automatizacion" });
  }
  await sb.from("crm_activities").insert({ contact_id: m.contact_id, unidad: m.unidad, tipo: cancelar ? "reunion_cancelada" : accion === "reprogramar" ? "reunion_reprogramada" : "visita_agendada", autor, detalle: { inicio: m.inicio, lugar: m.lugar, avisos: r } });
  return { ok: true, ...r, pagina, manual: tel ? { texto: textoManual(nombre, m), telefono: tel } : null };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const u = new URL(req.url);
  if (req.method === "GET") return publico(u);
  if (req.method !== "POST") return json({ error: "Método no permitido." }, 405);
  const b = await req.json().catch(() => ({}));
  const id = String(b.id || "");
  if (!/^[0-9a-f-]{36}$/i.test(id)) return json({ error: "Falta la visita." }, 400);

  const { data: sec } = await sb.rpc("crm_secreto", { p_nombre: "crm_secreto_interno" });
  if (sec && req.headers.get("x-crm-secreto") === sec) {
    const accion = b.accion === "cancelar" ? "cancelar" : "reprogramar";
    return json(await avisar(id, accion, "sistema"));
  }
  // Desde la ficha: usuario logueado que opera la unidad de la visita (lo controla la política de crm_reuniones)
  const usuario = createClient(URL_SB, Deno.env.get("SUPABASE_ANON_KEY")!, { global: { headers: { Authorization: req.headers.get("Authorization") || "" } } });
  const { data: yo } = await usuario.rpc("crm_yo");
  if (!yo?.clave || yo.activo === false) return json({ error: "Tenés que estar logueado en el CRM." }, 401);
  const { data: m } = await usuario.from("crm_reuniones").select("id,unidad").eq("id", id).maybeSingle();
  if (!m) return json({ error: "No tenés acceso a esta visita." }, 403);
  const { data: opera } = await usuario.rpc("crm_opera", { u: m.unidad });
  if (opera === false) return json({ error: "No operás esta unidad." }, 403);
  return json(await avisar(id, "agendada", yo.clave));
});
