import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { UNIDADES, etiqueta, fecha, hoyBA, supabase, waLink, type Unidad } from "../config";
import { puedeOperar, useYo } from "../main";
import { BarraFiltros, aplicarFiltro, exportarCSV, filtroVacio, useContactos, type Filtro } from "./Contactos";

const ESTADOS = ["invitado", "interesado", "inscripto", "asistio", "compro", "no_interesado", "pendiente", "enviado", "baja"];
const POR_PAGINA = 50;
const nombre1 = (n: string) => (n || "").trim().split(" ")[0].toLowerCase().replace(/^\p{L}/u, (c) => c.toUpperCase());
// Mensaje por defecto de una lista nueva. {nombre} se reemplaza por el primer nombre del contacto.
const MSG_BASE = "Hola {nombre}, ¿cómo estás? Soy {yo}, de CIRE. Te escribo porque hace un tiempo nos consultaste. ¿Seguís buscando? Si no querés recibir más mensajes nuestros, respondé BAJA y no te escribimos más.";

export default function Listas() {
  const yo = useYo();
  const { filas } = useContactos();
  const [listas, setListas] = useState<any[]>([]);
  const [sel, setSel] = useState<any | null>(null);
  const [miembros, setMiembros] = useState<any[]>([]);
  const [creando, setCreando] = useState(false);
  const [f, setF] = useState<Filtro>(filtroVacio);
  const [verEstado, setVerEstado] = useState("pendiente");
  const [cuantos, setCuantos] = useState(POR_PAGINA);
  const [msg, setMsg] = useState(MSG_BASE);
  const [msgGuardado, setMsgGuardado] = useState(true);
  const [d, setD] = useState({ nombre: "", unidad: (yo.unidades[0] || "ranka") as Unidad, tipo: "evento", fecha_evento: "", descripcion: "", excluir_clientes_activos: true });

  const cargar = () => supabase.from("crm_listas").select("*").order("created_at", { ascending: false }).then(({ data }) => setListas(data || []));
  useEffect(() => { cargar(); }, []);
  const abrir = async (l: any) => {
    if (l.id !== sel?.id) { setMsg(l.filtros?.mensaje || MSG_BASE); setMsgGuardado(true); setCuantos(POR_PAGINA); }
    setSel(l);
    const { data } = await supabase.from("crm_lista_miembros").select("estado,orden,updated_at,contact_id,crm_contacts(nombre,telefono,email,barrio)").eq("lista_id", l.id).order("orden", { nullsFirst: false }).limit(5000);
    const ms = data || [];
    setMiembros(ms);
    if (l.id !== sel?.id) setVerEstado(ms.some((m: any) => m.estado === "pendiente") ? "pendiente" : "todos");
  };

  const candidatos = useMemo(() => {
    let r = aplicarFiltro(filas, f);
    if (d.excluir_clientes_activos) r = r.filter((c) => !c.relaciones.some((x) => x.estado === "cliente_activo"));
    return r;
  }, [filas, f, d.excluir_clientes_activos]);

  const crear = async () => {
    const { data: l, error } = await supabase.from("crm_listas").insert({ ...d, fecha_evento: d.fecha_evento || null, filtros: f, creado_por: yo.clave }).select().single();
    if (error) return alert("No tenés permiso para crear listas en esa unidad.");
    const filasM = candidatos.map((c) => ({ lista_id: l.id, contact_id: c.id }));
    for (let i = 0; i < filasM.length; i += 500) await supabase.from("crm_lista_miembros").insert(filasM.slice(i, i + 500));
    setCreando(false); cargar(); abrir(l);
  };
  const cambiarEstado = async (m: any, estado: string) => {
    const ahora = new Date().toISOString();
    setMiembros((ms) => ms.map((x) => (x.contact_id === m.contact_id ? { ...x, estado, updated_at: ahora } : x)));
    await supabase.from("crm_lista_miembros").update({ estado, updated_at: ahora }).eq("lista_id", sel.id).eq("contact_id", m.contact_id);
  };
  // Texto armado para cada contacto
  const texto = (m: any) => msg.split("{nombre}").join(nombre1(m.crm_contacts?.nombre || "")).split("{yo}").join((yo.nombre || "").split(" ")[0]).replace(/\s+,/g, ",");
  // Enviar: abre WhatsApp con el mensaje y deja registrado el envío en la lista y en la ficha
  const enviar = async (m: any) => {
    const t = texto(m);
    await Promise.all([
      cambiarEstado(m, "enviado"),
      supabase.from("crm_activities").insert({ contact_id: m.contact_id, unidad: sel.unidad, tipo: "whatsapp", autor: yo.clave, detalle: { resultado: `Lista "${sel.nombre}": mensaje enviado`, texto: t } }),
      supabase.from("crm_difusiones").insert({ contact_id: m.contact_id, motivo: "tanda", canal: "whatsapp" }),
    ]);
  };
  const baja = async (m: any) => {
    await Promise.all([
      cambiarEstado(m, "baja"),
      supabase.from("crm_activities").insert({ contact_id: m.contact_id, unidad: sel.unidad, tipo: "whatsapp", autor: yo.clave, detalle: { resultado: `Lista "${sel.nombre}": pidió no recibir más mensajes (baja)` } }),
    ]);
  };
  // Rearma la lista de reactivación con el criterio de Caballito (solo admin). Conserva enviados, bajas y el mensaje.
  const rearmar = async () => {
    if (!confirm("Se borran los pendientes y se carga la lista de compradores de Caballito (Acoyte, Bogotá y Emilio Mitre), sin Amenábar ni Gaona. Los enviados y las bajas quedan. ¿Seguimos?")) return;
    const { data, error } = await supabase.rpc("crm_rearmar_reactivacion");
    if (error) return alert("No se pudo rearmar: " + error.message);
    const { data: l } = await supabase.from("crm_listas").select("*").eq("id", sel.id).single();
    alert(`Lista rearmada: ${data} compradores pendientes.`);
    cargar(); abrir(l || sel);
  };
  const guardarMsg = async () => {
    const filtros = { ...(sel.filtros || {}), mensaje: msg };
    const { error } = await supabase.from("crm_listas").update({ filtros }).eq("id", sel.id);
    if (error) return alert("No se pudo guardar el mensaje.");
    setSel({ ...sel, filtros }); setMsgGuardado(true);
    setListas((ls) => ls.map((l) => (l.id === sel.id ? { ...l, filtros } : l)));
  };
  const hoy = hoyBA();
  const enviadosHoy = miembros.filter((m) => m.estado === "enviado" && m.updated_at && m.updated_at.slice(0, 10) >= hoy).length;
  const visibles = miembros.filter((m) => verEstado === "todos" || m.estado === verEstado);
  const esReactivacion = !!sel?.filtros?.inmuebles_origen || (sel?.nombre || "").startsWith("Reactivación compradores");
  const opera = sel ? puedeOperar(yo, sel.unidad) : false;

  return (
    <>
      <div className="fila" style={{ justifyContent: "space-between" }}>
        <div><h1>Listas y eventos</h1><p className="sub">Segmentos separados por acción: por ejemplo, las jornadas de filmación para inmobiliarias, solo a prospectos.</p></div>
        <button className="primario" onClick={() => setCreando(!creando)}>{creando ? "Cerrar" : "+ Nueva lista o evento"}</button>
      </div>

      {creando && (
        <div className="tarjeta" style={{ marginBottom: 16 }}>
          <div className="filtros">
            <input placeholder="Nombre (ej. Jornada de filmación #1)" value={d.nombre} onChange={(e) => setD({ ...d, nombre: e.target.value })} style={{ minWidth: 260 }} />
            <select value={d.tipo} onChange={(e) => setD({ ...d, tipo: e.target.value })}><option value="evento">Evento</option><option value="lista">Lista</option></select>
            <select value={d.unidad} onChange={(e) => setD({ ...d, unidad: e.target.value as Unidad })}>
              {(Object.keys(UNIDADES) as Unidad[]).filter((u) => puedeOperar(yo, u)).map((u) => <option key={u} value={u}>{UNIDADES[u]}</option>)}
            </select>
            {d.tipo === "evento" && <input type="date" value={d.fecha_evento} onChange={(e) => setD({ ...d, fecha_evento: e.target.value })} />}
            <label className="fila"><input type="checkbox" checked={d.excluir_clientes_activos} onChange={(e) => setD({ ...d, excluir_clientes_activos: e.target.checked })} /> Excluir clientes activos</label>
          </div>
          <p className="sub" style={{ margin: "4px 0 8px" }}>Elegí a quién incluir:</p>
          <BarraFiltros f={f} setF={setF} />
          <div className="fila"><strong>{candidatos.length} contactos</strong><button className="primario" disabled={!d.nombre || !candidatos.length} onClick={crear}>Crear con estos contactos</button></div>
        </div>
      )}

      <div className="ficha">
        <div>
          <table>
            <thead><tr><th>Lista</th><th>Unidad</th><th>Fecha</th></tr></thead>
            <tbody>
              {listas.map((l) => (
                <tr key={l.id} className="clic" onClick={() => abrir(l)}>
                  <td><strong>{l.nombre}</strong><br /><small className="sub">{etiqueta(l.tipo)}</small></td>
                  <td>{UNIDADES[l.unidad as Unidad]}</td>
                  <td>{l.fecha_evento ? fecha(l.fecha_evento + "T12:00") : "Sin fecha"}</td>
                </tr>
              ))}
              {!listas.length && <tr><td colSpan={3} className="sub">Todavía no hay listas.</td></tr>}
            </tbody>
          </table>
        </div>
        {sel && (
          <div className="tarjeta">
            <div className="fila" style={{ justifyContent: "space-between" }}>
              <h2 style={{ margin: 0 }}>{sel.nombre}</h2>
              {yo.admin && esReactivacion && <button onClick={rearmar}>Rearmar: solo Caballito</button>}
              {yo.admin && <button onClick={() => exportarCSV(filas.filter((c) => miembros.some((m) => m.contact_id === c.id)), sel.nombre)}>Exportar CSV</button>}
            </div>
            <div className="fila" style={{ margin: "8px 0" }}>{ESTADOS.map((s) => <button key={s} className={`chip${verEstado === s ? " activo" : ""}`} style={verEstado === s ? { background: "#1c1c1c", color: "#fff", opacity: 1 } : undefined} onClick={() => { setVerEstado(verEstado === s ? "todos" : s); setCuantos(POR_PAGINA); }}>{etiqueta(s)}: <b>{miembros.filter((m) => m.estado === s).length}</b></button>)}</div>

            {opera && (
              <div className="lista-accion">
                {esReactivacion && (
                  <p className="sub chico" style={{ marginTop: 0 }}>
                    Esta lista también sale en la <Link to="/tanda">Tanda de WhatsApp</Link>, con un mensaje que nombra el inmueble que consultó cada uno y lo que tenemos en venta cerca. Desde acá podés mandar con el mensaje de abajo.
                  </p>
                )}
                <label className="sub chico">Mensaje de WhatsApp para esta lista. <code>{"{nombre}"}</code> pone el primer nombre de cada contacto y <code>{"{yo}"}</code> el tuyo.</label>
                <textarea rows={4} value={msg} onChange={(e) => { setMsg(e.target.value); setMsgGuardado(false); }} />
                <div className="fila" style={{ justifyContent: "space-between" }}>
                  <small className="sub">Enviados hoy: <b>{enviadosHoy}</b>. Recomendado: hasta 25 a 30 por día y en horario laboral, para no arriesgar el número.{!/baja/i.test(msg) && <b> Sumá la opción de baja ("respondé BAJA") al mensaje.</b>}</small>
                  <button className="chico" disabled={msgGuardado} onClick={guardarMsg}>{msgGuardado ? "Mensaje guardado" : "Guardar mensaje"}</button>
                </div>
              </div>
            )}

            <table>
              <tbody>
                {visibles.slice(0, cuantos).map((m) => {
                  const wa = waLink(m.crm_contacts?.telefono, texto(m));
                  return (
                    <tr key={m.contact_id} style={{ opacity: m.estado === "enviado" || m.estado === "baja" ? 0.55 : 1 }}>
                      <td><Link to={`/contactos/${m.contact_id}`}>{m.crm_contacts?.nombre}</Link><br /><small className="sub">{m.crm_contacts?.barrio}</small></td>
                      <td className="lista-acc">
                        {wa && opera && m.estado !== "baja" && (
                          <a href={wa} target="_blank" rel="noreferrer" onClick={() => m.estado !== "enviado" && enviar(m)}>
                            <button className="chico">{m.estado === "enviado" ? "Volver a escribir" : "Enviar"}</button>
                          </a>
                        )}
                        {opera && m.estado !== "baja" && <button className="chico link" onClick={() => baja(m)}>Pidió la baja</button>}
                        {!wa && <small className="sub">Sin teléfono</small>}
                      </td>
                      <td><select value={m.estado} disabled={!opera} onChange={(e) => cambiarEstado(m, e.target.value)}>{ESTADOS.map((s) => <option key={s} value={s}>{etiqueta(s)}</option>)}</select></td>
                    </tr>
                  );
                })}
                {!visibles.length && <tr><td colSpan={3} className="sub">No hay contactos en este estado.</td></tr>}
              </tbody>
            </table>
            {visibles.length > cuantos && <button style={{ marginTop: 8 }} onClick={() => setCuantos(cuantos + POR_PAGINA)}>Ver {Math.min(POR_PAGINA, visibles.length - cuantos)} más (quedan {visibles.length - cuantos})</button>}
          </div>
        )}
      </div>
    </>
  );
}
