// Formulario v2 de cireinmobiliaria.com (06/12/2026).
// Pregunta lo que el bot y el comercial necesitan para no volver a preguntarlo (cerebro/42, punto 7).
// La calificación real la calcula la base (trg_inmo_lead_calificar); esto es solo el espejo para la pantalla final.

export const WHATSAPP_NUMBER = "5491173133170";
export const INSTAGRAM = "https://www.instagram.com/cire_ar/";

// Los 48 barrios oficiales de CABA. "Fuera de CABA" corta el formulario.
export const BARRIOS = [
  "Agronomía", "Almagro", "Balvanera", "Barracas", "Belgrano", "Boedo", "Caballito", "Chacarita",
  "Coghlan", "Colegiales", "Constitución", "Flores", "Floresta", "La Boca", "La Paternal", "Liniers",
  "Mataderos", "Monte Castro", "Monserrat", "Nueva Pompeya", "Núñez", "Palermo", "Parque Avellaneda",
  "Parque Chacabuco", "Parque Chas", "Parque Patricios", "Puerto Madero", "Recoleta", "Retiro",
  "Saavedra", "San Cristóbal", "San Nicolás", "San Telmo", "Vélez Sarsfield", "Versalles",
  "Villa Crespo", "Villa del Parque", "Villa Devoto", "Villa General Mitre", "Villa Lugano",
  "Villa Luro", "Villa Ortúzar", "Villa Pueyrredón", "Villa Real", "Villa Riachuelo",
  "Villa Santa Rita", "Villa Soldati", "Villa Urquiza",
];
export const FUERA_DE_CABA = "Fuera de CABA";

export const TIPOS = ["Departamento", "PH", "Casa", "Lote", "Local", "Otro"];
export const AMBIENTES = ["Monoambiente", "2 ambientes", "3 ambientes", "4 ambientes", "5 o más"];

// Quién carga la ficha (13/12): el dueño o un familiar, o una inmobiliaria o corredor que trae la propiedad de un cliente.
// Viaja al perfil del contacto en el CRM como datos.quien_carga ("propietario" | "inmobiliaria"): el CRM lo lee para el avatar A6.
export const QUIEN_CARGA = [
  { valor: "propietario", texto: "Soy el dueño o un familiar" },
  { valor: "inmobiliaria", texto: "Soy inmobiliaria o corredor y traigo la propiedad de un cliente" },
] as const;

export const AUTORIZACIONES = [
  { valor: "exclusiva", texto: "Sí, con exclusiva" },
  { valor: "autorizacion", texto: "Sí, sin exclusiva" },
  { valor: "no", texto: "Todavía no" },
] as const;

// textoInmo: cómo se ve la opción cuando carga una inmobiliaria (no le hablamos como dueño). El valor no cambia.
// "familiar" no se muestra a la inmobiliaria.
export const RELACIONES = [
  { valor: "unico_dueno", texto: "Soy el único dueño", textoInmo: "Tiene un único dueño" },
  { valor: "copropietario", texto: "Somos varios dueños", textoInmo: "Tiene varios dueños" },
  { valor: "heredero_declaratoria", texto: "Soy heredero y hay declaratoria", textoInmo: "Es una herencia y hay declaratoria" },
  { valor: "heredero_sin_declaratoria", texto: "Soy heredero y todavía no hay declaratoria", textoInmo: "Es una herencia y todavía no hay declaratoria" },
  { valor: "familiar", texto: "Es de mis padres o de un familiar", textoInmo: "" },
  { valor: "otro", texto: "Otra relación (apoderado, inquilino, etc.)", textoInmo: "Otra situación (apoderado, etc.)" },
] as const;

// "frustrado" e "inversion" (13/12): avatar A5, vendedor frustrado o cansado.
export const SITUACIONES = [
  { valor: "herencia", texto: "Herencia o sucesión", textoInmo: "Herencia o sucesión" },
  { valor: "deterioro", texto: "Necesita mucha obra", textoInmo: "Necesita mucha obra" },
  { valor: "legal", texto: "Deudas o embargos", textoInmo: "Deudas o embargos" },
  { valor: "urgencia", texto: "Tengo que vender rápido", textoInmo: "El dueño necesita vender rápido" },
  { valor: "familia", texto: "Es la casa de mis viejos", textoInmo: "Dueño mayor o casa de familia" },
  { valor: "frustrado", texto: "Está publicada y no se vende", textoInmo: "Está publicada y no se vende" },
  { valor: "inversion", texto: "Fue una inversión que no funcionó", textoInmo: "Fue una inversión que no funcionó" },
  { valor: "otro", texto: "Otra situación", textoInmo: "Otra situación" },
] as const;

