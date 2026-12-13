import { useEffect, useState } from "react";
import { supabase } from "../../config";

// Responder por WhatsApp desde la ficha con la API oficial (función crm-whatsapp-enviar).
// Dentro de las 24 h desde el último mensaje del contacto: texto libre. Después: solo plantilla aprobada,
// y solo si dio su consentimiento en el formulario. Lo enviado aparece en el historial.
const PLANTILLAS = [
  { id: "cire_retomar_conversacion", nombre: "Retomar la charla", texto: "Hola {nombre}, te escribo de CIRE por la propiedad que nos contaste. ¿Seguimos la charla por acá?" },
  { id: "cire_vendedor_bienvenida", nombre: "Primer contacto (vendedor)", texto: "Hola {nombre}, soy Matías Larrea, de CIRE. Recibimos los datos de tu propiedad… ¿Cuándo te queda cómodo hablar 5 minutos?" },
];
type Estado = { configurado: boolean; ventana: { abierta: boolean; hasta: string | null }; consentimiento: boolean; telefono: boolean };

export default function ResponderWhatsApp({ contactId, primerNombre, alEnviar }: { contactId: string; primerNombre: string; alEnviar: () => void }) {
  const [estado, setEstado] = useState<Estado | null>(null);
  const [texto, setTexto] = useState("");
  const [plantilla, setPlantilla] = useState(PLANTILLAS[0].id);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState("");

  const cargar = () => supabase.functions.invoke(`crm-whatsapp-enviar?contact_id=${encodeURIComponent(contactId)}`, { method: "GET" })
    .then(({ data }) => setEstado(data && typeof data.configurado === "boolean" ? data : null));
  useEffect(() => { cargar(); }, [contactId]);

  if (!estado?.configurado || !estado.telefono) return null; // sin API conectada, queda el botón WhatsApp de arriba

  const enviar = async () => {
    setEnviando(true); setError("");
    const cuerpo = estado.ventana.abierta ? { contact_id: contactId, texto } : { contact_id: contactId, plantilla };
    const { data, error: e } = await supabase.functions.invoke("crm-whatsapp-enviar", { body: cuerpo });
    let msg = data?.error as string | undefined;
    if (e && !msg) msg = await (e as any).context?.json?.().then((j: any) => j?.error).catch(() => null) || "No se pudo enviar.";
    setEnviando(false);
    if (msg) return setError(msg);
    setTexto(""); cargar(); alEnviar();
  };
  const hasta = estado.ventana.hasta ? new Date(estado.ventana.hasta).toLocaleString("es-AR", { weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }) : "";

  return (
    <div className="responder-wa">
      {estado.ventana.abierta ? (
        <>
          <small className="sub">Podés escribirle libre hasta el {hasta} (24 h desde su último mensaje).</small>
          <div className="fila">
            <textarea style={{ flex: 1 }} rows={2} placeholder={`Responder a ${primerNombre} por WhatsApp`} value={texto} onChange={(e) => setTexto(e.target.value)} />
            <button className="primario" disabled={enviando || !texto.trim()} onClick={enviar}>{enviando ? "Enviando…" : "Enviar"}</button>
          </div>
        </>
      ) : estado.consentimiento ? (
        <>
          <small className="sub">Pasaron más de 24 h desde su último mensaje: solo se puede mandar una plantilla aprobada. Cuando responda, se abre la conversación.</small>
          <div className="fila">
            <select style={{ flex: 1 }} value={plantilla} onChange={(e) => setPlantilla(e.target.value)}>
              {PLANTILLAS.map((p) => <option key={p.id} value={p.id}>{p.nombre}: {p.texto.replace("{nombre}", primerNombre)}</option>)}
            </select>
            <button className="primario" disabled={enviando} onClick={enviar}>{enviando ? "Enviando…" : "Enviar plantilla"}</button>
          </div>
        </>
      ) : (
        <small className="sub">No nos escribió en las últimas 24 h ni dio su consentimiento en el formulario: escribile desde tu celular con el botón WhatsApp de arriba.</small>
      )}
      {error && <p className="alerta chico">{error}</p>}
    </div>
  );
}
