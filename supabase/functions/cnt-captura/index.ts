// Captura de Instagram/Facebook -> CRM (atribución pieza -> lead). Lo dispara pg_cron cada 10 min. Sin consumo de IA.
// Modo cron (header x-agenda-token):
//   1) Registra en cnt_piezas cada publicación de @cire_ar y @arq_matilarrea que no esté (origen 'externa': Opus, app),
//      así también se miden reels y posteos que no salieron de la cola.
//   2) Lee los comentarios nuevos de las publicaciones de los últimos 30 días y los guarda en cnt_interacciones,
//      marcando la palabra clave (cnt_palabras activas + palabra_clave de la pieza).
//   3) Respuesta propia por DM privado: SOLO si crm_parametros.cnt_respuesta_dm_propia = 1 y la palabra tiene
//      responde_manychat = false.
//   4) Atribuye leads web (inmo_leads.utm_content = codigo de pieza) al contacto del CRM.
//   5) FICHAS POR PUBLICACIÓN (14/12): lee también los anuncios activos de la cuenta CIRE - Inmobiliaria (Instagram y
//      Facebook). Cada publicación o anuncio queda atado a UNA propiedad (cnt_piezas.inmueble_slug, detectada por el
//      texto o el nombre del anuncio). Si alguien comenta pidiendo info ("me pasás la ficha", "precio", "info", "PH"...)
//      se le manda por privado la ficha de ESA propiedad y se contesta el comentario. Nunca cruza propiedades: si la
//      publicación no tiene propiedad clara, no manda nada. Modo en asis_ajustes.fichas_modo (0 simulación, 1 prueba, 2 todos).
//   6) PROPIEDAD DADA DE BAJA (24/12): si la publicación es de una propiedad que ya no se vende y tiene texto cargado en
//      asis_ajustes (no_disponible_texto_<slug>), a quien pide info se le avisa una sola vez por privado que no está
//      disponible. No se manda ficha ni se contesta en público. Ver _shared/no-disponible.ts.
// Modo ManyChat (header x-manychat-token): sin cambios.
import { createClient } from "npm:@supabase/supabase-js@2.45.0";
import { cargarCfgBaja, habilitado as habilitadoBaja, pideInfo, nombraOferta, esVendedor, reservar, liberar, NODO_ND, type CfgBaja } from "./_shared/no-disponible.ts";
const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
// v21.0 deja de funcionar el 21/01/2027 (changelog de Meta). Se puede fijar con GRAPH_API_VERSION.
const G = "https://graph.facebook.com/" + (Deno.env.get("GRAPH_API_VERSION") || "v26.0").trim();
const IG: Record<string, string> = { cire_ar: "17841447677358043", matias_larrea: "17841474129443100" };
const PAGINA: Record<string, string> = { cire_ar: "1149263084933091", matias_larrea: "1088815104313595" };
const CUENTA_ADS = "act_27273497345588619"; // CIRE - Inmobiliaria
const TEL_MATI = "+54 11 7313-3170";
const T = () => Deno.env.get("META_PUBLISHER_TOKEN")!;
const get = async (p: string, tok = T()) => (await fetch(`${G}${p}${p.includes("?") ? "&" : "?"}access_token=${tok}`)).json();
const post = async (p: string, body: unknown, tok: string) => (await fetch(`${G}${p}${p.includes("?") ? "&" : "?"}access_token=${tok}`, {
  method: "POST", headers: { "Content-Type": "application/json; charset=utf-8" }, body: JSON.stringify(body) })).json();
