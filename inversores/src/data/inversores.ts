// Contenido de cireinversores.com (rediseño 13/12/2026).
// Perfiles: avatares I1 a I4 del "Proceso comercial del avatar inversor" (Claude Doc, 13/12) y ficha 31 del Cerebro (avatar D).
// Regla dura del Cerebro (02): sin promesas de rentabilidad. Se habla de "escenario proyectado" y "rentabilidad estimada".

export const WHATSAPP_NUMBER = "5491154950446";
export const INSTAGRAM = "https://www.instagram.com/arq_matilarrea/";
export const urlWhatsApp = (texto: string) =>
  `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(texto)}`;

export type Faq = { question: string; answer: string };

export type Perfil = {
  id: "I1" | "I2" | "I3" | "I4";
  arquetipo: string;
  dolor: string;
  palabra: string;
  solucion: string;
  boton: string;
  faqs: Faq[];
};

export const PERFILES: Perfil[] = [
  {
    id: "I1",
    arquetipo: "Tengo capital y no tengo tiempo",
    dolor:
      "Tenés dólares que hoy no rinden. No querés pelearte con una obra ni con inquilinos, y tampoco confiás en poner todo en un fondo que no entendés.",
    palabra: "Delegá",
    solucion:
      "Vos ponés el capital. Yo compro, dirijo la obra y vendo, y cada mes te mando el avance con fotos y números.",
    boton: "Es mi caso",
    faqs: [
      {
        question: "¿Cuánto tiempo me tengo que dedicar?",
        answer:
          "Una llamada de 15 minutos para conocernos, leer el análisis de la operación y firmar. Después recibís la rendición mensual. Si querés visitar la obra, la coordinamos.",
      },
      {
        question: "¿Cómo sé en qué estado está la obra?",
        answer:
          "Una vez por mes te mando el avance con fotos, lo gastado contra lo presupuestado y, si algo se atrasó, cuánto y por qué.",
      },
    ],
  },
  {
    id: "I2",
    arquetipo: "Es mi primera inversión",
    dolor:
      "Juntaste tus ahorros con mucho esfuerzo. Te da miedo perderlos y no entender lo que firmás.",
    palabra: "Entendé",
    solucion:
      "Antes de que pongas un dólar te explico el contrato, el respaldo y los riesgos. Si algo no te cierra, no entrás.",
    boton: "Es mi caso",
    faqs: [
      {
        question: "¿Cuál es el monto mínimo?",
        answer:
          "Hay operaciones desde USD 20.000. Si tenés menos, te aviso cuando armemos algo que te sirva.",
      },
      {
        question: "¿Qué pasa si no entiendo el contrato?",
        answer:
          "Lo leemos juntos antes de firmar, y podés mostrárselo a tu abogado o contador. Si después de eso no lo entendés, te recomiendo no entrar.",
      },
    ],
  },
  {
    id: "I3",
    arquetipo: "Invierto por un grupo o una empresa",
    dolor:
      "Manejás capital de varios socios o de una empresa. Necesitás operaciones repetibles, con una estructura clara y un responsable que rinda cuentas.",
    palabra: "Escalá",
    solucion:
      "Te propongo un esquema por operación, con respaldo y rendición, para participar en varias por año y no en una sola.",
    boton: "Es mi caso",
    faqs: [
      {
        question: "¿Se puede participar en más de una operación?",
        answer:
          "Sí. Buscamos socios para varias operaciones por año. Cada una tiene su propio contrato, su respaldo y su rendición.",
      },
      {
        question: "¿Puede invertir una sociedad?",
        answer:
          "Sí. El contrato y el mutuo se arman a nombre de quien aporta el capital. Cómo se documenta cada caso lo definen el escribano y el contador de la operación.",
      },
    ],
  },
  {
    id: "I4",
    arquetipo: "Tengo clientes con capital",
    dolor:
      "Sos inmobiliario, arquitecto o contador. Tus clientes te preguntan dónde poner sus dólares y no tenés un producto serio para ofrecerles.",
    palabra: "Acercalos",
    solucion:
      "Traé a tu cliente y te reconocemos la gestión. Yo le explico la operación y le rindo cuentas a él.",
    boton: "Quiero acercar clientes",
    faqs: [
      {
        question: "¿Cómo se reconoce mi gestión?",
        answer:
          "Lo acordamos por escrito antes de que tu cliente invierta, para cada operación. Te lo cuento en la llamada.",
      },
      {
        question: "¿Mi cliente trata conmigo o con ustedes?",
        answer:
          "Con los dos. Vos lo presentás y seguís en contacto; la rendición y el contrato los maneja CIRE directamente con él.",
      },
    ],
  },
];

