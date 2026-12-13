import { createClient } from "npm:@supabase/supabase-js@2.45.0";
// Recibe el formulario de cireinmobiliaria.com.
// Acepta el formulario viejo y el v2 (06/12/2026). La calificación la calcula la base (trg_inmo_lead_calificar).
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type" };
const json = (b: unknown, st = 200) => new Response(JSON.stringify(b), { status: st, headers: { ...cors, "Content-Type": "application/json" } });
const hits = new Map<string, { n: number; t: number }>();
function limited(ip: string) {
  const now = Date.now(); const r = hits.get(ip);
  if (!r || now > r.t) { hits.set(ip, { n: 1, t: now + 60_000 }); return false; }
  if (r.n >= 5) return true; r.n++; return false;
}
const s = (v: unknown) => (v == null ? "" : String(v).trim().replace(/[<>]/g, "").slice(0, 1000));
const t = (v: unknown, max = 300) => s(v).slice(0, max) || null;
const uno = (v: unknown, ok: string[]) => (ok.includes(s(v)) ? s(v) : null);

// Atribución enviada por el navegador (UTMs, click ids, referrer). Si no llega, no rompe nada.
function atribucion(a: any) {
  if (!a || typeof a !== "object") return {};
  const touch = a.last && typeof a.last === "object" ? a.last : a.first || {};
  const limpio = (x: any) => (x && typeof x === "object"
    ? Object.fromEntries(Object.entries(x).slice(0, 15).map(([k, v]) => [s(k).slice(0, 40), t(v)]))
    : null);
  return {
    utm_source: t(touch.utm_source), utm_medium: t(touch.utm_medium), utm_campaign: t(touch.utm_campaign),
    utm_content: t(touch.utm_content), utm_term: t(touch.utm_term),
    gclid: t(touch.gclid), fbclid: t(touch.fbclid),
    referrer: t(touch.referrer, 500), landing_page: t(touch.landing_page, 500),
    atribucion: { first: limpio(a.first), last: limpio(a.last) },
  };
}