export const AFECTACIONES = [
  { valor: "hipoteca", texto: "Hipoteca" },
  { valor: "embargo", texto: "Embargo o inhibición" },
  { valor: "deudas", texto: "Deudas de expensas, ABL o servicios" },
  { valor: "juicio", texto: "Juicio en curso" },
  { valor: "ocupada", texto: "Está ocupada" },
  { valor: "ninguna", texto: "Ninguna" },
  { valor: "no_se", texto: "No sé" },
] as const;

export const PLAZOS = [
  { valor: "si", texto: "Sí" },
  { valor: "con_restriccion", texto: "Sí, pero tengo una restricción de tiempo" },
  { valor: "no", texto: "No, todavía no" },
] as const;

// Urgencia del vendedor (como en el formulario anterior: sale en el mensaje de WhatsApp y en el CRM)
export const URGENCIAS = [
  { valor: "urgente", texto: "Urgente (menos de 2 meses)" },
  { valor: "pronto", texto: "Pronto (de 2 a 6 meses)" },
  { valor: "flexible", texto: "Flexible, puedo esperar" },
] as const;

export const PRECIOS = [
  { valor: "realista", texto: "Un precio justo por una venta rápida y segura", etiqueta: "Precio justo por venta rápida" },
  { valor: "flexible", texto: "Negocio según la oferta", etiqueta: "Dispuesto a negociar" },
  { valor: "maximo", texto: "El precio máximo de mercado", etiqueta: "Precio máximo de mercado" },
] as const;

export type Datos = {
  quienCarga: string;         // propietario | inmobiliaria
  inmobiliariaNombre: string; // solo inmobiliaria
  autorizacionDueno: string;  // solo inmobiliaria: exclusiva | autorizacion | no
  propertyAddress: string;
  neighborhood: string;
  propertyType: string;
  roomsCount: string;
  propertySize: string;
  hasExpenses: string;
  ownership: string;
  ownersCount: string;
  ownersAgree: string;
  problemType: string;
  afectaciones: string[];
  listed: string;
  listingUrl: string;
  urgency: string;
  closeIn45: string;
  timeRestriction: string;
  priceExpectation: string;
  expectedPrice: string;
  name: string;
  phone: string;
  email: string;
  additionalInfo: string;
  whatsappConsent: boolean;
  website: string; // trampa para bots: queda oculto y vacío
};

export const DATOS_VACIOS: Datos = {
  quienCarga: "", inmobiliariaNombre: "", autorizacionDueno: "",
  propertyAddress: "", neighborhood: "", propertyType: "", roomsCount: "", propertySize: "", hasExpenses: "", urgency: "",
  ownership: "", ownersCount: "", ownersAgree: "", problemType: "", afectaciones: [], listed: "", listingUrl: "",
  closeIn45: "", timeRestriction: "", priceExpectation: "", expectedPrice: "",
  name: "", phone: "", email: "", additionalInfo: "", whatsappConsent: false, website: "",
};

// Espejo de trg_inmo_lead_calificar (solo para decidir qué ve la persona al final)
export const calificar = (d: Datos): "califica" | "revisar" | "no_califica" => {
  if (d.neighborhood === FUERA_DE_CABA || d.afectaciones.includes("ocupada") || d.ownership === "heredero_sin_declaratoria") return "no_califica";
  if (
    d.ownership === "familiar" || d.ownership === "otro" || ["no", "no_se"].includes(d.ownersAgree) ||
    (d.urgency === "urgente" && d.closeIn45 !== "si") || d.priceExpectation === "maximo" || d.afectaciones.includes("juicio")
  ) return "revisar";
  return "califica";
};

// Código de ángulo del anuncio: ?a=HER en la URL (o utm_content). Viaja al CRM y al WhatsApp para que el bot sepa de dónde viene.
export const leerAngulo = (): string => {
  if (typeof window === "undefined") return "";
  try {
    const qs = new URLSearchParams(window.location.search);
    const a = (qs.get("a") || qs.get("utm_content") || "").replace(/[^\w-]/g, "").slice(0, 40);
    if (a) localStorage.setItem("cire_angulo", a);
    return a || localStorage.getItem("cire_angulo") || "";
  } catch {
    return "";
  }
};

