import { createClient } from "@supabase/supabase-js";

export const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL as string,
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string,
);

export type Unidad = "ranka" | "ranka_by_cire" | "inmobiliaria" | "desarrolladora";
export type Perfil = "vendedor_motivado" | "inmobiliaria" | "inversor" | "comprador";

export const UNIDADES: Record<Unidad, string> = {
  ranka: "Ranka Agency",
  ranka_by_cire: "Ranka by CIRE",
  inmobiliaria: "Inmobiliaria CIRE",
  desarrolladora: "Desarrolladora CIRE",
};

export const PERFILES: Record<Perfil, string> = {
  vendedor_motivado: "Vendedor motivado",
  inmobiliaria: "Inmobiliaria",
  inversor: "Inversor",
  comprador: "Comprador",
};

export type Embudo = { id: string; unidad: Unidad; nombre: string; etapas: { id: string; nombre: string; cierre?: boolean }[] };

export const EMBUDOS: Embudo[] = [
  {
    id: "vendedores_motivados", unidad: "inmobiliaria", nombre: "Vendedores motivados",
    etapas: [
      { id: "nuevo", nombre: "Nuevo" },
      { id: "intentando_contactar", nombre: "Intentando contactar" },
      { id: "contactado", nombre: "Contactado" },
      { id: "descubrimiento", nombre: "Descubrimiento" },
      { id: "reunion_familiar", nombre: "Reunión familiar" },
      { id: "calificado", nombre: "Motivación detectada → Mati" },
      { id: "visita", nombre: "Visita" },
      { id: "oferta_enviada", nombre: "Oferta enviada" },
      { id: "propuesta_exclusiva", nombre: "Propuesta de exclusiva" },
      { id: "negociacion", nombre: "Negociación" },
      { id: "reserva", nombre: "Reserva / contrato" },
      { id: "cerrado", nombre: "Cerrado", cierre: true },
      { id: "derivado_inmobiliaria", nombre: "Derivado a inmobiliaria", cierre: true },
      { id: "derivado_abogado", nombre: "Derivado a abogado", cierre: true },
      { id: "nutricion", nombre: "Nutrición", cierre: true },
      { id: "descartado", nombre: "Descartado", cierre: true },
    ],
  },
  {
    // Tablero de exclusivas (cambio 11): propiedades que vendemos nosotros con video y pauta. Meta: 15 exclusivas.
    id: "exclusivas", unidad: "inmobiliaria", nombre: "Exclusivas (venta)",
    etapas: [
      { id: "visita", nombre: "Visita" },
      { id: "propuesta", nombre: "Propuesta" },
      { id: "autorizacion", nombre: "Autorización firmada" },
      { id: "publicada", nombre: "Publicada" },
      { id: "reservada", nombre: "Reservada" },
      { id: "vendida", nombre: "Vendida", cierre: true },
      { id: "caida", nombre: "No se vendió", cierre: true },
    ],
  },
  {
    id: "compradores", unidad: "inmobiliaria", nombre: "Compradores (campañas)",
    etapas: [
      { id: "nuevo", nombre: "Nuevo" },
      { id: "contactado", nombre: "Contactado" },
      { id: "calificado", nombre: "Calificado" },
      { id: "visita_agendada", nombre: "Visita agendada" },
      { id: "visito", nombre: "Visitó" },
      { id: "oferta", nombre: "Oferta" },
      { id: "reserva", nombre: "Reserva" },
      { id: "cerrado", nombre: "Compró", cierre: true },
      { id: "descartado", nombre: "Descartado", cierre: true },
    ],
  },
  {
    // Proceso del avatar inversor (13/12): una llamada para calificar y después mensajes solo cuando hay operación
    id: "inversores", unidad: "desarrolladora", nombre: "Inversores",
    etapas: [
      { id: "nuevo", nombre: "Nuevo" },
      { id: "intentando_contactar", nombre: "Intentando contactar" },
      { id: "contactado", nombre: "Contactado" },
      { id: "lista_espera", nombre: "Lista de espera (verde)" },
      { id: "interesado", nombre: "Brief enviado" },
      { id: "reunion", nombre: "Reunión" },
      { id: "comprometido", nombre: "Comprometido" },
      { id: "invirtio", nombre: "Invirtió", cierre: true },
      { id: "nutricion", nombre: "Nutrición", cierre: true },
      { id: "descartado", nombre: "Descartado", cierre: true },
    ],
  },
  {
    id: "inmobiliarias", unidad: "ranka_by_cire", nombre: "Inmobiliarias (Club +MIL)",
    etapas: [
      { id: "nuevo", nombre: "Nuevo" },
      { id: "contactado", nombre: "Contactado" },
      { id: "llamada_agendada", nombre: "Llamada agendada" },
      { id: "asistio", nombre: "Asistió" },
      { id: "propuesta", nombre: "Propuesta" },
      { id: "cliente", nombre: "Cliente", cierre: true },
      { id: "perdido", nombre: "Perdido", cierre: true },
    ],
  },
  {
    id: "clientes_ranka", unidad: "ranka", nombre: "Clientes Ranka",
    etapas: [
      { id: "nuevo", nombre: "Nuevo" },
      { id: "contactado", nombre: "Contactado" },
      { id: "llamada_agendada", nombre: "Llamada agendada" },
      { id: "asistio", nombre: "Asistió" },
      { id: "propuesta", nombre: "Propuesta" },
      { id: "cliente", nombre: "Cliente", cierre: true },
      { id: "perdido", nombre: "Perdido", cierre: true },
    ],
  },
];