const AFECTACIONES = ["hipoteca", "embargo", "deudas", "juicio", "ocupada", "ninguna", "no_se"];
function v2(d: any) {
  if (d?.formVersion !== "v2") return {};
  const afect = Array.isArray(d.afectaciones) ? d.afectaciones.map(s).filter((x: string) => AFECTACIONES.includes(x)) : [];
  let link = t(d.listingUrl, 500);
  if (link && !/^https?:\/\//i.test(link)) link = null;
  return {
    version_form: "v2",
    relacion_propiedad: uno(d.ownership, ["unico_dueno", "copropietario", "heredero_declaratoria", "heredero_sin_declaratoria", "familiar", "otro"]),
    cantidad_duenos: t(d.ownersCount, 20),
    acuerdo_duenos: uno(d.ownersAgree, ["si", "no", "no_se"]),
    afectaciones: afect.length ? afect : null,
    publicada: uno(d.listed, ["si", "no"]),
    link_publicacion: link,
    avanza_30_45: uno(d.closeIn45, ["si", "con_restriccion", "no"]),
    restriccion_tiempo: t(d.timeRestriction, 500),
    angulo: t(d.angle, 40),
  };
}

// Quién carga la ficha (13/12/2026): el dueño o una inmobiliaria que trae la propiedad de un cliente.
// No hay columna en inmo_leads: va directo al perfil vendedor_motivado del contacto (crm_contact_profiles.datos),
// que el trigger trg_inmo_lead_to_crm ya creó al insertar. El CRM lee datos.quien_carga = "inmobiliaria" (avatar A6).
const AUTORIZACIONES: Record<string, string> = { exclusiva: "Sí, con exclusiva", autorizacion: "Sí, sin exclusiva", no: "Todavía no" };
function quienCarga(d: any) {
  const q = uno(d?.quienCarga, ["propietario", "inmobiliaria"]);
  if (!q) return null;
  const extra: Record<string, string> = { quien_carga: q };
  if (q === "inmobiliaria") {
    const nombre = t(d.inmobiliariaNombre, 120);
    const aut = AUTORIZACIONES[s(d.autorizacionDueno)];
    if (nombre) extra.inmobiliaria_nombre = nombre;
    if (aut) extra.autorizacion_dueno = aut;
  }
  return extra;
}
// Si falla, no rompe el envío: el lead ya quedó guardado.
async function guardarQuienCarga(sb: any, leadId: string, extra: Record<string, string>) {
  const { data: act } = await sb.from("crm_activities").select("contact_id")
    .eq("detalle->>lead_id", leadId).order("created_at", { ascending: false }).limit(1).maybeSingle();
  if (!act?.contact_id) { console.error("quien_carga: no encontré el contacto del lead", leadId); return; }
  const { data: perfil } = await sb.from("crm_contact_profiles").select("datos")
    .eq("contact_id", act.contact_id).eq("perfil", "vendedor_motivado").maybeSingle();
  if (!perfil) { console.error("quien_carga: el contacto no tiene perfil vendedor_motivado", act.contact_id); return; }
  const { error } = await sb.from("crm_contact_profiles")
    .update({ datos: { ...(perfil.datos || {}), ...extra }, updated_at: new Date().toISOString() })
    .eq("contact_id", act.contact_id).eq("perfil", "vendedor_motivado");
  if (error) console.error("quien_carga: update error", error);
  // Una inmobiliaria siempre va como A6, aunque el formulario haya cargado una situación (sucesión, obra...)
  if (extra.quien_carga === "inmobiliaria") {
    const { error: e2 } = await sb.from("crm_relations").update({ avatar: "A6" })
      .eq("contact_id", act.contact_id).eq("embudo", "vendedores_motivados").eq("avatar_manual", false);
    if (e2) console.error("quien_carga: avatar error", e2);
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (limited(ip)) return json({ error: "Demasiadas solicitudes. Intentá más tarde." }, 429);
  try {
    const d = await req.json();
    if (d?.website) return json({ success: true, id: null }); // trampa para bots (campo oculto)
    if (!d?.name || s(d.name).length < 2) return json({ error: "Nombre requerido" }, 400);
    if (!d?.phone || !/^[\d\s\-+()]{7,20}$/.test(String(d.phone))) return json({ error: "Teléfono inválido" }, 400);
    const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const { data, error } = await sb.from("inmo_leads").insert({
      nombre: s(d.name), email: s(d.email) || null, telefono: s(d.phone),
      direccion: s(d.propertyAddress) || null, barrio: s(d.neighborhood) || null,
      tipo_propiedad: s(d.propertyType) || null, ambientes: s(d.roomsCount) || null,
      situacion: s(d.problemType) || null, urgencia: s(d.urgency) || null,
      expectativa_precio: s(d.priceExpectation) || null, precio_pretendido: s(d.expectedPrice) || null,
      paga_expensas: s(d.hasExpenses) || null, tamanio_m2: s(d.propertySize) || null,
      info_adicional: s(d.additionalInfo) || null,
      consent_whatsapp: /^s[ií]$/i.test(s(d.consentWhatsapp)),
      ...atribucion(d.attribution),
      ...v2(d),
    }).select("id, codigo_ref, calificacion").single();
    if (error) { console.error("insert error", error); return json({ error: "No pudimos guardar tus datos. Intentá nuevamente." }, 500); }
    const extra = quienCarga(d);
    if (extra) await guardarQuienCarga(sb, data.id, extra).catch((e) => console.error("quien_carga", e));
    return json({ success: true, id: data.id, ref: data.codigo_ref, calificacion: data.calificacion });
  } catch (e) { console.error(e); return json({ error: "No pudimos guardar tus datos. Intentá nuevamente." }, 500); }
});
