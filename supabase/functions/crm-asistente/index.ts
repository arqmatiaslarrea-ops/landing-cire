// Asistente automático de descubrimiento para vendedores (CIRE Inmobiliaria).
// El motor (_shared/asistente.ts) decide qué contestar; esta función lee y manda mensajes y carga todo en el CRM.
//
// Instagram (@cire_ar): pg_cron la llama cada minuto con x-agenda-token. Lee las conversaciones con movimiento
//   reciente (API de conversaciones de la página, token META_PUBLISHER_TOKEN con instagram_manage_messages) y contesta.
//   asis_ajustes.ig_modo: 0 apagado · 1 prueba (solo conversaciones que arrancan con la palabra de prueba o usuarios
//   de la lista) · 2 todos. Se calla si otra persona o ManyChat contestó en esa conversación (silencio de N horas).
// WhatsApp: crm-whatsapp le reenvía cada mensaje entrante (POST con x-crm-secreto y {telefono, texto, payload,
//   wa_message_id, nombre}). asis_ajustes.wa_modo: 0 apagado · 1 prueba (teléfonos de la lista) · 2 todos.
//   Manda con la Cloud API (WHATSAPP_TOKEN, WHATSAPP_PHONE_ID). Queda listo para cuando esté la línea.
// En modo prueba no carga leads reales en el CRM: le manda a Mati por mail lo que habría cargado.
import { createClient } from "npm:@supabase/supabase-js@2.45.0";
import { procesar, ESTADO_INICIAL, norm, unir, entrantesIG, type MsgIG, type Accion, type Canal, type Estado, type Faq, type Salida } from "../_shared/asistente.ts";
import { FAQ_BASE } from "../_shared/asistente-faq.ts";

const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
const G = "https://graph.facebook.com/v21.0";
const IG_CUENTA = { cuenta: "cire_ar", ig: "17841447677358043", pagina: "1149263084933091" };
const CRM_URL = "https://landing-cire.vercel.app";
const REMITENTE = "CRM CIRE <crm@rankaagency.com>";

type Ajustes = Record<string, string>;
async function ajustes(): Promise<Ajustes> {
  const { data } = await sb.from("asis_ajustes").select("clave,valor");
  return Object.fromEntries((data || []).map((r: any) => [r.clave, r.valor ?? ""]));
}
async function faqs(): Promise<Faq[]> {
  const { data, error } = await sb.from("asis_faq").select("id,pregunta,claves,respuesta,activa").eq("activa", true).order("orden");
  return !error && data?.length ? (data as Faq[]) : FAQ_BASE;
}
const lista = (s?: string) => (s || "").split(/[,;\s]+/).map((x) => x.trim().toLowerCase().replace(/^@/, "")).filter(Boolean);

// ---------- conversación en la base ----------
async function conversacion(canal: Canal, cuenta: string, externo: string, extra: Record<string, any>) {
  const { data } = await sb.from("asis_conversaciones").select("*").eq("canal", canal).eq("cuenta", cuenta).eq("externo_id", externo).maybeSingle();
  if (data) {
    if (extra.ig_usuario && !data.ig_usuario) await sb.from("asis_conversaciones").update({ ig_usuario: extra.ig_usuario }).eq("id", data.id);
    return data;
  }
  const { data: nueva, error } = await sb.from("asis_conversaciones").insert({ canal, cuenta, externo_id: externo, ...extra }).select("*").single();
  if (error) throw new Error(`conversacion: ${error.message}`);
  return nueva;
}
async function registrar(conv: any, fila: Record<string, any>) {
  const { error } = await sb.from("asis_mensajes").insert({ conversacion_id: conv.id, ...fila });
  return !error; // false = ya estaba (mid repetido)
}