export const LOACC = [
  { id: "L", nombre: "Lead" },
  { id: "O", nombre: "Oferta" },
  { id: "A", nombre: "Visita" },
  { id: "C1", nombre: "Contrato" },
  { id: "C2", nombre: "Cierre" },
];

export const ESTADOS_OFERTA = ["borrador", "enviada", "sin_respuesta", "negociando", "contraoferta", "aceptada", "rechazada", "vencida", "cerrada"];

export const etiqueta = (s: string) => s.replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase());
export const usd = (n: number | null | undefined) => (n == null ? "—" : "USD " + Number(n).toLocaleString("es-AR"));
// Fecha "AAAA-MM-DD" en hora de Buenos Aires (no UTC: después de las 21 h UTC ya es otro día)
export const diaBA = (d: Date = new Date()) => d.toLocaleDateString("sv-SE", { timeZone: "America/Argentina/Buenos_Aires" });
export const hoyBA = () => diaBA(new Date());
export const fecha = (d: string | null | undefined) => (d ? new Date(d).toLocaleDateString("es-AR") : "—");
export const waLink = (tel: string | null, texto = "") => {
  if (!tel) return null;
  let d = tel.replace(/\D/g, "");
  if (d.length === 10) d = "549" + d;
  else if (d.startsWith("54") && !d.startsWith("549")) d = "549" + d.slice(2);
  return `https://wa.me/${d}${texto ? "?text=" + encodeURIComponent(texto) : ""}`;
};

// Motivos de descarte de los otros embudos (Vendedores motivados usa MOTIVOS_DESCARTE_VENDEDOR, en captacion.ts): se guardan en el historial y alimentan el aprendizaje de campañas y embudos
export const MOTIVOS_DESCARTE = [
  "No responde (3 intentos)", "No le interesa", "Sin capital o financiación", "Busca otra zona o tipo",
  "Precio fuera de rango", "Ya compró o vendió", "Dato falso o duplicado", "Problema legal sin solución", "Otro",
];

