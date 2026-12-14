import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { supabase, waLink } from "../config";
import { useYo } from "../main";

// Tandas por inmueble (14/12/2026): cualquier lista con filtros.mensaje_tanda aparece acá.
// El CRM arma el mensaje, la persona lo manda desde su WhatsApp y el CRM lo registra. Nada sale solo.
// filtros: { mensaje_tanda, mensaje_seguimiento?, seguimiento_horas? (48), por_dia? (25), descripcion_tanda? }
// Variables: {nombre} (primer nombre del contacto) y {yo} (primer nombre de quien manda).
// Regla de Mati: ningún mensaje anticipa una llamada nuestra; el seguimiento es otro WhatsApp.
const nombre1 = (n: string) => (n || "").trim().split(" ")[0].toLowerCase().replace(/^\p{L}/u, (c) => c.toUpperCase());

type Fila = { contact_id: string; nombre: string; telefono: string | null; relId: string | null; unidad: string; tipo: "primero" | "seguimiento" };
type Tanda = { id: string; nombre: string; unidad: string; f: any; filas: Fila[]; hoy: number; quedan: number };

export default function TandaListas() {
  const yo = useYo();
  const [tandas, setTandas] = useState<Tanda[]>([]);
  const [hecho, setHecho] = useState<Record<string, string>>({});
  const [error, setError] = useState("");

  const cargar = async () => {
    const { data: ls } = await supabase.from("crm_listas").select("id,nombre,unidad,filtros").not("filtros->mensaje_tanda", "is", null).order("created_at");
    const out: Tanda[] = [];
    for (const l of ls || []) {
      const f = l.filtros || {};
      const porDia = Number(f.por_dia) || 25;
      const horas = Number(f.seguimiento_horas) || 48;
      const hoyISO = new Date(new Date().setHours(0, 0, 0, 0)).toISOString();
      const { count: hoy } = await supabase.from("crm_lista_miembros").select("contact_id", { count: "exact", head: true }).eq("lista_id", l.id).in("estado", ["enviado", "baja"]).gte("updated_at", hoyISO);
      const [{ count: quedan }, { data: pend }, { data: env }] = await Promise.all([
        supabase.from("crm_lista_miembros").select("contact_id", { count: "exact", head: true }).eq("lista_id", l.id).eq("estado", "pendiente"),
        porDia - (hoy || 0) > 0
          ? supabase.from("crm_lista_miembros").select("contact_id,orden,crm_contacts(nombre,telefono,baja_at)").eq("lista_id", l.id).eq("estado", "pendiente").order("orden").limit(porDia - (hoy || 0))
          : Promise.resolve({ data: [] as any[] }),
        f.mensaje_seguimiento
          ? supabase.from("crm_lista_miembros").select("contact_id,orden,crm_contacts(nombre,telefono,baja_at)").eq("lista_id", l.id).eq("estado", "enviado").lte("updated_at", new Date(Date.now() - horas * 36e5).toISOString()).order("orden")
          : Promise.resolve({ data: [] as any[] }),
      ]);
      // Seguimiento: solo a quien todavía no lo recibió
      const envIds = (env || []).map((m: any) => m.contact_id);
      const { data: segs } = envIds.length
        ? await supabase.from("crm_activities").select("contact_id").in("contact_id", envIds).eq("tipo", "whatsapp").eq("detalle->>lista_id", l.id).eq("detalle->>paso", "seguimiento")
        : { data: [] as any[] };
      const yaSeg = new Set((segs || []).map((s: any) => s.contact_id));
      const ids = [...(pend || []), ...(env || [])].map((m: any) => m.contact_id);
      const { data: rels } = ids.length ? await supabase.from("crm_relations").select("id,contact_id,unidad").in("contact_id", ids).eq("embudo", "compradores") : { data: [] as any[] };
      const rel = (cid: string) => (rels || []).find((r: any) => r.contact_id === cid);
      const fila = (m: any, tipo: Fila["tipo"]): Fila => ({ contact_id: m.contact_id, nombre: m.crm_contacts?.nombre || "", telefono: m.crm_contacts?.telefono || null, relId: rel(m.contact_id)?.id || null, unidad: rel(m.contact_id)?.unidad || l.unidad, tipo });
      const vivos = (ms: any[]) => ms.filter((m: any) => !m.crm_contacts?.baja_at);
      out.push({
        id: l.id, nombre: l.nombre, unidad: l.unidad, f, hoy: hoy || 0, quedan: quedan || 0,
        filas: [...vivos(env || []).filter((m: any) => !yaSeg.has(m.contact_id)).map((m: any) => fila(m, "seguimiento")), ...vivos(pend || []).map((m: any) => fila(m, "primero"))],
      });
    }
    setTandas(out);
  };
  useEffect(() => { cargar(); }, []);

  const texto = (t: Tanda, r: Fila) => (r.tipo === "seguimiento" ? t.f.mensaje_seguimiento : t.f.mensaje_tanda)
    .split("{nombre}").join(nombre1(r.nombre)).split("{yo}").join((yo.nombre || "").split(" ")[0]);

  const marcar = async (t: Tanda, r: Fila, accion: "enviado" | "baja" | "respondio") => {
    setError("");
    const k = t.id + r.contact_id;
    setHecho((h) => ({ ...h, [k]: accion }));
    const ahora = new Date().toISOString();
    const horas = Number(t.f.seguimiento_horas) || 48;
    const ops: any[] = [];
    if (accion === "enviado") {
      const msg = texto(t, r);
      // El seguimiento no toca el estado del miembro (sigue "enviado"); se registra en la actividad
      if (r.tipo === "primero") ops.push(supabase.from("crm_lista_miembros").update({ estado: "enviado", updated_at: ahora }).eq("lista_id", t.id).eq("contact_id", r.contact_id));
      ops.push(supabase.from("crm_activities").insert({ contact_id: r.contact_id, unidad: r.unidad, tipo: "whatsapp", autor: yo.clave, detalle: { resultado: r.tipo === "primero" ? `Tanda "${t.nombre}": mensaje enviado` : `Tanda "${t.nombre}": seguimiento enviado`, texto: msg, lista_id: t.id, paso: r.tipo } }));
      ops.push(supabase.from("crm_difusiones").insert({ contact_id: r.contact_id, motivo: "tanda", canal: "whatsapp" }));
      if (r.relId) ops.push(supabase.from("crm_relations").update(r.tipo === "primero"
        ? { etapa: "contactado", primer_contacto_at: ahora, proximo_paso: `Si no respondió, segundo WhatsApp de la tanda (sin llamada)`, proximo_paso_fecha: new Date(Date.now() + horas * 36e5).toISOString(), updated_at: ahora }
        : { proximo_paso: "Esperar respuesta al seguimiento de la tanda", proximo_paso_fecha: null, updated_at: ahora }).eq("id", r.relId));
    } else if (accion === "baja") {
      ops.push(supabase.from("crm_lista_miembros").update({ estado: "baja", updated_at: ahora }).eq("lista_id", t.id).eq("contact_id", r.contact_id));
      ops.push(supabase.from("crm_activities").insert({ contact_id: r.contact_id, unidad: r.unidad, tipo: "whatsapp", autor: yo.clave, detalle: { resultado: "Pidió no recibir más mensajes (baja)", lista_id: t.id } }));
    } else {
      // Respondió: sale del seguimiento. Si quiere asesor o visita, el handoff es a Juan desde la ficha.
      ops.push(supabase.from("crm_lista_miembros").update({ estado: "interesado", updated_at: ahora }).eq("lista_id", t.id).eq("contact_id", r.contact_id));
      ops.push(supabase.from("crm_activities").insert({ contact_id: r.contact_id, unidad: r.unidad, tipo: "whatsapp", autor: yo.clave, detalle: { resultado: `Respondió a la tanda "${t.nombre}"`, lista_id: t.id } }));
      if (r.relId) ops.push(supabase.from("crm_relations").update({ proximo_paso: "Respondió a la tanda: si quiere asesor o visita, pasarlo a Juan", proximo_paso_fecha: ahora, updated_at: ahora }).eq("id", r.relId));
    }
    const res = await Promise.all(ops);
    const err = res.find((x: any) => x?.error)?.error;
    if (err) { setError(`No se pudo registrar a ${nombre1(r.nombre)}: ${err.message}`); setHecho((h) => { const n = { ...h }; delete n[k]; return n; }); }
  };

  if (!tandas.length) return null;
  return (
    <>
      {tandas.map((t) => (
        <div className="tarjeta" style={{ marginBottom: 16 }} key={t.id}>
          <h2 style={{ marginTop: 0 }}>{t.nombre} <small className="sub">{t.hoy}/{Number(t.f.por_dia) || 25} hoy · quedan {t.quedan}</small></h2>
          {t.f.descripcion_tanda && <p className="sub chico">{t.f.descripcion_tanda}</p>}
          {error && <p className="error">{error}</p>}
          {t.filas.map((r) => {
            const k = t.id + r.contact_id; const ya = hecho[k];
            const wa = waLink(r.telefono, texto(t, r));
            return (
              <div className="item" key={k} style={{ opacity: ya ? 0.5 : 1 }}>
                <div className="item-txt">
                  <Link to={`/contactos/${r.contact_id}`} className="item-nombre">{r.nombre}</Link>
                  <small className="sub">{r.tipo === "seguimiento" ? "Segundo mensaje: no respondió al primero" : "Primer mensaje"}</small>
                </div>
                <div className="item-acc">
                  {wa && <a href={wa} target="_blank" rel="noreferrer" onClick={() => !ya && marcar(t, r, "enviado")}><button className="chico">{ya === "enviado" ? "Listo" : "Enviar"}</button></a>}
                  {!ya && r.tipo === "seguimiento" && <button className="chico link" onClick={() => marcar(t, r, "respondio")}>Ya respondió</button>}
                  {!ya && <button className="chico link" onClick={() => marcar(t, r, "baja")}>Pidió la baja</button>}
                </div>
              </div>
            );
          })}
          {!t.filas.length && <p className="sub">{t.quedan ? "Ya salieron los de hoy. Mañana siguen los próximos." : "No queda nadie para mandar en esta tanda."}</p>}
        </div>
      ))}
    </>
  );
}