// ---------- acciones en el CRM ----------
async function avisar(destinos: string[], asunto: string, html: string) {
  const { data: clave } = await sb.rpc("crm_secreto", { p_nombre: "resend_api_key" });
  if (!clave || !destinos.length) return;
  await fetch("https://api.resend.com/emails", {
    method: "POST", headers: { Authorization: `Bearer ${clave}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: REMITENTE, to: destinos, subject: asunto, html }),
  }).catch(() => null);
}
const esc = (s: unknown) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]!));
async function mails(claves: string[]) {
  const { data } = await sb.from("crm_usuarios").select("clave,email,activo").in("clave", claves);
  return (data || []).filter((u: any) => u.activo && u.email && !u.email.endsWith("@pendiente")).map((u: any) => u.email as string);
}
function linkConversacion(conv: any) {
  return conv.canal === "instagram" ? "https://www.instagram.com/direct/inbox/" : `https://wa.me/${conv.externo_id}`;
}

async function aplicar(conv: any, acciones: Accion[], estado: Estado) {
  const v = estado.vars;
  const quien = conv.canal === "instagram" ? `@${conv.ig_usuario || v.ig_usuario || "instagram"}` : `+${conv.externo_id}`;
  for (const a of acciones) {
    if (conv.prueba) {
      // Modo prueba: nada entra al CRM. Mati recibe por mail lo que habría pasado.
      if (a.tipo === "nota" && !/formulario con la ficha/.test(a.texto)) continue;
      const titulo = a.tipo === "lead" ? `Lead ${a.semaforo}` : a.tipo === "derivar" ? `Derivar a ${a.a}: ${a.motivo}` : a.tipo === "descarte" ? `Descarte (${a.motivo})` : a.tipo === "nota" ? "Nota" : "Baja";
      await avisar(await mails(["mati"]), `[PRUEBA asistente] ${titulo} · ${quien}`,
        `<p><b>Modo prueba:</b> esto no se cargó en el CRM.</p><p>${esc(titulo)}</p><pre style="font-family:Arial;white-space:pre-wrap">${esc("resumen" in a ? a.resumen : "texto" in a ? a.texto : "")}</pre>${a.tipo === "lead" ? `<pre>${esc(JSON.stringify(a.datos, null, 2))}</pre>` : ""}`);
      continue;
    }
    if (a.tipo === "lead") {
      const { data: lead, error } = await sb.from("inmo_leads").insert(a.datos).select("id,codigo_ref").single();
      if (error) { await sb.from("asis_mensajes").insert({ conversacion_id: conv.id, direccion: "saliente", autor: "sistema", error: `lead: ${error.message}` }); continue; }
      const { data: cid } = await sb.rpc("crm_upsert_contact", { p_nombre: a.datos.nombre, p_email: null, p_tel: a.datos.telefono });
      if (cid) {
        await sb.from("asis_conversaciones").update({ contact_id: cid }).eq("id", conv.id);
        conv.contact_id = cid;
        if (conv.canal === "instagram") await sb.from("crm_contacts").update({ ig_username: conv.ig_usuario, origen_canal: "instagram_asistente", origen_at: new Date().toISOString() }).eq("id", cid).is("origen_canal", null);
        const { data: rel } = await sb.from("crm_relations").select("id").eq("contact_id", cid).eq("unidad", "inmobiliaria").eq("embudo", "vendedores_motivados").maybeSingle();
        await sb.from("crm_tareas").insert({ contact_id: cid, relation_id: rel?.id || null, unidad: "inmobiliaria", tipo: "whatsapp",
          titulo: `Asistente: ${a.semaforo === "verde" ? "caso que califica" : "caso para revisar"} (${lead.codigo_ref}). Escribile por WhatsApp`,
          vence: new Date(Date.now() + 10 * 60000).toISOString(), responsable: "mati", prioridad: a.semaforo === "verde" ? "alta" : "normal", origen: "asistente" });
        await sb.from("crm_activities").insert({ contact_id: cid, unidad: "inmobiliaria", tipo: "asistente", detalle: { canal: conv.canal, conversacion_id: conv.id, semaforo: a.semaforo, resumen: a.resumen, faqs: estado.faqs } });
      }
      continue;
    }
    if (a.tipo === "derivar") {
      let cid = conv.contact_id;
      if (!cid && v.telefono) {
        const { data } = await sb.rpc("crm_upsert_contact", { p_nombre: v.nombre || quien, p_email: null, p_tel: v.telefono });
        cid = data || null;
        if (cid) await sb.from("asis_conversaciones").update({ contact_id: cid }).eq("id", conv.id);
      }
      await sb.from("crm_tareas").insert({ contact_id: cid, unidad: "inmobiliaria", tipo: conv.canal === "whatsapp" || v.telefono ? "whatsapp" : "seguimiento",
        titulo: `Asistente (${conv.canal} ${quien}): ${a.motivo}`.slice(0, 280), vence: new Date(Date.now() + 10 * 60000).toISOString(),
        responsable: a.a, prioridad: a.prioridad, origen: "asistente" });
      if (cid) await sb.from("crm_activities").insert({ contact_id: cid, unidad: "inmobiliaria", tipo: "asistente", detalle: { canal: conv.canal, conversacion_id: conv.id, derivado_a: a.a, motivo: a.motivo, resumen: a.resumen } });
      await avisar(await mails([a.a, "mati"]), `Asistente: ${a.motivo.slice(0, 90)} · ${quien}`,
        `<div style="font-family:Arial;font-size:15px"><p><b>${esc(a.motivo)}</b></p><pre style="font-family:Arial;white-space:pre-wrap">${esc(a.resumen)}</pre>
         <p><a href="${linkConversacion(conv)}">Responder en ${conv.canal === "instagram" ? "Instagram" : "WhatsApp"}</a>${cid ? ` · <a href="${CRM_URL}/contactos/${cid}">Ficha en el CRM</a>` : ""}</p>
         <p style="color:#5f6b6f">${a.sigue ? "El asistente sigue con las preguntas mientras tanto." : "El asistente se calla en esta conversación hasta que la retomes."}</p></div>`);
      continue;
    }
    if (a.tipo === "nota") {
      let cid = conv.contact_id;
      if (!cid && a.codigo_ref) {
        const { data: l } = await sb.from("inmo_leads").select("telefono,nombre").eq("codigo_ref", a.codigo_ref).order("created_at", { ascending: false }).limit(1).maybeSingle();
        if (l) { const { data } = await sb.rpc("crm_upsert_contact", { p_nombre: l.nombre, p_email: null, p_tel: l.telefono }); cid = data || null; }
        if (cid) await sb.from("asis_conversaciones").update({ contact_id: cid }).eq("id", conv.id);
        conv.contact_id = cid;
      }
      if (cid) await sb.from("crm_activities").insert({ contact_id: cid, unidad: "inmobiliaria", tipo: "nota", autor: "asistente", detalle: { texto: `Asistente (${conv.canal}): ${a.texto}` } });
      continue;
    }
    if (a.tipo === "baja") {
      if (conv.contact_id) await sb.from("crm_contacts").update({ baja_at: new Date().toISOString() }).eq("id", conv.contact_id);
      continue;
    }
    // descarte: no hay datos de contacto; queda en asis_conversaciones con el resumen
  }
}

// ---------- procesar una tanda de mensajes entrantes ----------
// Todo lo que la persona mandó desde la última vuelta se contesta en un solo turno y un solo mensaje.
type Entrante = { mid: string; texto: string; payload?: string; at: string; nombre?: string; media?: boolean };
async function atender(conv: any, entrantes: Entrante[], fs: Faq[], enviar: (salidas: Salida[]) => Promise<{ mid?: string; error?: string }[]>, palabraPrueba?: string) {
  let estado: Estado = conv.estado && conv.estado.nodo ? conv.estado : structuredClone(ESTADO_INICIAL);
  if (conv.ig_usuario) estado.vars.ig_usuario = conv.ig_usuario;
  const nuevos: Entrante[] = [];
  for (const m of entrantes) {
    const ok = await registrar(conv, { direccion: "entrante", autor: "persona", mid: m.mid, texto: m.texto, payload: m.payload || null, nodo: estado.nodo, created_at: m.at });
    if (ok) nuevos.push(m);
  }
  if (!nuevos.length || ["humano", "baja"].includes(conv.modo)) return { enviados: 0 };
  const re = palabraPrueba ? new RegExp(palabraPrueba, "ig") : null;
  const textos = nuevos.map((m) => {
    if (re && re.test(m.texto)) return m.texto.replace(re, "").trim() || (estado.nodo === "INICIO" ? "hola" : "");
    return m.texto.trim();
  }).filter(Boolean);
  const ultimo = nuevos[nuevos.length - 1];
  const r = procesar(estado, { canal: conv.canal, texto: textos.join("\n"), payload: nuevos.length === 1 ? ultimo.payload : undefined,
    telefono: conv.canal === "whatsapp" ? conv.externo_id : undefined, nombre: ultimo.nombre, media: !textos.length && nuevos.some((m) => m.media) }, fs);
  estado = r.estado;
  const salidas = unir(r.salidas);
  if (!salidas.length && !r.acciones.length) {
    await sb.from("asis_conversaciones").update({ estado, nodo: estado.nodo, updated_at: new Date().toISOString() }).eq("id", conv.id);
    return { enviados: 0 };
  }
  const res = salidas.length ? await enviar(salidas) : [];
  for (let i = 0; i < salidas.length; i++) {
    await registrar(conv, { direccion: "saliente", autor: "asistente", mid: res[i]?.mid || null, texto: salidas[i].texto, nodo: estado.nodo, error: res[i]?.error || null,
      payload: salidas[i].opciones ? JSON.stringify(salidas[i].opciones) : null });
  }
  const modo = estado.nodo === "HUMANO" ? "humano" : estado.nodo === "BAJA" ? "baja" : estado.nodo === "CERRADO" ? "cerrado" : "bot";
  await sb.from("asis_conversaciones").update({ estado, nodo: estado.nodo, modo, humano_at: modo === "humano" ? new Date().toISOString() : conv.humano_at,
    ultimo_saliente_at: new Date().toISOString(), updated_at: new Date().toISOString() }).eq("id", conv.id);
  if (conv.cuenta !== "simulacion") await aplicar(conv, r.acciones, estado);
  return { enviados: salidas.length, errores: res.filter((x) => x.error).length, salidas, acciones: r.acciones.map((a) => a.tipo) };
}

// ---------- Instagram ----------
async function tokenPagina(): Promise<string | null> {
  const r = await (await fetch(`${G}/${IG_CUENTA.pagina}?fields=access_token&access_token=${Deno.env.get("META_PUBLISHER_TOKEN")}`)).json();
  return r.access_token || null;
}
function enviarIG(tok: string, igsid: string) {
  return async (salidas: Salida[]) => {
    const out: { mid?: string; error?: string }[] = [];
    for (const s of salidas) {
      const message: any = { text: s.texto.slice(0, 1000) };
      if (s.opciones?.length) message.quick_replies = s.opciones.slice(0, 13).map((o) => ({ content_type: "text", title: o.titulo.slice(0, 20), payload: o.id }));
      const r = await (await fetch(`${G}/${IG_CUENTA.pagina}/messages?access_token=${tok}`, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ recipient: { id: igsid }, messaging_type: "RESPONSE", message }),
      })).json().catch((e) => ({ error: { message: String(e) } }));
      out.push(r.error ? { error: r.error.message } : { mid: r.message_id });
      if (r.error) break;
    }
    return out;
  };
}

