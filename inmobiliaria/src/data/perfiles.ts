// Los perfiles de vendedor de CIRE (ángulos de la pauta: HERENCIA, ARREGLO, EMBARGO, 48HS) más uno informativo
// sobre documentación (PAPELES), que reemplaza a "Es la casa de mis viejos" (Mati, 06/12: los dolores se repetían).
// 13/12: se suman el vendedor frustrado (A5: publicada sin ofertas o inversión que no funcionó) y la inmobiliaria
// o colega que trae la propiedad de un cliente (A6). "Es mi caso" en A6 marca en la ficha que carga una inmobiliaria.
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
  documentos?: string[]; // solo el perfil de documentación: checklist en lugar de las preguntas
  boton?: string;        // texto del botón si no es "Es mi caso"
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
    id: "documentacion",
    angulo: "PAPELES",
    arquetipo: "¿Qué documentación necesito?",
    dolor: "No sabés qué papeles pedir, dónde están ni si te falta algo. Y no querés perder tiempo con una venta que después se traba en la escribanía.",
    palabra: "Ordenamos",
    solucion: "Revisamos tus papeles en la primera conversación y te decimos qué falta y dónde pedirlo.",
    documentos: [
      "Escritura o título de propiedad",
      "DNI de todos los titulares (y de los cónyuges, si corresponde)",
      "Si es una herencia: declaratoria de herederos",
      "Boletas de ABL, AySA y, si tiene, expensas",
      "Si es departamento o PH: reglamento de copropiedad",
      "Si tiene embargo o hipoteca: los datos del expediente o del banco",
    ],
    faqs: [
      {
        question: "¿Qué documentos necesito para vender mi propiedad?",
        answer:
          "Lo básico es la escritura (o título de propiedad), el DNI de todos los titulares y las últimas boletas de ABL, AySA y expensas. Si es una herencia, la declaratoria de herederos; si es departamento o PH, el reglamento de copropiedad; si tiene embargo o hipoteca, los datos del expediente o del banco. Cada caso puede pedir algo más: lo revisamos en la primera conversación.",
      },
      {
        question: "¿Qué pasa si no encuentro la escritura?",
        answer:
          "No frena la primera conversación. Con la dirección y los datos de los titulares se puede pedir información en el Registro de la Propiedad o una copia en la escribanía que la hizo. Te decimos qué pedir y dónde.",
      },
      {
        question: "¿Puedo empezar yo la venta de la casa de mis padres?",
        answer:
          "Sí, podés hacer la consulta vos. Para vender tienen que firmar los titulares, así que en la llamada vemos cómo sumarlos y qué documentación hace falta. En la primera conversación no hace falta que estén; si el caso avanza, sí.",
      },
    ],
  },
  {
    id: "deterioro",
    angulo: "ARREGLO",
    arquetipo: "Necesita mucha obra",
    dolor: "Humedad, instalaciones viejas, deterioro. Te piden que la arregles antes de vender o que bajes el precio, y no tenés ni el tiempo ni la plata.",
    palabra: "Remodelamos",
    solucion: "La compramos como está y la obra la hacemos nosotros. Somos arquitectos: presupuestamos la obra completa y no descontamos defecto por defecto.",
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
    solucion: "Te decimos rápido si podemos comprar. La oferta llega 48 horas después de la visita y, con los papeles en orden, podemos escriturar en menos de 30 días.",
    faqs: [
      {
        question: "¿Cuánto tarda vender una propiedad a CIRE?",
        answer:
          "Arrancamos por WhatsApp o con una llamada. Si el caso aplica, coordinamos la visita y, si la propiedad cumple nuestro criterio, la oferta llega por escrito y en dólares 48 horas después. Podemos escriturar en menos de 30 días, pero solo si la documentación está ordenada y el caso lo amerita. El plazo estándar es de 90 días desde que aceptás la oferta: es el tiempo que necesitamos para fondear la compra.",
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
  {
    id: "frustrado",
    angulo: "NOSEVENDE",
    arquetipo: "Está publicada y no se vende",
    dolor: "Lleva meses publicada y no llegan ofertas, o llegan muy bajas. Cada uno te da una opinión distinta sobre el precio. O fue una inversión que no funcionó y ya te cansaste.",
    palabra: "Elegís",
    solucion: "Te damos dos caminos: te la compramos o la vendemos con pauta y video, en exclusiva. En la visita los evaluamos con vos y elegís.",
    faqs: [
      {
        question: "Mi propiedad lleva meses publicada y no se vende: ¿qué puedo hacer?",
        answer:
          "Te proponemos dos caminos. Uno: te la compramos nosotros, con una oferta por escrito y en dólares 48 horas después de la visita. Dos: la vendemos con pauta publicitaria y video, en exclusiva. En la visita miramos la propiedad, el precio y cómo se está mostrando, y elegís el camino que más te sirva.",
      },
      {
        question: "Compré para invertir y no me funcionó: ¿me la compran?",
        answer:
          "La analizamos como cualquier otra: departamentos, PH y casas en CABA. Si los números de la inversión no cerraron, podemos comprarla como está o venderla con pauta y video en exclusiva. Lo vemos en la visita y la oferta escrita en dólares sale 48 horas después.",
      },
      {
        question: "¿Por qué no llegan ofertas por mi propiedad?",
        answer:
          "Casi siempre es una mezcla de precio, estado y cómo se muestra. En los portales tu propiedad compite con cientos parecidas y, si el precio o el estado no acompañan, nadie llama. En la visita te decimos lo que vemos, con criterio de arquitectos, y qué camino tiene más sentido: venderla con pauta y video o que te la compremos.",
      },
    ],
  },
  {
    id: "inmobiliaria",
    angulo: "COLEGA",
    arquetipo: "Soy inmobiliaria o corredor",
    dolor: "Tenés una propiedad que no rota o un propietario que necesita vender rápido, y tus compradores no la toman.",
    palabra: "Respondemos",
    solucion: "Somos comprador directo: te decimos rápido si podemos comprar y respetamos tu comisión. Si aplica, coordinamos la visita con vos.",
    boton: "Traigo una propiedad",
    faqs: [
      {
        question: "Soy inmobiliaria: ¿respetan mi comisión?",
        answer:
          "Sí. Si nos traés la propiedad de un cliente, respetamos tu comisión. Lo hablamos desde la primera conversación para que quede claro para todos.",
      },
      {
        question: "¿Qué propiedades les puedo acercar?",
        answer:
          "Departamentos, PH y casas en CABA, sobre todo los que no rotan: herencias, deudas o embargos, mucha obra o dueños que necesitan vender rápido. Embargadas sí; ocupadas, no. Fuera de CABA no compramos. La oferta escrita en dólares sale 48 horas después de la visita.",
      },
      {
        question: "¿Necesito exclusiva o autorización del dueño?",
        answer:
          "No necesitás exclusiva para acercarnos la propiedad. Sí necesitamos que el dueño esté al tanto y quiera vender: en la ficha te preguntamos si tenés su autorización. Para firmar tienen que estar todos los titulares.",
      },
    ],
  },
];
