// Diagnóstico de solo lectura del ecosistema Meta de CIRE: etiquetas de página, conversaciones (Messenger e Instagram)
// y formularios de clientes potenciales. Devuelve cantidades y nombres de formularios/etiquetas, nunca datos de contactos.
import { createClient } from "npm:@supabase/supabase-js@2.45.0";
const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
// v21.0 deja de funcionar el 21/01/2027 (changelog de Meta). Se puede fijar con GRAPH_API_VERSION.
const G = "https://graph.facebook.com/" + (Deno.env.get("GRAPH_API_VERSION") || "v26.0").trim();
const PAGINAS = [
  { nombre: "CIRE Inmobiliaria", id: "1149263084933091" },
  { nombre: "CIRE AR", id: "1108663845661632" },
  { nombre: "CIRE Inversores", id: "1088815104313595" },
];
async function j(url: string) { try { return await (await fetch(url)).json(); } catch (e) { return { error: { message: String(e) } }; } }
async function contar(url: string, desde: number, max = 6) {
  let n = 0, recientes = 0, ult: string | null = null, err: string | null = null, paginas = 0, next: string | null = url;
  while (next && paginas < max) {
    const r = await j(next); paginas++;
    if (r.error) { err = r.error.message; break; }
    for (const c of r.data || []) { n++; const t = c.updated_time || c.created_time; if (!ult || t > ult) ult = t; if (Date.parse(t) / 1000 >= desde) recientes++; }
    next = r.paging?.next || null;
  }
  return { total_leido: n, ultimos_30_dias: recientes, ultimo: ult, hay_mas: !!next, error: err };
}

