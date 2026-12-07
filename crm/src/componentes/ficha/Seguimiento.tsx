import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "../../config";
import { hace } from "../Temperatura";

const SECUENCIA_DE: Record<string, string> = { vendedores_motivados: "vendedores", compradores: "compradores", inversores: "inversores", inmobiliarias: "inmobiliarias" };
const CANAL: Record<string, string> = { llamada: "Llamada", whatsapp: "WhatsApp", visita: "Visita", reunion: "Reunión", email_secuencia: "Mail de secuencia", whatsapp_entrante: "WhatsApp (respondió)" };

// Último contacto, listas en las que está y si conviene una secuencia de nutrición.
export default function Seguimiento({ contactId, rel, acts, ultimoMensaje, puede, alCambiar }: { contactId: string; rel: any | null; acts: any[]; ultimoMensaje: any | null; puede: boolean; alCambiar: () => void }) {
  const [listas, setListas] = useState<any[]>([]);
  const [insc, setInsc] = useState<any[]>([]);
  const [msg, setMsg] = useState("");

  const cargar = () => {
    supabase.from("crm_lista_miembros").select("estado, crm_listas(id,nombre,tipo,fecha_evento)").eq("contact_id", contactId).then(({ data }) => setListas(data || []));
    supabase.from("crm_inscripciones").select("id,secuencia_id,estado,paso_actual,inicio,motivo_fin, crm_secuencias(nombre,pasos)").eq("contact_id", contactId).order("inicio", { ascending: false }).then(({ data }) => setInsc(data || []));
  };
  useEffect(() => { cargar(); }, [contactId]);

  const contactos = acts.filter((a) => CANAL[a.tipo] && a.autor !== "sistema" || a.tipo === "email_secuencia");
  const ultimo = contactos[0];
  const ultimaFecha = [ultimo?.created_at, ultimoMensaje?.created_at].filter(Boolean).sort().pop();
  const ultimoCanal = ultimoMensaje && (!ultimo || ultimoMensaje.created_at > ultimo.created_at) ? `WhatsApp ${ultimoMensaje.direccion === "entrante" ? "(escribió él)" : "(le escribimos)"}` : ultimo ? CANAL[ultimo.tipo] : null;
  const activa = insc.find((i) => i.estado === "activa");
  const secuencia = rel ? SECUENCIA_DE[rel.embudo] : null;

  // Recomendación: nutrir solo a quien ya tuvo contacto humano y no avanza; nunca a quien está en manos de un comercial.
  let reco: { si: boolean; texto: string } | null = null;
  if (rel && secuencia && !activa && rel.estado !== "descartado") {
    const dias = ultimaFecha ? (Date.now() - new Date(ultimaFecha).getTime()) / 864e5 : 999;
    if (rel.etapa === "nuevo") reco = { si: false, texto: "Todavía no: primero el contacto humano en menos de 5 minutos." };
    else if (["contactado", "descubrimiento"].includes(rel.etapa) && (rel.semaforo === "amarillo" || dias > 7)) reco = { si: true, texto: dias > 7 ? `Sí: hace ${Math.round(dias)} días que no hay contacto y sigue en ${rel.etapa}.` : "Sí: semáforo amarillo, conviene nutrirlo mientras madura." };
    else if (["contactado", "descubrimiento"].includes(rel.etapa)) reco = { si: false, texto: "No por ahora: el contacto es reciente. Seguí con el descubrimiento." };
    else reco = { si: false, texto: "No: está en una etapa que lleva un comercial." };
  }
  const inscribir = async () => {
    const { error } = await supabase.from("crm_inscripciones").insert({ secuencia_id: secuencia, contact_id: contactId, relation_id: rel.id, inicio: new Date().toISOString(), paso_actual: 0, estado: "activa" });
    setMsg(error ? "No se pudo inscribir: " + error.message : "Inscripto. El primer mail sale con la próxima tanda aprobada.");
    cargar(); alCambiar();
  };
  const pausar = async (id: string) => {
    await supabase.from("crm_inscripciones").update({ estado: "baja", motivo_fin: "Pausada desde la ficha" }).eq("id", id);
    cargar();
  };

  return (
    <div className="tarjeta">
      <h2 style={{ marginTop: 0 }}>Seguimiento</h2>
      <dl className="datos">
        <dt>Último contacto</dt>
        <dd>{ultimaFecha ? <>{hace(ultimaFecha)} · {ultimoCanal}{ultimo?.detalle?.resultado ? ` · ${ultimo.detalle.resultado}` : ""}</> : <span className="alerta">Nunca: hay que hacer el primer contacto</span>}</dd>
        <dt>Listas</dt>
        <dd>{listas.length ? listas.map((l) => <Link key={l.crm_listas.id} to={`/listas?id=${l.crm_listas.id}`} className="chip">{l.crm_listas.nombre}</Link>) : "No está en ninguna lista"}</dd>
        <dt>Nutrición</dt>
        <dd>
          {activa ? <>En la secuencia <b>{activa.crm_secuencias?.nombre}</b>, paso {activa.paso_actual + 1} de {activa.crm_secuencias?.pasos?.length || "?"} {puede && <button className="enlace chico" onClick={() => pausar(activa.id)}>Sacarlo</button>}</>
            : insc[0] ? `Terminó ${insc[0].crm_secuencias?.nombre || "la secuencia"}${insc[0].motivo_fin ? ` (${insc[0].motivo_fin.toLowerCase()})` : ""}` : "Sin secuencia"}
        </dd>
      </dl>
      {reco && (
        <div className={`reco ${reco.si ? "si" : "no"}`}>
          <b>¿Iniciar nutrición?</b> {reco.texto}
          {reco.si && puede && <button className="chico primario" style={{ marginLeft: 8 }} onClick={inscribir}>Iniciar secuencia</button>}
        </div>
      )}
      {msg && <p className="aviso-ok">{msg}</p>}
    </div>
  );
}
