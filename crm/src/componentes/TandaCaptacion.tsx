import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { hoyBA, supabase, traerTodo, waLink } from "../config";
import { useYo } from "../main";
import CargarFrio from "./CargarFrio";
import { AVATARES, CARRILES, calleSinAltura, llenarGuion, pasoQueToca, toqueDeNutricion, ultimoPaso, type Avatar, type Carril, type Guion } from "../captacion";

// Captación por WhatsApp asistido (manual de procesos, cambios 4, 5 y 7). El CRM arma el mensaje de cada avatar,
// la persona lo manda desde su WhatsApp y el CRM lo registra. Nada sale solo.
const LISTA_BARRIDO = "Barrido único: vendedores en Nuevo";
const SENTINELA_BARRIDO = 99; // secuencia_paso de los que entraron por el barrido: no reciben la secuencia, esperan respuesta
const finDeHoy = () => { const d = new Date(); d.setHours(23, 59, 59, 999); return d; };

type Fila = { rel: any; guion: Guion | null; texto: string; faltan: string[]; tipo: "secuencia" | "nutricion" | "barrido" };

export default function TandaCaptacion({ alCambiar }: { alCambiar?: () => void }) {
  const yo = useYo();
  const [g, setG] = useState<Guion[]>([]);
  const [mat, setMat] = useState<Record<string, string | null>>({});
  const [seq, setSeq] = useState<Fila[]>([]);
  const [terminaron, setTerminaron] = useState<any[]>([]);
  const [nut, setNut] = useState<Fila[]>([]);
  const [bar, setBar] = useState<Fila[]>([]);
  const [barInfo, setBarInfo] = useState<{ id: string; desde: string | null; porDia: number; hoy: number; quedan: number } | null>(null);
  const [editado, setEditado] = useState<Record<string, string>>({});
  const [hecho, setHecho] = useState<Record<string, string>>({});
  const [error, setError] = useState("");

  const cargar = async () => {
    const [{ data: gs }, { data: ms }] = await Promise.all([
      supabase.from("crm_guiones_wa").select("*").order("paso"),
      supabase.from("crm_material").select("clave,url"),
    ]);
    const guiones = (gs as Guion[]) || [];
    const material = Object.fromEntries((ms || []).map((m: any) => [m.clave, m.url]));
    setG(guiones); setMat(material);
    const armar = (r: any, guion: Guion | null, tipo: Fila["tipo"]): Fila => {
      const { texto, faltan } = guion ? llenarGuion(guion.texto, { nombre: r.nombre, captador: yo.nombre, barrio: r.inm_barrio || r.barrio, calle: calleSinAltura(r.inm_direccion) }, material) : { texto: "", faltan: [] };
      return { rel: r, guion, texto, faltan, tipo };
    };
    const { data: rels } = await traerTodo(() => supabase.from("crm_vista_relaciones")
      .select("id,contact_id,nombre,telefono,barrio,inm_barrio,inm_direccion,unidad,etapa,estado,avatar,carril,toques_hechos,secuencia_paso,secuencia_desde,proximo_paso_fecha,created_at,baja_at,interno")
      .order("id").eq("embudo", "vendedores_motivados").in("etapa", ["nuevo", "intentando_contactar", "nutricion"]).neq("estado", "descartado").not("telefono", "is", null));
    const vivos = (rels || []).filter((r: any) => !r.baja_at && !r.interno);
    // Secuencia por avatar: leads nuevos de los últimos 14 días (los más viejos van al barrido) y los que están intentando contactar
    const filasSeq: Fila[] = [], fin: any[] = [];
    for (const r of vivos.filter((x: any) => x.etapa === "intentando_contactar" || (x.etapa === "nuevo" && Date.now() - +new Date(x.created_at) < 14 * 864e5))) {
      if (r.secuencia_paso >= SENTINELA_BARRIDO) continue;
      const p = pasoQueToca(guiones, r.avatar, r.etapa === "nuevo" ? 0 : r.secuencia_paso, r.secuencia_desde);
      if (p) filasSeq.push(armar(r, p, "secuencia"));
      else if (r.etapa === "intentando_contactar" && r.secuencia_paso > ultimoPaso(guiones, r.avatar)) fin.push(r);
    }
    setSeq(filasSeq.sort((a, b) => Number(b.rel.etapa === "nuevo") - Number(a.rel.etapa === "nuevo")));
    setTerminaron(fin);
    // Nutrición: toques que vencen hoy o antes
    setNut(vivos.filter((r: any) => r.etapa === "nutricion" && r.carril && r.proximo_paso_fecha && new Date(r.proximo_paso_fecha) <= finDeHoy())
      .sort((a: any, b: any) => +new Date(a.proximo_paso_fecha) - +new Date(b.proximo_paso_fecha))
      .map((r: any) => armar(r, toqueDeNutricion(guiones, r.carril, r.toques_hechos), "nutricion")));
    // Barrido único de los que quedaron en Nuevo: de a 25 por día hábil desde la fecha de la lista
    const { data: l } = await supabase.from("crm_listas").select("id,filtros").eq("nombre", LISTA_BARRIDO).maybeSingle();
    if (!l) { setBarInfo(null); setBar([]); return; }
    const porDia = Number(l.filtros?.por_dia || 25), desde = l.filtros?.desde || null;
    const [{ count: hoy }, { count: quedan }] = await Promise.all([
      supabase.from("crm_lista_miembros").select("contact_id", { count: "exact", head: true }).eq("lista_id", l.id).in("estado", ["enviado", "baja"]).gte("updated_at", hoyBA()),
      supabase.from("crm_lista_miembros").select("contact_id", { count: "exact", head: true }).eq("lista_id", l.id).eq("estado", "pendiente"),
    ]);
    setBarInfo({ id: l.id, desde, porDia, hoy: hoy || 0, quedan: quedan || 0 });
    const cupo = Math.max(0, porDia - (hoy || 0));
    if ((desde && hoyBA() < desde) || !cupo) return setBar([]);
    const { data: miembros } = await supabase.from("crm_lista_miembros").select("contact_id,orden").eq("lista_id", l.id).eq("estado", "pendiente").order("orden").limit(cupo);
    const ids = (miembros || []).map((m: any) => m.contact_id);
    const { data: rb } = ids.length ? await supabase.from("crm_vista_relaciones").select("id,contact_id,nombre,telefono,barrio,inm_barrio,inm_direccion,unidad,etapa,estado,avatar,baja_at").eq("embudo", "vendedores_motivados").in("contact_id", ids) : { data: [] as any[] };
    const barrido = guiones.find((x) => x.tipo === "barrido") || null;
    setBar(ids.map((cid: string) => (rb || []).find((r: any) => r.contact_id === cid)).filter((r: any) => r && !r.baja_at && r.estado !== "descartado").map((r: any) => armar(r, barrido, "barrido")));
  };
  useEffect(() => { cargar(); }, []);

  const clave = (f: Fila) => `${f.tipo}:${f.rel.id}`;
  const textoDe = (f: Fila) => editado[clave(f)] ?? f.texto;
  const listo = (f: Fila, msg: string) => { setHecho((h) => ({ ...h, [clave(f)]: msg })); alCambiar?.(); };
  const fallo = (e: any) => { if (e) { setError(e.message?.includes("unidad") ? "No operás esa unidad." : e.message || "No se pudo guardar."); return true; } return false; };

  const enviar = async (f: Fila) => {
    const t = textoDe(f);
    if (f.tipo === "secuencia") {
      if (fallo((await supabase.rpc("crm_paso_secuencia", { p_relation: f.rel.id, p_paso: f.guion!.paso, p_texto: t, p_llamada: f.guion!.llamada })).error)) return;
      listo(f, f.guion!.paso === 0 ? "Enviado: te dejé la llamada en 5 minutos y la segunda a las 4 h" : f.guion!.llamada ? "Enviado: llamalo ahora" : "Enviado");
    } else if (f.tipo === "nutricion") {
      const { data, error } = await supabase.rpc("crm_toque_hecho", { p_relation: f.rel.id, p_texto: t });
      if (fallo(error)) return;
      listo(f, `Enviado. Próximo toque: ${data ? new Date(data as string).toLocaleDateString("es-AR") : "—"}`);
    } else {
      const ahora = new Date().toISOString();
      const res = await Promise.all([
        supabase.from("crm_lista_miembros").update({ estado: "enviado", updated_at: ahora }).eq("lista_id", barInfo!.id).eq("contact_id", f.rel.contact_id),
        supabase.from("crm_activities").insert({ contact_id: f.rel.contact_id, unidad: f.rel.unidad, tipo: "whatsapp", autor: yo.clave, detalle: { resultado: "Barrido: mensaje enviado", texto: t, rutina: "recontacto", barrido: true, relation_id: f.rel.id } }),
        supabase.from("crm_relations").update({ etapa: "intentando_contactar", secuencia_paso: SENTINELA_BARRIDO, secuencia_desde: ahora, proximo_paso: "Esperar respuesta al barrido (72 h); si no, Nutrición fría", proximo_paso_fecha: new Date(Date.now() + 3 * 864e5).toISOString(), updated_at: ahora }).eq("id", f.rel.id).eq("etapa", "nuevo"),
      ]);
      if (fallo(res.find((x) => x.error)?.error)) return;
      setBarInfo((b) => b && { ...b, hoy: b.hoy + 1, quedan: Math.max(0, b.quedan - 1) });
      listo(f, "Enviado");
    }
  };
  const respondio = async (f: Fila | { rel: any }) => {
    if (fallo((await supabase.rpc("crm_respondio", { p_relation: f.rel.id, p_nota: null })).error)) return;
    if ("tipo" in f) listo(f, "Respondió: te dejé la llamada en 5 minutos"); else cargar();
  };
  const baja = async (f: Fila) => {
    if (fallo((await supabase.rpc("crm_descartar", { p_relation: f.rel.id, p_motivo: "Baja (pidió que no le escribamos)" })).error)) return;
    if (f.tipo === "barrido" && barInfo) {
      await supabase.from("crm_lista_miembros").update({ estado: "baja", updated_at: new Date().toISOString() }).eq("lista_id", barInfo.id).eq("contact_id", f.rel.contact_id);
      setBarInfo((b) => b && { ...b, hoy: b.hoy + 1, quedan: Math.max(0, b.quedan - 1) });
    }
    listo(f, "Baja: no se le escribe más");
  };
  const aFria = async (r: any) => {
    if (fallo((await supabase.rpc("crm_a_nutricion", { p_relation: r.id, p_carril: "N1", p_motivo: "Terminó la secuencia sin respuesta" })).error)) return;
    setTerminaron((t) => t.filter((x) => x.id !== r.id)); alCambiar?.();
  };

  const Item = ({ f }: { f: Fila }) => {
    const k = clave(f), ya = hecho[k], t = textoDe(f), wa = waLink(f.rel.telefono, t);
    const etiqueta = f.tipo === "secuencia" ? `${f.rel.avatar ? `${f.rel.avatar} · ${AVATARES[f.rel.avatar as Avatar]?.corto}` : "Sin avatar"} · ${f.guion?.paso === 0 ? "primer mensaje" : `día ${f.guion?.dia}`}${f.guion?.llamada ? " + llamada" : ""}`
      : f.tipo === "nutricion" ? `${CARRILES[f.rel.carril as Carril]?.nombre || f.rel.carril} · toque ${f.rel.toques_hechos + 1}` : "Barrido";
    return (
      <div className="item" style={{ opacity: ya ? 0.55 : 1, alignItems: "flex-start" }}>
        <div className="item-txt" style={{ flex: 1 }}>
          <Link to={`/contactos/${f.rel.contact_id}`} className="item-nombre">{f.rel.nombre}</Link>
          <small className="sub">{etiqueta}{f.rel.inm_barrio || f.rel.barrio ? ` · ${f.rel.inm_barrio || f.rel.barrio}` : ""}</small>
          {!ya && f.guion && <textarea rows={3} style={{ width: "100%", marginTop: 4 }} value={t} onChange={(e) => setEditado((x) => ({ ...x, [k]: e.target.value }))} />}
          {!ya && f.faltan.length > 0 && <small className="alerta">Completá antes de mandar: {f.faltan.join(", ")}</small>}
          {!ya && !f.guion && <small className="alerta">No hay mensaje cargado para este caso: revisá los guiones en Captación.</small>}
          {ya && <small className="sub">{ya}</small>}
        </div>
        {!ya && (
          <div className="item-acc" style={{ flexDirection: "column", alignItems: "stretch" }}>
            {wa && f.guion && <a href={wa} target="_blank" rel="noreferrer" onClick={() => enviar(f)}><button className="chico primario" style={{ width: "100%" }}>Enviar</button></a>}
            {f.tipo !== "secuencia" || f.guion?.paso !== 0 ? <button className="chico" onClick={() => respondio(f)}>Respondió</button> : null}
            {f.tipo !== "secuencia" || f.guion?.paso !== 0 ? <button className="chico link" onClick={() => baja(f)}>Pidió BAJA</button> : null}
          </div>
        )}
      </div>
    );
  };

  return (
    <>
      {error && <p className="aviso">{error}</p>}
      <div className="tarjeta" style={{ marginBottom: 16 }}>
        <div className="fila" style={{ justifyContent: "space-between" }}>
          <h2 style={{ margin: 0 }}>Vendedores: secuencia por avatar <small className="sub">{seq.length} para hoy</small></h2>
          <CargarFrio alCargar={cargar} />
        </div>
        <p className="sub chico">Primeras 72 h: mensaje + llamada en 5 minutos, segunda llamada a las 4 h, segundo mensaje al día siguiente y tercero con llamada el día 3. "Contactado" es cuando responde.</p>
        {seq.map((f) => <Item key={clave(f)} f={f} />)}
        {!seq.length && <p className="sub">No hay mensajes de secuencia para hoy.</p>}
        {terminaron.length > 0 && (
          <>
            <h3>Terminaron la secuencia sin responder <small className="sub">pasan a Nutrición fría</small></h3>
            {terminaron.map((r) => (
              <div className="item" key={r.id}><div className="item-txt"><Link to={`/contactos/${r.contact_id}`} className="item-nombre">{r.nombre}</Link></div>
                <div className="item-acc"><button className="chico" onClick={() => respondio({ rel: r })}>Respondió</button><button className="chico" onClick={() => aFria(r)}>Pasar a Nutrición fría</button></div></div>
            ))}
          </>
        )}
      </div>
      <div className="tarjeta" style={{ marginBottom: 16 }}>
        <h2 style={{ marginTop: 0 }}>Nutrición: toques de hoy <small className="sub">{nut.length}</small></h2>
        <p className="sub chico">Cuentan como recontactos del 5+5+5. Un mensaje por semana como máximo, con una sola pregunta y la opción de baja. Si responde, vuelve a Contactado.</p>
        {nut.map((f) => <Item key={clave(f)} f={f} />)}
        {!nut.length && <p className="sub">No hay toques de nutrición para hoy.</p>}
      </div>
      {barInfo && (
        <div className="tarjeta" style={{ marginBottom: 16 }}>
          <h2 style={{ marginTop: 0 }}>Barrido de los que quedaron en Nuevo <small className="sub">{barInfo.hoy}/{barInfo.porDia} hoy · quedan {barInfo.quedan}</small></h2>
          <p className="sub chico">Un solo mensaje. SÍ: tocá "Respondió" y llamalo. Sin respuesta en 72 h pasa solo a Nutrición fría. BAJA: no se le escribe más.</p>
          {barInfo.desde && hoyBA() < barInfo.desde
            ? <p className="sub">Arranca el {new Date(`${barInfo.desde}T12:00:00-03:00`).toLocaleDateString("es-AR", { weekday: "long", day: "numeric", month: "numeric" })}: hasta entonces no se manda nada.</p>
            : bar.length ? bar.map((f) => <Item key={clave(f)} f={f} />) : <p className="sub">{barInfo.quedan ? `Ya mandaste los ${barInfo.porDia} de hoy.` : "Terminó el barrido."}</p>}
        </div>
      )}
    </>
  );
}
