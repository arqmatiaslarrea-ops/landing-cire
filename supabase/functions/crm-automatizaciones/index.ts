// Automatizaciones del CRM. La dispara pg_cron (sin consumo de IA):
// - "ciclo" cada 5 min: secuencias, envíos aprobados, recordatorios de reuniones (24 h, 1 h y 15 min), avisos de handoff,
//   etapas vencidas (tarea roja y aviso a Mati a la segunda) y pase a nutrición de los que no respondieron.
// - "aviso_tanda" L a V 8:55: tanda de 5 recontactos, alertas del día y compradores nuevos.
// - "reporte_semanal" lunes 8:00: actividad propia y de los socios, solo a Mati.
import { createClient } from "npm:@supabase/supabase-js@2.45.0";
import { configurado as waConfigurado, enviar as enviarWa, telefonoWa, tieneConsentimiento } from "../_shared/whatsapp.ts";
import { PLANTILLA as PLANTILLA_VISITA, horaLarga, horaCorta as horaCortaVisita, primerNombre, paginaVisita, mapa } from "../_shared/visita.ts";

const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
const CRM = "https://landing-cire.vercel.app";
const FN = "https://dhbyfrjkeecuvlkqlbne.supabase.co/functions/v1";
const REMITENTE = (Deno.env.get("CRM_REMITENTE") || "").trim() || "CIRE <crm@rankaagency.com>"; // secreto CRM_REMITENTE
let RESPONDER_A = (Deno.env.get("CRM_RESPONDER_A") || "").trim(); // secreto CRM_RESPONDER_A; si falta, el mail del usuario "mati"
// Número público de CIRE en los mails: la línea de WhatsApp Business del CRM (se puede cambiar con el secreto WHATSAPP_PUBLICO).
const WA_CIRE = (Deno.env.get("WHATSAPP_PUBLICO") || "5491173133170").replace(/\D/g, "");
const WHATSAPP = `https://wa.me/${WA_CIRE}`;
// Video de nutrición antes de la llamada (secreto CRM_VIDEO_PRELLAMADA). Si falta, los recordatorios salen sin el link.
const VIDEO = (Deno.env.get("CRM_VIDEO_PRELLAMADA") || "").trim();
const bloqueVideo = () => VIDEO ? `<p><a href="${VIDEO}" style="background:#ff551a;color:#fff;padding:10px 16px;text-decoration:none;font-weight:bold">Mirá el video antes de la llamada</a></p>` : "";
const PREPARACION = `<p>Buscá un lugar silencioso y reservá 30 minutos sin apuro. Si deciden varias personas, sumalas a la llamada.</p>`;
const HORA = (d: string | Date) => new Date(d).toLocaleString("es-AR", { timeZone: "America/Argentina/Buenos_Aires", weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }) + " h";
const esc = (s: unknown) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]!));

let claveResend: string | null = null;
async function secreto(nombre: string) {
  const { data } = await sb.rpc("crm_secreto", { p_nombre: nombre });
  return data as string | null;
}
// Mails a leads: casilla que no recibe respuestas (Mati, 09/12/2026: ninguna conversación por mail; todo por WhatsApp)
const NO_REPLY = "CIRE <no-reply@rankaagency.com>";
const PIE_NO_REPLY = `<p style="color:#777;font-size:12px;margin-top:24px">Este es un mail automático y no recibe respuestas. Para cualquier cosa, escribinos por <a href="${WHATSAPP}" style="color:#777">WhatsApp</a>.</p>`;
async function mail(to: string | string[], asunto: string, html: string, lead = false) {
  claveResend ??= await secreto("resend_api_key");
  if (!RESPONDER_A) RESPONDER_A = String((await sb.from("crm_usuarios").select("email").eq("clave", "mati").maybeSingle()).data?.email || "");
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST", headers: { Authorization: `Bearer ${claveResend}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: lead ? NO_REPLY : REMITENTE, ...(!lead && RESPONDER_A ? { reply_to: RESPONDER_A } : {}), to: Array.isArray(to) ? to : [to], subject: asunto, html: lead ? html.replace(/<\/div>$/, PIE_NO_REPLY + "</div>") : html }),
  });
  return { ok: r.ok, txt: (await r.text()).slice(0, 300) };
}
const envolver = (cuerpo: string) => `<div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.5;color:#1d2629;max-width:560px">${cuerpo}</div>`;
// Una línea "[boton] Texto | URL" se dibuja como botón naranja; el resto, párrafos con links
const parrafos = (t: string) => t.split("\n").map((l) => {
  const b = l.match(/^\[boton\]\s*(.+?)\s*\|\s*(https?:\/\/\S+)\s*$/);
  if (b) return `<p style="margin:18px 0"><a href="${esc(b[2])}" style="background:#ff551a;color:#fff;padding:12px 18px;border-radius:6px;text-decoration:none;font-weight:bold;display:inline-block">${esc(b[1])}</a></p>`;
  return `<p>${esc(l).replace(/(https?:\/\/\S+)/g, '<a href="$1" style="color:#d9430f">$1</a>')}</p>`;
}).join("");

