import { createClient } from "npm:@supabase/supabase-js@2.45.0";
import { procesar, ESTADO_INICIAL, norm, unir, entrantesIG, nombreValido, type MsgIG, type Accion, type Canal, type Estado, type Faq, type Salida, type Inmueble } from "./_shared/asistente.ts";
import { FAQ_BASE } from "./_shared/asistente-faq.ts";
import { cargarCfgBaja, correspondeAviso, esCierre, fichaAutomaticaDe, habilitado as habilitadoBaja, nombraBaja, reservar, liberar, NODO_ND, type Baja, type CfgBaja } from "./_shared/no-disponible.ts";

const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
// v21.0 deja de funcionar el 21/01/2027 (changelog de Meta). Se puede fijar con GRAPH_API_VERSION.
const G = "https://graph.facebook.com/" + (Deno.env.get("GRAPH_API_VERSION") || "v26.0").trim();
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
// Propiedades en venta activas: el asistente da precio y ficha de la que el comprador consulta (23/12, Mati).
async function inmueblesActivos(): Promise<Inmueble[]> {
  const { data } = await sb.from("crm_inmuebles_venta").select("slug,nombre,barrio,precio_usd,ambientes,m2_totales,expensas_ars,destacados,link_ficha").eq("estado", "activo").order("orden");
  return (data || []) as Inmueble[];
}
// Nombre del perfil de Instagram (API de perfil de usuario de Messenger para Instagram). Si falla, sigue sin nombre.
async function perfilIG(tok: string, igsid: string): Promise<string | null> {
  try {
    const r = await (await fetch(`${G}/${igsid}?fields=name,username&access_token=${tok}`)).json();
    return r?.error ? null : (r?.name || null);
  } catch { return null; }
}
// Contexto del primer mensaje: respuesta a una historia o una publicación compartida. Si la pieza está registrada, da la propiedad.
async function contextoIG(msgs: any[]): Promise<{ contexto: "historia" | "publicacion" | null; pieza_id?: string; inmueble?: string | null }> {
  for (const m of msgs) {
    const storyId = m.story?.reply_to?.id || m.story?.mention?.id;
    const link = m.story?.reply_to?.link || m.shares?.data?.[0]?.link || m.shares?.[0]?.link || "";
    const cod = String(link).match(/\/(?:p|reel|tv)\/([^/?#]+)/)?.[1] || null;
    if (!storyId && !cod) continue;
    let q = sb.from("cnt_piezas").select("id,inmueble_slug").eq("cuenta", IG_CUENTA.cuenta).limit(1);
    q = storyId ? q.eq("ig_media_id", storyId) : q.eq("codigo", cod!);
    const { data } = await q.maybeSingle();
    return { contexto: storyId ? "historia" : "publicacion", pieza_id: data?.id, inmueble: data?.inmueble_slug || null };
  }
  return { contexto: null };
}
const lista = (s?: string) => (s || "").split(/[,;\s]+/).map((x) => x.trim().toLowerCase().replace(/^@/, "")).filter(Boolean);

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
  return !error;
}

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
        if (estado.vars.pieza_id) await sb.from("crm_contacts").update({ origen_pieza_id: estado.vars.pieza_id }).eq("id", cid).is("origen_pieza_id", null);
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
  }
}

// Propiedad dada de baja (24/12, Mati): un solo aviso por persona, sin ficha, sin tarea y sin pasarla a Juan.
async function avisarBaja(conv: any, estado: Estado, b: Baja, enviar: (s: Salida[]) => Promise<{ mid?: string; error?: string }[]>) {
  const red = conv.canal as string, persona = String((red === "instagram" ? conv.ig_usuario : null) || conv.externo_id);
  const real = conv.cuenta !== "simulacion";
  const ahora = new Date().toISOString();
  const primero = real ? await reservar(sb, red, persona, b.slug, "privado") : estado.vars.no_disponible !== b.slug;
  let error: string | null = null;
  if (primero) {
    const [r] = await enviar([{ texto: b.texto }]);
    error = r?.error || null;
    await registrar(conv, { direccion: "saliente", autor: "asistente", mid: r?.mid || null, texto: b.texto, nodo: NODO_ND, error });
    if (error && real) await liberar(sb, red, persona, b.slug);
  }
  const vars = { ig_usuario: estado.vars.ig_usuario, nombre: estado.vars.nombre, telefono: estado.vars.telefono, no_disponible: b.slug, no_disponible_at: ahora };
  const campos: any = { updated_at: ahora };
  if (!error) Object.assign(campos, { estado: { nodo: "CERRADO", vars, fallos: 0, faqs: [] }, nodo: "CERRADO", modo: "cerrado" });
  if (primero && !error) campos.ultimo_saliente_at = ahora;
  await sb.from("asis_conversaciones").update(campos).eq("id", conv.id);
  return { enviados: primero && !error ? 1 : 0, no_disponible: b.slug, ...(error ? { errores: 1 } : {}) };
}
const leTocaBaja = (cfg: CfgBaja | undefined, conv: any, at: string) =>
  !!cfg?.modo && Date.parse(at) >= cfg.desde && habilitadoBaja(cfg, conv.ig_usuario, !!conv.prueba);

