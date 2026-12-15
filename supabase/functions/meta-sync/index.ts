// meta-sync: ordena los contactos de Meta de la página CIRE Inmobiliaria (Messenger + Instagram @cire_ar + formularios).
// Modo (crm_parametros.meta_sync_modo): 0 apagado · 1 prueba · 2 todos.
//  - Siempre (1 y 2): lee conversaciones y formularios, clasifica (tipo, inmueble), cruza con el CRM y guarda meta_contactos.
//  - Solo en 2: importa al CRM los leads de formularios que faltan, pone etiquetas en Messenger y crea tareas por DMs sin responder.
// Nunca le escribe a un contacto. Body opcional: {parte: 'formularios'|'conversaciones'}, {pagina: id}, {canal}, {dias}, {dias_form}, {tope}, {simular: true} fuerza modo 1.
// Tareas: solo DMs sin responder hace más de N horas y menos de 7 días, y que no terminen en un cierre (gracias, ok, etc.).
import { createClient } from "npm:@supabase/supabase-js@2.45.0";
const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
// v21.0 deja de funcionar el 21/01/2027 (changelog de Meta). Se puede fijar con GRAPH_API_VERSION.
const G = "https://graph.facebook.com/" + (Deno.env.get("GRAPH_API_VERSION") || "v26.0").trim();
const PAGINA = "1149263084933091"; // CIRE Inmobiliaria: formularios
// Páginas cuyos mensajes se ordenan (CIRE Inversores trae los DMs de @arq_matilarrea)
const PAGINAS = [
  { id: "1149263084933091", ig: "17841447677358043", unidad: "inmobiliaria", nombre: "CIRE Inmobiliaria" },
  { id: "1088815104313595", ig: "17841474129443100", unidad: "desarrolladora", nombre: "CIRE Inversores" },
];

const INMUEBLES: Record<string, RegExp> = {
  honorio: /honorio|pueyrred/i, acoyte: /acoyte/i, amenabar: /amen[aá]bar/i, bogota: /bogot[aá]/i,
  mitre: /emilio mitre/i, gaona: /gaona/i, monroe: /monroe/i, carlos_calvo: /carlos calvo/i,
};
const NOMBRE_INM: Record<string, string> = { honorio: "Honorio", acoyte: "Acoyte", amenabar: "Amenábar", bogota: "Bogotá", mitre: "Mitre", gaona: "Gaona", monroe: "Monroe", carlos_calvo: "Carlos Calvo" };
const TIPOS: [string, RegExp][] = [
  ["inmobiliaria", /\b(soy (de una )?inmobiliaria|inmobiliaria [a-z]|corredor|colega|martillero|compartimos|compart[ií]s comisi)/i],
  ["inversor", /\b(invertir|inversi[oó]n|inversor|rentabilidad|fix ?(&|and|y)? ?flip|flipping)/i],
  ["vendedor", /\b(vendo|vender mi|quiero vender|tengo (un|una) (depto|departamento|casa|ph|propiedad) (para|que)|tasaci[oó]n|sucesi[oó]n|herencia|me compr[aá]n|compran propiedades)/i],
  ["comprador", /\b(precio|ficha|info|visita|visitar|cr[eé]dito|expensas|ambientes|disponible|sigue en venta|ph|apto|valor|m2|metros|cochera|terraza|patio|me interesa)/i],
];
const EMBUDO: Record<string, string> = { comprador: "compradores", vendedor: "vendedores_motivados", inversor: "inversores", inmobiliaria: "inmobiliarias" };
const TIPO_LABEL: Record<string, string> = { comprador: "Comprador", vendedor: "Vendedor", inversor: "Inversor", inmobiliaria: "Inmobiliaria" };
const ETAPA_LABEL = (e: string) => "Etapa: " + e.replaceAll("_", " ").replace(/^./, (c) => c.toUpperCase());
// Etiquetas que maneja este sistema en Messenger (las demás, como "Registrado", no se tocan)
const PROPIAS = (n: string) => Object.values(TIPO_LABEL).includes(n) || Object.values(NOMBRE_INM).includes(n) || n.startsWith("Etapa: ") || n === "Sin responder" || n === "Fuera del CRM";

