// Contenido de las guías de cireinversores.com/guias/ (fuente única: de acá salen el HTML estático,
// el JSON-LD, llms.txt y llms-full.txt). Castellano rioplatense, con voseo, sin guiones como puntuación
// y sin emojis.
// Marcas dentro del texto:
//   [[clave]]          cita una fuente de fuentes.mjs
//   **texto**          negrita
//   {{slug|texto}}     enlace a otra guía (/guias/slug/)
// Lo que se dice de CIRE sale solo de la landing (src/data/inversores.ts y src/components, 13/12/2026):
// ticket desde USD 20.000, plazo estimado de 6 a 12 meses, rendición mensual, sin honorarios por adelantado,
// mutuo a nombre del inversor más contrato de desarrollo, revisados con escribano y contador, operaciones
// privadas que no son oferta pública. Regla dura: sin promesas de rentabilidad ni garantías. Se habla de
// "rentabilidad estimada", "escenario proyectado", "supuestos" y "riesgo asumido". Sin costos, resultados
// ni historia de venta de Amenábar: solo como obra mostrada.

export const ACTUALIZADO = "2026-12-13";

export const GUIAS = [
  // ---------------------------------------------------------------- 1
  {
    slug: "que-es-fix-and-flip",
    titulo: "Qué es el Fix & Flip y cómo funciona en la Ciudad de Buenos Aires",
    tituloCorto: "Qué es el Fix & Flip",
    metaTitulo: "Qué es el Fix & Flip (flipping inmobiliario) y cómo funciona en CABA",
    descripcion:
      "El Fix & Flip consiste en comprar una propiedad por debajo de su valor de mercado, reformarla y venderla a un comprador final. Cómo funciona en CABA, de dónde sale el margen y qué riesgos tiene.",
    resumen: "Comprar por debajo del mercado, reformar y vender: de dónde sale el margen y qué lo pone en riesgo.",
    whatsapp: "Hola Mati, leí la guía sobre qué es el Fix & Flip y quiero saber cómo invertir con CIRE.",
    respuesta: [
      "El Fix & Flip (o flipping inmobiliario) es comprar una propiedad por debajo de su valor de mercado, reformarla y venderla terminada a un comprador final. El resultado sale de la diferencia entre el precio de venta y la suma de compra, obra, gastos y tiempo.",
      "En CABA suele hacerse con propiedades con problemas (sucesiones, deudas, deterioro o urgencia de venta), porque ahí está el descuento. Una operación típica de CIRE tiene un plazo estimado de 6 a 12 meses y no tiene rentabilidad garantizada [[cire]].",
    ],
    secciones: [
      {
        h2: "¿Cómo funciona una operación de Fix & Flip, paso a paso?",
        p: [
          "Una operación tiene cuatro etapas. **Compra**: se elige una propiedad que se puede comprar por debajo de su valor de mercado y se hace el análisis de números antes de decidir. **Obra**: se proyecta y se dirige la reforma. **Venta**: se ofrece el producto terminado a un comprador final. **Reparto**: se devuelve el capital y se reparten las utilidades según lo que dice el contrato [[cire]].",
          "Así lo hacemos en CIRE: el proyecto y la dirección de obra son propios, con supervisión diaria en obra y cada decisión revisada por un arquitecto. Lo detallamos en {{como-invertir-con-cire|cómo invertir con CIRE, paso a paso}}.",
        ],
      },
      {
        h2: "¿De dónde sale la ganancia en un flip?",
        p: [
          "De tres lugares: comprar por debajo del valor de mercado, reformar con criterio (gastar en lo que el comprador valora y no en lo que no) y vender a un precio coherente con propiedades comparables ya reformadas. De los tres, el que más pesa es la compra: \"No hay obra que te salve de una mala compra\", como lo dije en iProfesional [[iprofesional]].",
          "Por eso en CIRE hacemos ofertas agresivas todas las semanas y muchas veces nos dicen que no. Compramos solo cuando el número deja margen para la obra, la venta y los imprevistos [[cire]].",
        ],
      },
      {
        h2: "¿Por qué el Fix & Flip en CABA se hace con propiedades con problemas?",
        p: [
          "Porque una propiedad en buen estado y con papeles en orden se vende cerca del precio de mercado: no deja descuento. Las propiedades con sucesiones, embargos, deudas, deterioro u obra parada, o dueños con urgencia, sí lo dejan, porque pocos compradores saben resolver lo legal y lo técnico a la vez. Lo explicamos en {{propiedades-en-distress|qué es una propiedad en distress}}.",
        ],
      },
      {
        h2: "¿Qué no es el Fix & Flip?",
        p: [
          "No es una renta mensual: el capital queda invertido hasta que se vende y no se cobra un alquiler en el medio. No es una inversión con rentabilidad garantizada: cada operación tiene un escenario proyectado, con supuestos que pueden no cumplirse. Y no es líquida: el capital no se puede retirar a mitad de obra [[cire]]. Si buscás renta mensual, lo tuyo es comprar para alquilar; lo comparamos en {{fix-and-flip-vs-alquiler-vs-plazo-fijo|Fix & Flip, alquiler o plazo fijo}}.",
        ],
      },
    ],
    bloque: {
      tipo: "checklist",
      h2: "Checklist: ¿el Fix & Flip encaja con vos?",
      intro: "Si respondés que no a alguna de estas, probablemente no sea tu inversión.",
      items: [
        "Tenés al menos USD 20.000 que no vas a necesitar en los próximos 12 meses.",
        "Podés esperar unos meses más si la obra o la venta se estiran, sin que te complique.",
        "No necesitás una renta mensual: te sirve cobrar al final de la operación.",
        "Entendés que el resultado es un escenario proyectado y no una rentabilidad garantizada.",
        "Vas a leer el contrato y el mutuo antes de firmar, y podés mostrárselos a tu abogado o contador.",
      ],
    },
    faqs: [
      {
        q: "¿Qué significa Fix & Flip?",
        a: "Es una expresión en inglés que significa arreglar y vender. En la Argentina también se lo llama flipping inmobiliario: comprar una propiedad por debajo de su valor de mercado, reformarla y venderla a un comprador final.",
      },
      {
        q: "¿Cuánto dura una operación de Fix & Flip?",
        a: "En CIRE, el plazo estimado es de 6 a 12 meses según la obra y la venta. Puede estirarse, por eso conviene invertir solo capital que puedas esperar unos meses más.",
      },
      {
        q: "¿Cuánto rinde el Fix & Flip?",
        a: "Depende de cada operación: precio de compra, costo de obra, plazo y precio de venta. En CIRE, antes de invertir recibís el análisis de una operación concreta con su escenario proyectado, sus supuestos y sus riesgos. No hay rentabilidad garantizada.",
      },
      {
        q: "¿Es lo mismo que comprar para alquilar?",
        a: "No. Comprar para alquilar busca una renta mensual y conservar la propiedad. El Fix & Flip busca una ganancia al vender, en un plazo de meses, y no paga renta en el medio.",
      },
      {
        q: "¿Hace falta saber de obra para invertir en Fix & Flip?",
        a: "No, si invertís con un operador que se encargue de la compra, la obra y la venta. En CIRE vos aportás el capital y recibís cada mes el avance con fotos y lo gastado contra lo presupuestado.",
      },
    ],
    relacionadas: ["como-invertir-con-cire", "como-evaluar-una-operacion", "riesgos-fix-and-flip"],
  },

  // ---------------------------------------------------------------- 2
  {
    slug: "como-invertir-con-cire",
    titulo: "Cómo invertir en Fix & Flip con CIRE: el proceso, paso a paso",
    tituloCorto: "Cómo invertir con CIRE",
    metaTitulo: "Cómo invertir en Fix & Flip en CABA con CIRE: el proceso paso a paso",
    descripcion:
      "Qué pasa desde que completás la ficha hasta que se devuelve el capital: llamada, análisis de la operación, mutuo y contrato de desarrollo, rendición mensual, venta y reparto.",
    resumen: "De la primera llamada al reparto: qué firmás, cuándo transferís y qué recibís cada mes.",
    whatsapp: "Hola Mati, leí la guía del proceso para invertir con CIRE y quiero empezar.",
    respuesta: [
      "Para invertir con CIRE completás una ficha corta, tenés una llamada directa con el Arq. Matías Larrea y recibís el análisis de una operación concreta, con su escenario proyectado, supuestos y riesgos. Si decidís entrar, firmás un mutuo a tu nombre y un contrato de desarrollo antes de transferir.",
      "Durante la obra recibís una rendición mensual con fotos y lo gastado contra lo presupuestado. Al vender, se devuelve el capital y se reparten las utilidades como dice el contrato [[cire]].",
    ],
    secciones: [
      {
        h2: "¿Cuáles son los pasos para invertir?",
        lista: [
          "**Ficha.** Completás la ficha de la web en 2 minutos: capital, cuándo lo tenés disponible, plazo y cómo decidís.",
          "**Llamada.** Una llamada de unos 15 minutos conmigo, no con un call center ni con un asesor comercial. Te cuento también lo que puede salir mal.",
          "**Análisis.** Te mando el análisis de una operación concreta: precio de compra, costo de obra, plazo, precio de venta proyectado, supuestos y riesgos. Si querés, visitás la propiedad.",
          "**Firma.** Firmás el mutuo a tu nombre y el contrato de desarrollo. Se revisan con escribano y contador, y los podés mostrar a tu abogado. Recién después transferís.",
          "**Obra.** Cada mes recibís el avance con fotos, lo gastado contra lo presupuestado y, si algo se atrasó, cuánto y por qué.",
          "**Venta y reparto.** Se vende a un comprador final, se devuelve el capital y se reparten las utilidades según el contrato.",
        ],
        p: ["Todo esto sale de cómo trabajamos en cada operación [[cire]]. Los documentos los explicamos en {{contrato-de-mutuo|qué es un contrato de mutuo}}."],
      },
      {
        h2: "¿Cuánto tiempo me tengo que dedicar?",
        p: [
          "Poco: la llamada, leer el análisis y firmar. Después recibís la rendición mensual. Si querés visitar la obra, antes de invertir o durante, la coordinamos por WhatsApp [[cire]].",
        ],
      },
      {
        h2: "¿Qué cobra CIRE?",
        p: [
          "No cobramos honorarios por adelantado ni por entrar. CIRE gana si la operación gana, con el reparto que queda escrito en el contrato de desarrollo [[cire]].",
        ],
      },
      {
        h2: "¿Quién opera el capital?",
        p: [
          "Lo opera el Arq. Matías Larrea, fundador de CIRE: negocia la compra, arma la estructura con los inversores y dirige el proyecto, con supervisión de obra en el día a día. Tiene posgrado en desarrollo inmobiliario, levantó cerca de USD 1 millón de inversores en menos de dos años y es miembro de la Cámara Argentina de Flipping Inmobiliario (CAFI), donde integra la comisión revisora de cuentas desde su fundación [[cire]] [[cafi]].",
        ],
      },
    ],
    bloque: {
      tipo: "checklist",
      h2: "Checklist antes de transferir",
      intro: "Nada de esto es letra chica: si falta algo, no transfieras.",
      items: [
        "Leíste el análisis de la operación concreta, con su escenario proyectado, supuestos y riesgos.",
        "Tenés el mutuo a tu nombre firmado.",
        "Tenés el contrato de desarrollo firmado, con el reparto de utilidades y qué pasa si la operación se estira.",
        "Sabés en qué fecha estimada termina la operación y tenés margen si se estira.",
        "Sabés cómo y cuándo vas a recibir la rendición mensual.",
      ],
    },
    faqs: [
      {
        q: "¿Cuál es el monto mínimo para invertir con CIRE?",
        a: "Hay operaciones desde USD 20.000. Si tenés menos, te avisamos cuando armemos algo que te sirva.",
      },
      {
        q: "¿Puedo invertir a través de una sociedad?",
        a: "Sí. El contrato y el mutuo se arman a nombre de quien aporta el capital. Cómo se documenta cada caso lo definen el escribano y el contador de la operación.",
      },
      {
        q: "¿Puedo participar en más de una operación?",
        a: "Sí. Buscamos socios para varias operaciones por año. Cada una tiene su propio contrato, su respaldo y su rendición.",
      },
      {
        q: "¿Qué pasa si no entiendo el contrato?",
        a: "Lo leemos juntos antes de firmar y podés mostrárselo a tu abogado o contador. Si después de eso no lo entendés, te recomiendo no entrar.",
      },
      {
        q: "Soy inmobiliario o contador y tengo clientes con capital, ¿cómo funciona?",
        a: "Presentás a tu cliente y seguís en contacto. El contrato y la rendición los maneja CIRE directamente con él. El reconocimiento de tu gestión se acuerda por escrito, para cada operación, antes de que tu cliente invierta.",
      },
    ],
    relacionadas: ["contrato-de-mutuo", "ticket-minimo-participacion", "plazos-operacion"],
  },

  // ---------------------------------------------------------------- 3
  {
    slug: "contrato-de-mutuo",
    titulo: "Qué es un contrato de mutuo y cómo respalda al inversor en un Fix & Flip",
    tituloCorto: "El contrato de mutuo",
    metaTitulo: "Contrato de mutuo para inversores: qué es y cómo respalda tu capital en un Fix & Flip",
    descripcion:
      "Qué es el mutuo según el Código Civil y Comercial, por qué se combina con un contrato de desarrollo en una operación de Fix & Flip y qué tenés que revisar antes de firmar.",
    resumen: "Qué dice el Código Civil y Comercial del mutuo y cómo se combina con el contrato de desarrollo.",
    whatsapp: "Hola Mati, leí la guía sobre el contrato de mutuo y tengo preguntas sobre cómo se documenta la inversión.",
    legal: true,
    respuesta: [
      "El mutuo es el contrato por el que una parte entrega a otra una cantidad de cosas fungibles, como dinero, y la otra se obliga a devolver igual cantidad de la misma calidad y especie (art. 1525 del Código Civil y Comercial) [[ccyc]]. En una operación de CIRE, el mutuo a tu nombre documenta el capital que aportás.",
      "Se combina con un contrato de desarrollo, que deja escrito cómo se reparten las utilidades y qué pasa si la operación se estira [[cire]]. El mutuo respalda el capital, pero no elimina el riesgo de la operación.",
    ],
    secciones: [
      {
        h2: "¿Qué dice la ley sobre el contrato de mutuo?",
        p: [
          "El Código Civil y Comercial regula el mutuo a partir del artículo 1525: hay mutuo cuando el mutuante se compromete a entregar al mutuario en propiedad una cantidad de cosas fungibles y el mutuario se obliga a devolver igual cantidad de la misma calidad y especie. El artículo 1527 dice que el mutuo es oneroso, salvo pacto en contrario, y el 1528 regula el plazo y el lugar de devolución cuando las partes no los fijaron [[ccyc]].",
          "En palabras simples: vos prestás, y la otra parte queda obligada a devolverte. Las condiciones concretas (plazo, moneda, intereses si los hay, garantías) son las que se escriben en cada mutuo.",
        ],
        nota: true,
      },
      {
        h2: "¿Por qué una operación de CIRE se firma con un mutuo y un contrato de desarrollo?",
        p: [
          "Porque cumplen funciones distintas. El **mutuo a tu nombre** respalda el capital que aportás y queda firmado antes de que transfieras. El **contrato de desarrollo** deja escrito cómo se reparten las utilidades entre los socios y qué pasa si la obra o la venta se estiran [[cire]].",
          "Los dos se revisan con escribano y contador en cada operación, y los podés mostrar a tu abogado antes de firmar. Cada operación tiene sus propios documentos [[cire]].",
        ],
      },
      {
        h2: "¿El mutuo garantiza que recupero el capital?",
        p: [
          "No en el sentido de una garantía de resultado. El mutuo documenta una obligación de devolver, a tu nombre, que es más de lo que tenés con un simple acuerdo de palabra. Pero si la operación sale mal (la obra se estira, la venta se demora o el precio de venta es menor al proyectado), eso afecta lo que se reparte. Por eso los riesgos se leen antes de firmar: los detallamos en {{riesgos-fix-and-flip|riesgos del Fix & Flip}}.",
        ],
      },
      {
        h2: "¿Qué pasa con los impuestos?",
        p: [
          "Los intereses o utilidades que cobres pueden tener efectos en tus impuestos (por ejemplo, Ganancias o Bienes Personales) y la firma de contratos puede estar alcanzada por impuestos locales como sellos, según cómo se instrumente y dónde. Depende de tu situación: lo tiene que mirar tu contador.",
        ],
        nota: true,
      },
    ],
    bloque: {
      tipo: "checklist",
      h2: "Checklist: qué revisar en el mutuo y el contrato antes de firmar",
      intro: "Leelo con tu abogado o contador si querés. Si algo no te cierra, preguntá antes de firmar.",
      items: [
        "Que el mutuo esté a tu nombre (o al de tu sociedad) y diga el monto exacto que aportás.",
        "Que el mutuo esté firmado antes de que transfieras.",
        "Moneda, plazo y forma de devolución del capital.",
        "Cómo se reparten las utilidades entre los socios, según el contrato de desarrollo.",
        "Qué pasa si la obra o la venta se estiran más allá del plazo estimado.",
        "Cómo y con qué frecuencia vas a recibir la rendición de cuentas.",
      ],
    },
    faqs: [
      {
        q: "¿Qué es un contrato de mutuo?",
        a: "Es el contrato por el que una parte entrega a otra dinero u otras cosas fungibles y la otra se obliga a devolver igual cantidad de la misma calidad y especie. Está regulado en el Código Civil y Comercial a partir del artículo 1525.",
      },
      {
        q: "¿El mutuo es gratuito u oneroso?",
        a: "Según el artículo 1527 del Código Civil y Comercial, el mutuo es oneroso salvo pacto en contrario. Lo que se pacte en cada caso queda escrito en el contrato.",
      },
      {
        q: "¿Qué diferencia hay entre el mutuo y el contrato de desarrollo?",
        a: "En una operación de CIRE, el mutuo a tu nombre respalda el capital que aportás. El contrato de desarrollo deja escrito cómo se reparten las utilidades y qué pasa si la operación se estira.",
      },
      {
        q: "¿Quién revisa los documentos?",
        a: "En cada operación los revisan un escribano y un contador. Además, podés mostrárselos a tu abogado antes de firmar.",
      },
      {
        q: "¿El mutuo me asegura una rentabilidad?",
        a: "No. El mutuo documenta tu capital. La rentabilidad es estimada, depende de los supuestos de cada operación y puede ser menor a la proyectada o negativa.",
      },
    ],
    relacionadas: ["como-invertir-con-cire", "riesgos-fix-and-flip", "ticket-minimo-participacion"],
  },

  // ---------------------------------------------------------------- 4
  {
    slug: "riesgos-fix-and-flip",
    titulo: "Riesgos de invertir en Fix & Flip y cómo se gestionan",
    tituloCorto: "Riesgos del Fix & Flip",
    metaTitulo: "Riesgos de invertir en Fix & Flip en CABA y cómo se gestionan",
    descripcion:
      "Los cuatro riesgos principales de una operación de Fix & Flip (obra, venta, precio y liquidez), cómo se gestiona cada uno y para quién no es esta inversión.",
    resumen: "Obra que se estira, venta que se demora, precio menor y capital inmovilizado: qué hacer con cada uno.",
    whatsapp: "Hola Mati, leí la guía de riesgos del Fix & Flip y quiero conversarlos antes de invertir.",
    respuesta: [
      "Invertir en Fix & Flip tiene cuatro riesgos principales: que la obra se estire, que la venta se demore, que el precio de venta sea menor al proyectado y que el capital quede inmovilizado hasta el final. No hay rentabilidad garantizada [[cire]].",
      "Se gestionan comprando con margen, presupuestando la obra con un arquitecto al frente, dejando escrito en el contrato qué pasa si la operación se estira y rindiendo cuentas cada mes.",
    ],
    secciones: [
      {
        h2: "¿Cuáles son los riesgos de una operación de Fix & Flip?",
        lista: [
          "**La obra se puede estirar.** Gremios, permisos o materiales. Por eso el plazo es estimado y conviene tener margen.",
          "**La venta se puede estirar.** El mercado decide cuándo aparece el comprador.",
          "**El precio de venta puede ser menor.** El análisis muestra un escenario proyectado, no un resultado asegurado.",
          "**El capital queda inmovilizado.** No se puede retirar a mitad de obra. Solo conviene invertir lo que no vas a necesitar.",
        ],
        p: ["Son los mismos riesgos que mostramos en la web, antes de que nadie invierta [[cire]]."],
      },
      {
        h2: "¿Cómo se gestionan esos riesgos?",
        p: [
          "**En la compra.** Es donde se gana o se pierde el negocio. En CIRE compramos solo cuando el número deja margen para la obra, la venta y los imprevistos, y descartamos muchas propiedades por eso [[cire]] [[iprofesional]].",
          "**En la obra.** Proyecto y dirección de obra propios, con supervisión diaria y un presupuesto contra el que se rinde cada mes: lo gastado contra lo presupuestado y, si algo se atrasó, cuánto y por qué [[cire]].",
          "**En el contrato.** El contrato de desarrollo deja escrito qué pasa con los plazos y cómo se reparte si la operación se estira [[cire]]. Lo explicamos en {{contrato-de-mutuo|el contrato de mutuo}}.",
          "**En la venta.** El producto se piensa desde el principio para un comprador final, con un precio de salida que se compara con propiedades similares ya reformadas.",
        ],
      },
      {
        h2: "¿Puedo perder plata invirtiendo en Fix & Flip?",
        p: [
          "Sí. Una operación puede rendir menos de lo proyectado o dar pérdida si el precio de venta baja, los costos suben o el plazo se estira mucho. Por eso cada análisis muestra sus supuestos y un escenario pesimista, y por eso decimos que no es para todos. En {{como-evaluar-una-operacion|cómo evaluar una operación}} está la lista de qué mirar.",
        ],
      },
      {
        h2: "¿Para quién no es esta inversión?",
        lista: [
          "Si necesitás el capital antes de 6 meses.",
          "Si buscás una renta mensual: lo tuyo es comprar para alquilar.",
          "Si querés una rentabilidad garantizada.",
          "Si tenés menos de USD 20.000 para invertir.",
        ],
        p: ["Preferimos decirlo antes: un inversor que no está cómodo es un mal negocio para los dos [[cire]]."],
      },
    ],
    bloque: {
      tipo: "caminos",
      h2: "Caminos posibles si una operación se complica",
      intro: "Lo que se hace depende de lo que diga el contrato de cada operación. Estos son los escenarios típicos y cómo se manejan.",
      items: [
        { nombre: "La obra se atrasa", texto: "Se informa en la rendición mensual cuánto y por qué, se reordena el cronograma y se revisa el impacto en el plazo total. El contrato prevé qué pasa si la operación se estira." },
        { nombre: "La venta tarda más de lo previsto", texto: "Se revisa el precio de salida contra comparables y la estrategia de comercialización. El capital sigue invertido hasta la venta: por eso pedimos margen de espera." },
        { nombre: "El precio de venta queda por debajo del proyectado", texto: "Baja la utilidad a repartir. El reparto se hace como dice el contrato de desarrollo, sobre el resultado real y no sobre el proyectado." },
        { nombre: "Aparece un costo de obra no previsto", texto: "Se cubre primero con el margen para imprevistos que se dejó en la compra, y se informa en la rendición mensual contra lo presupuestado." },
      ],
    },
    faqs: [
      {
        q: "¿Qué riesgos tiene el Fix & Flip?",
        a: "Que la obra se estire, que la venta tarde, que el precio de venta sea menor al proyectado y que el capital quede inmovilizado hasta el final de la operación.",
      },
      {
        q: "¿La rentabilidad está garantizada?",
        a: "No. Las rentabilidades que se comunican son estimadas, dependen de los supuestos de cada operación y no están garantizadas.",
      },
      {
        q: "¿Puedo retirar el capital antes de que termine la operación?",
        a: "No. El capital queda invertido en la compra y la obra, y no se puede retirar a mitad de obra. Solo conviene invertir lo que no vas a necesitar en el plazo estimado y un margen más.",
      },
      {
        q: "¿Qué pasa si la operación se estira?",
        a: "Está previsto en el contrato de desarrollo: dice qué pasa con los plazos y cómo se reparte si la operación se estira.",
      },
      {
        q: "¿Cómo me entero si algo sale mal?",
        a: "Por la rendición mensual: el avance con fotos, lo gastado contra lo presupuestado y, si algo se atrasó, cuánto y por qué.",
      },
    ],
    relacionadas: ["como-evaluar-una-operacion", "plazos-operacion", "contrato-de-mutuo"],
  },

  // ---------------------------------------------------------------- 5
  {
    slug: "plazos-operacion",
    titulo: "Cuánto dura una operación de Fix & Flip y de qué depende el plazo",
    tituloCorto: "Plazos de una operación",
    metaTitulo: "Cuánto dura una operación de Fix & Flip en CABA y de qué depende",
    descripcion:
      "Una operación de Fix & Flip de CIRE tiene un plazo estimado de 6 a 12 meses. Qué etapas la componen, qué la puede estirar y cuánto margen conviene tener.",
    resumen: "Plazo estimado de 6 a 12 meses: qué pasa en cada etapa y qué puede estirarlo.",
    whatsapp: "Hola Mati, leí la guía sobre plazos de una operación y quiero ver si me sirve.",
    respuesta: [
      "Una operación de Fix & Flip con CIRE tiene un plazo estimado de 6 a 12 meses, según la obra y la venta. Puede estirarse, por eso conviene invertir solo capital que puedas esperar unos meses más sin que te complique [[cire]].",
      "El plazo depende sobre todo de tres cosas: cuánta obra necesita la propiedad, cuánto tarda en aparecer el comprador final y los imprevistos de gremios, permisos o materiales.",
    ],
    secciones: [
      {
        h2: "¿Qué etapas tiene una operación y qué ocupa más tiempo?",
        p: [
          "**Compra**: se cierra la compra de una propiedad con problemas, por debajo del valor de mercado. **Obra**: la etapa más larga y la que más varía según el tamaño de la reforma. **Venta**: depende del mercado y del precio de salida. **Reparto**: se devuelve el capital y se reparten las utilidades como dice el contrato [[cire]].",
          "Como referencia de lo que muestra nuestra trayectoria: Vidal, en Belgrano, fue mi primer flip, con compra, obra y venta en unos 7 meses. Benito Juárez, en Villa Devoto, es un PH que se convierte en tríplex de unos 169 m², una obra más grande, con rendición mensual a sus inversores [[cire]].",
        ],
      },
      {
        h2: "¿Qué puede estirar el plazo?",
        lista: [
          "Gremios, permisos o falta de materiales durante la obra.",
          "Una obra más grande de lo que se veía en la visita (estructura, instalaciones).",
          "Un mercado más lento: el comprador tarda en aparecer.",
          "Trámites de la propiedad que se resuelven después de la compra.",
        ],
        p: ["Por eso el plazo siempre se comunica como estimado y te pedimos margen [[cire]]. Los riesgos completos están en {{riesgos-fix-and-flip|riesgos del Fix & Flip}}."],
      },
      {
        h2: "¿Cuánto margen de espera conviene tener?",
        p: [
          "Si necesitás el capital antes de 6 meses, esta inversión no es para vos. Si podés esperar 12 meses o más y unos meses extra no te complican, el plazo encaja [[cire]]. En la ficha de la web te preguntamos justamente eso: para cuándo lo necesitás y si podrías esperar si la operación se estira.",
        ],
      },
    ],
    bloque: {
      tipo: "checklist",
      h2: "Checklist de plazos antes de invertir",
      intro: "Respondé esto con tu calendario a mano.",
      items: [
        "¿Tenés algún gasto grande previsto en los próximos 12 meses que dependa de este capital?",
        "¿Podrías esperar unos meses más si la obra o la venta se estiran?",
        "¿Sabés qué dice el contrato de desarrollo si la operación se estira?",
        "¿Tenés claro que el capital no se puede retirar a mitad de obra?",
      ],
    },
    faqs: [
      {
        q: "¿Cuánto dura una operación de Fix & Flip con CIRE?",
        a: "Entre 6 y 12 meses estimados, según la obra y la venta. Puede estirarse.",
      },
      {
        q: "¿Qué pasa si la operación dura más de 12 meses?",
        a: "Está previsto en el contrato de desarrollo, que dice qué pasa con los plazos y cómo se reparte si la operación se estira. Mientras tanto seguís recibiendo la rendición mensual.",
      },
      {
        q: "¿Puedo salir antes de que termine?",
        a: "No. El capital queda invertido en la compra y la obra y no se puede retirar a mitad de obra.",
      },
      {
        q: "¿Qué etapa tarda más?",
        a: "En general la obra, y depende del tamaño de la reforma. La venta depende del mercado y del precio de salida.",
      },
    ],
    relacionadas: ["riesgos-fix-and-flip", "como-invertir-con-cire", "fix-and-flip-vs-alquiler-vs-plazo-fijo"],
  },

  // ---------------------------------------------------------------- 6
  {
    slug: "como-evaluar-una-operacion",
    titulo: "Cómo evaluar una operación de Fix & Flip antes de invertir: checklist",
    tituloCorto: "Cómo evaluar una operación",
    metaTitulo: "Cómo evaluar una operación de Fix & Flip antes de invertir: checklist para inversores",
    descripcion:
      "Qué mirar en el análisis de una operación de Fix & Flip: precio de compra frente a mercado, costo de obra, precio de salida con comparables, plazo, escenario pesimista y quién opera.",
    resumen: "Precio de compra, costo de obra, precio de salida, plazo y escenario pesimista: qué preguntar.",
    whatsapp: "Hola Mati, leí la guía para evaluar una operación y quiero ver el análisis de la próxima.",
    respuesta: [
      "Para evaluar una operación de Fix & Flip mirá cinco números y sus supuestos: el precio de compra frente al valor de mercado, el costo de obra presupuestado, el precio de venta proyectado comparado con propiedades similares ya reformadas, el plazo y un escenario pesimista.",
      "Un departamento barato no siempre es una oportunidad: el margen tiene que alcanzar para la obra, la venta y los imprevistos [[iprofesional]] [[cire]].",
    ],
    secciones: [
      {
        h2: "¿Qué tiene que tener el análisis de una operación?",
        p: [
          "En CIRE, antes de invertir recibís el análisis de una operación concreta, con su escenario proyectado, sus supuestos y sus riesgos, y decidís vos [[cire]]. Un buen análisis te deja ver de dónde sale cada número y qué pasa si alguno no se cumple.",
        ],
      },
      {
        h2: "¿Cómo sé si el precio de compra es bueno?",
        p: [
          "Comparándolo con lo que valen propiedades parecidas en la misma zona, en el estado en que está. El descuento se explica por el problema que tiene la propiedad: una sucesión, deudas, deterioro u obra parada, o un dueño con urgencia. Si no hay un motivo claro para el descuento, desconfiá. Lo desarrollamos en {{propiedades-en-distress|qué es una propiedad en distress}}.",
        ],
      },
      {
        h2: "¿Cómo se valida el precio de venta proyectado?",
        p: [
          "Con comparables: propiedades similares, ya reformadas, en la misma zona y con un precio de cierre o de publicación razonable. El precio de salida tiene que ser coherente con lo que paga un comprador final por ese producto terminado, no con el mejor caso del barrio.",
        ],
      },
      {
        h2: "¿Por qué importa quién opera?",
        p: [
          "Porque la obra es donde más se desvían los números. Un operador con proyecto y dirección de obra propios, que rinde cuentas cada mes contra un presupuesto, reduce el riesgo de desvíos que nadie ve a tiempo [[cire]]. Preguntá también por operaciones anteriores y pedí ver obras: en la web mostramos Vidal, Amenábar y Benito Juárez.",
        ],
      },
    ],
    bloque: {
      tipo: "checklist",
      h2: "Checklist para evaluar una operación",
      intro: "Usalo con el análisis de cualquier operación, sea de CIRE o de otro operador.",
      items: [
        "**Precio de compra**: ¿cuánto está por debajo del valor de mercado y por qué?",
        "**Costo de obra**: ¿hay un presupuesto por rubro? ¿Quién lo hizo y quién dirige la obra?",
        "**Gastos de la operación**: escritura, impuestos, expensas y servicios durante la obra, comercialización.",
        "**Precio de salida**: ¿con qué comparables se proyectó? ¿Son propiedades reformadas en la misma zona?",
        "**Plazo**: ¿cuánto se estima para la obra y para la venta? ¿Qué pasa si se estira?",
        "**Escenario pesimista**: ¿qué resultado queda si el precio baja o el plazo se alarga?",
        "**Documentos**: ¿tu capital queda documentado a tu nombre? ¿El reparto está por escrito?",
        "**Rendición**: ¿cada cuánto vas a saber cómo va, y con qué información?",
      ],
    },
    faqs: [
      {
        q: "¿Qué es lo más importante para evaluar un flip?",
        a: "El precio de compra. El margen de una operación se gana en la compra: si se compra caro, la obra no lo arregla.",
      },
      {
        q: "¿Qué es un escenario pesimista?",
        a: "Es el resultado de la operación si los supuestos salen peor de lo previsto: precio de venta más bajo, obra más cara o plazo más largo. Sirve para ver si la operación aguanta un golpe.",
      },
      {
        q: "¿Puedo ver la propiedad antes de invertir?",
        a: "Sí. En CIRE podés visitar la obra antes de invertir y durante la obra. Se coordina por WhatsApp.",
      },
      {
        q: "¿Qué hago si no entiendo los números?",
        a: "Preguntá hasta entenderlos, y mostrale el análisis a tu contador. Si después de eso no te cierra, no entres.",
      },
    ],
    relacionadas: ["propiedades-en-distress", "riesgos-fix-and-flip", "que-es-fix-and-flip"],
  },

  // ---------------------------------------------------------------- 7
  {
    slug: "propiedades-en-distress",
    titulo: "Qué es una propiedad en distress y por qué se compra por debajo del mercado",
    tituloCorto: "Propiedades en distress",
    metaTitulo: "Qué es una propiedad en distress y por qué se compra por debajo del valor de mercado",
    descripcion:
      "Sucesiones, deudas, embargos, deterioro, obra parada o urgencia de venta: qué es una propiedad en distress, por qué se vende con descuento y cómo la encuentra y la evalúa un operador de Fix & Flip.",
    resumen: "Sucesiones, deudas, deterioro o urgencia: por qué hay descuento y cómo se aprovecha con método.",
    whatsapp: "Hola Mati, leí la guía sobre propiedades en distress y quiero saber cómo invertir con CIRE.",
    respuesta: [
      "Una propiedad en distress es una propiedad con un problema que complica venderla por el camino tradicional: una sucesión sin terminar, deudas o embargos, mucho deterioro u obra parada, o un dueño con urgencia de vender. Por eso se vende por debajo de su valor de mercado.",
      "Para un operador de Fix & Flip, ese descuento es la base del negocio, siempre que sepa resolver lo legal y lo técnico [[cire]].",
    ],
    secciones: [
      {
        h2: "¿Qué problemas hacen que una propiedad esté en distress?",
        lista: [
          "**Sucesiones y herencias**: varios herederos, una sucesión sin terminar o herederos que no se ponen de acuerdo.",
          "**Embargos y deudas**: expensas, ABL o deudas del dueño que afectan la propiedad.",
          "**Ocupantes**: personas viviendo adentro sin derecho a quedarse.",
          "**Deterioro y obra parada**: propiedades que necesitan estructura, instalaciones o una reforma completa.",
          "**Urgencia de venta**: el dueño necesita la plata con fecha cierta.",
        ],
        p: ["Son los problemas que listamos en la web como los que sabemos resolver [[cire]]. Para el lado del vendedor, cada situación tiene su guía en el sitio de CIRE Inmobiliaria [[guiasVendedores]]."],
      },
      {
        h2: "¿Por qué una propiedad con problemas se vende por debajo del mercado?",
        p: [
          "Porque el comprador tradicional (una familia que busca dónde vivir, con crédito o ahorros) no quiere ni puede hacerse cargo del problema: no compra una propiedad sin declaratoria de herederos, con deudas sin aclarar o que necesita meses de obra. Quedan pocos compradores, y el que sabe resolver el problema asume tiempo, riesgo y trabajo. Ese es el descuento.",
          "Donde el mercado ve un dolor de cabeza, nosotros vemos el descuento: sabemos resolver lo legal y lo técnico, y eso nos deja comprar por debajo del valor de mercado [[cire]].",
        ],
      },
      {
        h2: "¿Cómo se encuentran estas propiedades?",
        p: [
          "No suelen estar publicadas. En CIRE tenemos un embudo propio: una web y campañas para propietarios que necesitan vender, contenido que nos trae casos todas las semanas y una red de inmobiliarias. Cada contacto entra a nuestro CRM y se sigue hasta comprar o descartar [[cire]].",
        ],
      },
      {
        h2: "¿Toda propiedad en distress es una oportunidad?",
        p: [
          "No. Muchas veces el problema cuesta más de lo que vale el descuento, o el dueño espera un precio que no deja margen. Por eso hacemos ofertas agresivas, con método, y muchas veces nos dicen que no: compramos solo cuando el número deja margen para la obra, la venta y los imprevistos [[cire]]. Cómo se evalúa ese número está en {{como-evaluar-una-operacion|cómo evaluar una operación}}.",
        ],
      },
    ],
    bloque: {
      tipo: "caminos",
      h2: "Caminos posibles según el problema",
      intro: "Cada problema se resuelve de una forma distinta y cambia el plazo de la operación. Los aspectos legales los define en cada caso un abogado o escribano.",
      items: [
        { nombre: "Sucesión", texto: "Como regla, se compra cuando hay declaratoria de herederos y firman todos los herederos. Si la sucesión no está terminada, el plazo de compra depende del expediente." },
        { nombre: "Deudas de expensas o ABL", texto: "Se identifican con informes y certificados antes de la escritura, y se cancelan con el precio o se descuentan de la oferta." },
        { nombre: "Deterioro u obra parada", texto: "Es el problema más natural para un operador con arquitecto propio: se presupuesta la obra completa antes de ofertar y el descuento tiene que cubrirla con margen." },
        { nombre: "Urgencia de venta", texto: "El dueño cambia precio por fecha cierta. El análisis tiene que confirmar que el descuento es real y no solo una propiedad más barata." },
      ],
    },
    faqs: [
      {
        q: "¿Qué significa distress en inmobiliario?",
        a: "Es una situación que presiona al dueño a vender o le complica la venta tradicional: sucesiones, deudas, embargos, deterioro u obra parada, ocupantes o urgencia de plata. Por eso esas propiedades suelen venderse por debajo del valor de mercado.",
      },
      {
        q: "¿Comprar una propiedad en distress es aprovecharse del vendedor?",
        a: "No necesariamente. Para muchos dueños, una compra directa con fecha cierta resuelve un problema que la venta tradicional no resuelve. El descuento paga el tiempo, el riesgo y el trabajo que asume el comprador.",
      },
      {
        q: "¿CIRE compra cualquier propiedad con problemas?",
        a: "No. Compramos solo cuando el número deja margen para la obra, la venta y los imprevistos, y descartamos muchas propiedades por eso.",
      },
      {
        q: "¿Dónde compra CIRE?",
        a: "En la Ciudad Autónoma de Buenos Aires.",
      },
    ],
    relacionadas: ["como-evaluar-una-operacion", "que-es-fix-and-flip", "riesgos-fix-and-flip"],
  },

  // ---------------------------------------------------------------- 8
  {
    slug: "ticket-minimo-participacion",
    titulo: "Ticket mínimo para invertir en Fix & Flip con CIRE y cómo se arma tu participación",
    tituloCorto: "Ticket mínimo y participación",
    metaTitulo: "Ticket mínimo para invertir en Fix & Flip con CIRE: desde USD 20.000",
    descripcion:
      "Con CIRE hay operaciones desde USD 20.000. Cómo se documenta tu participación (mutuo y contrato de desarrollo), si puede invertir una sociedad y cómo participar en varias operaciones.",
    resumen: "Operaciones desde USD 20.000: cómo se documenta tu parte y cómo se reparte al final.",
    whatsapp: "Hola Mati, leí la guía sobre el ticket mínimo y quiero saber qué operación hay disponible.",
    respuesta: [
      "Con CIRE hay operaciones de Fix & Flip desde USD 20.000. Si tenés menos, te avisamos cuando armemos algo que te sirva [[cire]].",
      "Tu participación se documenta con un mutuo a tu nombre, que respalda el capital que aportás, y un contrato de desarrollo que deja escrito cómo se reparten las utilidades entre los socios. Al vender, se devuelve el capital y se reparten las utilidades como dice el contrato [[cire]].",
    ],
    secciones: [
      {
        h2: "¿Cuál es el monto mínimo para invertir?",
        p: [
          "Hay operaciones desde USD 20.000 [[cire]]. Si tenés menos de USD 20.000, esta inversión todavía no es para vos.",
        ],
      },
      {
        h2: "¿Cómo se arma la participación de cada inversor?",
        p: [
          "Cada operación es una unidad: tiene su propia propiedad, su propio análisis, sus propios documentos y su propia rendición. Tu aporte queda documentado en el **mutuo a tu nombre**, firmado antes de que transfieras, y el **contrato de desarrollo** deja escrito cómo se reparten las utilidades entre los socios y qué pasa si la operación se estira [[cire]].",
          "El reparto concreto de cada operación se ve en su análisis y en su contrato, antes de firmar. Lo explicamos en detalle en {{contrato-de-mutuo|el contrato de mutuo}}.",
        ],
      },
      {
        h2: "¿Puede invertir una sociedad o un grupo?",
        p: [
          "Sí. El contrato y el mutuo se arman a nombre de quien aporta el capital, sea una persona o una sociedad. Cómo se documenta cada caso lo definen el escribano y el contador de la operación [[cire]].",
          "Para grupos, empresas o family offices proponemos un esquema por operación, con respaldo y rendición, para participar en varias por año y no en una sola.",
        ],
      },
      {
        h2: "¿Puedo reinvertir o participar en varias operaciones?",
        p: [
          "Sí. Buscamos socios para varias operaciones por año, y cada una tiene su propio contrato, su respaldo y su rendición [[cire]]. Reinvertir el capital y lo ganado al terminar una operación es lo que hace que el capital crezca con el tiempo, pero cada nueva operación tiene su propio escenario proyectado y sus propios riesgos: puede rendir menos o dar pérdida.",
        ],
      },
    ],
    bloque: {
      tipo: "checklist",
      h2: "Checklist para definir cuánto invertir",
      intro: "El monto correcto es el que no te cambia la vida si la operación se estira.",
      items: [
        "Es capital que no vas a necesitar en los próximos 12 meses, con margen.",
        "No es tu fondo de emergencia.",
        "Sabés si lo vas a poner a tu nombre o al de una sociedad.",
        "Sabés si decidís solo, con tu pareja o familia, o con un socio, y esa persona conoce la operación.",
        "Hablaste con tu contador sobre cómo impacta en tus impuestos.",
      ],
    },
    faqs: [
      {
        q: "¿Cuál es el ticket mínimo para invertir con CIRE?",
        a: "Hay operaciones desde USD 20.000.",
      },
      {
        q: "¿Puedo invertir menos de USD 20.000?",
        a: "Hoy no. Si tenés menos, dejanos tus datos y te avisamos cuando armemos algo que te sirva.",
      },
      {
        q: "¿En qué moneda se invierte?",
        a: "El ticket mínimo está expresado en dólares. La moneda de cada mutuo queda escrita en el documento.",
      },
      {
        q: "¿CIRE cobra algo por entrar?",
        a: "No. No hay honorarios por adelantado. CIRE gana si la operación gana, con el reparto que queda escrito en el contrato.",
      },
      {
        q: "¿Puede invertir una sociedad?",
        a: "Sí. El contrato y el mutuo se arman a nombre de quien aporta el capital. El escribano y el contador de la operación definen cómo se documenta.",
      },
    ],
    relacionadas: ["como-invertir-con-cire", "contrato-de-mutuo", "preguntas-frecuentes-inversor"],
  },

  // ---------------------------------------------------------------- 9
  {
    slug: "fix-and-flip-vs-alquiler-vs-plazo-fijo",
    titulo: "Fix & Flip, comprar para alquilar o plazo fijo: diferencias para decidir",
    tituloCorto: "Fix & Flip, alquiler o plazo fijo",
    metaTitulo: "Fix & Flip vs. comprar para alquilar vs. plazo fijo: comparación para inversores",
    descripcion:
      "Comparación cualitativa entre invertir en Fix & Flip, comprar una propiedad para alquilar y dejar el dinero en un plazo fijo o en dólares quietos: ingresos, plazo, liquidez, riesgo y dedicación.",
    resumen: "Renta mensual, ganancia al vender o dinero quieto: cuál encaja con tu plazo y tu riesgo.",
    whatsapp: "Hola Mati, leí la comparación entre Fix & Flip, alquiler y plazo fijo y quiero ver si el flip me conviene.",
    legal: true,
    respuesta: [
      "El Fix & Flip busca una ganancia al vender en un plazo de meses, sin renta en el medio y con el capital inmovilizado. Comprar para alquilar busca una renta mensual y conservar el inmueble. Un plazo fijo es un depósito bancario a plazo, con otra liquidez y otros riesgos.",
      "No hay una mejor para todos: depende de cuándo necesitás el dinero, si querés ingresos mensuales y cuánto riesgo y dedicación aceptás. Ninguna comparación de esta guía es una promesa de rentabilidad.",
    ],
    secciones: [
      {
        h2: "¿Qué diferencia hay entre Fix & Flip y comprar para alquilar?",
        p: [
          "Comprar para alquilar te da una renta mensual y te deja la propiedad, pero tenés que comprar un inmueble entero, administrarlo (inquilinos, contratos, mantenimiento) y el capital queda inmovilizado mientras no vendas. El Fix & Flip no paga renta: el resultado llega al final, cuando se vende, en un plazo estimado de 6 a 12 meses, y permite participar con un ticket menor a un inmueble entero [[cire]].",
          "Si lo que buscás es una renta mensual, el Fix & Flip no es para vos: lo tuyo es comprar para alquilar [[cire]].",
        ],
      },
      {
        h2: "¿Y frente a un plazo fijo o dólares quietos?",
        p: [
          "Un plazo fijo es un depósito en un banco por un plazo determinado, con condiciones que fija cada entidad. Es más simple y más líquido que una operación inmobiliaria, y sus riesgos son otros (moneda, inflación, la entidad). Los dólares quietos no generan nada: conservan su cantidad, no su poder de compra.",
          "El Fix & Flip, en cambio, tiene un escenario proyectado de ganancia, con riesgo de obra, de venta y de precio, y el capital inmovilizado hasta el final [[cire]].",
        ],
        nota: true,
      },
      {
        h2: "¿Cuándo conviene cada una?",
        p: [
          "Conviene el **Fix & Flip** si tenés al menos USD 20.000 que no vas a necesitar en 12 meses, aceptás que el resultado es estimado y querés que otro se ocupe de la compra, la obra y la venta. Conviene **comprar para alquilar** si querés renta mensual, tenés el capital para un inmueble entero y un horizonte largo. Conviene un **depósito o instrumento líquido** si vas a necesitar el dinero pronto o no aceptás riesgo de obra y de venta. Muchos inversores combinan las tres según el destino de cada parte de su capital.",
        ],
      },
    ],
    bloque: {
      tipo: "tabla",
      h2: "Comparación de caminos",
      intro: "Comparación cualitativa y orientativa. No incluye rentabilidades porque dependen de cada operación, de cada inmueble y de cada entidad.",
      columnas: ["Fix & Flip con CIRE", "Comprar para alquilar", "Plazo fijo o dinero líquido"],
      filas: [
        ["Cómo genera resultado", "Ganancia estimada al vender la propiedad reformada", "Renta mensual y eventual valorización", "Interés pactado con la entidad (plazo fijo) o nada (dinero quieto)"],
        ["Capital necesario", "Desde USD 20.000", "Un inmueble entero, más gastos de compra", "Variable"],
        ["Plazo", "6 a 12 meses estimados, puede estirarse", "Largo plazo", "El plazo del depósito, o ninguno"],
        ["Liquidez", "Baja: no se retira a mitad de obra", "Baja: hay que vender el inmueble", "Alta"],
        ["Dedicación", "Baja: llamada, análisis, firma y rendición mensual", "Media o alta: inquilinos, mantenimiento", "Baja"],
        ["Riesgos principales", "Obra o venta que se estiran, precio de venta menor", "Vacancia, morosidad, mantenimiento", "Moneda, inflación, la entidad"],
        ["Te conviene si", "Podés esperar y no necesitás renta mensual", "Buscás renta y tenés horizonte largo", "Vas a necesitar el dinero pronto"],
      ],
    },
    faqs: [
      {
        q: "¿Qué rinde más: Fix & Flip o alquilar?",
        a: "Depende de cada operación y de cada inmueble, y ninguna tiene rentabilidad garantizada. Lo que sí cambia es la forma: el Fix & Flip busca una ganancia al vender en meses; el alquiler, una renta mensual en el largo plazo.",
      },
      {
        q: "¿El Fix & Flip paga renta mensual?",
        a: "No. El capital queda invertido en la compra y la obra, y el resultado se reparte al vender. Lo que recibís cada mes es la rendición de cuentas.",
      },
      {
        q: "¿Puedo sacar el dinero cuando quiera, como en un depósito?",
        a: "No. En una operación de Fix & Flip el capital no se puede retirar a mitad de obra.",
      },
      {
        q: "¿Conviene tener todo el capital en una sola alternativa?",
        a: "No es lo que recomendamos. Invertí en Fix & Flip solo lo que no vas a necesitar en el plazo de la operación y un margen más.",
      },
    ],
    relacionadas: ["que-es-fix-and-flip", "plazos-operacion", "riesgos-fix-and-flip"],
  },

  // ---------------------------------------------------------------- 10
  {
    slug: "preguntas-frecuentes-inversor",
    titulo: "Preguntas frecuentes del inversor en Fix & Flip con CIRE",
    tituloCorto: "Preguntas frecuentes",
    metaTitulo: "Preguntas frecuentes sobre invertir en Fix & Flip con CIRE en CABA",
    descripcion:
      "Respuestas directas a lo que más preguntan los inversores: cuánto rinde, qué respalda el capital, plazos, honorarios, visitas a obra, ticket mínimo y si es oferta pública.",
    resumen: "Cuánto rinde, qué respalda el capital, plazos, honorarios y si es oferta pública.",
    whatsapp: "Hola Mati, leí las preguntas frecuentes y tengo una consulta más.",
    legal: true,
    respuesta: [
      "Invertir con CIRE es participar en operaciones privadas de Fix & Flip en CABA: desde USD 20.000, plazo estimado de 6 a 12 meses, mutuo a tu nombre y contrato de desarrollo, rendición mensual y sin honorarios por adelantado. La rentabilidad es estimada y no está garantizada [[cire]].",
      "No es una oferta pública: son operaciones una por una, con un grupo chico de inversores que conocemos personalmente [[cire]].",
    ],
    secciones: [
      {
        h2: "¿Esto es una oferta pública de inversión?",
        p: [
          "No. La Ley de Mercado de Capitales (Ley 26.831) define en su artículo 2 la oferta pública como la invitación que se hace a personas en general, entre otros supuestos, para realizar actos jurídicos con valores negociables [[lmc]]. Las operaciones de CIRE son privadas, una por una, con un grupo chico de inversores que conocemos personalmente, y se documentan con contratos a nombre de cada inversor. Nada de este sitio es una oferta pública ni un asesoramiento de inversión [[cire]].",
        ],
        nota: true,
      },
      {
        h2: "¿Quién es el Arq. Matías Larrea?",
        p: [
          "Es arquitecto, fundador de CIRE, con posgrado en desarrollo inmobiliario. Su primer flip fue en Belgrano y con ese negocio dejó la relación de dependencia. Levantó cerca de USD 1 millón de inversores en menos de dos años y es miembro de la Cámara Argentina de Flipping Inmobiliario (CAFI), donde integra la comisión revisora de cuentas desde su fundación en mayo de 2026 [[cire]] [[cafi]]. Sale en medios como Ámbito e iProfesional hablando de flipping [[ambitoGuia]].",
        ],
      },
    ],
    bloque: {
      tipo: "checklist",
      h2: "Checklist: lo que tenés que poder responder antes de invertir",
      intro: "Si alguna te queda en duda, preguntanos.",
      items: [
        "¿Qué operación concreta es y cuál es su escenario proyectado?",
        "¿Qué supuestos tiene y qué pasa en un escenario pesimista?",
        "¿Qué documento respalda tu capital y qué dice el reparto?",
        "¿Cuál es el plazo estimado y qué pasa si se estira?",
        "¿Cómo te vas a enterar cada mes de cómo va?",
      ],
    },
    faqs: [
      {
        q: "¿Cuánto rinde invertir con CIRE?",
        a: "Depende de cada operación: precio de compra, costo de obra, plazo y precio de venta. Antes de invertir te mandamos el análisis de una operación concreta con su escenario proyectado, sus supuestos y sus riesgos, y decidís vos. No hay rentabilidad garantizada.",
      },
      {
        q: "¿Qué respalda mi capital?",
        a: "Cada operación se firma con dos documentos: un mutuo a tu nombre que respalda el capital que aportás y un contrato de desarrollo que deja escrito cómo se reparten las utilidades. Los dos se revisan con escribano y contador en cada operación.",
      },
      {
        q: "¿Cuánto dura una operación?",
        a: "Entre 6 y 12 meses según la obra y la venta. Puede estirarse: por eso solo conviene si podés esperar unos meses más sin que te complique.",
      },
      {
        q: "¿Cobran honorarios por adelantado?",
        a: "No. CIRE gana si la operación gana, con el reparto que queda escrito en el contrato.",
      },
      {
        q: "¿Puedo visitar la obra?",
        a: "Sí, antes de invertir y durante la obra. La coordinamos por WhatsApp.",
      },
      {
        q: "¿Es una oferta pública?",
        a: "No. Son operaciones privadas, una por una, con un grupo chico de inversores que conocemos personalmente. Nada del sitio es una oferta pública ni un asesoramiento de inversión.",
      },
    ],
    relacionadas: ["como-invertir-con-cire", "riesgos-fix-and-flip", "ticket-minimo-participacion"],
  },
];
