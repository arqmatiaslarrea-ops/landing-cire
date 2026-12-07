import { supabase } from "../../config";

// Traba suave de la reserva (decisión de Mati, 07/12): la reserva se genera recién con toda la documentación presentada.
// Si se pasa a Reserva sin la documentación (porque se firmó fuera del sistema), se convalida con un motivo
// y queda registrado en el historial.
export async function permitirReserva(contactId: string, unidad: string, autor: string): Promise<boolean> {
  const { data: props } = await supabase.from("crm_propiedades").select("id,direccion").eq("vendedor_contact_id", contactId);
  const ids = (props || []).map((p: any) => p.id);
  let faltan = "Todavía no está creada la propiedad ni la lista de documentos.";
  if (ids.length) {
    const { data: est } = await supabase.from("crm_cierre_estado").select("*").in("propiedad_id", ids);
    const e = (est || []).sort((a: any, b: any) => b.docs_total - a.docs_total)[0];
    if (e && e.docs_total > 0 && Number(e.docs_vendedor_pendientes) === 0 && Number(e.bloqueantes_sin_plan) === 0) return true;
    faltan = !e || !e.docs_total ? "La lista de documentos no está armada."
      : [Number(e.docs_vendedor_pendientes) ? `${e.docs_vendedor_pendientes} documentos del vendedor sin presentar` : "", Number(e.bloqueantes_sin_plan) ? `${e.bloqueantes_sin_plan} bloqueantes sin plan` : ""].filter(Boolean).join(" y ") + ".";
  }
  const motivo = window.prompt(`La reserva se habilita con toda la documentación presentada. Falta: ${faltan}\n\nSi la reserva ya se firmó fuera del sistema, escribí el motivo para convalidarla (queda en el historial):`);
  if (!motivo || !motivo.trim()) return false;
  await supabase.from("crm_activities").insert({ contact_id: contactId, unidad, tipo: "reserva_convalidada", autor, detalle: { motivo: motivo.trim(), faltaba: faltan } });
  return true;
}