type Entrante = { mid: string; texto: string; payload?: string; at: string; nombre?: string; media?: boolean };
type Extra = { cfgBaja?: CfgBaja; inmuebles?: Inmueble[]; nombre?: string | null; contexto?: "historia" | "publicacion" | null; pieza_id?: string; inmueble?: string | null };
// Remix (23/12/2026, ok de Mati): si el primer mensaje trae la palabra clave de una pieza de @cire_ar publicada en los últimos 14 días
// (ej. OFERTA), el lead queda atribuido a esa pieza (angulo, utm_content y origen_pieza_id). Si dos piezas usan la misma palabra, gana la más reciente.
const escRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
async function palabraClave(texto: string): Promise<{ palabra: string; angulo: string | null; pieza_id: string; inmueble: string | null } | null> {
  const t = norm(texto || ""); if (!t) return null;
  const desde = new Date(Date.now() - 14 * 864e5).toISOString();
  const { data } = await sb.from("cnt_piezas").select("id,angulo,palabra_clave,inmueble_slug,publicado_at").eq("cuenta", IG_CUENTA.cuenta).eq("estado", "publicada")
    .gte("publicado_at", desde).not("palabra_clave", "is", null).order("publicado_at", { ascending: false }).limit(50);
  for (const p of data || []) {
    const w = norm(p.palabra_clave || ""); if (!w) continue;
    if (new RegExp(`(^|\\s)${escRe(w)}(\\s|$)`).test(t)) return { palabra: p.palabra_clave, angulo: p.angulo || null, pieza_id: p.id,
      inmueble: w === "oferta" ? null : p.inmueble_slug || null }; // OFERTA es de quien vende, aunque la pieza sea de una propiedad (24/12)
  }
  return null;
}
async function atender(conv: any, entrantes: Entrante[], fs: Faq[], enviar: (salidas: Salida[]) => Promise<{ mid?: string; error?: string }[]>, palabraPrueba?: string, extra: Extra = {}) {
  const cfgBaja = extra.cfgBaja;
  let estado: Estado = conv.estado && conv.estado.nodo ? conv.estado : structuredClone(ESTADO_INICIAL);
  if (conv.ig_usuario) estado.vars.ig_usuario = conv.ig_usuario;
  const nuevos: Entrante[] = [];
  for (const m of entrantes) {
    const ok = await registrar(conv, { direccion: "entrante", autor: "persona", mid: m.mid, texto: m.texto, payload: m.payload || null, nodo: estado.nodo, created_at: m.at });
    if (ok) nuevos.push(m);
  }
  if (!nuevos.length || ["humano", "baja"].includes(conv.modo)) return { enviados: 0 };
  if (["INICIO", "CERRADO"].includes(estado.nodo) && !estado.vars.pieza_id) {
    const k = await palabraClave(nuevos.map((m) => m.texto).join(" "));
    if (k) Object.assign(estado.vars, { palabra_clave: k.palabra, angulo: k.angulo, pieza_id: k.pieza_id, pieza_inmueble: k.inmueble });
  }
  if (["INICIO", "CERRADO"].includes(estado.nodo) && extra.inmueble && !estado.vars.pieza_inmueble && norm(estado.vars.palabra_clave || "") !== "oferta") {
    Object.assign(estado.vars, { pieza_inmueble: extra.inmueble, pieza_id: estado.vars.pieza_id || extra.pieza_id || null });
  }
  if (leTocaBaja(cfgBaja, conv, nuevos[nuevos.length - 1].at)) {
    const v = estado.vars, junto = nuevos.map((m) => m.texto).join("\n");
    const contexto = v.pieza_inmueble || v.inmueble || nombraBaja(v.consulta_compra || "", cfgBaja!)?.slug || (estado.nodo === "CERRADO" ? v.no_disponible : null);
    // Si ya estaba por dejar el contacto para esa propiedad, también corresponde el aviso.
    const aMitad = v.motivo === "comprar" && estado.nodo === "CONTACTO" ? cfgBaja!.bajas.find((b) => b.slug === contexto) : null;
    const b = correspondeAviso(junto, cfgBaja!, { motivo: estado.nodo === "CERRADO" ? null : v.motivo, contexto }) || aMitad || null;
    if (b) return await avisarBaja(conv, estado, b, enviar);
    if (estado.nodo === "CERRADO" && v.no_disponible && Date.now() - Date.parse(v.no_disponible_at || "") < 72 * 3600000 && esCierre(junto, cfgBaja!))
      return { enviados: 0, no_disponible: "cierre" };
  }
  const re = palabraPrueba ? new RegExp(palabraPrueba, "ig") : null;
  const textos = nuevos.map((m) => {
    if (re && re.test(m.texto)) return m.texto.replace(re, "").trim() || (estado.nodo === "INICIO" ? "hola" : "");
    return m.texto.trim();
  }).filter(Boolean);
  const ultimo = nuevos[nuevos.length - 1];
  const r = procesar(estado, { canal: conv.canal, texto: textos.join("\n"), payload: nuevos.length === 1 ? ultimo.payload : undefined,
    telefono: conv.canal === "whatsapp" ? conv.externo_id : undefined, nombre: ultimo.nombre || extra.nombre || undefined, media: !textos.length && nuevos.some((m) => m.media),
    inmuebles: extra.inmuebles || [], contexto: extra.contexto || null }, fs);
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
  const ventana = Date.now() - 20 * 60000;
  const limite = Math.max(Date.parse(aj.ig_desde || "") || 0, Date.now() - 30 * 60000);
  const url = (campos: string) => `${G}/${IG_CUENTA.pagina}/conversations?platform=instagram&fields=id,updated_time,participants,messages.limit(12){${campos}}&limit=25&access_token=${tok}`;
  // 23/12: se piden también story y shares (respuesta a historia o publicación compartida). Si Meta no los acepta, se sigue como antes.
  let r = await (await fetch(url("id,from,message,created_time,attachments,story,shares"))).json();
  if (r.error) r = await (await fetch(url("id,from,message,created_time,attachments"))).json();
  if (r.error) return { ig: `error: ${r.error.message}` };
  const fs = await faqs();
  const cfgBaja = await cargarCfgBaja(sb);
  const inmuebles = await inmueblesActivos();
  const res: any[] = [];
  for (const c of r.data || []) {
    if (new Date(c.updated_time).getTime() < ventana) continue;
    const otro = (c.participants?.data || []).find((p: any) => p.id !== IG_CUENTA.ig);
    if (!otro?.id) continue;
    const msgs = [...(c.messages?.data || [])].reverse();
    const { data: ya } = await sb.from("asis_conversaciones").select("*").eq("canal", "instagram").eq("cuenta", IG_CUENTA.cuenta).eq("externo_id", otro.id).maybeSingle();
    const conPalabra = msgs.some((m: any) => m.from?.id !== IG_CUENTA.ig && norm(m.message || "").includes(norm(palabra)));
    const deLista = usuariosPrueba.includes(String(otro.username || "").toLowerCase());
    const prueba = ya?.prueba || conPalabra || deLista;
    if (modo === 1 && !prueba) continue;
    const conv = ya || await conversacion("instagram", IG_CUENTA.cuenta, otro.id, { ig_usuario: otro.username || null, ig_conversacion_id: c.id, prueba });
    if (conv.modo === "baja") continue;
    const mids = msgs.map((m: any) => m.id);
    const { data: reg } = await sb.from("asis_mensajes").select("mid,autor").in("mid", mids.length ? mids : ["-"]);
    const nuestros = new Set((reg || []).filter((x: any) => x.autor === "asistente").map((x: any) => x.mid));
    const vistos = new Set((reg || []).map((x: any) => x.mid));
    const { data: recientes } = await sb.from("asis_mensajes").select("id,texto,mid").eq("conversacion_id", conv.id).eq("autor", "asistente")
      .gte("created_at", new Date(Date.now() - 3 * 3600000).toISOString());
    for (const m of msgs) {
      if (m.from?.id !== IG_CUENTA.ig || nuestros.has(m.id)) continue;
      const igual = (recientes || []).find((x: any) => x.texto && (m.message || "").trim() === x.texto.trim().slice(0, 1000) && x.mid !== m.id);
      if (igual) { nuestros.add(m.id); vistos.add(m.id); }
    }
    let ultimoOtro = 0, otroAMano = 0;
    let fichaDe: string | null = null; // propiedad dada de baja cuya ficha automática recibió por privado
    for (const m of msgs) {
      if (m.from?.id !== IG_CUENTA.ig || nuestros.has(m.id)) continue;
      const at = new Date(m.created_time).getTime();
      if (!vistos.has(m.id)) await registrar(conv, { direccion: "saliente", autor: "equipo", mid: m.id, texto: m.message || null, created_at: m.created_time });
      ultimoOtro = Math.max(ultimoOtro, at);
      const auto = fichaAutomaticaDe(m.message, cfgBaja);
      if (auto) fichaDe = auto; else otroAMano = Math.max(otroAMano, at);
    }
    if (!conv.prueba && ultimoOtro && Date.now() - ultimoOtro < silencioMs) {
      if (conv.modo !== "humano") await sb.from("asis_conversaciones").update({ modo: "humano", humano_at: new Date(ultimoOtro).toISOString() }).eq("id", conv.id);
      for (const m of msgs.filter((m: any) => m.from?.id !== IG_CUENTA.ig && !vistos.has(m.id)))
        await registrar(conv, { direccion: "entrante", autor: "persona", mid: m.id, texto: m.message || null, nodo: "silencio", created_at: m.created_time });
      // Solo recibió la ficha automática de una propiedad que ya no está y ahora pregunta: se le avisa (24/12). Si contestó alguien a mano, no.
      const pend = msgs.filter((m: any) => m.from?.id !== IG_CUENTA.ig && !vistos.has(m.id) && leTocaBaja(cfgBaja, conv, m.created_time));
      if (fichaDe && conv.nodo !== "HUMANO" && Date.now() - otroAMano >= silencioMs && pend.length) {
        const b = correspondeAviso(pend.map((m: any) => m.message || "").join("\n"), cfgBaja, { contexto: fichaDe });
        if (b) res.push({ usuario: conv.ig_usuario, ...(await avisarBaja(conv, conv.estado?.nodo ? conv.estado : structuredClone(ESTADO_INICIAL), b, enviarIG(tok, otro.id))) });
      }
      continue;
    }
    if (conv.modo === "humano" && conv.humano_at && Date.now() - new Date(conv.humano_at).getTime() >= silencioMs) {
      await sb.from("asis_conversaciones").update({ modo: "bot", estado: ESTADO_INICIAL, nodo: "INICIO" }).eq("id", conv.id);
      conv.modo = "bot"; conv.estado = ESTADO_INICIAL;
    }
    const { soloRegistrar, procesar: aContestar } = entrantesIG(msgs as MsgIG[], IG_CUENTA.ig, vistos, limite);
    for (const m of soloRegistrar) await registrar(conv, { direccion: "entrante", autor: "persona", mid: m.id, texto: m.message || null, nodo: "ignorado", created_at: m.created_time });
    const nuevos: Entrante[] = aContestar.map((m) => ({ mid: m.id, texto: m.message || "", at: m.created_time, media: m.media }));
    if (!nuevos.length) continue;
    const primero = !conv.estado?.nodo || conv.estado.nodo === "INICIO";
    if (!conv.prueba && primero && Date.now() - new Date(nuevos[nuevos.length - 1].at).getTime() < esperaMs) continue;
    const sinNombre = !conv.estado?.vars?.nombre;
    const nombre = sinNombre ? nombreValido(await perfilIG(tok, otro.id)) : null;
    const ctx = primero ? await contextoIG(aContestar) : { contexto: null };
    res.push({ usuario: conv.ig_usuario, ...(await atender(conv, nuevos, fs, enviarIG(tok, otro.id), conv.prueba ? palabra : undefined, { inmuebles, nombre, cfgBaja, ...ctx })) });
  }
  return { ig: res };
}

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
  return { wa: await atender(conv, [{ mid: String(b.wa_message_id || crypto.randomUUID()), texto: String(b.texto || ""), payload: b.payload || undefined, at: new Date().toISOString(), nombre: b.nombre || undefined }], fs, enviarWA(tel), undefined, { inmuebles: await inmueblesActivos(), cfgBaja: await cargarCfgBaja(sb) }) };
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

async function simular(b: any, aj: Ajustes) {
  const cfgBaja = await cargarCfgBaja(sb);
  if (b.no_disponible) { cfgBaja.modo = 2; cfgBaja.desde = 0; }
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
  const primero = !conv.estado?.nodo || conv.estado.nodo === "INICIO";
  const ctx = primero ? await contextoIG(aContestar) : { contexto: null };
  const r = nuevos.length ? await atender(conv, nuevos, await faqs(), enviar, (aj.palabra_prueba || "PRUEBACIRE").trim(),
    { inmuebles: await inmueblesActivos(), nombre: nombreValido(b.nombre || null), cfgBaja, ...ctx }) : { enviados: 0 };
  const { data: c } = await sb.from("asis_conversaciones").select("nodo,modo").eq("id", conv.id).single();
  return { ignorados: soloRegistrar.length, contestados: nuevos.length, ...r, nodo: c?.nodo, modo: c?.modo };
}
