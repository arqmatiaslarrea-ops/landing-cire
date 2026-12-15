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
  tareaPara?: string;             // la tarea va a otra persona sin reasignar la oportunidad
  secuencia?: string;             // inscribe en la secuencia de nutrición por mail (compradores)
  nutricion?: string;             // pasa al carril de nutrición por WhatsApp (N1 a N5, R)
  respondio?: boolean;            // respondió: vuelve a Contactado con tarea a 5 minutos
  exclusiva?: boolean;            // abre la oportunidad en el tablero de exclusivas (Autorización firmada)
  abrir?: "registro" | "descubrimiento" | "oferta" | "propiedad" | "descartar" | "sonda";
};

const WA_VENDEDOR = "Hola {nombre}, soy {yo} de CIRE. Vi que nos dejaste los datos de tu propiedad. ¿Tenés 5 minutos para que te haga unas preguntas cortas y ver si podemos ayudarte?";
const WA_COMPRADOR = "Hola {nombre}, ¿cómo estás? Me presento: soy Juan, asistente de CIRE. Quería saber si pudiste ver la ficha {inmueble} que consultaste. Aprovecho y te comento que viene teniendo buena cantidad de vistas. ¿Pudiste ver la ficha o querés que te la pase?";

export const ACCIONES: Record<string, Record<string, Accion[]>> = {
  vendedores_motivados: {
    nuevo: [
      { id: "wa1", label: "Primer WhatsApp", ayuda: "El mensaje de su avatar está armado en la Tanda; desde acá abre el chat con el genérico, lo pasa a Intentando contactar y deja el seguimiento por WhatsApp para mañana", principal: true, wa: WA_VENDEDOR, registrar: { tipo: "whatsapp", resultado: "Mensaje enviado" }, mover: "intentando_contactar", tarea: { titulo: "Seguir por WhatsApp si no responde", tipo: "whatsapp", enHoras: 24 } },
      { id: "llamar", label: "Llamar ahora", ayuda: "Abre el registro de la llamada", abrir: "registro" },
      { id: "noatiende", label: "No atendió", ayuda: "Lo registra, pasa a Intentando contactar y deja la segunda llamada a las 4 h", registrar: { tipo: "llamada", resultado: "No atendió" }, mover: "intentando_contactar", tarea: { titulo: "Segunda llamada", tipo: "llamar", enHoras: 4 } },
    ],
    intentando_contactar: [
      { id: "resp", label: "Respondió", ayuda: "Pasa a Contactado con tarea de seguir por WhatsApp en 5 minutos y hacer el descubrimiento", principal: true, respondio: true },
      { id: "llamar", label: "Llamar ahora", ayuda: "Abre el registro de la llamada", abrir: "registro" },
      { id: "n1", label: "Sin respuesta: Nutrición fría", ayuda: "3 intentos en 72 h sin respuesta. No se descarta: recibe un mensaje los días 7, 21 y 45, y uno por mes hasta los 6 meses", nutricion: "N1" },
    ],
    contactado: [
      { id: "desc", label: "Hacer el descubrimiento", ayuda: "Abre el guion y pone el semáforo", principal: true, abrir: "descubrimiento" },
      { id: "agendar", label: "Agendar llamada", ayuda: "Tarea de llamada para la fecha que elijas", tarea: { titulo: "Llamada de descubrimiento", tipo: "llamar", pedirFecha: true } },
      { id: "familia", label: "Reunión familiar", ayuda: "Decide otra persona (padres, hermanos): pasa a Reunión familiar y agendás la charla", mover: "reunion_familiar", tarea: { titulo: "Charla con quien decide", tipo: "reunion", pedirFecha: true } },
      { id: "sonda", label: "Sonda con número", ayuda: "Valor de referencia dentro del rango de la zona. Cuenta como oferta del 5+5+5", abrir: "sonda" },
    ],
    descubrimiento: [
      { id: "verde", label: "Verde: pasar a Mati", ayuda: "Pasa a Motivación detectada, a nombre de Mati, con tarea de coordinar visita hoy", principal: true, mover: "calificado", responsable: "mati", tarea: { titulo: "Coordinar visita", tipo: "visita", enHoras: 2 } },
      { id: "n2", label: "Amarillo: Nutrición tibia", ayuda: "Sin urgencia o \"no por ahora\": cada 15 días por 2 meses y ofrecer tasación sin costo", nutricion: "N2" },
      { id: "n3", label: "Amarillo: por trámite", ayuda: "Sucesión sin declaratoria o falta el acuerdo de un dueño", nutricion: "N3" },
      { id: "rojo", label: "Rojo: descartar", ayuda: "Solo por motivos duros", abrir: "descartar" },
    ],
    reunion_familiar: [
      { id: "desc", label: "Descubrimiento con quien decide", ayuda: "Completa el guion con esa persona", principal: true, abrir: "descubrimiento" },
      { id: "n4", label: "Todavía no lo hablaron: Nutrición familiar", ayuda: "Guía, video de Mati y kit para los padres", nutricion: "N4" },
    ],
    calificado: [
      { id: "visita", label: "Agendar visita", ayuda: "Pasa a Visita y deja la tarea en la fecha que elijas (menos de 48 h del verde)", principal: true, mover: "visita", tarea: { titulo: "Visita a la propiedad", tipo: "visita", pedirFecha: true } },
      { id: "prop", label: "Crear la propiedad", ayuda: "La crea con los datos del inmueble para calcular la oferta", abrir: "propiedad" },
    ],
    visita: [
      { id: "oferta", label: "A) Oferta", ayuda: "Registra el monto ofertado y la pasa a Oferta enviada (menos de 48 h de la visita)", principal: true, abrir: "oferta" },
      { id: "exclusiva", label: "B) Propuesta de exclusiva", ayuda: "No da con la oferta máxima: la vendemos con video y pauta", mover: "propuesta_exclusiva", registrar: { tipo: "visita", resultado: "Visita hecha" }, tarea: { titulo: "Presentar la propuesta de exclusiva", tipo: "reunion", enDias: 1 } },
      { id: "abogado", label: "C) Abogado", ayuda: "Hay un problema legal que destrabar primero", mover: "derivado_abogado", registrar: { tipo: "visita", resultado: "Visita hecha" } },
      { id: "n5", label: "D) Nutrición post-visita", ayuda: "No quiere oferta ni exclusiva por ahora: mensajes a los 15, 30, 60 y 90 días", nutricion: "N5" },
    ],
    oferta_enviada: [
      { id: "seg24", label: "Seguimiento en 24 h", ayuda: "Tarea: ¿qué le pareció el número?", principal: true, tarea: { titulo: "Seguimiento de la oferta: ¿qué le pareció el número?", tipo: "seguimiento", enDias: 1 } },
      { id: "contra", label: "Registrar respuesta", ayuda: "Contraoferta, aceptación o rechazo", abrir: "oferta" },
      { id: "rechazo", label: "Rechazó: propuesta de exclusiva", ayuda: "El número no le cierra: le ofrecemos venderla nosotros", mover: "propuesta_exclusiva", tarea: { titulo: "Presentar la propuesta de exclusiva", tipo: "reunion", enDias: 1 } },
    ],
    propuesta_exclusiva: [
      { id: "firmo", label: "Firmó la autorización", ayuda: "Pasa al tablero de Exclusivas y deja la tarea de publicarla a Juan (comercializa)", principal: true, registrar: { tipo: "reunion", resultado: "Firmó la autorización de venta" }, exclusiva: true, mover: "derivado_inmobiliaria", tareaPara: "juan_buceta", tarea: { titulo: "Publicar la exclusiva con video y pauta", tipo: "revisar", enDias: 1 } },
      { id: "n2", label: "No firmó: Nutrición tibia", ayuda: "Casos reales y tasación sin costo cada 15 días", nutricion: "N2" },
    ],
    negociacion: [
      { id: "contra2", label: "Cargar contraoferta", ayuda: "Suma el número al historial de la negociación", principal: true, abrir: "oferta" },
      { id: "reserva", label: "Aceptó: pasar a reserva", ayuda: "Pasa a Reserva y deja la tarea de escribano y documentación", mover: "reserva", tarea: { titulo: "Escribano, documentación y difusión a inversores", tipo: "revisar", enDias: 1 } },
    ],
    reserva: [
      { id: "cerrar", label: "Escriturado: cerrar", ayuda: "Pasa a Cerrado", principal: true, mover: "cerrado" },
    ],
    nutricion: [
      { id: "resp", label: "Respondió", ayuda: "Vuelve a Contactado con tarea de seguir por WhatsApp en 5 minutos", principal: true, respondio: true },
    ],
  },
  compradores: {
    nuevo: [
      { id: "wa1", label: "Primer WhatsApp (ofrecer la ficha)", ayuda: "Abre WhatsApp, lo pasa a Contactado y deja seguimiento mañana", principal: true, wa: WA_COMPRADOR, registrar: { tipo: "whatsapp", resultado: "Mensaje enviado" }, mover: "contactado", tarea: { titulo: "Seguimiento del comprador", tipo: "seguimiento", enDias: 1 } },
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
  nuevo: "L", intentando_contactar: "L", contactado: "L", descubrimiento: "L", reunion_familiar: "L", calificado: "L", propuesta_exclusiva: "A",
  visita: "A", oferta_enviada: "O", negociacion: "O", reserva: "C1", cerrado: "C2",
};
const ORDEN = ["L", "O", "A", "C1", "C2"];
export const loaccDe = (embudo: string, etapa: string, registrado?: string | null) => {
  if (embudo !== "vendedores_motivados") return null;
  const deEtapa = LOACC_DE_ETAPA[etapa];
  if (!deEtapa) return registrado || null;
  if (!registrado) return deEtapa;
  return ORDEN.indexOf(registrado) > ORDEN.indexOf(deEtapa) ? registrado : deEtapa;
};
export const NOMBRE_LOACC: Record<string, string> = { L: "Lead", O: "Oferta", A: "Visita", C1: "Contrato", C2: "Cierre" };