export const FAQS_GENERALES: Faq[] = [
  {
    question: "¿Cuánto rinde?",
    answer:
      "Depende de cada operación: precio de compra, costo de obra, plazo y precio de venta. Antes de invertir te mando el análisis de una operación concreta con su escenario proyectado, sus supuestos y sus riesgos, y decidís vos. No hay rentabilidad garantizada.",
  },
  {
    question: "¿Qué respalda mi capital?",
    answer:
      "Cada operación se firma con dos documentos: un mutuo a tu nombre que respalda el capital que aportás y un contrato de desarrollo que deja escrito cómo se reparten las utilidades. Los dos se revisan con escribano y contador en cada operación.",
  },
  {
    question: "¿Cuánto dura una operación?",
    answer:
      "Entre 6 y 12 meses según la obra y la venta. Puede estirarse: por eso solo conviene si podés esperar unos meses más sin que te complique.",
  },
  {
    question: "¿Qué pasa si la obra o la venta se estiran?",
    answer:
      "Está previsto en el contrato. En Amenábar tardamos 8 meses en vender: lo contamos entero más abajo, con lo que salió mal.",
  },
  {
    question: "¿Cobran honorarios por adelantado?",
    answer: "No. CIRE gana si la operación gana, con el reparto que queda escrito en el contrato.",
  },
  {
    question: "¿Puedo visitar la obra?",
    answer: "Sí. Antes de invertir y durante la obra. La coordinamos por WhatsApp.",
  },
  {
    question: "¿Esto es una oferta pública?",
    answer:
      "No. Son operaciones privadas, una por una, con un grupo chico de inversores que conocemos personalmente. Nada de esta página es una oferta pública ni un asesoramiento de inversión.",
  },
];

// Opciones del formulario. Los valores viajan tal cual al CRM, que calcula el avatar y el semáforo
// (crm_avatar_inversor, crm_semaforo_inversor). No cambiar los "value" sin cambiar esas funciones.
export const CAPITAL = [
  { value: "Menos de USD 20k", label: "Menos de USD 20.000" },
  { value: "USD 20k - 50k", label: "USD 20.000 a 50.000" },
  { value: "USD 50k - 100k", label: "USD 50.000 a 100.000" },
  { value: "USD 100k - 200k", label: "USD 100.000 a 200.000" },
  { value: "Más de USD 200k", label: "Más de USD 200.000" },
];
export const DISPONIBILIDAD = [
  { value: "Disponible ahora", label: "Ahora" },
  { value: "En menos de 30 días", label: "En menos de 30 días" },
  { value: "En 1 a 3 meses", label: "En 1 a 3 meses" },
  { value: "Todavía no definido", label: "Todavía no lo sé" },
];
export const PLAZO = [
  { value: "12 meses o más", label: "12 meses o más" },
  { value: "6 a 12 meses", label: "Entre 6 y 12 meses" },
  { value: "Menos de 6 meses", label: "Lo necesito antes de 6 meses" },
];
export const ESTIRA = [
  { value: "Lo puedo esperar", label: "Lo puedo esperar" },
  { value: "Me complica pero puedo", label: "Me complica, pero puedo" },
  { value: "No puedo esperar", label: "No podría esperar" },
];
export const CONTRATO = [
  { value: "Sí, sin problema", label: "Sí, sin problema" },
  { value: "Parte sí, parte no", label: "Una parte sí y otra no" },
  { value: "Prefiero conversarlo", label: "Prefiero conversarlo" },
  { value: "No por ahora", label: "No por ahora" },
];
export const DECISION = [
  { value: "Decido solo/a", label: "Yo solo" },
  { value: "Decido con mi pareja/familia", label: "Con mi pareja o familia" },
  { value: "Decido con un socio", label: "Con un socio" },
];

// Lo que el perfil elegido fija en el formulario, para que el CRM asigne el mismo avatar.
export const DECISION_POR_PERFIL: Partial<Record<Perfil["id"], string>> = {
  I3: "Invierto por un grupo, empresa o family office",
  I4: "Soy asesor o inmobiliario y traigo clientes",
};
export const EXPERIENCIA_POR_PERFIL: Partial<Record<Perfil["id"], string>> = {
  I2: "Sin experiencia",
};

// Espejo del semáforo de la base (crm_semaforo_inversor), solo para elegir el mensaje final.
export type Semaforo = "verde" | "amarillo" | "rojo";
export const semaforo = (d: {
  capital: string; disponibilidad: string; plazo: string; estira: string; contrato: string;
}): Semaforo => {
  if (
    d.capital.startsWith("Menos de") ||
    d.plazo.startsWith("Menos de 6") ||
    d.estira === "No puedo esperar" ||
    d.contrato === "No por ahora"
  ) return "rojo";
  if (
    ["Disponible ahora", "En menos de 30 días"].includes(d.disponibilidad) &&
    d.plazo === "12 meses o más" &&
    d.estira === "Lo puedo esperar" &&
    d.contrato === "Sí, sin problema"
  ) return "verde";
  return "amarillo";
};