async function instagram(aj: Ajustes) {
  const modo = Number(aj.ig_modo || 0);
  if (!modo) return { ig: "apagado" };
  const tok = await tokenPagina();
  if (!tok) return { ig: "sin token de página" };
  const palabra = (aj.palabra_prueba || "PRUEBACIRE").trim();
  const usuariosPrueba = lista(aj.ig_prueba_usuarios);
  const esperaMs = Number(aj.espera_otro_minutos || 2) * 60000;
  const silencioMs = Number(aj.silencio_humano_horas || 72) * 3600000;
  const ventana = Date.now() - 20 * 60000; // conversaciones con movimiento en los últimos 20 min
  const limite = Math.max(Date.parse(aj.ig_desde || "") || 0, Date.now() - 30 * 60000);
  const r = await (await fetch(`${G}/${IG_CUENTA.pagina}/conversations?platform=instagram&fields=id,updated_time,participants,messages.limit(12){id,from,message,created_time,attachments}&limit=25&access_token=${tok}`)).json();
  if (r.error) return { ig: `error: ${r.error.message}` };
  const fs = await faqs();
  const res: any[] = [];
  for (const c of r.data || []) {
    if (new Date(c.updated_time).getTime() < ventana) continue;
    const otro = (c.participants?.data || []).find((p: any) => p.id !== IG_CUENTA.ig);
    if (!otro?.id) continue;
    const msgs = [...(c.messages?.data || [])].reverse(); // viejo -> nuevo
    const { data: ya } = await sb.from("asis_conversaciones").select("*").eq("canal", "instagram").eq("cuenta", IG_CUENTA.cuenta).eq("externo_id", otro.id).maybeSingle();
    const conPalabra = msgs.some((m: any) => m.from?.id !== IG_CUENTA.ig && norm(m.message || "").includes(norm(palabra)));
    const deLista = usuariosPrueba.includes(String(otro.username || "").toLowerCase());
    const prueba = ya?.prueba || conPalabra || deLista;
    if (modo === 1 && !prueba) continue; // modo prueba: el resto ni se toca
    const conv = ya || await conversacion("instagram", IG_CUENTA.cuenta, otro.id, { ig_usuario: otro.username || null, ig_conversacion_id: c.id, prueba });
    if (conv.modo === "baja") continue;
    // Mensajes nuestros ya registrados
    const mids = msgs.map((m: any) => m.id);
    const { data: reg } = await sb.from("asis_mensajes").select("mid,autor").in("mid", mids.length ? mids : ["-"]);
    const nuestros = new Set((reg || []).filter((x: any) => x.autor === "asistente").map((x: any) => x.mid));
    const vistos = new Set((reg || []).map((x: any) => x.mid));
    // Respaldo por si el id que devuelve el envío no coincide con el de la conversación: comparamos el texto
    const { data: recientes } = await sb.from("asis_mensajes").select("id,texto,mid").eq("conversacion_id", conv.id).eq("autor", "asistente")
      .gte("created_at", new Date(Date.now() - 3 * 3600000).toISOString());
    for (const m of msgs) {
      if (m.from?.id !== IG_CUENTA.ig || nuestros.has(m.id)) continue;
      const igual = (recientes || []).find((x: any) => x.texto && (m.message || "").trim() === x.texto.trim().slice(0, 1000) && x.mid !== m.id);
      if (igual) { nuestros.add(m.id); vistos.add(m.id); }
    }
    // ¿Contestó otra persona o ManyChat? (mensaje de la cuenta que no mandó el asistente)
    let ultimoOtro = 0;
    for (const m of msgs) {
      if (m.from?.id !== IG_CUENTA.ig || nuestros.has(m.id)) continue;
      const at = new Date(m.created_time).getTime();
      if (!vistos.has(m.id)) await registrar(conv, { direccion: "saliente", autor: "equipo", mid: m.id, texto: m.message || null, created_at: m.created_time });
      ultimoOtro = Math.max(ultimoOtro, at);
    }
    if (!conv.prueba && ultimoOtro && Date.now() - ultimoOtro < silencioMs) {
      if (conv.modo !== "humano") await sb.from("asis_conversaciones").update({ modo: "humano", humano_at: new Date(ultimoOtro).toISOString() }).eq("id", conv.id);
      // Igual registramos lo que entra, sin contestar
      for (const m of msgs.filter((m: any) => m.from?.id !== IG_CUENTA.ig && !vistos.has(m.id)))
        await registrar(conv, { direccion: "entrante", autor: "persona", mid: m.id, texto: m.message || null, nodo: "silencio", created_at: m.created_time });
      continue;
    }
    if (conv.modo === "humano" && conv.humano_at && Date.now() - new Date(conv.humano_at).getTime() >= silencioMs) {
      await sb.from("asis_conversaciones").update({ modo: "bot", estado: ESTADO_INICIAL, nodo: "INICIO" }).eq("id", conv.id);
      conv.modo = "bot"; conv.estado = ESTADO_INICIAL;
    }
    // Solo se contesta lo que llegó después de prender el asistente y en los últimos 30 minutos;
    // reacciones, stickers, fotos sueltas e historias se registran sin contestar.
    const { soloRegistrar, procesar: aContestar } = entrantesIG(msgs as MsgIG[], IG_CUENTA.ig, vistos, limite);
    for (const m of soloRegistrar) await registrar(conv, { direccion: "entrante", autor: "persona", mid: m.id, texto: m.message || null, nodo: "ignorado", created_at: m.created_time });
    const nuevos: Entrante[] = aContestar.map((m) => ({ mid: m.id, texto: m.message || "", at: m.created_time, media: m.media }));
    if (!nuevos.length) continue;
    // Primer contacto de una conversación nueva: esperamos unos minutos por si contesta ManyChat o el equipo
    const primero = !conv.estado?.nodo || conv.estado.nodo === "INICIO";
    if (!conv.prueba && primero && Date.now() - new Date(nuevos[nuevos.length - 1].at).getTime() < esperaMs) continue;
    res.push({ usuario: conv.ig_usuario, ...(await atender(conv, nuevos, fs, enviarIG(tok, otro.id), conv.prueba ? palabra : undefined)) });
  }
  return { ig: res };
}

