// Acciones recomendadas por embudo y etapa. Cada una hace todo en un clic: registra la gestión,
// mueve la etapa (lo que también mueve la tarjeta en el kanban) y deja la tarea siguiente.
export type Accion = {
  id: string;
  label: string;
  ayuda: string;
  principal?: boolean;
  // Qué hace al tocarla
  wa?: string;                    // abre WhatsApp con este mensaje ({nombre} se reemplaza)
  registrar?: { tipo: string; resultado: string };
  mover?: string;                 // etapa destino
  tarea?: { titulo: string; tipo: string; enDias?: number; enHoras?: number; pedirFecha?: boolean };
  responsable?: string;           // reasigna la oportunidad
  secuencia?: string;             // inscribe en la secuencia de nutrición
  abrir?: "registro" | "descubrimiento" | "oferta" | "propiedad" | "descartar" | "cierre";
};

const WA_VENDEDOR = "Hola {nombre}, soy {yo} de CIRE. Vi que nos dejaste los datos de tu propiedad. ¿Tenés 5 minutos para que te haga unas preguntas cortas y ver si podemos ayudarte?";
const WA_COMPRADOR = "Hola {nombre}, soy {yo} de CIRE. Te paso fotos y video de la propiedad que consultaste. ¿Querés coordinar una visita?";

