// Los cinco perfiles de vendedor de CIRE (los mismos ángulos de la pauta: HERENCIA, CASA, ARREGLO, EMBARGO, 48HS).
// Cada perfil: con qué se identifica la persona, su dolor en sus palabras, la respuesta en una palabra
// y las preguntas que más se repiten. Las dos primeras de cada perfil se muestran al lado de su título;
// todas van a la sección de preguntas frecuentes y al JSON-LD.
// Respuestas con contenido legal, fiscal o de plazos: a validar con profesional matriculado antes de publicar.

import type { Faq } from "./faqs";

export type Perfil = {
  id: string;          // valor que precarga la ficha
  angulo: string;      // código de ángulo de la pauta
  arquetipo: string;   // título con el que se identifica
  dolor: string;       // lo que le pasa, en sus palabras
  palabra: string;     // la respuesta de CIRE en una palabra
  solucion: string;    // qué hacemos, en una frase
  faqs: Faq[];
};

export const PERFILES: Perfil[] = [
  {
    id: "herencia",
    angulo: "HERENCIA",
    arquetipo: "Heredé una propiedad",
    dolor: "La sucesión no avanza, los hermanos no se ponen de acuerdo y las expensas y el ABL siguen corriendo mientras nadie decide.",
    palabra: "Destrabamos",
    solucion: "Compramos la propiedad heredada como está y nuestro equipo de abogados acompaña la parte legal para que la venta salga.",
    faqs: [
      {
        question: "¿Puedo vender una propiedad heredada si todavía no hay declaratoria de herederos?",
        answer:
          "Para comprar necesitamos que la sucesión tenga declaratoria de herederos y que vendan todos los herederos, o una resolución judicial que lo permita. Si todavía no llegaron a esa etapa, igual podés dejarnos tus datos: te orientamos sobre cómo avanzar y, cuando esté la declaratoria, analizamos la compra.",
      },
      {
        question: "¿Qué pasa si uno de los herederos no quiere vender?",
        answer:
          "Para vender tienen que estar de acuerdo todos los herederos. Muchas veces el desacuerdo es por el precio o por los tiempos: una oferta concreta, por escrito y en dólares, ayuda a ordenar la conversación familiar. Si no hay acuerdo, nuestros abogados te explican qué opciones existen. Cada caso se revisa con un profesional antes de ofertar.",
      },
      {
        question: "¿Quién paga los gastos de la sucesión?",
        answer:
          "Depende de cada caso y de cómo se arme la operación. En algunas compras los gastos pendientes se cancelan con parte del precio. Lo vemos en la llamada y queda detallado por escrito en la oferta.",
      },
    ],
  },
  {
    id: "familia",
    angulo: "CASA",
    arquetipo: "Es la casa de mis viejos",
    dolor: "Ya no la pueden mantener, necesita obra o tiene deudas, y sos vos el que se está ocupando sin saber por dónde empezar.",
    palabra: "Acompañamos",
    solucion: "Podés hacer la consulta vos. Te decimos si podemos comprar y cómo sumar a tus padres cuando haga falta, sin apurar a nadie.",
    faqs: [
      {
        question: "¿Puedo empezar yo la venta de la casa de mis padres?",
        answer:
          "Sí, podés hacer la consulta vos. Para vender tienen que firmar los titulares, así que en la llamada vemos cómo sumarlos a la conversación y qué documentación hace falta. Es un caso que vemos seguido: hijos que se ocupan de la propiedad de sus padres porque necesita obra, tiene deudas o ya no la pueden mantener.",
      },
      {
        question: "¿Mis padres tienen que estar en la llamada?",
        answer:
          "En la primera conversación no hace falta. Si el caso avanza, sí: los titulares tienen que estar de acuerdo y firmar. Te recomendamos que en la llamada estén todos los que deciden, así no hay que repetir la información.",
      },
      {
        question: "¿Se puede acordar una fecha de entrega más adelante?",
        answer:
          "La fecha de entrega se acuerda en la oferta, junto con el precio y los plazos de pago. Si tus padres necesitan tiempo para mudarse, lo planteamos desde la primera llamada para que quede por escrito.",
      },
    ],
  },
  {
    id: "deterioro",
    angulo: "ARREGLO",
    arquetipo: "Necesita mucha obra",
    dolor: "Humedad, instalaciones viejas, deterioro. Te piden que la arregles antes de vender o que bajes el precio, y no tenés ni el tiempo ni la plata.",
    palabra: "Así",
    solucion: "La compramos así, como está. Somos arquitectos: presupuestamos la obra completa y no descontamos defecto por defecto.",
    faqs: [
      {
        question: "¿Tengo que hacer reparaciones antes de vender?",
        answer:
          "No. CIRE compra la propiedad como está. No te pedimos que pintes, arregles humedades ni actualices la instalación eléctrica: la obra la hacemos nosotros después de comprar y ya está considerada en la oferta.",
      },
      {
        question: "¿Cómo calculan la oferta si la propiedad está en mal estado?",
        answer:
          "Empezamos por el final: estimamos en cuánto se puede vender una vez reciclada, calculamos la obra, los trámites y el tiempo, y de ahí sale el precio que podemos pagar. Por eso la oferta se hace después de visitarla: el estado real cambia los números.",
      },
      {
        question: "¿Compran propiedades con problemas estructurales?",
        answer:
          "Los analizamos. En la visita miramos el estado con criterio de arquitecto y, si hace falta, sumamos un calculista. Hay casos que compramos y otros en los que te vamos a decir que no, con el motivo.",
      },
    ],
  },
  {
    id: "legal",
    angulo: "EMBARGO",
    arquetipo: "Tiene deudas o un embargo",
    dolor: "Expensas atrasadas, ABL, servicios o un embargo que traba la escritura. Ninguna inmobiliaria quiere tomarla y la deuda crece.",
    palabra: "Resolvemos",
    solucion: "Analizamos la deuda con nuestros abogados y armamos la operación para cancelarla con parte del precio, cuando el caso lo permite.",
    faqs: [
      {
        question: "¿Compran propiedades embargadas?",
        answer:
          "Sí, analizamos cada caso. Antes de ofertar, nuestro equipo de abogados revisa el embargo para confirmar que la compra se puede escriturar y cómo se levanta. Lo que no compramos son propiedades ocupadas.",
      },
      {
        question: "¿La deuda de expensas o ABL se descuenta del precio?",
        answer:
          "En general la operación se arma para cancelar las deudas con parte del precio, así la propiedad se escritura libre. El detalle queda por escrito en la oferta.",
      },
      {
        question: "¿Y si la propiedad está ocupada?",
        answer:
          "No compramos propiedades ocupadas. Si la situación cambia, volvé a escribirnos y la miramos.",
      },
    ],
  },
  {
    id: "urgencia",
    angulo: "48HS",
    arquetipo: "Necesito vender rápido",
    dolor: "Una mudanza, un divorcio, una deuda o una oportunidad que no espera. Una venta tradicional puede llevar meses sin fecha cierta.",
    palabra: "Rapidez",
    solucion: "Te decimos rápido si podemos comprar. Si cumple nuestro criterio, la oferta llega 48 horas después de la visita.",
    faqs: [
      {
        question: "¿Cuánto tarda vender una propiedad a CIRE?",
        answer:
          "Arrancamos por WhatsApp o con una llamada. Si el caso aplica, coordinamos la visita y, si la propiedad cumple nuestro criterio, la oferta llega por escrito y en dólares 48 horas después. Desde que la aceptás, el cierre es en 90 días o menos con la documentación en regla.",
      },
      {
        question: "¿CIRE paga menos que el precio de mercado?",
        answer:
          "Sí. Compramos con descuento porque asumimos el riesgo, la obra y la gestión, y porque damos rapidez y certeza. Si tu propiedad está en buen estado y podés esperar meses, una venta tradicional probablemente te convenga más.",
      },
      {
        question: "¿Pagan en dólares?",
        answer:
          "Sí, la oferta es en dólares y queda por escrito, con el precio, la forma de pago y los plazos.",
      },
    ],
  },
];