async function j(url: string, init?: RequestInit) { try { return await (await fetch(url, init)).json(); } catch (e) { return { error: { message: String(e) } }; } }
const norm = (s: string) => (s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();

function clasificar(entrantes: string[], todos: string[]) {
  const tin = entrantes.join(" \n "), tall = todos.join(" \n ");
  return {
    tipo: (TIPOS.find(([, r]) => r.test(tin)) || [null])[0] as string | null,
    inm: Object.entries(INMUEBLES).filter(([, r]) => r.test(tall)).map(([k]) => k),
    emails: [...new Set((tin.match(/[\w.+-]+@[\w-]+\.[\w.]+/g) || []).map((x) => x.toLowerCase()))],
    tels: [...new Set((tin.match(/(?:\+?54\s?9?\s?)?(?:11|15)[\s-]?\d{4}[\s-]?\d{4}/g) || []).map((x) => x.replace(/\D/g, "").slice(-8)))],
  };
}

async function param(clave: string, def: number) {
  const { data } = await sb.from("crm_parametros").select("valor").eq("clave", clave).maybeSingle();
  return data ? Number(data.valor) : def;
}

// ---------- Formularios ----------
function inmuebleDeForm(nombre: string) { const n = norm(nombre); return Object.keys(INMUEBLES).find((k) => n.includes(k.replace("_", " ")) || n.includes(k)) || null; }
async function formularios(t: string, desdeSeg: number, modo: number) {
  const forms = await j(`${G}/${PAGINA}/leadgen_forms?fields=id,name,leads_count&limit=50&access_token=${t}`);
  const faltan: any[] = []; let leidos = 0; const res: Record<string, number> = {};
  for (const f of forms.data || []) {
    if (!f.leads_count) continue;
    const filtro = encodeURIComponent(JSON.stringify([{ field: "time_created", operator: "GREATER_THAN", value: desdeSeg }]));
    let next: string | null = `${G}/${f.id}/leads?fields=id,created_time,platform,is_organic,ad_name,adset_name,campaign_name,field_data&filtering=${filtro}&limit=100&access_token=${t}`;
    let k = 0;
    while (next && k < 10) {
      const r = await j(next); k++;
      for (const l of r.data || []) {
        leidos++;
        const { data: ya } = await sb.from("crm_leads_meta").select("lead_id").eq("lead_id", "l:" + l.id).maybeSingle();
        if (ya) continue;
        const fd: Record<string, string> = {};
        for (const x of l.field_data || []) fd[norm(x.name)] = (x.values || [])[0] || "";
        const buscar = (re: RegExp) => { const kk = Object.keys(fd).find((n) => re.test(n)); return kk ? norm(fd[kk]) : null; };
        faltan.push({
          lead_id: "l:" + l.id, creado: l.created_time, inmueble: inmuebleDeForm(f.name), formulario: f.name,
          campana: l.campaign_name || null, conjunto: l.adset_name || null, anuncio: l.ad_name || null,
          plataforma: l.platform || null, organico: !!l.is_organic,
          nombre: fd["full_name"] || fd["nombre_completo"] || null, email: (fd["email"] || fd["correo_electronico"] || "").toLowerCase() || null,
          telefono: fd["phone_number"] || fd["numero_de_telefono"] || null,
          etapa_compra: buscar(/etapa/), capital: buscar(/capital|financ/), interes_visita: buscar(/visit/),
        });
      }
      next = r.paging?.next || null;
    }
  }
  for (const l of faltan) {
    if (modo === 2) {
      const { data, error } = await sb.rpc("crm_alta_lead_meta", { p: l });
      const k = error ? "error" : String(data); res[k] = (res[k] || 0) + 1;
    }
  }
  const porForm: Record<string, number> = {};
  faltan.forEach((l) => porForm[l.formulario] = (porForm[l.formulario] || 0) + 1);
  return { leidos, faltan_en_crm: faltan.length, por_formulario: porForm, importados: res };
}

// ---------- Conversaciones ----------
async function cruzarContacto(c: { emails: string[]; tels: string[]; nombre: string | null; username: string | null }) {
  for (const e of c.emails) { const { data } = await sb.from("crm_contacts").select("id").ilike("email", e).limit(1); if (data?.length) return { id: data[0].id, por: "email" }; }
  for (const t of c.tels) { const { data } = await sb.from("crm_contacts").select("id").like("telefono_norm", `%${t}`).limit(2); if (data?.length === 1) return { id: data[0].id, por: "telefono" }; }
  if (c.username) { const { data } = await sb.from("crm_contacts").select("id").ilike("ig_username", c.username).limit(1); if (data?.length) return { id: data[0].id, por: "usuario_ig" }; }
  if (c.nombre && c.nombre.trim().split(/\s+/).length >= 2) {
    // nombre completo idéntico a un lead de Meta, y único
    const { data } = await sb.from("crm_leads_meta").select("contact_id").ilike("nombre", c.nombre.trim()).not("contact_id", "is", null).limit(5);
    const ids = [...new Set((data || []).map((d: any) => d.contact_id))];
    if (ids.length === 1) return { id: ids[0], por: "nombre" };
  }
  return null;
}

async function relacion(contact_id: string, tipo: string | null) {
  const { data } = await sb.from("crm_relations").select("id,embudo,etapa,responsable,updated_at").eq("contact_id", contact_id).order("updated_at", { ascending: false });
  if (!data?.length) return null;
  return (tipo && data.find((r: any) => r.embudo === EMBUDO[tipo])) || data[0];
}

const CIERRE = /^\s*(gracias|muchas gracias|ok|oka?y?|dale|genial|perfecto|joya|buen[ií]simo|saludos|listo|👍|🙏|❤️|chau)[\s!.😊🙏👍❤️]*$/i;
async function conversaciones(t: string, pg: { id: string; ig: string; unidad: string }, desdeMs: number, modo: number, horasTarea: number, tope: number, plats: string[], t0: number) {
  const PAGINA = pg.id, IG = pg.ig;
  const stats: Record<string, number> = { leidas: 0, sin_cambios: 0, procesadas: 0, pendientes: 0, en_crm: 0, sin_responder: 0, tareas_nuevas: 0, etiquetadas: 0 };
  const porTipo: Record<string, number> = {};
  const filas: any[] = [];
  for (const plat of plats) {
    let next: string | null = `${G}/${PAGINA}/conversations?platform=${plat}&fields=id,updated_time,participants,messages.limit(20){from,message,created_time}&limit=50&access_token=${t}`;
    let k = 0;
    while (next && k < 20) {
      const r = await j(next); k++;
      if (r.error) { stats["error_" + plat] = 1; console.error(plat, r.error.message); break; }
      let viejo = false;
      for (const c of r.data || []) {
        if (Date.parse(c.updated_time) < desdeMs) { viejo = true; continue; }
        const yo = (id?: string) => id === PAGINA || id === IG;
        const otro = (c.participants?.data || []).find((p: any) => !yo(p.id)) || {};
        const ms = c.messages?.data || [];
        const deCire = (m: any) => yo(m?.from?.id);
        const entr = ms.filter((m: any) => !deCire(m));
        const cl = clasificar(entr.map((m: any) => m.message || ""), ms.map((m: any) => m.message || ""));
        filas.push({ c, plat, otro, ms, entr, cl, ultIn: entr[0]?.created_time || null, ultOut: ms.find(deCire)?.created_time || null, ultDe: ms[0] ? (deCire(ms[0]) ? "cire" : "contacto") : null });
      }
      next = viejo ? null : (r.paging?.next || null);
    }
  }
  // etiquetas de Messenger existentes (para modo 2)
  let labels: Record<string, string> = {};
  if (modo === 2) {
    const l = await j(`${G}/${PAGINA}/custom_labels?fields=id,page_label_name&limit=200&access_token=${t}`);
    for (const x of l.data || []) labels[x.page_label_name] = x.id;
  }
  // Una sola creación por etiqueta aunque se procese en paralelo
  const creando: Record<string, Promise<string | null>> = {};
  const labelId = (n: string): Promise<string | null> => {
    if (labels[n]) return Promise.resolve(labels[n]);
    return creando[n] ??= (async () => {
      const r = await j(`${G}/${PAGINA}/custom_labels?access_token=${t}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ page_label_name: n }) });
      if (r.id) labels[n] = r.id; return r.id || null;
    })();
  };

  // Lo ya guardado, en una sola lectura por tandas
  const previos: Record<string, any> = {};
  const ids = filas.map((f) => f.c.id);
  for (let i = 0; i < ids.length; i += 200) {
    const { data } = await sb.from("meta_contactos").select("conversacion_id,contact_id,match_por,tipo,etiquetas_meta,tarea_id,actualizado,ult_in,ult_out").in("conversacion_id", ids.slice(i, i + 200));
    for (const d of data || []) previos[d.conversacion_id] = d;
  }
  const mismo = (a: any, b: any) => (a ? Date.parse(a) : 0) === (b ? Date.parse(b) : 0);
  const cola: any[] = [];
  for (const f of filas) {
    stats.leidas++;
    const previo = previos[f.c.id];
    // Saltea las que no cambiaron desde la última pasada
    if (previo && mismo(previo.ult_in, f.ultIn) && mismo(previo.ult_out, f.ultOut) && Date.parse(previo.actualizado) > Date.now() - 6 * 3600000) { stats.sin_cambios++; continue; }
    cola.push(f);
  }
  // Las más recientes primero; de a 6 en paralelo, hasta el tope o ~110 s (lo que queda sigue en la próxima vuelta)
  cola.sort((a, b) => Date.parse(b.c.updated_time) - Date.parse(a.c.updated_time));
  let i = 0;
  while (i < cola.length && stats.procesadas < tope && Date.now() - t0 < 110000) {
    const tanda = cola.slice(i, Math.min(i + 6, i + tope - stats.procesadas));
    i += tanda.length; stats.procesadas += tanda.length;
    await Promise.all(tanda.map((f) => procesar(f, previos[f.c.id]).catch((e) => { stats.errores = (stats.errores || 0) + 1; console.error(f.c.id, String(e)); })));
  }
  stats.pendientes = cola.length - i;
  return { ...stats, por_tipo: porTipo };

  async function procesar(f: any, previo: any) {
    const nombre = f.otro.name || null, username = f.otro.username || null;
    let contacto = previo?.contact_id ? { id: previo.contact_id, por: previo.match_por } : await cruzarContacto({ emails: f.cl.emails, tels: f.cl.tels, nombre, username });
    let tipo = f.cl.tipo || previo?.tipo || null;
    const rel = contacto ? await relacion(contacto.id, tipo) : null;
    if (!tipo && rel) tipo = Object.entries(EMBUDO).find(([, e]) => e === rel.embudo)?.[0] || null;
    if (!tipo && f.cl.inm.length) tipo = "comprador";
    porTipo[tipo || "sin_clasificar"] = (porTipo[tipo || "sin_clasificar"] || 0) + 1;
    if (contacto) stats.en_crm++;
    const sinResp = f.ultDe === "contacto";
    if (sinResp) stats.sin_responder++;
    const etiquetas = [
      ...(tipo ? [TIPO_LABEL[tipo]] : []),
      ...f.cl.inm.map((i: string) => NOMBRE_INM[i]),
      ...(rel?.etapa ? [ETAPA_LABEL(rel.etapa)] : []),
      ...(sinResp ? ["Sin responder"] : []),
      ...(!contacto ? ["Fuera del CRM"] : []),
    ];
    let etiquetasMeta: string[] = previo?.etiquetas_meta || [];
    let tareaId: string | null = previo?.tarea_id || null;

    if (modo === 2) {
      // Etiquetas en Messenger (Instagram no tiene etiquetas por API: quedan en el CRM)
      if (f.plat === "messenger" && f.otro.id) {
        const poner = etiquetas.filter((n) => !etiquetasMeta.includes(n));
        const sacar = etiquetasMeta.filter((n) => PROPIAS(n) && !etiquetas.includes(n));
        const puestas = await Promise.all(poner.map(async (n) => { const id = await labelId(n); if (!id) return null; const r = await j(`${G}/${id}/label?access_token=${t}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ user: f.otro.id }) }); return r.success ? n : null; }));
        const sacadas = await Promise.all(sacar.map(async (n) => { const id = labels[n]; if (!id) return null; const r = await j(`${G}/${id}/label?user=${f.otro.id}&access_token=${t}`, { method: "DELETE" }); return r.success ? n : null; }));
        etiquetasMeta = [...etiquetasMeta.filter((x) => !sacadas.includes(x)), ...puestas.filter((x): x is string => !!x)];
        if (poner.length || sacar.length) stats.etiquetadas++;
      }
      // Tarea de seguimiento: DM sin responder hace más de N horas (una abierta por conversación)
      const ultTexto = (f.entr[0]?.message || "").trim();
      const merece = sinResp && f.ultIn && Date.now() - Date.parse(f.ultIn) > horasTarea * 3600000
        && Date.now() - Date.parse(f.ultIn) < 7 * 86400000 && !CIERRE.test(ultTexto);
      if (merece) {
        let abierta = false;
        if (tareaId) { const { data } = await sb.from("crm_tareas").select("hecha").eq("id", tareaId).maybeSingle(); abierta = !!data && !data.hecha; }
        if (!abierta) {
          const quien = rel?.responsable || (tipo === "comprador" && pg.unidad === "inmobiliaria" ? "juan_buceta" : "mati");
          const canal = f.plat === "messenger" ? "Messenger" : "Instagram";
          const { data: tarea } = await sb.from("crm_tareas").insert({
            contact_id: contacto?.id || null, relation_id: rel?.id || null, unidad: pg.unidad, tipo: "seguimiento",
            titulo: `Responder ${canal}${nombre || username ? " de " + (nombre || "@" + username) : ""}${f.cl.inm.length ? " (" + f.cl.inm.map((i: string) => NOMBRE_INM[i]).join(", ") + ")" : ""}`,
            vence: new Date().toISOString(), responsable: quien, prioridad: "alta", origen: "meta-sync",
          }).select("id").single();
          if (tarea) { tareaId = tarea.id; stats.tareas_nuevas++; }
        }
      } else if (!merece && !sinResp && tareaId) {
        await sb.from("crm_tareas").update({ hecha: true, hecha_at: new Date().toISOString() }).eq("id", tareaId).eq("hecha", false);
      }
    }
    await sb.from("meta_contactos").upsert({
      conversacion_id: f.c.id, pagina_id: PAGINA, canal: f.plat, usuario_id: f.otro.id || null, nombre, ig_username: username,
      contact_id: contacto?.id || null, match_por: contacto?.por || null, tipo, inmuebles: f.cl.inm, embudo: rel?.embudo || null, etapa: rel?.etapa || null,
      ult_in: f.ultIn, ult_out: f.ultOut, ult_de: f.ultDe, etiquetas, etiquetas_meta: etiquetasMeta, tarea_id: tareaId, actualizado: new Date().toISOString(),
    });
  }
}