export const ACCIONES: Record<string, Record<string, Accion[]>> = {
  vendedores_motivados: {
    nuevo: [
      { id: "wa1", label: "Primer WhatsApp", ayuda: "Abre el chat con el mensaje armado, lo pasa a Contactado y deja seguimiento para mañana", principal: true, wa: WA_VENDEDOR, registrar: { tipo: "whatsapp", resultado: "Mensaje enviado" }, mover: "contactado", tarea: { titulo: "Seguimiento del primer contacto", tipo: "seguimiento", enDias: 1 } },
      { id: "llamar", label: "Llamar ahora", ayuda: "Abre el registro de la llamada", abrir: "registro" },
      { id: "noatiende", label: "No atendió", ayuda: "Lo registra y deja un reintento en 2 días", registrar: { tipo: "llamada", resultado: "No atendió" }, tarea: { titulo: "Reintento de primer contacto", tipo: "llamar", enDias: 2 } },
    ],
    contactado: [
      { id: "desc", label: "Hacer el descubrimiento", ayuda: "Abre el guion y pone el semáforo", principal: true, abrir: "descubrimiento" },
      { id: "agendar", label: "Agendar llamada", ayuda: "Tarea de llamada para la fecha que elijas", tarea: { titulo: "Llamada de descubrimiento", tipo: "llamar", pedirFecha: true } },
      { id: "nutrir", label: "Nutrir por mail", ayuda: "Lo inscribe en la secuencia de vendedores", secuencia: "vendedores" },
    ],
    descubrimiento: [
      { id: "verde", label: "Verde: pasar a Mati", ayuda: "Pasa a Motivación detectada, a nombre de Mati, con tarea de coordinar visita hoy", principal: true, mover: "calificado", responsable: "mati", tarea: { titulo: "Coordinar visita", tipo: "visita", enHoras: 2 } },
      { id: "amarillo", label: "Amarillo: nutrir", ayuda: "Secuencia de mails y seguimiento en 7 días", secuencia: "vendedores", tarea: { titulo: "Seguimiento de vendedor en nutrición", tipo: "seguimiento", enDias: 7 } },
      { id: "rojo", label: "Rojo: descartar", ayuda: "Descarta con motivo", abrir: "descartar" },
    ],
    calificado: [
      { id: "visita", label: "Agendar visita", ayuda: "Pasa a Visita y deja la tarea en la fecha que elijas", principal: true, mover: "visita", tarea: { titulo: "Visita a la propiedad", tipo: "visita", pedirFecha: true } },
      { id: "prop", label: "Crear la propiedad", ayuda: "La crea con los datos del inmueble para calcular la oferta", abrir: "propiedad" },
    ],
    visita: [
      { id: "oferta", label: "Cargar la oferta", ayuda: "Registra el monto ofertado y la pasa a Oferta enviada", principal: true, abrir: "oferta" },
      { id: "visitahecha", label: "Visita hecha", ayuda: "Registra la visita", registrar: { tipo: "visita", resultado: "Visita hecha" } },
    ],
    oferta_enviada: [
      { id: "acepto0", label: "Aceptó", ayuda: "Pasa a Aceptada · papeles (no hace falta firma) y arma la lista de documentos", mover: "papeles", abrir: "cierre", tarea: { titulo: "Pedir la documentación para la escribanía (una sola entrega)", tipo: "seguimiento", enDias: 1 } },
      { id: "seg24", label: "Seguimiento en 24 h", ayuda: "Tarea: ¿qué le pareció el número?", principal: true, tarea: { titulo: "Seguimiento de la oferta: ¿qué le pareció el número?", tipo: "seguimiento", enDias: 1 } },
      { id: "contra", label: "Registrar respuesta", ayuda: "Contraoferta, aceptación o rechazo", abrir: "oferta" },
    ],
    negociacion: [
      { id: "contra2", label: "Cargar contraoferta", ayuda: "Suma el número al historial de la negociación", principal: true, abrir: "oferta" },
      { id: "acepto", label: "Aceptó: revisar papeles", ayuda: "Pasa a Aceptada · papeles, arma la lista de documentos y deja la tarea de pedirlos", mover: "papeles", abrir: "cierre", tarea: { titulo: "Pedir la documentación para la escribanía (una sola entrega)", tipo: "seguimiento", enDias: 1 } },
    ],
    papeles: [
      { id: "cierre", label: "Ver documentos y faltantes", ayuda: "Abre el panel de cierre: perfil, documentos, bloqueantes y cuenta regresiva", principal: true, abrir: "cierre" },
      { id: "areserva", label: "Pasar a reserva", ayuda: "Se habilita con la documentación presentada; si se firmó fuera del sistema, pide el motivo", mover: "reserva", tarea: { titulo: "Fijar fecha de escritura con el escribano", tipo: "revisar", enDias: 1 } },
    ],
    reserva: [
      { id: "cierre2", label: "Cuenta regresiva", ayuda: "Fecha de escritura y mensajes para preparar al vendedor", principal: true, abrir: "cierre" },
      { id: "cerrar", label: "Escriturado y posesión: cerrar", ayuda: "Se firmó en la escribanía y se entregaron las llaves: pasa a Cerrado", mover: "cerrado" },
    ],
  },
  compradores: {
    nuevo: [
      { id: "wa1", label: "Mandar fotos y video", ayuda: "Abre WhatsApp, lo pasa a Contactado y deja seguimiento mañana", principal: true, wa: WA_COMPRADOR, registrar: { tipo: "whatsapp", resultado: "Mensaje enviado" }, mover: "contactado", tarea: { titulo: "Seguimiento del comprador", tipo: "seguimiento", enDias: 1 } },
      { id: "llamar", label: "Llamar ahora", ayuda: "Abre el registro de la llamada", abrir: "registro" },
    ],
    contactado: [
      { id: "calif", label: "Está calificado", ayuda: "Tiene capital o crédito y busca algo así", principal: true, mover: "calificado" },
      { id: "nutrir", label: "Nutrir por mail", ayuda: "Secuencia de compradores", secuencia: "compradores" },
    ],
    calificado: [
      { id: "visita", label: "Agendar visita", ayuda: "Pasa a Visita agendada con la tarea en la fecha que elijas", principal: true, mover: "visita_agendada", tarea: { titulo: "Visita con comprador", tipo: "visita", pedirFecha: true } },
    ],
    visita_agendada: [
      { id: "visito", label: "Visitó", ayuda: "Pasa a Visitó y deja seguimiento en 48 h", principal: true, mover: "visito", registrar: { tipo: "visita", resultado: "Visita hecha" }, tarea: { titulo: "Seguimiento después de la visita", tipo: "seguimiento", enDias: 2 } },
    ],
    visito: [
      { id: "oferto", label: "Hizo una oferta", ayuda: "Pasa a Oferta", principal: true, mover: "oferta" },
    ],
    oferta: [{ id: "reserva", label: "Reservó", ayuda: "Pasa a Reserva", principal: true, mover: "reserva" }],
    reserva: [{ id: "compro", label: "Compró", ayuda: "Pasa a Compró", principal: true, mover: "cerrado" }],
  },
};

// Etapa LOACC (Lead, Oferta, Aceptación/visita, Contrato, Cierre) que corresponde a cada etapa del embudo de vendedores.
export const LOACC_DE_ETAPA: Record<string, string> = {
  nuevo: "L", contactado: "L", descubrimiento: "L", calificado: "L",
  visita: "L", oferta_enviada: "O", negociacion: "O", papeles: "A", reserva: "C1", cerrado: "C2",
};
const ORDEN = ["L", "O", "A", "C1", "C2"];
export const loaccDe = (embudo: string, etapa: string, registrado?: string | null) => {
  if (embudo !== "vendedores_motivados") return null;
  const deEtapa = LOACC_DE_ETAPA[etapa];
  if (!deEtapa) return registrado || null;
  if (!registrado) return deEtapa;
  return ORDEN.indexOf(registrado) > ORDEN.indexOf(deEtapa) ? registrado : deEtapa;
};
export const NOMBRE_LOACC: Record<string, string> = { L: "Lead", O: "Oferta", A: "Aceptación", C1: "Contrato", C2: "Cierre" };