// ---- Ensayo de clasificación de conversaciones (solo lectura; devuelve cantidades, nunca textos ni nombres) ----
const INMUEBLES: Record<string, RegExp> = {
  honorio: /honorio|pueyrred/i, acoyte: /acoyte|caballito/i, amenabar: /amen[aá]bar/i, bogota: /bogot[aá]/i,
  mitre: /emilio mitre|\bmitre\b/i, gaona: /gaona/i, monroe: /monroe|coghlan/i, carlos_calvo: /carlos calvo/i,
};
const TIPOS: [string, RegExp][] = [
  ["inmobiliaria", /\b(inmobiliaria|corredor|colega|martillero|broker|compartimos|compartir comisi)/i],
  ["inversor", /\b(invertir|inversi[oó]n|inversor|rentabilidad|fix ?(&|and|y)? ?flip|flipping|retorno)/i],
  ["vendedor", /\b(vendo|vender mi|quiero vender|tengo (un|una) (depto|departamento|casa|ph|propiedad)|tasaci[oó]n|sucesi[oó]n|herencia|compran propiedades|me compran)/i],
  ["comprador", /\b(precio|ficha|info|visita|visitar|cr[eé]dito|expensas|ambientes|disponible|sigue en venta|ph|apto|valor|m2|metros|cochera|terraza)/i],
];
function clasificar(textos: string[]) {
  const t = textos.join(" \n ");
  const inm = Object.entries(INMUEBLES).filter(([, r]) => r.test(t)).map(([k]) => k);
  const tipo = (TIPOS.find(([, r]) => r.test(t)) || ["sin_clasificar"])[0];
  const emails = [...new Set((t.match(/[\w.+-]+@[\w-]+\.[\w.]+/g) || []).map((x) => x.toLowerCase()))];
  const tels = [...new Set((t.match(/(?:\+?54\s?9?\s?)?(?:11|15)[\s-]?\d{4}[\s-]?\d{4}/g) || []).map((x) => x.replace(/\D/g, "").slice(-8)))];
  return { inm, tipo, emails, tels };
}
async function ensayo(sys: string) {
  const p = PAGINAS[0];
  const t = (await j(`${G}/${p.id}?fields=access_token&access_token=${sys}`)).access_token;
  const ahora = Date.now(); const limite = ahora - 60 * 86400000;
  const filas: any[] = [];
  for (const plat of ["messenger", "instagram"]) {
    let next: string | null = `${G}/${p.id}/conversations?platform=${plat}&fields=id,updated_time,messages.limit(15){from,message,created_time}&limit=50&access_token=${t}`;
    let k = 0;
    while (next && k < 12) {
      const r = await j(next); k++;
      if (r.error) { filas.push({ plat, error: r.error.message }); break; }
      let viejo = false;
      for (const c of r.data || []) {
        if (Date.parse(c.updated_time) < limite) { viejo = true; continue; }
        const ms = (c.messages?.data || []);
        const ult = ms[0];
        const dePagina = (m: any) => m?.from?.id === p.id || m?.from?.id === "17841447677358043" || m?.from?.username === "cire_ar";
        const ultIn = ms.find((m: any) => !dePagina(m));
        const ultOut = ms.find((m: any) => dePagina(m));
        const cl = clasificar(ms.filter((m: any) => !dePagina(m)).map((m: any) => m.message || ""));
        const clTodo = clasificar(ms.map((m: any) => m.message || ""));
        filas.push({ plat, upd: c.updated_time, ult_de: ult ? (dePagina(ult) ? "cire" : "contacto") : null,
          ult_in: ultIn?.created_time || null, ult_out: ultOut?.created_time || null,
          tipo: cl.tipo, inm: clTodo.inm, emails: cl.emails, tels: cl.tels });
      }
      next = viejo ? null : (r.paging?.next || null);
    }
  }
  // Cruce con CRM sin devolver datos personales
  const emails = [...new Set(filas.flatMap((f) => f.emails || []))];
  const tels = [...new Set(filas.flatMap((f) => f.tels || []))];
  const enCrmE = new Set<string>(), enCrmT = new Set<string>();
  for (let i = 0; i < emails.length; i += 100) {
    const { data } = await sb.from("crm_contacts").select("email").in("email", emails.slice(i, i + 100));
    (data || []).forEach((d: any) => d.email && enCrmE.add(d.email.toLowerCase()));
  }
  for (const tel of tels) {
    const { data } = await sb.from("crm_contacts").select("id").like("telefono_norm", `%${tel}`).limit(1);
    if (data?.length) enCrmT.add(tel);
  }
  return filas.map((f) => ({ plat: f.plat, error: f.error, upd: f.upd, ult_de: f.ult_de, ult_in: f.ult_in, ult_out: f.ult_out, tipo: f.tipo, inm: f.inm,
    con_dato: (f.emails?.length || f.tels?.length) ? true : false,
    en_crm: (f.emails || []).some((e: string) => enCrmE.has(e)) || (f.tels || []).some((x: string) => enCrmT.has(x)) }));
}

