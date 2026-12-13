import { useState } from "react";
import { supabase, waLink } from "../../config";
import { useYo } from "../../main";
import { ACCIONES, type Accion } from "./acciones";

type Props = {
  rel: any; contacto: any; puede: boolean;
  inmueble?: string | null; // compradores: el inmueble del último anuncio que vio
  abrir: (que: NonNullable<Accion["abrir"]>) => void;
  alCambiar: () => void;
};

const aLocal = (d: Date) => new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 16);
const manana11 = () => { const d = new Date(); d.setDate(d.getDate() + 1); d.setHours(11, 0, 0, 0); return d; };

// "Qué hago ahora": las acciones recomendadas para la etapa en la que está la oportunidad.
export default function AccionesSugeridas({ rel, contacto, puede, inmueble, abrir, alCambiar }: Props) {
  const yo = useYo();
  const [pidiendo, setPidiendo] = useState<Accion | null>(null);
  const [cuando, setCuando] = useState(aLocal(manana11()));
  const [hecho, setHecho] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const lista = ACCIONES[rel.embudo]?.[rel.etapa] || [];
  if (!puede || rel.estado === "descartado") return null;

  const ejecutar = async (a: Accion, fecha?: Date) => {
    if (a.abrir) return abrir(a.abrir);
    if (a.nutricion || a.respondio) {
      setOcupado(true);
      const { error } = a.nutricion
        ? await supabase.rpc("crm_a_nutricion", { p_relation: rel.id, p_carril: a.nutricion, p_motivo: a.label })
        : await supabase.rpc("crm_respondio", { p_relation: rel.id, p_nota: null });
      setOcupado(false);
      if (error) return alert(error.message.includes("unidad") ? "No tenés permiso para operar esta unidad." : error.message);
      setHecho(a.nutricion ? `${a.label}: pasó a nutrición, cerré sus tareas y el próximo toque aparece en la Tanda.` : `${a.label}: volvió a Contactado y te dejé la llamada en 5 minutos.`);
      return alCambiar();
    }
    if (a.tarea?.pedirFecha && !fecha) { setPidiendo(a); setCuando(aLocal(manana11())); return; }
    setOcupado(true);
    const primero = contacto.nombre.split(" ")[0];
    if (a.wa) {
      const url = waLink(contacto.telefono, a.wa.replace("{nombre}", primero).replace("{yo}", yo.nombre.split(" ")[0]).replace(" {inmueble}", inmueble ? ` de ${inmueble}` : ""));
      if (url) window.open(url, "_blank", "noopener");
    }
    const pasos: string[] = [];
    if (a.registrar) {
      const recontacto = ["llamada", "whatsapp"].includes(a.registrar.tipo) && rel.etapa !== "nuevo";
      await supabase.from("crm_activities").insert({ contact_id: contacto.id, unidad: rel.unidad, tipo: a.registrar.tipo, autor: yo.clave, detalle: { resultado: a.registrar.resultado, relation_id: rel.id, ...(recontacto ? { rutina: "recontacto" } : {}) } });
      if (!rel.primer_contacto_at) await supabase.from("crm_relations").update({ primer_contacto_at: new Date().toISOString() }).eq("id", rel.id);
      pasos.push(`registré "${a.registrar.resultado.toLowerCase()}"`);
    }
    if (a.mover || a.responsable) {
      const cambios: any = { updated_at: new Date().toISOString() };
      if (a.mover) cambios.etapa = a.mover;
      if (a.mover === "cerrado") cambios.estado = "cliente_activo";
      if (a.responsable) cambios.responsable = a.responsable;
      const { error } = await supabase.from("crm_relations").update(cambios).eq("id", rel.id);
      if (error) { setOcupado(false); return alert("No tenés permiso para operar esta unidad."); }
      if (a.mover) {
        await supabase.from("crm_activities").insert({ contact_id: contacto.id, unidad: rel.unidad, tipo: "cambio_etapa", autor: yo.clave, detalle: { de: rel.etapa, a: a.mover, embudo: rel.embudo } });
        pasos.push("la moví de etapa (también en el kanban)");
      }
      if (a.responsable) pasos.push(`quedó a nombre de ${a.responsable === "mati" ? "Mati" : a.responsable}`);
    }
    if (a.tarea) {
      const vence = fecha || new Date(Date.now() + (a.tarea.enHoras ? a.tarea.enHoras * 36e5 : 0) + (a.tarea.enDias ? a.tarea.enDias * 864e5 : 0));
      if (!fecha && a.tarea.enDias) vence.setHours(10, 0, 0, 0);
      await supabase.from("crm_tareas").insert({ contact_id: contacto.id, relation_id: rel.id, unidad: rel.unidad, tipo: a.tarea.tipo, titulo: `${a.tarea.titulo} — ${contacto.nombre}`, vence: vence.toISOString(), responsable: a.tareaPara || a.responsable || rel.responsable || yo.clave, prioridad: "normal", origen: "ficha" });
      pasos.push(`dejé la tarea para el ${vence.toLocaleString("es-AR", { weekday: "short", day: "numeric", month: "numeric", hour: "2-digit", minute: "2-digit" })}`);
    }
    if (a.exclusiva) {
      const { error } = await supabase.from("crm_relations").upsert({ contact_id: contacto.id, unidad: "inmobiliaria", embudo: "exclusivas", etapa: "autorizacion", responsable: a.tareaPara || rel.responsable || yo.clave, origen: "Propuesta de exclusiva aceptada" }, { onConflict: "contact_id,unidad,embudo" });
      pasos.push(error ? "no pude abrirla en Exclusivas (falta permiso)" : "la abrí en el tablero de Exclusivas");
    }
    if (a.secuencia) {
      const { data: ya } = await supabase.from("crm_inscripciones").select("id").eq("contact_id", contacto.id).eq("secuencia_id", a.secuencia).eq("estado", "activa").maybeSingle();
      if (ya) pasos.push("ya estaba en la secuencia de nutrición");
      else {
        const { error } = await supabase.from("crm_inscripciones").insert({ secuencia_id: a.secuencia, contact_id: contacto.id, relation_id: rel.id, inicio: new Date().toISOString(), paso_actual: 0, estado: "activa" });
        pasos.push(error ? "no pude inscribirlo en la secuencia (falta permiso)" : "lo inscribí en la secuencia de nutrición");
      }
    }
    setOcupado(false); setPidiendo(null);
    setHecho(`${a.label}: ${pasos.join(", ")}.`);
    alCambiar();
  };

  return (
    <div className="tarjeta acciones-ficha">
      <h2 style={{ marginTop: 0 }}>Qué hago ahora</h2>
      {lista.length ? (
        <div className="acciones-lista">
          {lista.map((a) => (
            <button key={a.id} className={`accion ${a.principal ? "principal" : ""}`} disabled={ocupado} onClick={() => ejecutar(a)} title={a.ayuda}>
              <span className="accion-titulo">{a.label}</span>
              <span className="accion-ayuda">{a.ayuda}</span>
            </button>
          ))}
        </div>
      ) : (
        <p className="sub">Para esta etapa no hay una acción armada. Usá Registrar gestión.</p>
      )}
      {pidiendo && (
        <div className="fila accion-fecha">
          <span>{pidiendo.tarea?.titulo}:</span>
          <input type="datetime-local" value={cuando} onChange={(e) => setCuando(e.target.value)} />
          <button className="primario" disabled={ocupado} onClick={() => ejecutar(pidiendo, new Date(cuando))}>Confirmar</button>
          <button className="enlace" onClick={() => setPidiendo(null)}>Cancelar</button>
        </div>
      )}
      {hecho && <p className="aviso-ok">{hecho}</p>}
    </div>
  );
}
