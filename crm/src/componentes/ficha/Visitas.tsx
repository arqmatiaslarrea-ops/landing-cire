import { forwardRef, useEffect, useImperativeHandle, useState } from "react";
import { supabase, waLink } from "../../config";
import { useYo } from "../../main";

const FN = "https://dhbyfrjkeecuvlkqlbne.supabase.co/functions/v1";
const pagina = (token: string) => `${FN}/crm-visita?t=${token}`;
const aLocal = (d: Date) => new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 16);
const manana11 = () => { const d = new Date(); d.setDate(d.getDate() + 1); d.setHours(11, 0, 0, 0); return d; };
const cuando = (d: string) => new Date(d).toLocaleString("es-AR", { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }) + " h";
const ESTADO: Record<string, string> = { agendada: "Agendada", confirmada: "Confirmada por el contacto", realizada: "Hecha", no_asistio: "No vino", cancelada: "Cancelada" };
// Etapa a la que pasa la oportunidad al agendar, si todavía está antes
const ETAPA_VISITA: Record<string, { etapa: string; antes: string[] }> = {
  vendedores_motivados: { etapa: "visita", antes: ["nuevo", "intentando_contactar", "contactado", "descubrimiento", "reunion_familiar", "calificado"] },
  compradores: { etapa: "visita_agendada", antes: ["nuevo", "contactado", "calificado"] },
};
const ESTADO_AVISO: Record<string, string> = {
  enviado: "le llegó por WhatsApp con el botón del calendario", sin_api: "la API de WhatsApp todavía no está conectada",
  no_acepto: "no aceptó avisos por WhatsApp", sin_telefono: "no tiene teléfono", pidio_baja: "pidió la baja de WhatsApp",
};

type Props = { contacto: any; rel: any | null; puede: boolean; lugar?: string; alCambiar: () => void };
export type VisitasRef = { nueva: () => void };