// Mail de la secuencia de compradores: datos del inmueble que vio en el anuncio y botón al WhatsApp de quien atiende
// "paula castello" o "PAULA CASTELLO" → "Paula Castello"
const propio = (n: unknown) => String(n ?? "").trim().toLowerCase().replace(/(^|[\s'-])(\p{L})/gu, (_, a, b) => a + b.toUpperCase());
const miles = (n: number) => n.toLocaleString("es-AR", { maximumFractionDigits: 0 });
const waDe = (tel: string, texto: string) => { let d = String(tel).replace(/\D/g, ""); if (d.length === 10) d = "549" + d; return `https://wa.me/${d}?text=${encodeURIComponent(texto)}`; };
async function mailComprador(contactId: string, nombreCrudo: string, paso: any) {
  const nombreCompleto = propio(nombreCrudo);
  const nombre = nombreCompleto.split(" ")[0];
  const { data: leads } = await sb.from("crm_leads_meta").select("inmueble,creado").eq("contact_id", contactId).order("creado", { ascending: false });
  const slugs = [...new Set((leads || []).map((l: any) => l.inmueble).filter(Boolean))];
  const { data: inms } = slugs.length ? await sb.from("crm_inmuebles_venta").select("*").in("slug", slugs) : { data: [] as any[] };
  const inm = (inms || []).find((x: any) => x.slug === slugs[0]) || null; // el último anuncio que vio
  const otros = slugs.slice(1).map((s) => (inms || []).find((x: any) => x.slug === s)?.nombre || s);
  const { data: u } = await sb.from("crm_usuarios").select("nombre,whatsapp").eq("clave", inm?.atiende || "juan_buceta").maybeSingle();
  const asesor = String(u?.nombre || "Juan").split(" ")[0];
  const faltan: string[] = [];
  if (!inm) faltan.push("inmueble del anuncio");
  const activo = !inm || inm.estado === "activo";
  if (inm && activo && !inm.precio_usd && !inm.link_ficha && !inm.link_fotos) faltan.push(`ficha de ${inm.nombre} (precio o links)`);
  const ficha = [inm?.ambientes || inm?.descripcion, inm?.m2_totales ? `${miles(inm.m2_totales)} m²` : "", inm?.precio_usd ? `USD ${miles(inm.precio_usd)}` : "", inm?.expensas_ars ? `expensas $ ${miles(inm.expensas_ars)}` : ""].filter(Boolean).join(" · ");
  const links = [inm?.link_fotos && `Fotos: ${inm.link_fotos}`, inm?.link_video && `Video: ${inm.link_video}`, inm?.link_ficha && `Ficha completa: ${inm.link_ficha}`].filter(Boolean).join("\n");
  const nomInm = inm?.nombre || "la propiedad";
  const vars: Record<string, string> = {
    nombre, inmueble: nomInm, barrio: inm?.barrio || "la zona", ficha, destacados: inm?.destacados || "", links, asesor, asesor_completo: u?.nombre || asesor,
    otros: otros.length ? `También consultaste por ${otros.join(" y ")}: ${asesor} te pasa esa info en el mismo chat.` : "",
    // Botón de WhatsApp: siempre la línea de CIRE (7313), que entra al CRM; ya no el celular del asesor (23/12/2026, pedido de Mati).
    wa: waDe(WA_CIRE, `Hola, soy ${nombreCompleto}. Vi el aviso de ${nomInm}${inm?.barrio ? ` (${inm.barrio})` : ""} y quiero más info.`),
  };
  const base = !activo && paso.si_vendido ? paso.si_vendido : paso;
  const llenar = (t: string) => t.replace(/\{\{(\w+)\}\}/g, (_, k) => vars[k] ?? "").split("\n").filter((l) => l.trim() && !/\|\s*$/.test(l)).join("\n");
  return { texto: { asunto: llenar(base.asunto), cuerpo: llenar(base.cuerpo) }, faltan: faltan.join(", ") };
}
async function emailDe(clave: string) {
  const { data } = await sb.from("crm_usuarios").select("email,activo").eq("clave", clave).maybeSingle();
  return data && data.activo && !data.email.endsWith("@pendiente") ? data.email : null;
}
// Las tareas automáticas van a alguien que entra al CRM: si el responsable está inactivo, a Mati
let activos: Set<string> | null = null;
async function responsableActivo(clave: string | null) {
  if (!activos) {
    const { data } = await sb.from("crm_usuarios").select("clave").eq("activo", true);
    activos = new Set((data || []).map((u: any) => u.clave));
  }
  return clave && activos.has(clave) ? clave : "mati";
}
// Una tarea automática se crea una sola vez: si ya existe (abierta, o cerrada en los últimos 7 días), no se repite
async function tareaUnica(contact_id: string, relation_id: string | null, unidad: string, titulo: string, responsable: string | null, tipo = "llamar", prioridad = "alta") {
  const { data } = await sb.from("crm_tareas").select("id,hecha,created_at").eq("contact_id", contact_id).eq("titulo", titulo)
    .or(`hecha.eq.false,created_at.gte.${new Date(Date.now() - 7 * 864e5).toISOString()}`).limit(1);
  if (data && data.length) return;
  await sb.from("crm_tareas").insert({ contact_id, relation_id, unidad, tipo, titulo, vence: new Date().toISOString(), responsable: await responsableActivo(responsable), prioridad, origen: "automatizacion" });
}

const RIESGO = /suces|hered|herenc|deud|embarg|legal|ocupa|remate/i;
async function secuencias() {
  const { data: secs } = await sb.from("crm_secuencias").select("*").eq("activa", true);
  const { data: ins } = await sb.from("crm_inscripciones").select("*, crm_contacts(nombre,email,telefono), crm_relations(unidad,responsable,etapa,estado)").eq("estado", "activa");
  for (const i of ins || []) {
    const s = secs?.find((x: any) => x.id === i.secuencia_id);
    const c = i.crm_contacts, r = i.crm_relations;
    if (!s || !c || !r) continue;
    if (r.estado === "descartado") { await sb.from("crm_inscripciones").update({ estado: "terminada", motivo_fin: "Contacto descartado" }).eq("id", i.id); continue; }
    if (i.paso_actual === 1 && s.id === "vendedores") {
      const { data: p } = await sb.from("crm_contact_profiles").select("datos").eq("contact_id", i.contact_id).eq("perfil", "vendedor_motivado").maybeSingle();
      const d = p?.datos || {};
      if (RIESGO.test(`${d.situacion || ""} ${d.info_adicional || ""}`) || /urgente|menos de 2/i.test(d.urgencia || "")) {
        // Regla de Mati (14/12): no llamamos; la única llamada es con un vendedor en distress, coordinada por Mati.
        await tareaUnica(i.contact_id, i.relation_id, r.unidad, "Vendedor en distress (urgencia, sucesión, deuda u ocupación): coordinar la llamada con Mati", "mati", "revisar");
        await sb.from("crm_inscripciones").update({ estado: "pausada_humano", motivo_fin: "Handoff por urgencia o situación legal" }).eq("id", i.id);
        continue;
      }
    }
    if (i.paso_actual === 2) await tareaUnica(i.contact_id, i.relation_id, r.unidad, "Dos mensajes sin respuesta: tercer WhatsApp", r.responsable, "whatsapp");
    const paso = s.pasos[i.paso_actual];
    if (!paso) { await sb.from("crm_inscripciones").update({ estado: "terminada", motivo_fin: "Secuencia completa" }).eq("id", i.id); continue; }
    if (Date.now() < new Date(i.inicio).getTime() + paso.dia * 864e5) continue;
    const { data: ya } = await sb.from("crm_envios").select("id").eq("inscripcion_id", i.id).eq("paso", i.paso_actual).neq("estado", "descartado").limit(1);
    if (ya && ya.length) continue;
    const nombre = propio(c.nombre).split(" ")[0];
    // Canal: WhatsApp (plantilla aprobada) si el paso tiene plantilla, la API está conectada, hay celular y dio su
    // consentimiento en el formulario. Si no, mail como hasta ahora. Sin mail ni WhatsApp posible, se saltea.
    const porWa = !!paso.wa_plantilla && waConfigurado() && !!telefonoWa(c.telefono) && await tieneConsentimiento(sb, i.contact_id);
    if (!porWa && !c.email) continue;
    if (porWa) {
      await sb.from("crm_envios").insert({
        inscripcion_id: i.id, contact_id: i.contact_id, canal: "whatsapp", destino: telefonoWa(c.telefono), paso: i.paso_actual,
        plantilla: paso.wa_plantilla, asunto: `WhatsApp · ${paso.wa_plantilla}`, cuerpo: String(paso.wa_texto || paso.cuerpo).replaceAll("{{nombre}}", nombre),
        // Misma regla que los mails: sale solo con 3 tandas aprobadas y el paso revisado al menos una vez
        estado: s.tandas_aprobadas >= 3 && (s.pasos_revisados || []).includes(i.paso_actual) ? "aprobado" : "pendiente_aprobacion",
      });
      continue;
    }
    let texto = { asunto: paso.asunto.replaceAll("{{nombre}}", nombre), cuerpo: paso.cuerpo.replaceAll("{{nombre}}", nombre) };
    let faltan = "";
    if (s.id === "compradores") ({ texto, faltan } = await mailComprador(i.contact_id, c.nombre, paso));
    await sb.from("crm_envios").insert({
      inscripcion_id: i.id, contact_id: i.contact_id, canal: "email", destino: c.email, paso: i.paso_actual,
      asunto: texto.asunto, cuerpo: texto.cuerpo,
      // Sale solo cuando la secuencia tiene 3 tandas reales aprobadas y este paso ya fue revisado al menos una vez.
      // Si faltan datos (ficha del inmueble o WhatsApp de quien atiende) queda frenado para revisión.
      estado: !faltan && s.tandas_aprobadas >= 3 && (s.pasos_revisados || []).includes(i.paso_actual) ? "aprobado" : "pendiente_aprobacion",
      ...(faltan ? { respuesta: `Faltan datos: ${faltan}` } : {}),
    });
  }
  const { data: env } = await sb.from("crm_envios").select("*").eq("estado", "aprobado").lte("programado", new Date().toISOString()).limit(40);
  for (const e of env || []) {
    // Si la inscripción se pausó o terminó mientras el mail esperaba (por ejemplo, el lead agendó), no se manda
    const { data: ins2 } = await sb.from("crm_inscripciones").select("estado,paso_actual").eq("id", e.inscripcion_id).maybeSingle();
    if (ins2 && ins2.estado !== "activa") { await sb.from("crm_envios").update({ estado: "descartado", respuesta: `Inscripción ${ins2.estado}` }).eq("id", e.id); continue; }
    let r: { ok: boolean; txt: string };
    if (e.canal === "whatsapp") {
      // La plantilla lleva el primer nombre como única variable ({{1}})
      const { data: ct } = await sb.from("crm_contacts").select("nombre").eq("id", e.contact_id).maybeSingle();
      const w = await enviarWa(sb, { contactId: e.contact_id, telefono: e.destino, enviadoPor: "secuencia", plantilla: e.plantilla, parametros: [propio(ct?.nombre).split(" ")[0] || "¿cómo estás?"] });
      r = { ok: w.ok, txt: String(w.error || w.id || "").slice(0, 300) };
    } else r = await mail(e.destino, e.asunto, envolver(parrafos(e.cuerpo)), true);
    await sb.from("crm_envios").update({ estado: r.ok ? "enviado" : "error", enviado_at: new Date().toISOString(), respuesta: r.txt }).eq("id", e.id);
    if (r.ok) {
      await sb.from("crm_activities").insert({ contact_id: e.contact_id, tipo: e.canal === "whatsapp" ? "whatsapp_secuencia" : "email_secuencia", detalle: { asunto: e.asunto, paso: e.paso } });
      if (ins2 && ins2.paso_actual === e.paso) await sb.from("crm_inscripciones").update({ paso_actual: e.paso + 1 }).eq("id", e.inscripcion_id);
    }
  }
}

// Tiempo máximo por etapa (crm_etapas_sla). Vencida una vez: tarea roja a quien lleva la etapa. Vencida dos veces: aviso a Mati.
// Solo cuenta lo que entró a su etapa desde el parámetro sla_desde (lo anterior lo limpia el barrido).
const NOMBRE_ETAPA: Record<string, string> = { nuevo: "Nuevo", intentando_contactar: "Intentando contactar", contactado: "Contactado", descubrimiento: "Descubrimiento", reunion_familiar: "Reunión familiar", calificado: "Motivación detectada", visita: "Visita", oferta_enviada: "Oferta enviada", propuesta_exclusiva: "Propuesta de exclusiva", negociacion: "Negociación", reserva: "Reserva / contrato" };
async function etapasVencidas() {
  const { data: par } = await sb.from("crm_parametros").select("valor").eq("clave", "sla_desde").maybeSingle();
  const desde = par?.valor ? String(par.valor).replace(/(\d{4})(\d{2})(\d{2})/, "$1-$2-$3") + "T00:00:00-03:00" : null;
  if (!desde || Date.now() < new Date(desde).getTime()) return;
  const { data: vs } = await sb.from("crm_vista_sla").select("*").eq("vencida", true).gte("etapa_desde", desde).limit(500);
  for (const v of vs || []) {
    const resp = v.responsable_sla === "mati" ? "mati" : v.responsable;
    await tareaUnica(v.contact_id, v.relation_id, v.unidad, `Etapa vencida (${NOMBRE_ETAPA[v.etapa] || v.etapa}): ${v.sale_cuando || "mover o dejar el próximo paso"}`, resp, "revisar", "alta");
    if (v.vencida2) {
      const { data: c } = await sb.from("crm_contacts").select("nombre").eq("id", v.contact_id).maybeSingle();
      await sb.from("crm_notificaciones").upsert({ para: "mati", tipo: "alerta", titulo: `Etapa vencida dos veces: ${c?.nombre || "un vendedor"}`, detalle: `${NOMBRE_ETAPA[v.etapa] || v.etapa} desde ${HORA(v.etapa_desde)}${v.responsable ? ` · lo lleva ${v.responsable}` : ""}`, link: `/contactos/${v.contact_id}?rel=${v.relation_id}`, clave_unica: `sla2:${v.relation_id}:${v.etapa_desde}` }, { onConflict: "clave_unica", ignoreDuplicates: true });
    }
  }
}
async function nutricionAutomatica() {
  const { error } = await sb.rpc("crm_nutricion_automatica");
  if (error) throw new Error(error.message);
}

// Visitas: recordatorio un día antes y una hora antes por WhatsApp (plantillas aprobadas) y por mail si dejó.
// Si la API no está conectada o no aceptó WhatsApp, el recordatorio queda como tarea para mandarlo a mano.
async function recordatorioVisita(m: any, ahora: number) {
  const c = m.crm_contacts || {};
  const falta = new Date(m.inicio).getTime() - ahora;
  const anticipacion = new Date(m.inicio).getTime() - new Date(m.created_at).getTime();
  const nombre = primerNombre(c.nombre);
  const lugar = m.lugar || "la propiedad";
  const pagina = paginaVisita(m.token_confirmacion);
  const puedeWa = waConfigurado() && m.wa_ok && !!telefonoWa(c.telefono) && !c.baja_at;
  const hora = horaCortaVisita(m.inicio);
  const aviso = async (tipo: "24h" | "1h") => {
    const plantilla = tipo === "24h" ? PLANTILLA_VISITA.recordatorio : PLANTILLA_VISITA.unaHora;
    const params = [nombre, lugar, tipo === "24h" ? horaLarga(m.inicio) : hora];
    let wa = "no";
    if (puedeWa) {
      const w = await enviarWa(sb, { contactId: m.contact_id, telefono: c.telefono, enviadoPor: "sistema", plantilla, parametros: params, botonUrl: m.token_confirmacion });
      wa = w.ok ? "enviado" : `error: ${w.error}`;
    }
    if (wa !== "enviado" && telefonoWa(c.telefono) && !c.baja_at) {
      await tareaUnica(m.contact_id, m.relation_id, m.unidad, tipo === "24h" ? `Recordale la visita de mañana (${hora}) por WhatsApp` : `En 1 h es la visita (${hora}): avisale por WhatsApp`, m.responsable, "whatsapp");
    }
    let ml = "sin_mail";
    if (c.email) {
      const cuerpo = tipo === "24h"
        ? `<p>Hola ${esc(nombre)}, te recordamos la visita a <b>${esc(lugar)}</b> del <b>${esc(horaLarga(m.inicio))}</b>.</p><p><a href="${pagina}&a=ok" style="background:#ff551a;color:#fff;padding:10px 16px;text-decoration:none">Confirmo que voy</a></p><p><a href="${pagina}&a=cal">Agregar a Google Calendar</a>${m.lugar ? ` · <a href="${esc(mapa(m.lugar))}">Cómo llegar</a>` : ""}</p><p>Si necesitás cambiar el horario, escribinos por <a href="${WHATSAPP}">WhatsApp</a>.</p>`
        : `<p>Hola ${esc(nombre)}, en una hora nos vemos en <b>${esc(lugar)}</b> (${esc(hora)}).</p>${m.lugar ? `<p><a href="${esc(mapa(m.lugar))}">Cómo llegar</a></p>` : ""}<p>Si te surge algo, escribinos por <a href="${WHATSAPP}">WhatsApp</a>.</p>`;
      const r = await mail(c.email, tipo === "24h" ? `${nombre}, te recordamos la visita: ${horaLarga(m.inicio)}` : `${nombre}, en una hora nos vemos`, envolver(cuerpo), true);
      ml = r.ok ? "enviado" : "error";
    }
    await sb.from("crm_reuniones").update(tipo === "24h" ? { wa_24h_at: new Date().toISOString(), recordatorio_24h_at: new Date().toISOString() } : { wa_1h_at: new Date().toISOString(), recordatorio_1h_at: new Date().toISOString() }).eq("id", m.id);
    await sb.from("crm_activities").insert({ contact_id: m.contact_id, unidad: m.unidad, tipo: "recordatorio", detalle: { tipo, visita: true, whatsapp: wa, mail: ml } });
  };
  if (["agendada", "confirmada"].includes(m.estado)) {
    // Un día antes (si se agendó con más de 6 h de anticipación) y una hora antes (el ciclo corre cada 5 min)
    if (!m.wa_24h_at && falta > 70 * 6e4 && falta <= 24 * 3600e3 && anticipacion > 6 * 3600e3) await aviso("24h");
    if (!m.wa_1h_at && falta > 10 * 6e4 && falta <= 65 * 6e4) await aviso("1h");
    // Aviso a quien va a la visita, 1 h antes
    if (falta > 0 && falta <= 65 * 6e4) {
      const resp = await responsableActivo(m.responsable);
      const { data: ya } = await sb.from("crm_notificaciones").select("id").eq("para", resp).eq("link", `/contactos/${m.contact_id}`).ilike("titulo", "En 1 h: visita%").gte("created_at", new Date(ahora - 2 * 3600e3).toISOString()).limit(1);
      if (!ya?.length) await sb.from("crm_notificaciones").insert({ para: resp, tipo: "aviso", titulo: `En 1 h: visita con ${c.nombre || "un contacto"}`, detalle: `${hora} · ${lugar}`, link: `/contactos/${m.contact_id}` });
    }
  }
  if (["agendada", "confirmada"].includes(m.estado) && falta < -2 * 3600e3) await tareaUnica(m.contact_id, m.relation_id, m.unidad, `¿Se hizo la visita de las ${hora}? Marcala en la ficha`, m.responsable, "revisar", "normal");
}

async function recordatorios() {
  const ahora = Date.now();
  const { data: rs } = await sb.from("crm_reuniones").select("*, crm_contacts(nombre,email,telefono,baja_at)").in("estado", ["agendada", "confirmada", "no_asistio"]).gte("inicio", new Date(ahora - 3 * 864e5).toISOString());
  for (const m of rs || []) {
    if (m.tipo === "visita") { await recordatorioVisita(m, ahora); continue; }
    const c = m.crm_contacts || {};
    const falta = new Date(m.inicio).getTime() - ahora;
    const anticipacion = new Date(m.inicio).getTime() - new Date(m.created_at).getTime();
    const nombre = esc(propio(c.nombre).split(" ")[0]);
    const confirmar = `${FN}/crm-confirmar?t=${m.token_confirmacion}`;
    const enlace = m.link_reunion ? `<p>Link de la reunión: <a href="${esc(m.link_reunion)}">${esc(m.link_reunion)}</a></p>` : "";
    // El recordatorio de 24 h solo tiene sentido si se agendó con más de 6 h de anticipación
    if (m.estado !== "no_asistio" && c.email && falta > 3600e3 && falta <= 24 * 3600e3 && anticipacion > 6 * 3600e3 && !m.recordatorio_24h_at) {
      const esHoy = new Date(m.inicio).toLocaleDateString("es-AR", { timeZone: "America/Argentina/Buenos_Aires" }) === new Date().toLocaleDateString("es-AR", { timeZone: "America/Argentina/Buenos_Aires" });
      const r = await mail(c.email, `${esHoy ? "Hoy" : "Mañana"} tenemos la reunión, ${nombre}: ¿la confirmás?`, envolver(`<p>Hola ${nombre}, te recuerdo la reunión del <b>${HORA(m.inicio)}</b>.</p>${enlace}<p><a href="${confirmar}" style="background:#ff551a;color:#fff;padding:10px 16px;border-radius:8px;text-decoration:none">Confirmo que voy</a></p>${bloqueVideo()}<p>Si no podés, escribinos por <a href="${WHATSAPP}">WhatsApp</a> y la pasamos a otro horario.</p>`), true);
      await sb.from("crm_reuniones").update({ recordatorio_24h_at: new Date().toISOString() }).eq("id", m.id);
      await sb.from("crm_activities").insert({ contact_id: m.contact_id, unidad: m.unidad, tipo: "recordatorio", detalle: { tipo: "24h", ok: r.ok, respuesta: r.txt } });
    }
    if (m.estado !== "no_asistio" && c.email && falta > 20 * 6e4 && falta <= 3600e3 && !m.recordatorio_1h_at) {
      const r = await mail(c.email, `En una hora nos vemos, ${nombre}`, envolver(`<p>Hola ${nombre}, en una hora arranca la reunión (${HORA(m.inicio)}).</p>${enlace}${PREPARACION}${bloqueVideo()}`), true);
      await sb.from("crm_reuniones").update({ recordatorio_1h_at: new Date().toISOString() }).eq("id", m.id);
      await sb.from("crm_activities").insert({ contact_id: m.contact_id, unidad: m.unidad, tipo: "recordatorio", detalle: { tipo: "1h", ok: r.ok, respuesta: r.txt } });
    }
    // 15 minutos antes: aviso al lead y al responsable (el ciclo corre cada 5 min, así que llega entre 15 y 10 min antes)
    if (["agendada", "confirmada"].includes(m.estado) && falta > 0 && falta <= 15 * 6e4) {
      const { data: ya15 } = await sb.from("crm_activities").select("id").eq("contact_id", m.contact_id).eq("tipo", "recordatorio").eq("detalle->>tipo", "15m").gte("created_at", new Date(ahora - 3600e3).toISOString()).limit(1);
      if (!ya15 || !ya15.length) {
        let r = { ok: false, txt: "sin email" };
        if (c.email) r = await mail(c.email, `En 15 minutos te llamamos, ${nombre}`, envolver(`<p>Hola ${nombre}, en 15 minutos te llamamos al ${esc(c.telefono || "teléfono que nos dejaste")} (${HORA(m.inicio)}).</p>${enlace}<p>Si podés, buscá un lugar tranquilo. Nos vemos en un rato.</p>`), true);
        const resp = await responsableActivo(m.responsable);
        await sb.from("crm_notificaciones").insert({ para: resp, tipo: "aviso", titulo: `En 15 min: llamada con ${c.nombre || "un contacto"}`, detalle: `${HORA(m.inicio)} · ${c.telefono || c.email || ""}`, link: `/contactos/${m.contact_id}` });
        const mailResp = await emailDe(resp);
        if (mailResp) await mail(mailResp, `En 15 min: llamada con ${c.nombre || "un contacto"}`, envolver(`<p><b>${esc(c.nombre || "")}</b> · ${HORA(m.inicio)}<br>Teléfono: ${esc(c.telefono || "—")}</p><p><a href="${CRM}/contactos/${m.contact_id}">Abrir la ficha y el guion</a></p>`));
        await sb.from("crm_activities").insert({ contact_id: m.contact_id, unidad: m.unidad, tipo: "recordatorio", detalle: { tipo: "15m", ok: r.ok, respuesta: r.txt } });
      }
    }
    const horaCorta = new Date(m.inicio).toLocaleTimeString("es-AR", { timeZone: "America/Argentina/Buenos_Aires", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
    if (m.estado === "agendada" && falta > 0 && falta <= 3 * 3600e3) await tareaUnica(m.contact_id, null, m.unidad, `No confirmó la reunión de las ${horaCorta}: llamar`, m.responsable, "llamar");
    if (["agendada", "confirmada"].includes(m.estado) && falta < -2 * 3600e3) await tareaUnica(m.contact_id, null, m.unidad, `¿Se hizo la reunión de las ${horaCorta}? Marcá si asistió o no`, m.responsable, "revisar", "normal");
    if (m.estado === "no_asistio") {
      const { data: ya } = await sb.from("crm_activities").select("id").eq("contact_id", m.contact_id).eq("tipo", "reagenda").gte("created_at", m.inicio).maybeSingle();
      if (!ya) {
        let r = { ok: false, txt: "sin email" };
        if (c.email) r = await mail(c.email, `${nombre}, ¿reagendamos?`, envolver(`<p>Hola ${nombre}, no pudimos encontrarnos en la reunión. ¿Te queda bien otro horario? Escribinos por <a href="${WHATSAPP}">WhatsApp</a> y la coordinamos.</p>`), true);
        await sb.from("crm_activities").insert({ contact_id: m.contact_id, unidad: m.unidad, tipo: "reagenda", detalle: { ok: r.ok, respuesta: r.txt } });
        await tareaUnica(m.contact_id, null, m.unidad, "No asistió a la reunión: reagendar por WhatsApp", m.responsable, "whatsapp");
      }
    }
  }
}

async function avisoTanda() {
  // Paginado de a 1000 (tope de filas de la API)
  const rels: any[] = [];
  for (let desde = 0; desde < 20000; desde += 1000) {
    const { data } = await sb.from("crm_vista_relaciones").select("contact_id,nombre,telefono,barrio,situacion,unidad,etapa,estado,temperatura,ultima_gestion")
      .in("etapa", ["contactado", "descubrimiento", "reunion_familiar"]).neq("estado", "descartado").not("telefono", "is", null).is("baja_at", null).order("id").range(desde, desde + 999);
    rels.push(...(data || []));
    if (!data || data.length < 1000) break;
  }
  const abiertas: any[] = [];
  for (let desde = 0; desde < 20000; desde += 1000) {
    const { data } = await sb.from("crm_tareas").select("contact_id").eq("hecha", false).order("id").range(desde, desde + 999);
    abiertas.push(...(data || []));
    if (!data || data.length < 1000) break;
  }
  const conTarea = new Set(abiertas.map((t: any) => t.contact_id));
  const tanda = rels.filter((r: any) => !conTarea.has(r.contact_id) && (!r.ultima_gestion || Date.now() - new Date(r.ultima_gestion).getTime() > 7 * 864e5))
    .sort((a: any, b: any) => b.temperatura - a.temperatura).slice(0, 5);
  const wa = (t: string) => { let d = String(t).replace(/\D/g, ""); if (d.length === 10) d = "549" + d; return `https://wa.me/${d}`; };
  const filas = tanda.map((r: any, i: number) => `<tr><td style="padding:6px 10px 6px 0"><b>${i + 1}. ${esc(r.nombre)}</b><br><span style="color:#5f6b6f">${esc(r.situacion || "")} ${r.barrio ? esc(r.barrio) : ""}</span></td><td><a href="${wa(r.telefono)}">WhatsApp</a> | <a href="${CRM}/contactos/${r.contact_id}">Ficha</a></td></tr>`).join("");
  const hoy = new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10);
  const { data: alertas } = await sb.from("crm_notificaciones").select("tipo,titulo,detalle,link").in("para", ["mati", "todos"]).gte("created_at", hoy + "T00:00:00-03:00").order("tipo");
  const { count: compr } = await sb.from("crm_relations").select("id", { count: "exact", head: true }).eq("embudo", "compradores").eq("etapa", "nuevo").neq("estado", "descartado");
  const bloqueAlertas = (alertas || []).length ? `<h3 style="margin:18px 0 6px">Alertas de hoy</h3><ul>${(alertas || []).map((a: any) => `<li><b>${esc(a.titulo)}</b>${a.detalle ? `<br><span style="color:#5f6b6f">${esc(a.detalle)}</span>` : ""}${a.link ? ` <a href="${CRM}${a.link}">Abrir</a>` : ""}</li>`).join("")}</ul>` : "";
  const bloqueCompr = compr ? `<p>Compradores de campañas sin contactar: <b>${compr}</b>. <a href="${CRM}/compradores">Ver compradores</a></p>` : "";
  // Rutina 5+5+5 de ayer (en lugar del plan 260) y lo que espera hoy en la Tanda
  const diaAR = (d: Date) => d.toLocaleDateString("sv-SE", { timeZone: "America/Argentina/Buenos_Aires" });
  const ayer = new Date(Date.now() - 864e5); while ([0, 6].includes(new Date(diaAR(ayer) + "T12:00:00").getDay())) ayer.setDate(ayer.getDate() - 1);
  const { data: rut } = await sb.rpc("crm_rutina", { p_desde: diaAR(ayer), p_hasta: diaAR(ayer) });
  const { data: us } = await sb.from("crm_usuarios").select("clave,nombre");
  const nom = (k: string) => String((us || []).find((u: any) => u.clave === k)?.nombre || k).split(" ")[0];
  const cel = (n: number) => `<td style="padding:4px 10px;text-align:right;${n < 5 ? "color:#d9430f;font-weight:bold" : ""}">${n}/5</td>`;
  const bloqueRutina = `<h3 style="margin:18px 0 6px">Rutina 5+5+5 de ayer</h3>${(rut || []).length ? `<table style="font-size:14px"><tr><th style="text-align:left">Persona</th><th>Ofertas</th><th>Recontactos</th><th>En frío</th></tr>${(rut || []).map((f: any) => `<tr><td>${esc(nom(f.usuario))}</td>${cel(Number(f.ofertas))}${cel(Number(f.recontactos))}${cel(Number(f.frio))}</tr>`).join("")}</table>` : "<p>Nadie registró gestiones de la rutina.</p>"}`;
  const finHoy = new Date(diaAR(new Date()) + "T23:59:59-03:00").toISOString();
  const [{ count: toques }, { count: intentando }, { count: nuevos }] = await Promise.all([
    sb.from("crm_vista_relaciones").select("id", { count: "exact", head: true }).eq("etapa", "nutricion").neq("estado", "descartado").lte("proximo_paso_fecha", finHoy).is("baja_at", null),
    sb.from("crm_relations").select("id", { count: "exact", head: true }).eq("embudo", "vendedores_motivados").eq("etapa", "intentando_contactar").neq("estado", "descartado"),
    sb.from("crm_relations").select("id", { count: "exact", head: true }).eq("embudo", "vendedores_motivados").eq("etapa", "nuevo").neq("estado", "descartado").gte("created_at", new Date(Date.now() - 14 * 864e5).toISOString()),
  ]);
  const { data: rg } = await sb.from("crm_sondas_rangos").select("updated_at").order("updated_at", { ascending: false }).limit(1);
  const lunes = new Date(diaAR(new Date()) + "T00:00:00-03:00"); lunes.setDate(lunes.getDate() - ((new Date(diaAR(new Date()) + "T12:00:00").getDay() + 6) % 7));
  const rangosViejos = !rg?.length || new Date(rg[0].updated_at) < lunes;
  const bloqueHoy = `<h3 style="margin:18px 0 6px">Hoy en la Tanda</h3><ul><li>Vendedores nuevos para el primer mensaje: <b>${nuevos ?? 0}</b> · intentando contactar: <b>${intentando ?? 0}</b></li><li>Toques de nutrición que vencen hoy: <b>${toques ?? 0}</b></li></ul>${rangosViejos ? `<p style="color:#d9430f"><b>Los rangos de sonda no se revisaron esta semana.</b> Sin rango, el captador no puede tirar números: <a href="${CRM}/captacion">cargalos en Captación</a>.</p>` : ""}`;
  const mati = await emailDe("mati");
  if (mati && (tanda.length || bloqueAlertas || toques || nuevos || intentando)) await mail(mati, "Seguimiento de hoy: rutina, tanda y alertas", envolver(`<p>Buen día.</p>${bloqueRutina}${bloqueHoy}<p>Estos son los 5 recontactos de hoy, ordenados por temperatura:</p><table>${filas}</table><p>La tanda completa (secuencias por avatar, nutrición, barrido e inmobiliarias) está en <a href="${CRM}/tanda">Tanda de WhatsApp</a>. Registrá cada gestión en <a href="${CRM}">Mi día</a>. Recordá: si no hubo número, no cuenta como oferta.</p>${bloqueCompr}${bloqueAlertas}`));
}

async function reporteSemanal() {
  const desde = new Date(Date.now() - 7 * 864e5).toISOString();
  const [{ data: us }, { data: acts }, { data: tareas }, { data: rels }, { data: ofs }, { data: reus }] = await Promise.all([
    sb.from("crm_usuarios").select("clave,nombre"),
    sb.from("crm_activities").select("autor,tipo,contact_id").gte("created_at", desde).neq("autor", "sistema"),
    sb.from("crm_tareas").select("responsable,hecha,hecha_at,vence"),
    sb.from("crm_relations").select("responsable,created_at,primer_contacto_at,origen").gte("created_at", desde),
    sb.from("crm_ofertas").select("responsable,monto_usd,fecha,cuenta_plan_260").gte("fecha", desde.slice(0, 10)),
    sb.from("crm_reuniones").select("responsable,estado,inicio").gte("inicio", desde),
  ]);
  const diaAR = (d: Date) => d.toLocaleDateString("sv-SE", { timeZone: "America/Argentina/Buenos_Aires" });
  const { data: rut } = await sb.rpc("crm_rutina", { p_desde: diaAR(new Date(Date.now() - 7 * 864e5)), p_hasta: diaAR(new Date(Date.now() - 864e5)) });
  const deRutina = (clave: string) => (rut || []).find((f: any) => f.usuario === clave) || { ofertas: 0, recontactos: 0, frio: 0 };
  const filas = (us || []).map((u: any) => {
    const a = (acts || []).filter((x: any) => x.autor === u.clave);
    const t = (tareas || []).filter((x: any) => x.responsable === u.clave);
    const r = (rels || []).filter((x: any) => x.responsable === u.clave);
    const resp = r.filter((x: any) => x.primer_contacto_at).map((x: any) => (new Date(x.primer_contacto_at).getTime() - new Date(x.created_at).getTime()) / 6e4);
    const prom = resp.length ? Math.round(resp.reduce((s: number, v: number) => s + v, 0) / resp.length) : null;
    const cel = (v: unknown) => `<td style="padding:6px 10px;border-bottom:1px solid #dfe3e2;text-align:right">${v}</td>`;
    return `<tr><td style="padding:6px 10px;border-bottom:1px solid #dfe3e2"><b>${esc(u.nombre)}</b></td>${cel(new Set(a.map((x: any) => x.contact_id)).size)}${cel(a.filter((x: any) => x.tipo === "llamada").length)}${cel(a.filter((x: any) => x.tipo === "whatsapp").length)}${cel(a.filter((x: any) => x.tipo === "cambio_etapa").length)}${cel(t.filter((x: any) => x.hecha && x.hecha_at >= desde).length)}${cel(t.filter((x: any) => !x.hecha && new Date(x.vence) < new Date()).length)}${cel(r.length)}${cel(prom == null ? "—" : prom < 60 ? prom + " min" : Math.round(prom / 60) + " h")}${cel((ofs || []).filter((x: any) => x.responsable === u.clave).length)}${cel((reus || []).filter((x: any) => x.responsable === u.clave && x.estado === "realizada").length)}${cel(`${deRutina(u.clave).ofertas}/25`)}${cel(`${deRutina(u.clave).recontactos}/25`)}${cel(`${deRutina(u.clave).frio}/25`)}</tr>`;
  }).join("");
  const cab = ["Persona", "Contactos gestionados", "Llamadas", "WhatsApp", "Avances de etapa", "Tareas hechas", "Tareas vencidas", "Leads nuevos", "1.ª respuesta prom.", "Ofertas", "Reuniones hechas", "5+5+5 ofertas", "5+5+5 recontactos", "5+5+5 en frío"].map((h) => `<th style="text-align:left;padding:6px 10px;font-size:12px;color:#5f6b6f">${h}</th>`).join("");
  const mati = await emailDe("mati");
  if (mati) await mail(mati, "Reporte semanal del equipo (solo para vos)", envolver(`<p>Semana cerrada al ${HORA(new Date())}. Este reporte llega solo a vos.</p><table style="border-collapse:collapse;font-size:13px"><tr>${cab}</tr>${filas}</table><p>La rutina 5+5+5 pide 25 de cada una por semana y por persona (5 por día hábil). Leads nuevos de la semana: ${(rels || []).length}.</p><p><a href="${CRM}/tablero">Ver el tablero completo</a></p>`));
}

Deno.serve(async (req) => {
  const sec = await secreto("crm_secreto_interno");
  if (!sec || req.headers.get("x-crm-secreto") !== sec) return new Response("no", { status: 401 });
  const { tarea } = await req.json().catch(() => ({ tarea: "ciclo" }));
  activos = null;
  const errores: string[] = [];
  const correr = async (n: string, f: () => Promise<void>) => { try { await f(); } catch (e) { errores.push(`${n}: ${(e as Error).message}`); } };
  if (tarea === "ciclo") { await correr("secuencias", secuencias); await correr("recordatorios", recordatorios); await correr("etapas_vencidas", etapasVencidas); await correr("nutricion", nutricionAutomatica); }
  if (tarea === "aviso_tanda") await correr("aviso_tanda", avisoTanda);
  if (tarea === "reporte_semanal") await correr("reporte", reporteSemanal);
  if (errores.length) console.error(errores);
  return new Response(JSON.stringify({ ok: !errores.length, errores }), { headers: { "Content-Type": "application/json" } });
});
