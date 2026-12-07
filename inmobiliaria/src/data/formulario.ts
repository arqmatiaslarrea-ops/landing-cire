// Formulario v2 de cireinmobiliaria.com (06/12/2026).
// Pregunta lo que el bot y el comercial necesitan para no volver a preguntarlo (cerebro/42, punto 7).
// La calificación real la calcula la base (trg_inmo_lead_calificar); esto es solo el espejo para la pantalla final.

export const WHATSAPP_NUMBER = "5491154950446";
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

export const RELACIONES = [
  { valor: "unico_dueno", texto: "Soy el único dueño" },
  { valor: "copropietario", texto: "Somos varios dueños" },
  { valor: "heredero_declaratoria", texto: "Soy heredero y hay declaratoria" },
  { valor: "heredero_sin_declaratoria", texto: "Soy heredero y todavía no hay declaratoria" },
  { valor: "familiar", texto: "Es de mis padres o de un familiar" },
  { valor: "otro", texto: "Otra relación (apoderado, inquilino, etc.)" },
] as const;

export const SITUACIONES = [
  { valor: "herencia", texto: "Herencia o sucesión" },
  { valor: "deterioro", texto: "Necesita mucha obra" },
  { valor: "legal", texto: "Deudas o embargos" },
  { valor: "urgencia", texto: "Tengo que vender rápido" },
  { valor: "familia", texto: "Es la casa de mis viejos" },
  { valor: "otro", texto: "Otra situación" },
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

export const PRECIOS = [
  { valor: "realista", texto: "Un precio justo por una venta rápida y segura", etiqueta: "Precio justo por venta rápida" },
  { valor: "flexible", texto: "Negocio según la oferta", etiqueta: "Dispuesto a negociar" },
  { valor: "maximo", texto: "El precio máximo de mercado", etiqueta: "Precio máximo de mercado" },
] as const;

export type Datos = {
  propertyAddress: string;
  neighborhood: string;
  propertyType: string;
  roomsCount: string;
  propertySize: string;
  ownership: string;
  ownersCount: string;
  ownersAgree: string;
  problemType: string;
  afectaciones: string[];
  listed: string;
  listingUrl: string;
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
  propertyAddress: "", neighborhood: "", propertyType: "", roomsCount: "", propertySize: "",
  ownership: "", ownersCount: "", ownersAgree: "", problemType: "", afectaciones: [], listed: "", listingUrl: "",
  closeIn45: "", timeRestriction: "", priceExpectation: "", expectedPrice: "",
  name: "", phone: "", email: "", additionalInfo: "", whatsappConsent: false, website: "",
};

// Espejo de trg_inmo_lead_calificar (solo para decidir qué ve la persona al final)
export const calificar = (d: Datos): "califica" | "revisar" | "no_califica" => {
  if (d.neighborhood === FUERA_DE_CABA || d.afectaciones.includes("ocupada") || d.ownership === "heredero_sin_declaratoria") return "no_califica";
  if (
    d.ownership === "familiar" || d.ownership === "otro" || ["no", "no_se"].includes(d.ownersAgree) ||
    d.closeIn45 !== "si" || d.priceExpectation === "maximo" || d.afectaciones.includes("juicio")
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

// Link de WhatsApp. Corto a propósito: los datos ya están en el CRM, el bot no los vuelve a pedir.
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