// ---------- WhatsApp ----------
function enviarWA(telefono: string) {
  return async (salidas: Salida[]) => {
    const out: { mid?: string; error?: string }[] = [];
    const token = Deno.env.get("WHATSAPP_TOKEN"), phone = Deno.env.get("WHATSAPP_PHONE_ID");
    if (!token || !phone) return salidas.map(() => ({ error: "WhatsApp sin configurar" }));
    for (const s of salidas) {
      let body: any;
      if (s.opciones?.length && s.opciones.length <= 3) {
        body = { type: "interactive", interactive: { type: "button", body: { text: s.texto.slice(0, 1024) }, action: { buttons: s.opciones.map((o) => ({ type: "reply", reply: { id: o.id, title: o.titulo.slice(0, 20) } })) } } };
      } else if (s.opciones?.length) {
        body = { type: "interactive", interactive: { type: "list", body: { text: s.texto.slice(0, 1024) }, action: { button: "Elegir", sections: [{ title: "Opciones", rows: s.opciones.slice(0, 10).map((o) => ({ id: o.id, title: o.titulo.slice(0, 24) })) }] } } };
      } else body = { type: "text", text: { body: s.texto.slice(0, 4096) } };
      const r = await (await fetch(`${G}/${phone}/messages`, {
        method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ messaging_product: "whatsapp", recipient_type: "individual", to: telefono, ...body }),
      })).json().catch((e) => ({ error: { message: String(e) } }));
      out.push(r.error ? { error: r.error.message } : { mid: r.messages?.[0]?.id });
      if (r.error) break;
    }
    return out;
  };
}

