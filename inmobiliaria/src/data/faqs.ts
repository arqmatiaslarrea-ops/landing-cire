// Fuente única de las preguntas frecuentes de cireinmobiliaria.com.
// La usan FAQSection (lo que se ve) y vite.config.ts (HTML inicial para buscadores e IAs).
// Respuestas con contenido legal o de plazos: a validar con profesional matriculado antes de publicar.

export type Faq = { question: string; answer: string };

export const faqs: Faq[] = [
  {
    question: "¿CIRE paga menos que el precio de mercado por mi propiedad?",
    answer:
      "Sí. CIRE compra con descuento sobre el valor de mercado porque asume el riesgo, los problemas legales, la obra y la gestión que el propietario no quiere o no puede resolver. No prometemos el precio máximo: ofrecemos una salida rápida, segura y sin comisión. Si tu propiedad está en buen estado y podés esperar meses para vender, una inmobiliaria tradicional probablemente te convenga más.",
  },
  {
    question: "¿Cómo calcula CIRE la oferta de compra?",
    answer:
      "Empezamos por el final. Primero estimamos en cuánto se puede vender la propiedad una vez resuelta, después calculamos el costo de la obra, los trámites y el tiempo que lleva, y recién ahí sale el precio máximo que podemos pagar. Por eso la oferta se hace después de visitar la propiedad: el estado real cambia los números.",
  },
  {
    question: "¿Qué tipo de propiedades compra CIRE en Capital Federal?",
    answer:
      "CIRE compra departamentos, PH y casas en Capital Federal (CABA) que tienen un problema real: herencias o sucesiones sin cerrar, conflictos entre herederos, deterioro o mucha obra pendiente, deudas de expensas, servicios o impuestos, o usufructos. No compramos propiedades en perfecto estado ni fuera de CABA.",
  },
  {
    question: "¿Cuánto tarda vender una propiedad a CIRE?",
    answer:
      "En 48 horas hábiles te decimos si tu caso nos interesa. Si aplica, coordinamos una visita y en las 48 horas siguientes tenés una oferta concreta. Desde que aceptás la oferta, la operación se cierra en 90 días o menos cuando la documentación permite escriturar. Si hay una sucesión abierta u otro trámite pendiente, el plazo depende de cómo avance.",
  },
  {
    question: "¿CIRE cobra comisión inmobiliaria?",
    answer:
      "No. CIRE es comprador directo, no intermediario: no hay comisión inmobiliaria ni costos ocultos de nuestra parte. El precio que acordamos es el que recibís. Los gastos de escritura y los impuestos de la operación se reparten según lo que establece la ley y se detallan en la oferta.",
  },
  {
    question: "¿Compran propiedades con deudas o embargos?",
    answer:
      "Sí, analizamos cada caso. Podemos comprar propiedades con deudas de expensas, servicios o impuestos y estructurar la operación para cancelarlas con parte del precio. Los embargos judiciales también se analizan caso por caso: antes de hacer una oferta revisamos la situación con asesoramiento legal para confirmar que la compra se puede escriturar.",
  },
  {
    question: "¿Tengo que hacer reparaciones antes de vender?",
    answer:
      "No. CIRE compra la propiedad como está. No te pedimos que pintes, arregles humedades ni actualices la instalación eléctrica: la obra la hacemos nosotros después de comprar y ya está considerada en la oferta.",
  },
  {
    question: "¿Se puede vender una propiedad heredada si los herederos no se ponen de acuerdo?",
    answer:
      "Depende del caso. Para vender la propiedad completa hace falta, en general, la conformidad de todos los herederos o una resolución judicial. Cuando no hay acuerdo, CIRE analiza alternativas según la situación, por ejemplo la compra de la parte de uno o más herederos. Cada caso se revisa con un abogado antes de hacer una oferta.",
  },
  {
    question: "¿En qué barrios de CABA compra CIRE?",
    answer:
      "CIRE compra en la mayoría de los barrios de Capital Federal, pero no en todos: los barrios con muy bajo potencial de reventa pueden quedar afuera. Completá el formulario con la dirección y en 48 horas hábiles te confirmamos si tu zona aplica.",
  },
];