// Próximo hito sugerido por etapa: qué hacer ahora para llevar el lead a la etapa siguiente
export const PROXIMO_HITO: Record<string, Record<string, string>> = {
  vendedores_motivados: {
    nuevo: "Primer contacto en menos de 5 minutos: WhatsApp de su avatar y llamada (en la Tanda)",
    intentando_contactar: "Segundo mensaje al día siguiente y tercero con llamada el día 3. Sin respuesta en 72 h: Nutrición fría",
    contactado: "Hacer el guion de descubrimiento y poner semáforo (menos de 48 h)",
    descubrimiento: "Cerrar el semáforo en 5 días hábiles: verde pasa a Mati, amarillo a nutrición, rojo a descarte o abogado",
    reunion_familiar: "Charla con quien decide en menos de 14 días y completar el guion con esa persona",
    calificado: "Coordinar visita y calcular la oferta máxima (menos de 48 h)",
    visita: "Cargar ARV, obra y gastos; generar la oferta",
    oferta_enviada: "Seguimiento a las 24 h: ¿qué le pareció el número? Si rechaza, propuesta de exclusiva",
    propuesta_exclusiva: "Autorización firmada en 7 días; si no, Nutrición tibia",
    nutricion: "Toque del carril cuando vence la fecha: una pregunta corta y la baja. Si responde, vuelve a Contactado",
    negociacion: "Definir contraoferta dentro de la oferta máxima",
    reserva: "Escribano, documentación y difusión a inversores",
  },
  exclusivas: {
    visita: "Ver la propiedad y medir el precio con datos, no con opiniones",
    propuesta: "Presentar la propuesta de venta con video y pauta en menos de 7 días",
    autorizacion: "Fotos, video y ficha; publicar en menos de 7 días",
    publicada: "Pauta activa y reporte de vistas y consultas al dueño cada 15 días",
    reservada: "Escribano y documentación",
  },
  compradores: {
    nuevo: "WhatsApp con fotos y video del inmueble, en menos de 5 minutos",
    contactado: "Calificar: forma de pago, plazo y quién decide",
    calificado: "Agendar visita esta semana",
    visita_agendada: "Confirmar la visita el día anterior",
    visito: "Pedir devolución a las 24 h y proponer oferta",
    oferta: "Negociar con el vendedor y responder en 48 h",
    reserva: "Coordinar escribano y documentación",
  },
  inversores: {
    nuevo: "Primer WhatsApp de su avatar y llamada, en menos de 2 horas hábiles",
    intentando_contactar: "Segundo mensaje al día siguiente y tercero con llamada el día 3. Sin respuesta: Nutrición",
    contactado: "Llamada de 15 minutos: las seis preguntas del semáforo (menos de 48 h)",
    lista_espera: "Cuando haya operación, mandarle el brief en 24 h. Si no, chequeo cada 90 días",
    interesado: "Respuesta al brief en 72 h: reunión y visita, o vuelve a lista de espera",
    reunion: "Reunión y visita hechas; definir monto en 7 días",
    comprometido: "Firma de contrato de desarrollo y mutuo, y transferencia (escribano y contador de la operación)",
    invirtio: "Rendición mensual hasta la venta; después vuelve a lista de espera",
    nutricion: "Toque del carril cuando vence la fecha. Si responde, vuelve a Contactado",
  },
  inmobiliarias: {
    nuevo: "Llamar y agendar la llamada de diagnóstico",
    contactado: "Agendar la llamada de diagnóstico",
    llamada_agendada: "Confirmar asistencia el día anterior",
    asistio: "Mandar la propuesta en 24 h",
    propuesta: "Seguimiento a las 48 h y cierre",
  },
  clientes_ranka: {
    nuevo: "Llamar y agendar la llamada de diagnóstico",
    contactado: "Agendar la llamada de diagnóstico",
    llamada_agendada: "Confirmar asistencia el día anterior",
    asistio: "Mandar la propuesta en 24 h",
    propuesta: "Seguimiento a las 48 h y cierre",
  },
};

// Trae todas las filas de una consulta de a 1000 (la API corta en 1000 por pedido).
// Uso: traerTodo(() => supabase.from("tabla").select("...").eq(...))
export async function traerTodo<T = any>(armar: () => any, tope = 20000): Promise<{ data: T[]; error: any }> {
  const data: T[] = [];
  for (let desde = 0; desde < tope; desde += 1000) {
    const { data: pagina, error } = await armar().range(desde, desde + 999);
    if (error) return { data, error };
    data.push(...(pagina || []));
    if (!pagina || pagina.length < 1000) break;
  }
  return { data, error: null };
}