async function whatsapp(req: Request, aj: Ajustes) {
  const modo = Number(aj.wa_modo || 0);
  const b = await req.json().catch(() => ({}));
  const tel = String(b.telefono || "").replace(/\D/g, "");
  if (!modo || !tel) return { wa: "apagado" };
  const prueba = lista(aj.wa_prueba_telefonos).map((x) => x.replace(/\D/g, "")).includes(tel);
  if (modo === 1 && !prueba) return { wa: "fuera de prueba" };
  // Ruteo (bot v3, R1): si el teléfono ya está en gestión con una persona del equipo, el asistente se calla
  const { data: c } = await sb.from("crm_contacts").select("id").or(`telefono_norm.eq.${tel},telefono_norm.eq.${tel.slice(-10)}`).limit(1).maybeSingle();
  if (c && !prueba) {
    const { data: rel } = await sb.from("crm_relations").select("etapa,estado").eq("contact_id", c.id).neq("etapa", "nuevo").neq("estado", "descartado").limit(1);
    if (rel?.length) return { wa: "en gestión: silencio" };
    const { data: humano } = await sb.from("crm_mensajes").select("id").eq("contact_id", c.id).eq("direccion", "saliente").neq("enviado_por", "asistente")
      .gte("created_at", new Date(Date.now() - Number(aj.silencio_humano_horas || 72) * 3600000).toISOString()).limit(1);
    if (humano?.length) return { wa: "lo atiende el equipo: silencio" };
  }
  const conv = await conversacion("whatsapp", Deno.env.get("WHATSAPP_PHONE_ID") || "wa", tel, { prueba, contact_id: c?.id || null });
  if (conv.modo === "baja") return { wa: "baja" };
  const fs = await faqs();
  return { wa: await atender(conv, [{ mid: String(b.wa_message_id || crypto.randomUUID()), texto: String(b.texto || ""), payload: b.payload || undefined, at: new Date().toISOString(), nombre: b.nombre || undefined }], fs, enviarWA(tel)) };
}