Deno.serve(async (req) => {
  const t0 = Date.now();
  const { data: tok } = await sb.rpc("crm_secreto", { p_nombre: "agenda_token" });
  if (!tok || req.headers.get("x-agenda-token") !== tok) return new Response("no autorizado", { status: 401 });
  const body = await req.json().catch(() => ({}));
  let modo = await param("meta_sync_modo", 0);
  if (body.simular) modo = 1;
  if (!modo) return Response.json({ modo: 0 });
  const horasTarea = await param("meta_sync_horas_tarea", 12);
  const { data: corrida } = await sb.from("meta_sync_corridas").insert({ modo }).select("id").single();
  try {
    const sys = Deno.env.get("META_PUBLISHER_TOKEN");
    const tokenDe = async (id: string) => (await j(`${G}/${id}?fields=access_token&access_token=${sys}`)).access_token as string | undefined;
    const t = await tokenDe(PAGINA);
    if (!t) throw new Error("sin token de página");
    const parte = body.parte || "todo";
    const { data: ult } = await sb.from("meta_sync_corridas").select("inicio").not("fin", "is", null).is("error", null).order("inicio", { ascending: false }).limit(1);
    const diasConv = Number(body.dias) || await param("meta_sync_dias", 60);
    const desdeConv = Date.now() - diasConv * 86400000;
    // Formularios: desde la última corrida buena (menos 1 día de margen); la primera vez, 120 días
    const desdeForm = Number(body.dias_form) ? Date.now() - Number(body.dias_form) * 86400000 : (ult?.length ? Date.parse(ult[0].inicio) - 86400000 : Date.now() - 120 * 86400000);
    const resumen: any = { dias_conversaciones: diasConv };
    if (parte !== "conversaciones") resumen.formularios = await formularios(t, Math.floor(desdeForm / 1000), modo);
    if (parte !== "formularios") {
      resumen.conversaciones = {};
      let pendientes = 0;
      for (const pg of PAGINAS.filter((p) => !body.pagina || p.id === body.pagina)) {
        const tp = pg.id === PAGINA ? t : await tokenDe(pg.id);
        if (!tp) { resumen.conversaciones[pg.nombre] = { error: "sin token de página" }; continue; }
        const r = await conversaciones(tp, pg, desdeConv, modo, horasTarea, Number(body.tope) || 60, body.canal ? [body.canal] : ["messenger", "instagram"], t0);
        resumen.conversaciones[pg.nombre] = r; pendientes += r.pendientes || 0;
      }
      // Si quedó al día, la próxima vuelta mira solo los últimos 2 días
      if (!body.dias && !body.canal && !body.pagina && pendientes === 0 && diasConv > 2) await sb.from("crm_parametros").update({ valor: 2 }).eq("clave", "meta_sync_dias");
    }
    await sb.from("meta_sync_corridas").update({ fin: new Date().toISOString(), resumen }).eq("id", corrida!.id);
    return Response.json({ modo, ...resumen });
  } catch (e) {
    await sb.from("meta_sync_corridas").update({ fin: new Date().toISOString(), error: String(e) }).eq("id", corrida!.id);
    return Response.json({ modo, error: String(e) }, { status: 500 });
  }
});