// Visitas a la propiedad: se agendan desde la ficha, le llega la confirmación con el link para Google Calendar
// y los recordatorios salen solos un día antes y una hora antes (WhatsApp y mail).
const Visitas = forwardRef<VisitasRef, Props>(({ contacto, rel, puede, lugar, alCambiar }, ref) => {
  const yo = useYo();
  const [visitas, setVisitas] = useState<any[]>([]);
  const [usuarios, setUsuarios] = useState<any[]>([]);
  const [form, setForm] = useState<any | null>(null);
  const [reprogramar, setReprogramar] = useState<{ id: string; inicio: string } | null>(null);
  const [aviso, setAviso] = useState<{ texto: string; manual?: string } | null>(null);
  const [ocupado, setOcupado] = useState(false);

  const cargar = async () => {
    const { data } = await supabase.from("crm_reuniones").select("*").eq("contact_id", contacto.id).eq("tipo", "visita").order("inicio", { ascending: false }).limit(10);
    setVisitas(data || []);
  };
  useEffect(() => { cargar(); }, [contacto.id]);
  useEffect(() => { supabase.from("crm_usuarios").select("clave,nombre,unidades,admin").eq("activo", true).then(({ data }) => setUsuarios(data || [])); }, []);

  const abrir = () => setForm({ inicio: aLocal(manana11()), duracion: 45, lugar: lugar || "", responsable: rel?.responsable || yo.clave, wa_ok: true, nota: "" });
  useImperativeHandle(ref, () => ({ nueva: () => { abrir(); setTimeout(() => document.getElementById("visitas")?.scrollIntoView({ behavior: "smooth", block: "start" }), 50); } }));

  const avisar = async (id: string) => {
    const { data, error } = await supabase.functions.invoke("crm-visita", { body: { id } });
    if (error || data?.error) return setAviso({ texto: `La visita quedó guardada, pero no pude mandar los avisos: ${data?.error || error?.message}` });
    const partes = [
      data.whatsapp === "enviado" ? "le llegó por WhatsApp con el botón del calendario" : `WhatsApp: ${ESTADO_AVISO[data.whatsapp] || data.whatsapp}, mandáselo desde tu celular (te dejé la tarea)`,
      data.mail_lead === "enviado" ? "le mandé la invitación por mail" : null,
      data.calendario === "enviado" ? "te llegó la invitación a tu Google Calendar" : null,
    ].filter(Boolean);
    const manual = data.whatsapp !== "enviado" && data.manual ? waLink(data.manual.telefono, data.manual.texto) || undefined : undefined;
    setAviso({ texto: `Visita agendada: ${partes.join("; ")}. Los recordatorios de 24 h y 1 h salen solos.`, manual });
  };

  const guardar = async () => {
    if (!rel) return;
    if (!form.lugar.trim()) return alert("Poné la dirección de la visita.");
    const ini = new Date(form.inicio);
    if (isNaN(+ini) || ini.getTime() < Date.now()) return alert("Elegí una fecha y hora que todavía no pasó.");
    setOcupado(true);
    const fin = new Date(ini.getTime() + Number(form.duracion || 45) * 6e4);
    const { data: v, error } = await supabase.from("crm_reuniones").insert({
      contact_id: contacto.id, relation_id: rel.id, unidad: rel.unidad, tipo: "visita", inicio: ini.toISOString(), fin: fin.toISOString(),
      titulo: `Visita a ${form.lugar.trim()} · ${contacto.nombre}`, lugar: form.lugar.trim(), responsable: form.responsable, origen: "ficha", wa_ok: !!form.wa_ok,
      resumen: form.nota.trim() || null,
    }).select("id").single();
    if (error) { setOcupado(false); return alert(error.message.includes("policy") ? "No tenés permiso para operar esta unidad." : error.message); }
    v && (await supabase.from("crm_reuniones").update({ google_event_id: `visita-${v.id}` }).eq("id", v.id));
    // La oportunidad pasa a la etapa de visita (si estaba antes) y queda la tarea para el día
    const paso = ETAPA_VISITA[rel.embudo];
    if (paso && paso.antes.includes(rel.etapa)) {
      await supabase.from("crm_relations").update({ etapa: paso.etapa, updated_at: new Date().toISOString() }).eq("id", rel.id);
      await supabase.from("crm_activities").insert({ contact_id: contacto.id, unidad: rel.unidad, tipo: "cambio_etapa", autor: yo.clave, detalle: { de: rel.etapa, a: paso.etapa, embudo: rel.embudo } });
    }
    await supabase.from("crm_tareas").insert({ contact_id: contacto.id, relation_id: rel.id, unidad: rel.unidad, tipo: "visita", titulo: `Visita a ${form.lugar.trim()} — ${contacto.nombre}`, vence: ini.toISOString(), responsable: form.responsable, prioridad: "alta", origen: "ficha" });
    await avisar(v!.id);
    setForm(null); setOcupado(false);
    cargar(); alCambiar();
  };

  const marcar = async (v: any, estado: string) => {
    setOcupado(true);
    const { error } = await supabase.from("crm_reuniones").update({ estado, updated_at: new Date().toISOString() }).eq("id", v.id);
    if (!error) {
      await supabase.from("crm_activities").insert({ contact_id: contacto.id, unidad: v.unidad, tipo: "visita", autor: yo.clave, detalle: { resultado: estado === "realizada" ? "Visita hecha" : estado === "no_asistio" ? "No vino a la visita" : "Visita cancelada", relation_id: v.relation_id } });
      if (estado !== "realizada") await supabase.from("crm_tareas").update({ hecha: true, hecha_at: new Date().toISOString() }).eq("contact_id", contacto.id).eq("tipo", "visita").eq("hecha", false);
    }
    setOcupado(false);
    if (error) return alert("No tenés permiso para operar esta unidad.");
    setAviso({ texto: estado === "cancelada" ? "Visita cancelada: le avisé por los mismos canales (si no se pudo por WhatsApp, te dejé la tarea)." : estado === "realizada" ? "Visita marcada como hecha. Seguí con Qué hago ahora." : "Marcada como que no vino: coordiná otra fecha por WhatsApp." });
    cargar(); alCambiar();
  };

  const moverHorario = async () => {
    if (!reprogramar) return;
    const ini = new Date(reprogramar.inicio);
    const v = visitas.find((x) => x.id === reprogramar.id);
    if (!v || isNaN(+ini)) return;
    setOcupado(true);
    const dur = v.fin ? new Date(v.fin).getTime() - new Date(v.inicio).getTime() : 45 * 6e4;
    const { error } = await supabase.from("crm_reuniones").update({ inicio: ini.toISOString(), fin: new Date(ini.getTime() + dur).toISOString(), updated_at: new Date().toISOString() }).eq("id", v.id);
    setOcupado(false); setReprogramar(null);
    if (error) return alert("No tenés permiso para operar esta unidad.");
    await supabase.from("crm_tareas").update({ vence: ini.toISOString() }).eq("contact_id", contacto.id).eq("tipo", "visita").eq("hecha", false);
    setAviso({ texto: "Nuevo horario guardado: le mandé el cambio y los recordatorios se reprograman solos." });
    cargar(); alCambiar();
  };

  const copiar = async (t: string) => { try { await navigator.clipboard.writeText(t); setAviso({ texto: "Link copiado: es la página de la visita con el botón para Google Calendar." }); } catch { prompt("Copiá el link:", t); } };
  const proxima = visitas.find((v) => ["agendada", "confirmada"].includes(v.estado) && new Date(v.inicio).getTime() > Date.now() - 3 * 3600e3);
  const pasadas = visitas.filter((v) => v !== proxima);
  const responsables = usuarios.filter((u) => u.admin || (rel && (u.unidades || []).includes(rel.unidad)));

  if (!rel && !visitas.length) return null;
  return (
    <div className="tarjeta" id="visitas">
      <div className="fila" style={{ justifyContent: "space-between" }}>
        <h2 style={{ margin: 0 }}>Visitas</h2>
        {puede && rel && !form && <button className={proxima ? "" : "primario"} onClick={abrir}>Agendar visita</button>}
      </div>

      {form && (
        <div className="visita-form">
          <label>Día y hora<input type="datetime-local" value={form.inicio} onChange={(e) => setForm({ ...form, inicio: e.target.value })} /></label>
          <label>Duración<select value={form.duracion} onChange={(e) => setForm({ ...form, duracion: Number(e.target.value) })}>{[30, 45, 60, 90].map((m) => <option key={m} value={m}>{m} min</option>)}</select></label>
          <label className="ancho">Dirección<input value={form.lugar} placeholder="Calle y altura, piso y depto" onChange={(e) => setForm({ ...form, lugar: e.target.value })} /></label>
          <label>Va a la visita<select value={form.responsable} onChange={(e) => setForm({ ...form, responsable: e.target.value })}>{responsables.map((u) => <option key={u.clave} value={u.clave}>{u.nombre}</option>)}</select></label>
          <label className="ancho">Nota interna (opcional)<input value={form.nota} placeholder="Ej.: llevar ficha de relevamiento, tocar timbre 4B" onChange={(e) => setForm({ ...form, nota: e.target.value })} /></label>
          <label className="ancho chico check"><input type="checkbox" checked={form.wa_ok} onChange={(e) => setForm({ ...form, wa_ok: e.target.checked })} /> Acordamos que le llegan la confirmación y los recordatorios por WhatsApp</label>
          <div className="fila ancho">
            <button className="primario" disabled={ocupado} onClick={guardar}>{ocupado ? "Agendando…" : "Agendar y avisarle"}</button>
            <button className="enlace" onClick={() => setForm(null)}>Cancelar</button>
          </div>
          <small className="sub ancho">Le llega la confirmación con un botón para sumarla a su Google Calendar, y recordatorios un día antes y una hora antes. A vos te llega la invitación a tu calendario.</small>
        </div>
      )}

      {proxima && (
        <div className={`visita-proxima ${proxima.estado}`}>
          <div>
            <b>{cuando(proxima.inicio)}</b>
            <div>{proxima.lugar} · va {usuarios.find((u) => u.clave === proxima.responsable)?.nombre || proxima.responsable}</div>
            <small className="sub">{ESTADO[proxima.estado]}</small>
          </div>
          <ul className="avisos-visita">
            <li className={proxima.wa_confirmacion_at ? "ok" : ""}>Confirmación por WhatsApp {proxima.wa_confirmacion_at ? "enviada" : proxima.wa_ok ? "pendiente" : "(no aceptó)"}</li>
            <li className={proxima.wa_24h_at ? "ok" : ""}>Recordatorio 24 h antes {proxima.wa_24h_at ? "enviado" : "programado"}</li>
            <li className={proxima.wa_1h_at ? "ok" : ""}>Recordatorio 1 h antes {proxima.wa_1h_at ? "enviado" : "programado"}</li>
          </ul>
          <div className="fila">
            <button className="enlace" onClick={() => copiar(pagina(proxima.token_confirmacion))}>Copiar link del calendario</button>
            {contacto.telefono && <a className="enlace" target="_blank" rel="noopener" href={waLink(contacto.telefono, `Hola ${contacto.nombre.split(" ")[0]}, quedó agendada la visita a ${proxima.lugar} para el ${cuando(proxima.inicio)}. Sumala a tu Google Calendar desde acá: ${pagina(proxima.token_confirmacion)}`) || "#"}>Mandar desde mi WhatsApp</a>}
          </div>
          {puede && (
            <div className="fila">
              <button className="primario" disabled={ocupado} onClick={() => marcar(proxima, "realizada")}>Se hizo</button>
              <button disabled={ocupado} onClick={() => marcar(proxima, "no_asistio")}>No vino</button>
              <button disabled={ocupado} onClick={() => setReprogramar({ id: proxima.id, inicio: aLocal(new Date(proxima.inicio)) })}>Cambiar horario</button>
              <button className="enlace" disabled={ocupado} onClick={() => confirm("¿Cancelar la visita? Le aviso al contacto.") && marcar(proxima, "cancelada")}>Cancelar visita</button>
            </div>
          )}
          {reprogramar && (
            <div className="fila">
              <input type="datetime-local" value={reprogramar.inicio} onChange={(e) => setReprogramar({ ...reprogramar, inicio: e.target.value })} />
              <button className="primario" disabled={ocupado} onClick={moverHorario}>Guardar y avisarle</button>
              <button className="enlace" onClick={() => setReprogramar(null)}>Cancelar</button>
            </div>
          )}
        </div>
      )}

      {aviso && (
        <p className="aviso-ok">{aviso.texto} {aviso.manual && <a href={aviso.manual} target="_blank" rel="noopener">Abrir WhatsApp con el mensaje listo</a>}</p>
      )}

      {!proxima && !form && !pasadas.length && <p className="sub">Sin visitas agendadas.</p>}
      {pasadas.length > 0 && (
        <ul className="lista-simple">
          {pasadas.map((v) => <li key={v.id}><small>{cuando(v.inicio)}</small> · {v.lugar} · <b>{ESTADO[v.estado] || v.estado}</b></li>)}
        </ul>
      )}
    </div>
  );
});
export default Visitas;
