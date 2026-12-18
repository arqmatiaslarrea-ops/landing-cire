// Visitas a propiedades: lo que comparten crm-visita (alta, cambios y página pública) y crm-automatizaciones
// (recordatorios de 24 h y 1 h). Plantillas de WhatsApp (categoría Utilidad, idioma WHATSAPP_IDIOMA), a aprobar
// en WhatsApp Manager con estos nombres exactos. Las tres llevan un botón URL dinámico:
//   https://dhbyfrjkeecuvlkqlbne.supabase.co/functions/v1/crm-visita?t={{1}}
//   cire_visita_agendada        "Hola {{1}}, quedó agendada la visita a {{2}} para el {{3}}. Con el botón la sumás
//                                a tu Google Calendar. Te mandamos un recordatorio un día antes y otro una hora antes.
//                                Si necesitás cambiar el horario, respondé este mensaje."      Botón: "Agendar en mi calendario"
//   cire_visita_recordatorio    "Hola {{1}}, te recordamos la visita a {{2}} del {{3}}. Si necesitás cambiar el
//                                horario, respondé este mensaje."                              Botón: "Ver la visita"
//   cire_visita_una_hora        "Hola {{1}}, en una hora nos vemos en {{2}} ({{3}}). Si te surge algo, respondé
//                                este mensaje."                                                Botón: "Cómo llegar"
export const FN = "https://dhbyfrjkeecuvlkqlbne.supabase.co/functions/v1";
export const PLANTILLA = { agendada: "cire_visita_agendada", recordatorio: "cire_visita_recordatorio", unaHora: "cire_visita_una_hora" };
export const DURACION_MIN = 45;

export const horaLarga = (d: string | Date) => new Date(d).toLocaleString("es-AR", { timeZone: "America/Argentina/Buenos_Aires", weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }) + " h";
export const horaCorta = (d: string | Date) => new Date(d).toLocaleTimeString("es-AR", { timeZone: "America/Argentina/Buenos_Aires", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }) + " h";
export const primerNombre = (n: unknown) => { const p = String(n ?? "").trim().split(/\s+/)[0] || ""; return p ? p.charAt(0).toUpperCase() + p.slice(1).toLowerCase() : "¿cómo estás?"; };

// Página pública de la visita (también es el destino del botón de las plantillas)
export const paginaVisita = (token: string) => `${FN}/crm-visita?t=${token}`;
export const mapa = (lugar: string) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${lugar}, Ciudad Autónoma de Buenos Aires, Argentina`)}`;

const gcalFecha = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
// Link "Agregar a Google Calendar": abre el evento armado en el calendario de quien lo toca (sin cuenta de CIRE de por medio)
export function linkGoogleCalendar(m: { inicio: string; fin?: string | null; lugar?: string | null; titulo?: string | null }, detalle = "") {
  const ini = new Date(m.inicio), fin = new Date(m.fin || ini.getTime() + DURACION_MIN * 6e4);
  const p = new URLSearchParams({
    action: "TEMPLATE", text: m.titulo || `Visita${m.lugar ? ` a ${m.lugar}` : ""} · CIRE`,
    dates: `${gcalFecha(ini)}/${gcalFecha(fin)}`, details: detalle, location: m.lugar || "", ctz: "America/Argentina/Buenos_Aires",
  });
  return `https://calendar.google.com/calendar/render?${p.toString()}`;
}

// Invitación .ics (mismo UID para cambios y cancelación): Gmail y Google Calendar la suman solas
const icsFecha = gcalFecha;
const icsTexto = (t: string) => t.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
export function ics(metodo: "REQUEST" | "CANCEL", m: { id: string; inicio: string; fin?: string | null; lugar?: string | null; titulo?: string | null; secuencia_ics?: number | null }, organizador: string, invitado: { email: string; nombre: string }, desc: string) {
  const ini = new Date(m.inicio), fin = new Date(m.fin || ini.getTime() + DURACION_MIN * 6e4);
  return [
    "BEGIN:VCALENDAR", "PRODID:-//CIRE//Visitas//ES", "VERSION:2.0", "CALSCALE:GREGORIAN", `METHOD:${metodo}`,
    "BEGIN:VEVENT", `UID:visita-${m.id}@cire`, `DTSTAMP:${icsFecha(new Date())}`, `DTSTART:${icsFecha(ini)}`, `DTEND:${icsFecha(fin)}`,
    `SUMMARY:${icsTexto(m.titulo || "Visita CIRE")}`, `DESCRIPTION:${icsTexto(desc)}`, `LOCATION:${icsTexto(m.lugar || "")}`,
    `ORGANIZER;CN="CIRE":mailto:${organizador}`,
    `ATTENDEE;CN="${icsTexto(invitado.nombre)}";ROLE=REQ-PARTICIPANT;PARTSTAT=NEEDS-ACTION;RSVP=TRUE:mailto:${invitado.email}`,
    `STATUS:${metodo === "CANCEL" ? "CANCELLED" : "CONFIRMED"}`, `SEQUENCE:${m.secuencia_ics || 0}`,
    ...(metodo === "REQUEST" ? ["P1D", "PT1H"].flatMap((t) => ["BEGIN:VALARM", `TRIGGER:-${t}`, "ACTION:DISPLAY", `DESCRIPTION:${icsTexto(m.titulo || "Visita")}`, "END:VALARM"]) : []),
    "END:VEVENT", "END:VCALENDAR",
  ].join("\r\n");
}

// Texto para mandar a mano desde el WhatsApp propio cuando la API no está conectada o no aceptó recordatorios
export const textoManual = (nombre: string, m: { inicio: string; lugar?: string | null; token_confirmacion: string }) =>
  `Hola ${nombre}, quedó agendada la visita${m.lugar ? ` a ${m.lugar}` : ""} para el ${horaLarga(m.inicio)}. Sumala a tu Google Calendar desde acá: ${paginaVisita(m.token_confirmacion)}`;
