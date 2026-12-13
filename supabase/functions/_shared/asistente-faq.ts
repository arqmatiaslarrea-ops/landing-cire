// Banco de preguntas frecuentes del asistente de vendedores (versión 1, 13/12/2026).
// Fuente: preguntas frecuentes publicadas en cireinmobiliaria.com (src/data/faqs.ts y perfiles.ts), diseño del bot v3 (06/12)
// y lo que más se repite en los mensajes directos de @cire_ar. La tabla asis_faq de la base manda: este archivo es
// la copia inicial y el respaldo si la tabla no responde. Para editar una respuesta, cambiala en asis_faq.
// Reglas: voseo, frases cortas, sin precios ni plazos que dependan de la visita, nunca "soy Mati".
import type { Faq } from "./asistente.ts";

export const FAQ_BASE: Faq[] = [
  {
    id: "que_es_cire",
    pregunta: "¿Qué es CIRE? ¿Quiénes son?",
    claves: ["que es cire", "quienes son", "que hacen", "a que se dedican", "son una inmobiliaria", "son inmobiliaria"],
    respuesta: "CIRE compra propiedades en Capital Federal, sobre todo las que tienen alguna complicación: herencias, deudas, mucha obra o apuro por vender. Las compramos como están, hacemos la obra y las volvemos a vender. Compramos con un equipo de inversores, por eso podemos ofertar en dólares.",
  },
  {
    id: "precio_oferta",
    pregunta: "¿Cuánto me pagan? ¿Cuánto vale mi propiedad?",
    claves: ["cuanto (me )?(pagan|pagarian|ofrecen|darian|dan)", "cuanto vale", "cuanto sale", "que precio", "precio", "valor", "tasacion", "tasar", "cotiz"],
    respuesta: "La oferta la hacemos después de ver la propiedad, porque el estado real cambia los números. Te llega por escrito, en dólares y dentro de las 48 horas de la visita. Por eso primero te hago estas preguntas: con eso Mati ya sabe si vale la pena ir a verla.",
  },
  {
    id: "menos_que_mercado",
    pregunta: "¿Pagan menos que el precio de mercado?",
    claves: ["menos que (el )?(mercado|lo que vale)", "precio de mercado", "regalar", "malvender", "por debajo", "muy bajo", "ofertas bajas"],
    respuesta: "Sí, compramos con descuento: asumimos el riesgo, la obra y los trámites, y a cambio te damos rapidez y certeza. Si tu propiedad está en buen estado, con los papeles en orden y podés esperar meses, probablemente te convenga más publicarla.",
  },
  {
    id: "comision",
    pregunta: "¿Cobran comisión?",
    claves: ["comision", "cobran algo", "cuanto cobran", "honorarios", "tengo que pagar algo", "me cobran"],
    respuesta: "No. Somos compradores directos, no intermediarios: de nuestro lado no hay comisión inmobiliaria. El precio que acordamos es el que se paga. Los gastos de escritura e impuestos se reparten como dice la ley y quedan detallados en la oferta.",
  },
  {
    id: "dolares",
    pregunta: "¿Pagan en dólares? ¿Cómo pagan?",
    claves: ["dolar", "dolares", "usd", "en pesos", "forma de pago", "como pagan", "al contado", "contado", "efectivo", "financiad", "cuotas"],
    respuesta: "Sí, la oferta es en dólares y queda por escrito, con el precio, la forma de pago y los plazos. Los detalles de cada operación los vemos en la oferta.",
  },
  {
    id: "plazos",
    pregunta: "¿Cuánto tardan? ¿Cuándo me pagan?",
    claves: ["cuanto (tardan|demora|tiempo)", "en cuanto tiempo", "que tan rapido", "cuando (me )?pagan", "cuando escritur", "plazo"],
    respuesta: "Si el caso aplica, coordinamos la visita y la oferta te llega por escrito dentro de las 48 horas. Lo que más define cuándo se escritura son los papeles: con todo en orden se puede ir rápido. Los tiempos de cada caso los charlás con Mati.",
  },
  {
    id: "visita",
    pregunta: "¿La visita tiene costo? ¿Cómo sigue?",
    claves: ["visita", "vienen a ver", "cuando vienen", "tiene costo", "es gratis", "sin cargo", "como sigue", "proximo paso", "como es el proceso", "como funciona"],
    respuesta: "La visita es sin cargo y sin compromiso. El camino es: estas preguntas, una llamada corta con Mati, la visita si aplica y la oferta escrita dentro de las 48 horas.",
  },
  {
    id: "zonas",
    pregunta: "¿Compran en provincia? ¿En qué barrios?",
    claves: ["provincia", "gba", "conurbano", "zona (norte|sur|oeste)", "fuera de (caba|capital)", "que barrios", "en que zona", "compran en", "la plata", "tigre", "pilar", "quilmes", "moron", "lanus", "avellaneda"],
    respuesta: "Compramos solo en Capital Federal, en la mayoría de los barrios. Fuera de CABA, por ahora no.",
  },
  {
    id: "que_compran",
    pregunta: "¿Qué tipo de propiedades compran?",
    claves: ["que (tipo de )?propiedades", "que compran", "compran (casas|ph|departamentos|deptos|locales|lotes|terrenos)", "compran cualquier"],
    respuesta: "Departamentos, PH y casas en Capital Federal, sobre todo los que el mercado tradicional rechaza: herencias, deudas o embargos, mucha obra o dueños que necesitan vender rápido. Locales y lotes los miramos caso por caso.",
  },
  {
    id: "arreglos",
    pregunta: "¿Tengo que arreglarla antes de vender?",
    claves: ["arreglar", "reparar", "refaccionar", "pintar", "como esta", "en el estado", "mal estado", "humedad", "esta destruid"],
    respuesta: "No. La compramos como está: no te pedimos que pintes ni que arregles humedades o instalaciones. La obra la hacemos nosotros y ya está considerada en la oferta.",
  },
  {
    id: "herencia_declaratoria",
    pregunta: "¿Puedo vender si todavía no hay declaratoria de herederos?",
    claves: ["declaratoria", "sin declaratoria", "sucesion (abierta|sin terminar|en tramite)", "no terminamos la sucesion"],
    respuesta: "Para comprar necesitamos la declaratoria de herederos y que vendan todos los herederos, o una resolución judicial que lo permita. Si todavía no llegaron a esa etapa, igual seguí con las preguntas: Mati te orienta sobre cómo avanzar.",
  },
  {
    id: "herencia_desacuerdo",
    pregunta: "¿Qué pasa si un heredero o dueño no quiere vender?",
    claves: ["(un|uno de los|mi) (hermano|hermana|heredero|socio|ex) no quiere", "no estan (todos )?de acuerdo", "no se ponen de acuerdo", "no quiere vender"],
    respuesta: "Para vender tienen que estar de acuerdo todos los dueños. Muchas veces el desacuerdo es por el precio o por los tiempos, y una oferta concreta, por escrito y en dólares, ayuda a ordenar la charla familiar.",
  },
  {
    id: "deudas_embargo",
    pregunta: "¿Compran con deudas o embargo?",
    claves: ["embarg", "inhibi", "deuda", "debe (expensas|abl)", "expensas atrasadas", "hipoteca", "se descuenta"],
    respuesta: "Sí, analizamos cada caso. En general la operación se arma para cancelar las deudas con parte del precio, así la propiedad se escritura libre. El embargo lo revisan nuestros abogados antes de ofertar.",
  },
  {
    id: "ocupada",
    pregunta: "¿Compran propiedades ocupadas?",
    claves: ["ocupad", "intrus", "usurp", "inquilino que no se va", "no se quiere ir"],
    respuesta: "No compramos propiedades ocupadas por alguien que no se quiere ir. Si la persona se va sin problema o la situación cambia, la miramos.",
  },
  {
    id: "documentos",
    pregunta: "¿Qué papeles necesito?",
    claves: ["papeles", "documentacion", "documentos", "que necesito", "que hace falta", "escritura"],
    respuesta: "Lo básico es la escritura, el DNI de todos los titulares y las últimas boletas de ABL, AySA y expensas. Si es una herencia, la declaratoria de herederos. Si falta algo, no frena la primera charla: Mati te dice qué pedir y dónde.",
  },
  {
    id: "familiar",
    pregunta: "¿Puedo consultar yo por la casa de mis padres?",
    claves: ["mis (padres|viejos|abuelos)", "de mi (mama|papa|madre|padre|abuela|abuelo)", "no esta a mi nombre", "consultar por un familiar"],
    respuesta: "Sí, podés consultar vos. Para vender tienen que firmar los titulares, así que si el caso avanza vemos cómo sumarlos. Para esta primera charla no hace falta que estén.",
  },
  {
    id: "publicada_no_vende",
    pregunta: "La tengo publicada hace meses y no se vende",
    claves: ["no se vende", "no la venden", "no llegan ofertas", "hace (meses|un ano) (que )?(esta )?publicada", "nadie (la )?(llama|consulta)"],
    respuesta: "Te damos dos caminos: te la compramos nosotros o la vendemos con pauta y video, en exclusiva. En la visita miramos la propiedad, el precio y cómo se está mostrando, y elegís lo que más te sirva.",
  },
  {
    id: "inmobiliaria_comision",
    pregunta: "Soy inmobiliaria: ¿respetan mi comisión?",
    claves: ["soy (inmobiliaria|corredor|martillero|colega|broker)", "respetan (mi|la) comision", "comision (compartida|del colega)", "les acerco", "tengo un cliente"],
    respuesta: "Sí. Si nos traés la propiedad de un cliente, respetamos tu comisión y lo dejamos claro desde la primera charla. No necesitás exclusiva, pero sí que el dueño esté al tanto y quiera vender.",
  },
  {
    id: "confianza",
    pregunta: "¿Cómo sé que es serio? ¿No es una estafa?",
    claves: ["estafa", "es serio", "es real", "confiar", "chanta", "truch", "verso", "son reales"],
    respuesta: "Entiendo la duda. Para analizar o visitar tu propiedad no te vamos a pedir plata. Todo lo que acordemos queda por escrito y se firma en escribanía. Nuestros canales son @cire_ar y cireinmobiliaria.com.",
  },
  {
    id: "es_bot",
    pregunta: "¿Sos un bot? ¿Sos Mati?",
    claves: ["sos (un )?(bot|robot|maquina|ia|inteligencia)", "es (un )?(bot|automatico)", "sos mati", "sos matias", "hablo con (una )?persona"],
    respuesta: "Soy el asistente automático de CIRE, no Mati. Mati ve todo lo que charlamos y, si tu caso aplica, te escribe él.",
  },
  {
    id: "alquiler",
    pregunta: "¿Alquilan? ¿Puedo alquilar?",
    claves: ["alquil", "alquiler"],
    respuesta: "No, no alquilamos: compramos y vendemos propiedades.",
  },
];