// Link de WhatsApp. El mensaje después de la ficha lleva todos los datos de la propiedad (pedido de Mati, 06/12):
// así quedan también en el chat, que es lo más accesible para el equipo.
export const urlWhatsApp = (texto: string) => {
  const t = encodeURIComponent(texto);
  const ua = typeof navigator !== "undefined" ? navigator.userAgent : "";
  const movil = /Android|iPhone|iPad|iPod|IEMobile|Opera Mini|Mobi/i.test(ua);
  return movil ? `https://wa.me/${WHATSAPP_NUMBER}?text=${t}` : `https://web.whatsapp.com/send?phone=${WHATSAPP_NUMBER}&text=${t}`;
};

export const mensajeDirecto = () => {
  const a = leerAngulo();
  return `Hola CIRE, quiero vender una propiedad en CABA.${a ? ` (${a})` : ""}`;
};

const etiqueta = (lista: readonly { valor: string; texto: string }[], v: string) => lista.find((x) => x.valor === v)?.texto || v;
// Igual, pero con el texto para inmobiliarias cuando corresponde (no le hablamos como dueño)
export const etiquetaSegun = (lista: readonly { valor: string; texto: string; textoInmo: string }[], v: string, inmo: boolean) => {
  const x = lista.find((o) => o.valor === v);
  return (inmo && x?.textoInmo) || x?.texto || v;
};

// Mensaje completo para WhatsApp con todo lo que cargó en la ficha (mismo orden que el formulario anterior + lo nuevo de v2)
export const mensajeFicha = (d: Datos, ref: string | null, angulo: string) => {
  const nd = "No especificado";
  const inmo = d.quienCarga === "inmobiliaria";
  const precio = PRECIOS.find((p) => p.valor === d.priceExpectation)?.etiqueta || d.priceExpectation || nd;
  const duenos = [
    etiquetaSegun(RELACIONES, d.ownership, inmo) || nd,
    d.ownersCount && `${d.ownersCount} dueños`,
    d.ownersAgree && `de acuerdo en vender: ${d.ownersAgree === "si" ? "sí" : d.ownersAgree === "no" ? "no" : "no sé"}`,
  ].filter(Boolean).join(" · ");
  const afect = d.afectaciones.map((a) => etiqueta(AFECTACIONES, a)).join(", ") || nd;
  const publicada = d.listed === "si" ? `Sí${d.listingUrl.trim() ? ` (${d.listingUrl.trim()})` : ""}` : d.listed === "no" ? "No" : nd;
  const plazo = d.urgency !== "urgente" ? "No aplica (plazo estándar de 90 días)"
    : d.closeIn45 ? `${etiqueta(PLAZOS, d.closeIn45)}${d.timeRestriction.trim() ? ` (${d.timeRestriction.trim()})` : ""}` : nd;
  return [
    `Hola CIRE, ¿cómo están? Soy ${d.name.trim()}${inmo && d.inmobiliariaNombre.trim() ? `, de ${d.inmobiliariaNombre.trim()}` : ""}.`,
    inmo ? "Les traigo la propiedad de un cliente para que analicen si les interesa comprarla." : "Quisiera que analicen si les interesa comprar mi propiedad.",
    ref ? `Ficha: ${ref}${angulo ? ` · ${angulo}` : ""}` : angulo ? `(${angulo})` : "",
    "",
    `Dirección: ${d.propertyAddress.trim() || "—"}`,
    `Barrio: ${d.neighborhood || "—"}`,
    `Tipo de propiedad: ${d.propertyType || nd}`,
    `Ambientes: ${d.roomsCount || nd}`,
    `Paga expensas: ${d.hasExpenses.trim() || nd}`,
    `Tamaño (m²): ${d.propertySize.trim() || nd}`,
    ...(inmo ? [`Carga: inmobiliaria o corredor · Autorización del dueño: ${etiqueta(AUTORIZACIONES, d.autorizacionDueno) || nd}`] : []),
    `Quién vende: ${duenos}`,
    `Situación: ${etiquetaSegun(SITUACIONES, d.problemType, inmo) || nd}`,
    `Afectaciones: ${afect}`,
    `Publicada: ${publicada}`,
    `Urgencia: ${etiqueta(URGENCIAS, d.urgency) || nd}`,
    `¿Avanza en 30 a 45 días?: ${plazo}`,
    `Expectativa de precio: ${precio}`,
    `Precio pretendido: ${d.expectedPrice.trim() ? `USD ${d.expectedPrice.trim()}` : nd}`,
    `Info adicional: ${d.additionalInfo.trim() || "Sin información adicional"}`,
    "",
    `Contacto: ${d.phone.trim()}${d.email.trim() ? ` | ${d.email.trim()}` : ""}`,
  ].filter((l, i, arr) => l !== "" || (i > 0 && arr[i - 1] !== "")).join("\n");
};