const norm = (s: string) => (s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toUpperCase();
const codigoDe = (permalink?: string) => (permalink || "").match(/\/(?:p|reel|tv)\/([^/?#]+)/)?.[1] || null;

async function palabrasDe(cuenta: string) {
  const { data } = await sb.from("cnt_palabras").select("palabra,mensaje_dm,destino_url,responde_manychat").eq("cuenta", cuenta).eq("activa", true);
  return data || [];
}

async function registrarPiezas(cuenta: string) {
  const r = await get(`/${IG[cuenta]}/media?fields=id,caption,permalink,timestamp,media_type,media_product_type,comments_count&limit=25`);
  if (r.error) throw new Error(`${cuenta} media: ${r.error.message}`);
  const medias = r.data || [];
  const ids = medias.map((m: any) => m.id);
  const { data: ya } = await sb.from("cnt_piezas").select("id,ig_media_id,palabra_clave,codigo,inmueble_slug").in("ig_media_id", ids.length ? ids : ["-"]);
  const porMedia = new Map((ya || []).map((p: any) => [p.ig_media_id, p]));
  let nuevas = 0;
  // 23/12/2026: si la pieza ya existe por código (la publicó el sistema y le falta ig_media_id), se completa en vez de duplicarla.
  for (const m of medias) {
    if (porMedia.has(m.id)) continue;
    const cod = codigoDe(m.permalink);
    if (cod) {
      const { data: mismo } = await sb.from("cnt_piezas").select("id,ig_media_id,palabra_clave,codigo,inmueble_slug").eq("codigo", cod).is("ig_media_id", null).order("created_at", { ascending: true }).limit(1).maybeSingle();
      if (mismo) { await sb.from("cnt_piezas").update({ ig_media_id: m.id }).eq("id", mismo.id); porMedia.set(m.id, { ...mismo, ig_media_id: m.id }); continue; }
    }
    const formato = m.media_product_type === "REELS" ? "reel" : m.media_type === "CAROUSEL_ALBUM" ? "carrusel" : m.media_type === "VIDEO" ? "video" : "imagen";
    const { data: p } = await sb.from("cnt_piezas").insert({ cuenta, red: "instagram", formato, estado: "publicada", origen: "externa",
      ig_media_id: m.id, url: m.permalink, codigo: codigoDe(m.permalink), publicado_at: m.timestamp, caption: m.caption || null,
      inmueble_slug: cuenta === "cire_ar" ? detectar([m.caption]) : null }).select("id,ig_media_id,palabra_clave,codigo,inmueble_slug").single();
    if (p) { porMedia.set(m.id, p); nuevas++; }
  }
  return { medias, porMedia, nuevas };
}

let _tokPag: Record<string, string | null> = {};
async function tokenPagina(cuenta: string): Promise<string | null> {
  if (cuenta in _tokPag) return _tokPag[cuenta];
  const r = await get(`/${PAGINA[cuenta]}?fields=access_token`);
  _tokPag[cuenta] = r.access_token || null;
  return _tokPag[cuenta];
}

async function capturar(cuenta: string, activa: boolean) {
  const { medias, porMedia, nuevas } = await registrarPiezas(cuenta);
  const palabras = await palabrasDe(cuenta);
  const desde = Date.now() - 30 * 864e5;
  let leidos = 0, conPalabra = 0, respondidos = 0;
  for (const m of medias) {
    if (!m.comments_count || new Date(m.timestamp).getTime() < desde) continue;
    const pieza: any = porMedia.get(m.id);
    // Las publicaciones de una propiedad las maneja el bloque de fichas (con su propia ficha).
    if (cuenta === "cire_ar" && pieza?.inmueble_slug) continue;
    const { count } = await sb.from("cnt_interacciones").select("id", { count: "exact", head: true }).eq("ig_media_id", m.id).eq("tipo", "comentario");
    if ((count || 0) >= m.comments_count) continue;
    const lista = [...palabras];
    if (pieza?.palabra_clave && !lista.some((w: any) => norm(w.palabra) === norm(pieza.palabra_clave))) lista.push({ palabra: pieza.palabra_clave, responde_manychat: true });
    const r = await get(`/${m.id}/comments?fields=id,text,username,timestamp,from&limit=50`);
    for (const c of r.data || []) {
      const txt = norm(c.text);
      const pegado = txt.replace(/[^A-Z0-9]/g, "");
      const hit: any = lista.find((w: any) => { const k = norm(w.palabra).replace(/[^A-Z0-9]/g, "");
        return new RegExp(`(^|[^A-Z0-9])${k}([^A-Z0-9]|$)`).test(txt) || pegado === k; });
      const { data: ins, error } = await sb.from("cnt_interacciones").insert({ cuenta, red: "instagram", tipo: "comentario", pieza_id: pieza?.id || null,
        ig_media_id: m.id, permalink: m.permalink, comment_id: c.id, ig_user_id: c.from?.id || null, ig_username: c.username || c.from?.username || null,
        texto: (c.text || "").slice(0, 1000), palabra_clave: hit ? norm(hit.palabra) : null, created_at: c.timestamp || undefined }).select("id").maybeSingle();
      if (error || !ins) continue; // ya estaba
      leidos++; if (hit) conPalabra++;
      const reciente = Date.now() - new Date(c.timestamp).getTime() < 6 * 864e5;
      if (activa && hit && hit.responde_manychat === false && hit.mensaje_dm && reciente) {
        const tokPag = await tokenPagina(cuenta);
        if (!tokPag) continue;
        const link = hit.destino_url ? `${hit.destino_url}${hit.destino_url.includes("?") ? "&" : "?"}utm_source=instagram&utm_medium=dm&utm_content=${encodeURIComponent(pieza?.codigo || "")}&utm_term=${encodeURIComponent(norm(hit.palabra))}` : "";
        const texto = hit.mensaje_dm.replace("{link}", link).replace("{usuario}", c.username || "");
        const resp = await post(`/${PAGINA[cuenta]}/messages`, { recipient: { comment_id: c.id }, message: { text: texto } }, tokPag);
        await sb.from("cnt_interacciones").update(resp.error ? { respuesta_error: resp.error.message } : { respondido_at: new Date().toISOString() }).eq("id", ins.id);
        if (!resp.error) respondidos++;
      }
    }
  }
  return { piezas_nuevas: nuevas, comentarios_nuevos: leidos, con_palabra: conPalabra, respondidos };
}

// ---------------- Fichas por publicación ----------------
let INMUEBLES: any[] = [];
let BAJAS: any[] = []; // dadas de baja con aviso cargado (24/12)
let CFG_BAJA: CfgBaja = { modo: 0, desde: Date.now(), prueba: [], bajas: [], activos: [], phActivo: false };
const detectar = (textos: (string | null | undefined)[]) => detectarEn(INMUEBLES, textos) || detectarEn(BAJAS, textos);
function detectarEn(lista: any[], textos: (string | null | undefined)[]): string | null {
  // Devuelve el slug de la propiedad si el primer texto que nombra alguna nombra UNA sola. Si nombra dos, no decide.
  for (const t0 of textos) {
    const t = ` ${norm(t0 || "").replace(/[^A-Z0-9]+/g, " ")} `;
    if (!t.trim()) continue;
    const hits = new Set<string>();
    for (const i of lista) for (const k of i._claves) if (t.includes(` ${k} `)) hits.add(i.slug);
    if (hits.size === 1) return [...hits][0];
    if (hits.size > 1) return null;
  }
  return null;
}
async function cargarInmuebles() {
  const { data } = await sb.from("crm_inmuebles_venta").select("slug,nombre,barrio,precio_usd,ambientes,m2_totales,link_ficha,estado").eq("estado", "activo");
  INMUEBLES = (data || []).map(conClaves);
  CFG_BAJA = await cargarCfgBaja(sb);
  BAJAS = CFG_BAJA.bajas.map(conClaves);
}
function conClaves(i: any) {
    const claves = new Set<string>([norm(i.slug).replace(/[^A-Z0-9]+/g, " ").trim()]);
    const primera = norm(i.nombre || "").replace(/[^A-Z0-9]+/g, " ").trim().split(" ")[0];
    if (primera && primera.length >= 5) claves.add(primera);
    if (i.slug === "honorio") ["CID CAMPEADOR", "PUEYRREDON 1148"].forEach((k) => claves.add(k));
    return { ...i, _claves: [...claves].filter(Boolean) };
}

// Aviso por privado a quien comentó en una publicación de una propiedad dada de baja. Queda registrado en la conversación
// del asistente como mensaje suyo, así si la persona contesta (por ejemplo OFERTA) el asistente sigue y no se calla.
async function avisarBaja(b: any, c: any, red: string, usuario: string | null, tok: string): Promise<"enviado" | "ya_avisado" | { error: string }> {
  const persona = String((red === "instagram" ? usuario : c.from?.id) || c.id);
  if (!(await reservar(sb, red, persona, b.slug, "comentario"))) return "ya_avisado";
  const r = await post(`/${PAGINA.cire_ar}/messages`, { recipient: { comment_id: c.id }, message: { text: b.texto } }, tok);
  if (r.error) { await liberar(sb, red, persona, b.slug); return { error: r.error.message }; }
  const externo = r.recipient_id || c.from?.id;
  if (red === "instagram" && externo) {
    const ahora = new Date().toISOString();
    const { data: ya } = await sb.from("asis_conversaciones").select("id,modo,nodo,estado").eq("canal", "instagram").eq("cuenta", "cire_ar").eq("externo_id", externo).maybeSingle();
    const estado = { nodo: "CERRADO", fallos: 0, faqs: [], vars: { ...(ya?.estado?.vars || {}), ig_usuario: usuario, no_disponible: b.slug, no_disponible_at: ahora } };
    let id = ya?.id;
    if (!ya) id = (await sb.from("asis_conversaciones").insert({ canal: "instagram", cuenta: "cire_ar", externo_id: externo, ig_usuario: usuario, estado, nodo: "CERRADO", modo: "cerrado", ultimo_saliente_at: ahora }).select("id").single()).data?.id;
    else if (["bot", "cerrado"].includes(ya.modo) && ["INICIO", "CERRADO"].includes(ya.nodo)) await sb.from("asis_conversaciones").update({ estado, nodo: "CERRADO", modo: "cerrado", ultimo_saliente_at: ahora, updated_at: ahora }).eq("id", id);
    if (id) await sb.from("asis_mensajes").insert({ conversacion_id: id, direccion: "saliente", autor: "asistente", mid: r.message_id || null, texto: b.texto, nodo: NODO_ND });
  }
  return "enviado";
}

// Pide info / la ficha. Amplio a propósito: el comentario ya está en la publicación de esa propiedad.
// 24/12/2026: PARRILLA cuenta como pedido (la piden los reels de Honorio); además cuenta la palabra_clave de la pieza.
const PEDIDO = /(FICHA|INFO|INFORMACION|PRECIO|VALOR|CUANTO|COSTO|DOLARES|\bPH\b|P\^|DETALLE|DATOS|METROS|\bM2\b|EXPENSAS|VISITA|VISITAR|CONOCER|INTERES|CONSULT|PASAS|PASARIAS|PASAME|PASAN|MANDA|ENVIA|DIRECCION|UBICACION|DONDE QUEDA|PRIVADO|\bDM\b|\bMD\b|CREDITO|APTO|DISPONIBLE|SIGUE|VENDE|ALQUIL|AMBIENTES|DORMITORIO|COCHERA|MAS FOTOS|JOYA|PARRILLA)/;
const esPedido = (txt: string) => { const t = norm(txt); return PEDIDO.test(t) || /\?\s*$/.test((txt || "").trim()); };

function armarDM(i: any, nombre: string | null) {
  const saludo = nombre ? `Hola ${nombre}! ¿Cómo estás?` : "¡Hola! ¿Cómo estás?";
  const precio = i.precio_usd ? ` · USD ${Number(i.precio_usd).toLocaleString("es-AR")}` : "";
  const m2 = i.m2_totales ? ` · ${i.m2_totales} m²` : "";
  return `${saludo} Soy Mati Larrea, de CIRE Inmobiliaria. Te paso la ficha de ${i.nombre}${i.barrio ? ` (${i.barrio})` : ""}, la propiedad que comentaste:\n${i.link_ficha}\n\n${i.ambientes || ""}${m2}${precio}.\n\nSi querés coordinar una visita, avisame por acá o al ${TEL_MATI} y lo coordinamos. ¡Saludos!`;
}

async function ajustes() {
  const { data } = await sb.from("asis_ajustes").select("clave,valor").in("clave", ["fichas_modo", "fichas_desde", "fichas_prueba_usuarios", "fichas_saltear"]);
  const a: Record<string, string> = Object.fromEntries((data || []).map((r: any) => [r.clave, r.valor]));
  return { modo: Number(a.fichas_modo || 0), desde: new Date(a.fichas_desde || Date.now()).getTime(),
    prueba: (a.fichas_prueba_usuarios || "").split(",").map((s) => norm(s.trim().replace(/^@/, ""))).filter(Boolean),
    saltear: (a.fichas_saltear || "").split(",").map((s) => norm(s.trim().replace(/^@/, ""))).filter(Boolean) };
}

async function piezaMeta(red: string, mediaId: string, info: any) {
  const { data: ya } = await sb.from("cnt_piezas").select("id,inmueble_slug,codigo,palabra_clave").eq("ig_media_id", mediaId).maybeSingle();
  if (ya) {
    if (!ya.inmueble_slug) { const s = detectar([info.caption, info.ad, info.adset, info.campaign]); if (s) { await sb.from("cnt_piezas").update({ inmueble_slug: s }).eq("id", ya.id); ya.inmueble_slug = s; } }
    return ya;
  }
  const { data: p } = await sb.from("cnt_piezas").insert({ cuenta: "cire_ar", red, formato: red === "facebook" ? "post" : "anuncio", estado: "publicada", origen: "anuncio",
    ig_media_id: mediaId, url: info.permalink || null, codigo: codigoDe(info.permalink), publicado_at: info.timestamp || null, caption: info.caption || null,
    meta_nombre: [info.ad, info.adset, info.campaign].filter(Boolean).join(" | ").slice(0, 300),
    inmueble_slug: detectar([info.caption, info.ad, info.adset, info.campaign]) }).select("id,inmueble_slug,codigo,palabra_clave").single();
  return p;
}

async function fichas() {
  await cargarInmuebles();
  const cfg = await ajustes();
  const out: any = { modo: cfg.modo, anuncios: 0, publicaciones: 0, sin_propiedad: 0, comentarios_nuevos: 0, pedidos: 0, enviados: 0, simulados: 0, pendientes_viejos: 0, no_disponible: 0, errores: [] as string[] };
  const tokPag = await tokenPagina("cire_ar");
  // 1) Publicaciones: anuncios activos + posteos orgánicos de @cire_ar.
  const pubs = new Map<string, any>(); // key: red:id
  const ads = await get(`/${CUENTA_ADS}/ads?fields=name,adset{name},campaign{name},creative{effective_instagram_media_id,effective_object_story_id}&effective_status=${encodeURIComponent('["ACTIVE"]')}&limit=200`);
  if (ads.error) out.errores.push(`anuncios: ${ads.error.message}`);
  for (const a of ads.data || []) {
    out.anuncios++;
    const base = { ad: a.name, adset: a.adset?.name, campaign: a.campaign?.name };
    if (a.creative?.effective_instagram_media_id) { const k = `instagram:${a.creative.effective_instagram_media_id}`; if (!pubs.has(k)) pubs.set(k, { red: "instagram", id: a.creative.effective_instagram_media_id, ...base }); }
    if (a.creative?.effective_object_story_id) { const k = `facebook:${a.creative.effective_object_story_id}`; if (!pubs.has(k)) pubs.set(k, { red: "facebook", id: a.creative.effective_object_story_id, ...base }); }
  }
  const org = await get(`/${IG.cire_ar}/media?fields=id&limit=25`);
  for (const m of org.data || []) { const k = `instagram:${m.id}`; if (!pubs.has(k)) pubs.set(k, { red: "instagram", id: m.id }); }
  // 2) Datos de cada publicación. 23/12/2026: Meta v26 ya no acepta /?ids=, se lee una por una.
  const lista = [...pubs.values()];
  for (const p of lista) {
    const d = p.red === "instagram"
      ? await get(`/${p.id}?fields=caption,permalink,timestamp,comments_count`)
      : await get(`/${p.id}?fields=message,permalink_url,created_time,comments.summary(true).limit(0)`, tokPag || T());
    if (d.error) { out.errores.push(`${p.red} datos: ${d.error.message}`); continue; }
    p.caption = d.caption ?? d.message ?? null; p.permalink = d.permalink ?? d.permalink_url ?? null; p.timestamp = d.timestamp ?? d.created_time ?? null;
    p.comments_count = d.comments_count ?? d.comments?.summary?.total_count ?? 0;
  }
  // 3) Comentarios.
  for (const p of lista) {
    out.publicaciones++;
    const pieza: any = await piezaMeta(p.red, p.id, p);
    const baja = BAJAS.find((i) => i.slug === pieza?.inmueble_slug) || null;
    const inm = baja || INMUEBLES.find((i) => i.slug === pieza?.inmueble_slug);
    if (!inm) { out.sin_propiedad++; continue; }
    if (!p.comments_count) continue;
    const { count } = await sb.from("cnt_interacciones").select("id", { count: "exact", head: true }).eq("ig_media_id", p.id).eq("tipo", "comentario");
    if ((count || 0) >= p.comments_count) continue;
    let url = p.red === "instagram"
      ? `/${p.id}/comments?fields=id,text,username,timestamp,from{id,username},replies{username,text}&limit=50`
      : `/${p.id}/comments?fields=id,message,created_time,from{id,name},comments{from{id},message}&filter=toplevel&limit=50`;
    let paginas = 0;
    while (url && paginas < 8) {
      paginas++;
      const r = await get(url, p.red === "facebook" ? (tokPag || T()) : T());
      if (r.error) { out.errores.push(`${p.red} comentarios: ${r.error.message}`); break; }
      for (const c of r.data || []) {
        const texto = c.text ?? c.message ?? "";
        const usuario = c.username || c.from?.username || null;
        const nombreFb = c.from?.name || null;
        const esPagina = norm(usuario || "") === "CIRE_AR" || c.from?.id === PAGINA.cire_ar;
        if (esPagina) continue;
        const respuestas = (c.replies?.data || c.comments?.data || []);
        const yaContestado = respuestas.some((x: any) => norm(x.username || "") === "CIRE_AR" || x.from?.id === PAGINA.cire_ar);
        const pedido = esPedido(texto) || (!!pieza.palabra_clave && norm(texto).replace(/[^A-Z0-9]+/g, " ").trim().split(" ").includes(norm(pieza.palabra_clave).replace(/[^A-Z0-9]+/g, "")));
        const ts = new Date(c.timestamp || c.created_time).getTime();
        const { data: ins, error } = await sb.from("cnt_interacciones").insert({ cuenta: "cire_ar", red: p.red, tipo: "comentario", pieza_id: pieza.id,
          ig_media_id: p.id, permalink: p.permalink, comment_id: c.id, ig_user_id: c.from?.id || null, ig_username: usuario || nombreFb,
          texto: texto.slice(0, 1000), palabra_clave: pedido ? "FICHA" : null, created_at: new Date(ts).toISOString(),
          datos: { inmueble: inm.slug, ya_contestado_en_meta: yaContestado } }).select("id").maybeSingle();
        if (error || !ins) continue; // ya registrado
        out.comentarios_nuevos++;
        if (baja) {
          const poner = (datos: any, mas: any = {}) => sb.from("cnt_interacciones").update({ ...mas, datos: { inmueble: baja.slug, no_disponible: true, ...datos } }).eq("id", ins.id);
          // OFERTA es de quien vende: se registra y lo atiende el asistente cuando escribe por privado.
          if (nombraOferta(texto) || esVendedor(texto)) { await poner({ vendedor: true }, { palabra_clave: "OFERTA" }); continue; }
          if (!(pedido || pideInfo(texto)) || yaContestado || ts < CFG_BAJA.desde || Date.now() - ts > 6.5 * 864e5) continue;
          out.pedidos++;
          if (cfg.saltear.includes(norm(usuario || nombreFb || ""))) { await poner({ salteado: "ya contestado a mano" }); continue; }
          if (!tokPag || !habilitadoBaja(CFG_BAJA, usuario || nombreFb)) { await poner({ simulado: true, dm: baja.texto }); out.simulados++; continue; }
          const res = await avisarBaja(baja, c, p.red, usuario, tokPag);
          if (res === "enviado") { await poner({ dm: baja.texto }, { respondido_at: new Date().toISOString() }); out.no_disponible++; }
          else if (res === "ya_avisado") await poner({ ya_avisado: true });
          else { await poner({ dm: baja.texto }, { respuesta_error: res.error }); out.errores.push(`no disponible: ${res.error}`); }
          continue;
        }
        if (!pedido) continue;
        out.pedidos++;
        if (yaContestado) continue; // ya le respondió la página (a mano o una regla de Meta): no se repite
        if (ts < cfg.desde) { // anterior al arranque: queda listado para revisar, no se escribe solo
          await sb.from("cnt_interacciones").update({ datos: { inmueble: inm.slug, ya_contestado_en_meta: yaContestado, pendiente_revision: !yaContestado } }).eq("id", ins.id);
          out.pendientes_viejos++; continue;
        }
        // 23/12/2026: no se escribe a quien ya se contestó a mano, ni a comentarios de más de 6,5 días (Meta deja responder por privado hasta 7).
        if (cfg.saltear.includes(norm(usuario || nombreFb || "")) || (nombreFb && cfg.saltear.includes(norm(nombreFb)))) {
          await sb.from("cnt_interacciones").update({ datos: { inmueble: inm.slug, salteado: "ya contestado a mano" } }).eq("id", ins.id);
          continue;
        }
        if (Date.now() - ts > 6.5 * 864e5) {
          await sb.from("cnt_interacciones").update({ datos: { inmueble: inm.slug, pendiente_revision: true, motivo: "más de 7 días" } }).eq("id", ins.id);
          out.pendientes_viejos++; continue;
        }
        const nombre = p.red === "facebook" && nombreFb ? nombreFb.split(" ")[0] : null;
        const dm = armarDM(inm, nombre);
        const quien = norm(usuario || nombreFb || "");
        const habilitado = cfg.modo === 2 || (cfg.modo === 1 && cfg.prueba.some((u) => u === quien || quien.startsWith(u)));
        if (!habilitado || !tokPag) {
          await sb.from("cnt_interacciones").update({ datos: { inmueble: inm.slug, simulado: true, dm } }).eq("id", ins.id);
          out.simulados++; continue;
        }
        const resp = await post(`/${PAGINA.cire_ar}/messages`, { recipient: { comment_id: c.id }, message: { text: dm } }, tokPag);
        let errPub: string | null = null;
        if (!resp.error) {
          const rp = p.red === "instagram"
            ? await post(`/${c.id}/replies`, { message: "¡Hola! Te mandé la ficha por privado 📩" }, tokPag)
            : await post(`/${c.id}/comments`, { message: "¡Hola! Te mandé la ficha por privado 📩" }, tokPag);
          errPub = rp.error?.message || null;
        }
        await sb.from("cnt_interacciones").update(resp.error
          ? { respuesta_error: resp.error.message, datos: { inmueble: inm.slug, dm } }
          : { respondido_at: new Date().toISOString(), respuesta_error: errPub ? `respuesta pública: ${errPub}` : null, datos: { inmueble: inm.slug, dm } }).eq("id", ins.id);
        if (resp.error) out.errores.push(`dm: ${resp.error.message}`); else out.enviados++;
      }
      url = r.paging?.next ? r.paging.next.replace(/^https:\/\/graph\.[a-z]+\.com\/v\d+\.\d+/, "").replace(/([?&])access_token=[^&]*&?/, "$1").replace(/[?&]$/, "") : "";
    }
  }
  out.errores = [...new Set(out.errores)].slice(0, 8);
  return out;
}

async function manychat(req: Request) {
  const b = await req.json().catch(() => ({}));
  const cuenta = b.cuenta === "matias_larrea" || b.cuenta === "arq_matilarrea" ? "matias_larrea" : "cire_ar";
  const usuario = String(b.ig_username || "").replace(/^@/, "").toLowerCase() || null;
  const palabra = b.palabra ? norm(String(b.palabra)) : null;
  let q = sb.from("cnt_interacciones").select("pieza_id,palabra_clave").eq("cuenta", cuenta).not("pieza_id", "is", null).order("created_at", { ascending: false }).limit(1);
  if (usuario) q = q.ilike("ig_username", usuario);
  const { data: previa } = usuario ? await q : { data: null };
  const pieza_id = previa?.[0]?.pieza_id || null;
  const { data: pz } = pieza_id ? await sb.from("cnt_piezas").select("codigo").eq("id", pieza_id).maybeSingle() : { data: null };
  await sb.from("cnt_interacciones").insert({ cuenta, tipo: "manychat", pieza_id, ig_user_id: b.ig_id || null, ig_username: usuario, palabra_clave: palabra || previa?.[0]?.palabra_clave || null,
    datos: { flujo: b.flujo || null, tiene_telefono: !!b.telefono, tiene_email: !!b.email } });
  const tel = String(b.telefono || "").trim(), mail = String(b.email || "").trim();
  if (!tel && !mail) return Response.json({ ok: true, lead: false, pieza_id });
  const nombre = String(b.nombre || usuario || "Instagram").slice(0, 120);
  const atrib = { canal: "instagram", via: "manychat", cuenta, ig_username: usuario, palabra, pieza_id, codigo: pz?.codigo || null, flujo: b.flujo || null };
  if (cuenta === "cire_ar") {
    if (!tel) return Response.json({ ok: true, lead: false, motivo: "inmo_leads pide teléfono" });
    const { error } = await sb.from("inmo_leads").insert({ nombre, telefono: tel, email: mail || null, origen_importacion: "instagram_manychat",
      utm_source: "instagram", utm_medium: "manychat", utm_content: pz?.codigo || null, utm_term: palabra, atribucion: atrib, consent_whatsapp: true });
    if (error) return Response.json({ ok: false, error: error.message }, { status: 500 });
  } else {
    if (!tel) return Response.json({ ok: true, lead: false, motivo: "inv_leads pide teléfono" });
    const { error } = await sb.from("inv_leads").insert({ nombre, telefono: tel, email: mail || null, fuente: "instagram", origen_importacion: "instagram_manychat", datos: atrib });
    if (error) return Response.json({ ok: false, error: error.message }, { status: 500 });
  }
  const { data: cid } = await sb.rpc("crm_upsert_contact", { p_nombre: nombre, p_email: mail || null, p_tel: tel || null });
  if (cid) await sb.from("crm_contacts").update({ ig_username: usuario, origen_pieza_id: pieza_id, origen_palabra_clave: palabra, origen_canal: "instagram_manychat", origen_at: new Date().toISOString() }).eq("id", cid).is("origen_pieza_id", null);
  return Response.json({ ok: true, lead: true, pieza_id });
}

Deno.serve(async (req) => {
  const mc = req.headers.get("x-manychat-token");
  if (mc) {
    const { data: tokMc } = await sb.rpc("crm_secreto", { p_nombre: "manychat_token" });
    if (!tokMc || mc !== tokMc) return new Response("no autorizado", { status: 401 });
    return await manychat(req);
  }
  const { data: tok } = await sb.rpc("crm_secreto", { p_nombre: "agenda_token" });
  if (!tok || req.headers.get("x-agenda-token") !== tok) return new Response("no autorizado", { status: 401 });
  const { data: par } = await sb.from("crm_parametros").select("valor").eq("clave", "cnt_respuesta_dm_propia").maybeSingle();
  const activa = Number(par?.valor || 0) === 1;
  const res: any = {};
  await cargarInmuebles();
  for (const cuenta of Object.keys(IG)) { try { res[cuenta] = await capturar(cuenta, activa); } catch (e) { res[cuenta] = `error: ${(e as Error).message}`; } }
  try { res.fichas = await fichas(); } catch (e) { res.fichas = `error: ${(e as Error).message}`; }
  try { const { data } = await sb.rpc("cnt_atribuir_leads_web"); res.leads_web_atribuidos = data; } catch (e) { res.leads_web = `error: ${(e as Error).message}`; }
  return Response.json(res);
});