Deno.serve(async (req) => {
  const { data: tok } = await sb.rpc("crm_secreto", { p_nombre: "agenda_token" });
  if (!tok || req.headers.get("x-agenda-token") !== tok) return new Response("no autorizado", { status: 401 });
  const sys = Deno.env.get("META_PUBLISHER_TOKEN");
  if (!sys) return Response.json({ error: "Falta META_PUBLISHER_TOKEN" });
  const desde = Math.floor(Date.now() / 1000) - 30 * 86400;
  const body = await req.json().catch(() => ({}));
  if (body.modo === "ensayo") return Response.json(await ensayo(sys));
  if (body.modo === "pendientes_ig") {
    // Conversaciones de Instagram @cire_ar cuyo último mensaje es del contacto, últimos N días, con sus últimos mensajes (para armar respuestas).
    const p = PAGINAS[0];
    const t = (await j(`${G}/${p.id}?fields=access_token&access_token=${sys}`)).access_token;
    const lim = Date.now() - (Number(body.dias) || 21) * 86400000;
    const out: any[] = [];
    let next: string | null = `${G}/${p.id}/conversations?platform=instagram&fields=id,updated_time,participants,messages.limit(8){from,message,created_time,story,attachments,shares}&limit=50&access_token=${t}`;
    let k = 0;
    while (next && k < 8) {
      const r = await j(next); k++;
      if (r.error) { out.push({ error: r.error.message }); break; }
      let viejo = false;
      for (const c of r.data || []) {
        if (Date.parse(c.updated_time) < lim) { viejo = true; continue; }
        const ms = c.messages?.data || [];
        const yo = (id?: string) => id === p.id || id === "17841447677358043";
        if (!ms[0] || yo(ms[0].from?.id)) continue;
        const otro = (c.participants?.data || []).find((x: any) => !yo(x.id)) || {};
        out.push({ conv: c.id, user: otro.username, upd: c.updated_time,
          msgs: ms.map((m: any) => ({ de: yo(m.from?.id) ? "cire" : "contacto", ts: m.created_time, txt: (m.message || "").slice(0, 300),
            story: m.story ? { tipo: m.story.reply_to ? "respuesta" : (m.story.mention ? "mencion" : "otro"), link: (m.story.reply_to || m.story.mention || {}).link ? "si" : "no", id: (m.story.reply_to || m.story.mention || {}).id || null } : null,
            adj: (m.attachments?.data || []).map((a: any) => a.mime_type || (a.image_data ? "imagen" : a.video_data ? "video" : "otro")),
            share: (m.shares?.data || []).map((s: any) => s.link || s.name || "share") })) });
      }
      next = viejo ? null : (r.paging?.next || null);
    }
    return Response.json(out);
  }
  if (body.modo === "ids") {
    // Solo ids y fechas de leads de formularios activos de CIRE Inmobiliaria, para comparar con el CRM.
    const p = PAGINAS[0];
    const t = (await j(`${G}/${p.id}?fields=access_token&access_token=${sys}`)).access_token;
    const forms = await j(`${G}/${p.id}/leadgen_forms?fields=id,name,leads_count&limit=50&access_token=${t}`);
    const res: any[] = [];
    for (const f of forms.data || []) {
      if (!f.leads_count) continue;
      let next: string | null = `${G}/${f.id}/leads?fields=id,created_time,platform,is_organic&limit=100&access_token=${t}`;
      let k = 0;
      while (next && k < 10) { const r = await j(next); k++; for (const l of r.data || []) res.push({ f: f.name, id: l.id, ts: l.created_time, pl: l.platform, org: l.is_organic }); next = r.paging?.next || null; }
    }
    return Response.json(res);
  }
  const out: any[] = [];
  for (const p of PAGINAS) {
    const pt = await j(`${G}/${p.id}?fields=access_token,name&access_token=${sys}`);
    if (!pt.access_token) { out.push({ pagina: p.nombre, error: pt.error?.message || "sin token de página" }); continue; }
    const t = pt.access_token;
    const lab = await j(`${G}/${p.id}/custom_labels?fields=id,page_label_name&limit=100&access_token=${t}`);
    const forms = await j(`${G}/${p.id}/leadgen_forms?fields=id,name,status,leads_count,created_time&limit=50&access_token=${t}`);
    const formularios: any[] = [];
    for (const f of forms.data || []) {
      let leads_30 = null as any;
      if (f.status === "ACTIVE") {
        const c = await contar(`${G}/${f.id}/leads?fields=created_time&limit=100&access_token=${t}`, desde, 3);
        leads_30 = { n: c.ultimos_30_dias, ultimo: c.ultimo, error: c.error };
      }
      formularios.push({ nombre: f.name, estado: f.status, leads_total: f.leads_count, creado: f.created_time, leads_30 });
    }
    out.push({
      pagina: p.nombre,
      etiquetas: lab.error ? { error: lab.error.message, code: lab.error.code } : (lab.data || []).map((x: any) => x.page_label_name),
      messenger: await contar(`${G}/${p.id}/conversations?platform=messenger&fields=id,updated_time&limit=100&access_token=${t}`, desde),
      instagram: await contar(`${G}/${p.id}/conversations?platform=instagram&fields=id,updated_time&limit=100&access_token=${t}`, desde),
      formularios: forms.error ? { error: forms.error.message } : formularios,
    });
  }
  return Response.json(out);
});
