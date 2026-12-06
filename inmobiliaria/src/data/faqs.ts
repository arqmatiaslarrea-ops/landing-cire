// Fuente única de las preguntas frecuentes de cireinmobiliaria.com.
// La usan FAQSection (lo que se ve) y vite.config.ts (HTML inicial para buscadores e IAs).
// Respuestas con contenido legal o de plazos: a validar con profesional matriculado antes de publicar.

export type Faq = { question: string; answer: string };

export const faqs: Faq[] = [
  {
    question: "¿CIRE paga menos que el precio de mercado por mi propiedad?",
    answer:
      "Sí. CIRE compra con descuento sobre el valor de mercado porque asume el riesgo, los problemas legales, la obra y la gestión que el propietario no quiere o no puede resolver. No prometemos el precio máximo: ofrecemos una salida rápida, segura y sin comisión. Si tu propiedad está en buen estado y podés esperar meses para vender, una venta tradicional probablemente te convenga más.",
  },
  {
    question: "¿Cómo calcula CIRE la oferta de compra?",
    answer:
      "Empezamos por el final. Primero estimamos en cuánto se puede vender la propiedad una vez resuelta; después calculamos el costo de la obra, los trámites y el tiempo que lleva, y recién ahí sale el precio que podemos pagar. Por eso la oferta se hace después de visitar la propiedad: el estado real cambia los números. Como somos arquitectos, no descontamos defecto por defecto: presupuestamos la obra completa.",
  },
  {
    question: "¿Cuánto tarda vender una propiedad a CIRE?",
    answer:
      "Completás la ficha en tres minutos y por WhatsApp te respondemos en el momento. Después de una llamada corta coordinamos la visita y, si la propiedad cumple nuestro criterio de compra, tenés la oferta por escrito y en dólares dentro de las 48 horas posteriores a la visita. Desde que la aceptás, el cierre es en 90 días o menos con la documentación en regla. Si hay una sucesión sin declaratoria u otro trámite abierto, el plazo depende de cómo avance.",
  },
  {
    question: "¿Qué tipo de propiedades compra CIRE en Capital Federal?",
    answer:
      "CIRE compra departamentos, PH y casas en la Ciudad de Buenos Aires (CABA) que tienen un problema real: herencias o sucesiones, herederos que no se ponen de acuerdo, mucha obra pendiente, deudas de expensas, impuestos o servicios, embargos o urgencia de venta. No compramos propiedades fuera de CABA ni propiedades ocupadas.",
  },
  {
    question: "¿CIRE cobra comisión inmobiliaria?",
    answer:
      "No. CIRE es comprador directo, no intermediario: no hay comisión inmobiliaria de nuestra parte. El precio que acordamos es el que se paga. Los gastos de escritura y los impuestos de la operación se reparten según lo que establece la ley y se detallan en la oferta.",
  },
  {
    question: "¿Compran propiedades con deudas o embargos?",
    answer:
      "Sí, analizamos cada caso. Podemos comprar propiedades con deudas de expensas, ABL o servicios y estructurar la operación para cancelarlas con parte del precio. También compramos propiedades embargadas: antes de ofertar, nuestro equipo de abogados revisa la situación para confirmar que la compra se puede escriturar. Lo que no compramos son propiedades ocupadas.",
  },
  {
    question: "¿Puedo vender una propiedad heredada si todavía no hay declaratoria de herederos?",
    answer:
      "Para comprar necesitamos que la sucesión tenga declaratoria de herederos y que vendan todos los herederos, o que haya una resolución judicial que lo permita. Si la sucesión todavía no llegó a esa etapa, igual podés dejarnos tus datos: te orientamos sobre cómo avanzar y, cuando esté la declaratoria, analizamos la compra. Cada caso se revisa con un abogado antes de hacer una oferta.",
  },
  {
    question: "¿Puedo empezar la venta de la casa de mis padres?",
    answer:
      "Sí, podés hacer la consulta vos. Para vender tienen que firmar los titulares, así que en la llamada vemos cómo sumarlos a la conversación y qué documentación hace falta. Es un caso que vemos seguido: hijos que se ocupan de la propiedad de sus padres porque necesita obra, tiene deudas o ya no la pueden mantener.",
  },
  {
    question: "¿Tengo que hacer reparaciones antes de vender?",
    answer:
      "No. CIRE compra la propiedad como está. No te pedimos que pintes, arregles humedades ni actualices la instalación eléctrica: la obra la hacemos nosotros después de comprar y ya está considerada en la oferta.",
  },
  {
    question: "¿En qué barrios de CABA compra CIRE?",
    answer:
      "CIRE compra en la mayoría de los barrios de la Ciudad de Buenos Aires, pero no en todos: los barrios con muy bajo potencial de reventa pueden quedar afuera. Completá la ficha con la dirección y te confirmamos si tu zona aplica.",
  },
];