Deno.serve(async (req) => {
  const aj = await ajustes();
  const interno = req.headers.get("x-crm-secreto");
  if (interno) {
    const { data: sec } = await sb.rpc("crm_secreto", { p_nombre: "crm_secreto_interno" });
    if (!sec || interno !== sec) return new Response("no autorizado", { status: 401 });
    try { return Response.json(await whatsapp(req, aj)); } catch (e) { return Response.json({ error: (e as Error).message }, { status: 500 }); }
  }
  const { data: tok } = await sb.rpc("crm_secreto", { p_nombre: "agenda_token" });
  if (!tok || req.headers.get("x-agenda-token") !== tok) return new Response("no autorizado", { status: 401 });
  const cuerpo = await req.json().catch(() => ({}));
  try { return Response.json(cuerpo.simular ? await simular(cuerpo.simular, aj) : await instagram(aj)); } catch (e) { return Response.json({ error: (e as Error).message }, { status: 500 }); }
});

// ---------- simulación (pruebas de punta a punta sin Instagram) ----------
// Corre la misma selección de mensajes, el motor y el guardado que Instagram, con un envío falso y sin tocar el CRM.
// Body: { simular: { externo: "sim-1", reiniciar: true, msgs: [MsgIG...] } } con x-agenda-token.
async function simular(b: any, aj: Ajustes) {
  const externo = String(b.externo || "sim-1");
  if (b.reiniciar) await sb.from("asis_conversaciones").delete().eq("cuenta", "simulacion").eq("externo_id", externo);
  const conv = await conversacion("instagram", "simulacion", externo, { ig_usuario: "simulacion", prueba: true });
  const msgs: MsgIG[] = (b.msgs || []).map((m: any) => ({ ...m, from: { id: m.yo ? IG_CUENTA.ig : externo } }));
  const mids = msgs.map((m) => m.id);
  const { data: reg } = await sb.from("asis_mensajes").select("mid").in("mid", mids.length ? mids : ["-"]);
  const vistos = new Set((reg || []).map((x: any) => x.mid));
  const limite = Math.max(Date.parse(aj.ig_desde || "") || 0, Date.now() - 30 * 60000);
  const { soloRegistrar, procesar: aContestar } = entrantesIG(msgs, IG_CUENTA.ig, vistos, limite);
  for (const m of soloRegistrar) await registrar(conv, { direccion: "entrante", autor: "persona", mid: m.id, texto: m.message || null, nodo: "ignorado", created_at: m.created_time });
  const nuevos: Entrante[] = aContestar.map((m) => ({ mid: m.id, texto: m.message || "", at: m.created_time, media: m.media }));
  const enviar = async (s: Salida[]) => s.map(() => ({ mid: `sim-${crypto.randomUUID()}` }));
  const r = nuevos.length ? await atender(conv, nuevos, await faqs(), enviar, (aj.palabra_prueba || "PRUEBACIRE").trim()) : { enviados: 0 };
  const { data: c } = await sb.from("asis_conversaciones").select("nodo,modo").eq("id", conv.id).single();
  return { ignorados: soloRegistrar.length, contestados: nuevos.length, ...r, nodo: c?.nodo, modo: c?.modo };
}
