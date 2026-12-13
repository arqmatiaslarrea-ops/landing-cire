// Contenido de las guías de cireinmobiliaria.com/guias/ (fuente única: de acá salen el HTML estático,
// el JSON-LD, llms.txt y llms-full.txt). Escribir en castellano rioplatense, con voseo, sin guiones
// como puntuación y sin emojis.
// Marcas dentro del texto: [[clave]] cita una fuente de fuentes.mjs; **texto** va en negrita.
// Lo que dice CIRE de sí misma sale de src/data/perfiles.ts y faqs.ts (13/12/2026): oferta escrita en
// dólares 48 h después de la visita, escritura en 90 días (menos de 30 con papeles en orden), sin
// comisión, compra con descuento, no compra ocupadas ni fuera de CABA, en herencias compra con declaratoria.

export const ACTUALIZADO = "2026-12-13";

// Filas que se repiten en casi todas las tablas comparativas.
const CIRE_COL = "Vender como está a un comprador directo (como CIRE)";
const INMO_COL = "Regularizar y vender por inmobiliaria";

export const GUIAS = [
  // ---------------------------------------------------------------- 1. Herencia
  {
    slug: "herencia-sucesion",
    titulo: "Heredé una propiedad en CABA: qué puedo hacer si la sucesión no está terminada",
    tituloCorto: "Heredé una propiedad",
    metaTitulo: "Heredé una propiedad en CABA: caminos para vender con o sin sucesión terminada",
    descripcion:
      "Qué podés hacer con una propiedad heredada en Capital Federal: terminar la sucesión, vender con declaratoria, ceder derechos hereditarios o que un heredero compre al resto. Plazos, costos y riesgos.",
    resumen: "Sucesión sin terminar: cuándo se puede vender, cesión de derechos hereditarios, tracto abreviado y costos.",
    whatsapp: "Hola Mati, leí la guía sobre propiedades heredadas y quiero contarte nuestro caso.",
    respuesta: [
      "Para escriturar la venta de un inmueble heredado hace falta, como regla, la declaratoria de herederos (art. 2337 del Código Civil y Comercial) y que firmen todos los herederos [[ccyc]] [[sucesorio]]. Si la sucesión no está terminada tenés tres caminos: avanzar hasta la declaratoria y vender (a un comprador directo o por inmobiliaria), ceder tus derechos hereditarios por escritura pública antes de la declaratoria (art. 1618) [[ccyc]], o acordar que uno de los herederos le compre la parte al resto.",
      "Lo que más define el camino es si todos los herederos están de acuerdo y cuánto pueden esperar: mientras nadie decide, las expensas, el ABL y el deterioro siguen corriendo.",
    ],
    antes: [
      "La declaratoria de herederos es la resolución del juez que dice quiénes son los herederos; se dicta al final del proceso sucesorio, que tramita en los tribunales del último domicilio de quien falleció [[sucesorio]]. Para los bienes registrables, como un departamento o una casa, la calidad de heredero se reconoce con esa declaratoria (art. 2337) [[ccyc]].",
      "Hasta que se hace la partición, la herencia está indivisa: para alquilar o vender hace falta el consentimiento de todos los herederos [[indivision]]. Con la declaratoria dictada, los herederos pueden vender directamente al comprador sin inscribir antes el inmueble a su nombre: es el llamado tracto abreviado, previsto en el artículo 16 de la Ley 17.801 [[ley17801]]. Eso ahorra una escritura y tiempo.",
    ],
    caminos: [
      {
        nombre: "Terminar la sucesión y vender a un comprador directo",
        que: "Se avanza con el abogado hasta la declaratoria y, con ella, se vende a un inversor que compra como está, sin publicar.",
        cuando: "Cuando todos los herederos quieren vender, la propiedad necesita obra o hay deudas, y prefieren una fecha cierta antes que salir a buscar el precio máximo.",
        plazos: "La sucesión depende del juzgado y de que todos firmen: de varios meses a más de un año. Con la declaratoria lista, una compra directa como la de CIRE tiene oferta escrita 48 horas después de la visita y escritura en 90 días o menos.",
        costos: "Honorarios del abogado de la sucesión, tasa de justicia (en los juicios sucesorios es la mitad de la general del 3%, es decir 1,5% sobre la base que fija la ley, art. 3 de la Ley 23.898 [[tasaJusticia]]), gastos de escritura e impuestos de la venta. El precio tiene descuento frente al de mercado porque el comprador asume la obra y el riesgo.",
        riesgos: "Recibís menos que en una venta ideal. A cambio, no ponés plata en obra ni esperás meses con gastos corriendo.",
      },
      {
        nombre: "Terminar la sucesión y vender por inmobiliaria",
        que: "Con la declaratoria, se publica la propiedad y se espera al comprador final.",
        cuando: "Cuando la propiedad está en buen estado, los papeles están en orden y los herederos pueden esperar sin que los gastos los ahoguen.",
        plazos: "La sucesión, más el tiempo de venta, que es variable y se mide en meses.",
        costos: "Los mismos de la sucesión, más la comisión inmobiliaria y, a veces, arreglos para que la propiedad se pueda mostrar.",
        riesgos: "Que no aparezca comprador al precio pretendido y la decisión vuelva a trabarse entre hermanos. Mientras tanto, expensas, ABL y mantenimiento.",
      },
      {
        nombre: "Ceder los derechos hereditarios antes de la declaratoria",
        que: "Un heredero (o todos) le cede a un tercero sus derechos sobre la herencia o una parte de ella. Por ley se hace por escritura pública (art. 1618) y, frente a terceros, produce efectos cuando la escritura se incorpora al expediente de la sucesión (art. 2302) [[ccyc]].",
        cuando: "Cuando un heredero necesita salir ya, o cuando la sucesión va a tardar y nadie quiere seguir pagando gastos.",
        plazos: "Lo que tarde encontrar al cesionario y firmar la escritura. El cesionario después continúa la sucesión.",
        costos: "Escritura de cesión. El precio suele ser más bajo que el de una venta con declaratoria, porque el que compra asume el tiempo y el riesgo de la sucesión.",
        riesgos: "Se cede una porción de la herencia, no un inmueble con su escritura: hay que entender bien qué se cede. Requiere escribano y abogado que revisen el expediente.",
      },
      {
        nombre: "Que un heredero le compre la parte al resto",
        que: "La propiedad queda en la familia: uno de los herederos paga a los demás su parte.",
        cuando: "Cuando alguien quiere conservarla y tiene cómo pagar.",
        plazos: "Lo que tarde acordar el valor y conseguir los fondos.",
        costos: "Tasación, escritura o acto de partición e impuestos según cómo se instrumente.",
        riesgos: "Discutir el valor sin datos. Una tasación o una oferta escrita de un tercero ayuda a fijar un número que todos acepten.",
      },
    ],
    tabla: {
      columnas: [CIRE_COL, INMO_COL, "Ceder derechos hereditarios"],
      filas: [
        ["¿Hace falta la declaratoria?", "Sí (CIRE compra con declaratoria)", "Sí", "No"],
        ["Plazo desde la declaratoria", "Oferta 48 h después de la visita, escritura en 90 días o menos", "Variable, meses", "No aplica: se firma antes"],
        ["Precio", "Con descuento: el comprador asume obra y riesgo", "El de mercado, si aparece el comprador", "El más bajo de los tres, en general"],
        ["Estado de la propiedad", "Como está", "Suele pedir arreglos o baja de precio", "Como está"],
        ["Comisión inmobiliaria", "No", "Sí", "Depende de cómo se consiga el cesionario"],
        ["Te conviene si", "Necesita obra, hay deudas o quieren fecha cierta", "Está en buen estado y pueden esperar", "Un heredero necesita salir antes de la declaratoria"],
      ],
    },
    papeles: [
      "Partida de defunción de quien falleció.",
      "Escritura o título del inmueble (si no la encontrás, se puede pedir un informe de dominio en el Registro de la Propiedad Inmueble [[informe1]]).",
      "DNI y partidas que acrediten el vínculo de cada heredero.",
      "Número de expediente y juzgado de la sucesión, si ya se inició.",
      "Declaratoria de herederos, si ya está dictada.",
      "Últimas boletas de ABL y AySA y, si es departamento o PH, expensas y reglamento de copropiedad.",
    ],
    faqs: [
      {
        q: "¿Se puede vender una casa heredada sin hacer la sucesión?",
        a: "Para escriturar la venta del inmueble, no: hace falta la declaratoria de herederos y la firma de todos los herederos. Lo que sí se puede hacer antes es ceder los derechos hereditarios por escritura pública, que no es lo mismo que vender el inmueble y suele pagarse menos. Consultá con un abogado o escribano cuál conviene en tu caso.",
      },
      {
        q: "¿Cuánto tarda una sucesión en Capital Federal?",
        a: "Depende del juzgado, de que todos los herederos estén presentes y de que la documentación esté completa. Como orientación, de varios meses a más de un año. Las demoras más comunes vienen del desacuerdo entre herederos y de papeles que faltan.",
      },
      {
        q: "¿Cuánto cuesta hacer una sucesión?",
        a: "Los costos principales son los honorarios del abogado, la tasa de justicia (1,5% en los juicios sucesorios en la justicia nacional, que es la mitad de la tasa general del 3%), y la inscripción en el Registro de la Propiedad si se inscribe la declaratoria. Si se vende con tracto abreviado, no hace falta inscribirla antes a nombre de los herederos.",
      },
      {
        q: "¿Hay que inscribir la declaratoria a nombre de los herederos antes de vender?",
        a: "No necesariamente. El tracto abreviado (artículo 16 de la Ley 17.801) permite que los herederos con declaratoria le vendan directamente al comprador en una sola escritura. Lo define el escribano según el caso.",
      },
      {
        q: "¿Qué pasa si un heredero no quiere vender?",
        a: "Mientras la herencia está indivisa, para vender hace falta el acuerdo de todos. Si no hay acuerdo, la partición la hace el juez. Lo desarrollamos en la guía sobre herederos que no se ponen de acuerdo.",
      },
      {
        q: "¿CIRE compra propiedades en sucesión?",
        a: "Sí, cuando hay declaratoria de herederos y venden todos, o una resolución judicial que lo permita. Si todavía no llegaron a esa etapa, te orientamos sobre cómo avanzar y, cuando esté la declaratoria, analizamos la compra.",
      },
      {
        q: "¿Quién paga las expensas y el ABL mientras dura la sucesión?",
        a: "Son gastos de la herencia y en la práctica los terminan pagando los herederos. Si no se pagan, generan intereses y achican lo que le queda a cada uno al vender: por eso conviene hacer la cuenta de cuánto cuesta esperar.",
      },
    ],
    cire: "En CIRE compramos propiedades heredadas en CABA como están, con declaratoria y con la firma de todos los herederos. Una oferta escrita en dólares ayuda a ordenar la conversación familiar: todos discuten sobre el mismo número.",
    relacionadas: ["herederos-no-se-ponen-de-acuerdo", "deudas-expensas-abl", "propiedad-deteriorada-mucha-obra"],
  },

  // ---------------------------------------------------------------- 2. Condominio
  {
    slug: "herederos-no-se-ponen-de-acuerdo",
    titulo: "Herederos o dueños que no se ponen de acuerdo para vender: qué caminos hay",
    tituloCorto: "Dueños que no se ponen de acuerdo",
    metaTitulo: "Herederos o condóminos que no se ponen de acuerdo para vender en CABA: caminos posibles",
    descripcion:
      "Qué hacer cuando un heredero o copropietario no quiere vender: acuerdo con números, compra de la parte, venta de la parte indivisa, partición judicial y división de condominio. Plazos, costos y riesgos.",
    resumen: "Herencia indivisa o condominio con desacuerdo: negociación, compra de partes, partición judicial y división de condominio.",
    whatsapp: "Hola Mati, leí la guía sobre dueños que no se ponen de acuerdo y quiero contarte nuestro caso.",
    respuesta: [
      "Si la propiedad es de varios y no hay acuerdo, el inmueble entero no se puede vender sin la conformidad de todos [[ccyc]] [[indivision]]. Los caminos son: negociar con una oferta concreta por escrito, que uno compre la parte de los otros, vender solo tu parte, o pedir la partición judicial, que en un inmueble que no se puede dividir suele terminar en su venta [[ccyc]] [[sucesorio]].",
      "Antes de ir a juicio conviene agotar el acuerdo: el juicio lleva tiempo, cuesta plata y, en una subasta, el precio no lo controla nadie.",
    ],
    antes: [
      "Hay dos situaciones distintas. Si es una herencia que todavía no se partió, rige la indivisión hereditaria: los actos de administración y de disposición necesitan el consentimiento de todos los herederos, y si no hay acuerdo la partición la hace el juez [[indivision]] [[sucesorio]]. Si ya hay condominio (varios dueños inscriptos), cada condómino puede vender su parte indivisa sin pedirle permiso a nadie (art. 1989), pero vender la propiedad entera requiere a todos (art. 1990), y cualquiera puede pedir la partición en cualquier momento, salvo que hayan pactado no dividir (art. 1997) [[ccyc]].",
      "Los herederos pueden pactar no dividir la herencia por hasta 10 años, renovables [[indivision]]. Y si el testamento impuso una indivisión, también tiene un máximo de 10 años [[indivision]]. Además, el cónyuge que sobrevive puede oponerse a que se parta la vivienda que fue hogar conyugal, comprada con bienes gananciales, salvo excepciones [[indivision]].",
    ],
    caminos: [
      {
        nombre: "Acordar con una oferta concreta sobre la mesa",
        que: "Pedir una tasación o una oferta escrita de un comprador real y discutir sobre ese número, con todos en la misma conversación.",
        cuando: "Casi siempre es el primer paso. La mayoría de los desacuerdos son por precio o por tiempos, no por la decisión de vender.",
        plazos: "Lo que tarde la familia en decidir. Una oferta escrita con fecha de escritura acelera la conversación.",
        costos: "Bajos: una tasación o una visita sin cargo de un comprador directo.",
        riesgos: "Negociar de a uno y que cada heredero tenga información distinta. Conviene que la oferta se explique a todos a la vez.",
      },
      {
        nombre: "Que uno compre la parte de los demás",
        que: "El que quiere conservar la propiedad paga a los otros su porcentaje.",
        cuando: "Cuando hay alguien interesado en quedársela y con fondos.",
        plazos: "Lo que tarde fijar el valor y reunir el dinero.",
        costos: "Tasación, escritura e impuestos según cómo se instrumente.",
        riesgos: "Que el valor parezca injusto a alguna de las partes. Un número de mercado externo baja la discusión a tierra.",
      },
      {
        nombre: "Vender solo tu parte",
        que: "En un condominio, cada dueño puede vender su parte indivisa sin el asentimiento de los otros (art. 1989) [[ccyc]]. En una herencia no partida, lo que se puede ceder son los derechos hereditarios, por escritura pública (art. 1618) [[ccyc]].",
        cuando: "Cuando necesitás salir y el resto no quiere vender.",
        plazos: "Muy variable: hay pocos compradores para un porcentaje de una propiedad.",
        costos: "Escritura. El precio por una parte indivisa suele ser bastante menor que la proporción del valor total, porque el comprador entra a un conflicto.",
        riesgos: "Es el camino que peor paga. Hacelo con abogado y escribano.",
      },
      {
        nombre: "Partición judicial o división de condominio",
        que: "Se le pide al juez que divida. Un departamento o una casa no se pueden partir en pedazos, así que en la práctica la división termina en la venta, muchas veces en subasta, y se reparte el resultado.",
        cuando: "Cuando no hay forma de acordar y alguien necesita salir.",
        plazos: "Años, en muchos casos. Antes del juicio, en la justicia nacional de CABA rige la mediación prejudicial obligatoria, salvo los casos que la ley excluye, como el juicio sucesorio (art. 5 de la Ley 26.589) [[mediacion]].",
        costos: "Honorarios de abogados, tasa de justicia, peritos y, si hay subasta, los gastos del remate.",
        riesgos: "Tiempo, desgaste familiar y un precio final que nadie controla. Suele ser la peor opción para todos, por eso sirve más como presión para negociar que como destino.",
      },
    ],
    tabla: {
      columnas: ["Acuerdo y venta a un comprador directo (como CIRE)", "Acuerdo y venta por inmobiliaria", "Partición o división judicial"],
      filas: [
        ["¿Necesita a todos?", "Sí, firman todos", "Sí, firman todos", "No: lo pide uno y decide el juez"],
        ["Plazo", "Oferta 48 h después de la visita, escritura en 90 días o menos", "Variable, meses", "Años, en muchos casos"],
        ["Precio", "Con descuento, pero cierto y por escrito", "El de mercado, si aparece comprador", "Incierto; en subasta no lo controlás"],
        ["Costos extra", "Sin comisión", "Comisión inmobiliaria", "Abogados, tasa de justicia, peritos, remate"],
        ["Te conviene si", "Quieren cerrar el tema con un número firme", "Pueden esperar y la propiedad está bien", "No hay ninguna posibilidad de acuerdo"],
      ],
    },
    papeles: [
      "Escritura o título, o declaratoria de herederos si viene de una herencia.",
      "Informe de dominio para ver quiénes figuran como titulares y en qué porcentaje [[informe1]].",
      "DNI de todos los titulares o herederos, y estado civil (el cónyuge puede tener que dar conformidad).",
      "Si hay pacto de indivisión o testamento que la imponga, una copia.",
      "Boletas de ABL, AySA y expensas, para saber cuánto cuesta cada mes sin decidir.",
    ],
    faqs: [
      {
        q: "¿Se puede vender una propiedad si uno de los herederos no quiere?",
        a: "La propiedad entera, no, mientras no haya acuerdo: hace falta el consentimiento de todos. Lo que se puede hacer es pedir la partición judicial, ceder tus derechos hereditarios o, si ya hay condominio, vender tu parte indivisa. Consultá con un abogado cuál aplica a tu caso.",
      },
      {
        q: "¿Puedo obligar a mis hermanos a vender la casa de mis padres?",
        a: "No se puede obligar a nadie a aceptar un precio, pero cualquier heredero o condómino puede pedir la partición, salvo que se haya pactado no dividir por un plazo. En un inmueble que no se puede dividir, la partición judicial suele terminar en la venta. Es lento y caro, por eso casi siempre conviene negociar antes.",
      },
      {
        q: "¿Puedo vender solo mi parte de una propiedad?",
        a: "En un condominio, sí: cada condómino puede vender su parte indivisa sin el asentimiento de los otros. En una herencia sin partir, lo que se cede son los derechos hereditarios, por escritura pública. En ambos casos el precio suele ser menor que la proporción del valor total.",
      },
      {
        q: "¿Qué pasa si un heredero vive en la propiedad y no paga nada?",
        a: "Durante la indivisión un heredero puede usar los bienes respetando los derechos de los demás; si la usa en forma exclusiva, los otros pueden reclamarle una indemnización. Si no hay acuerdo, lo decide el juez.",
      },
      {
        q: "¿Hay que hacer mediación antes de un juicio de división de condominio?",
        a: "En la justicia nacional con asiento en CABA la mediación prejudicial es obligatoria antes de la mayoría de los juicios. La ley excluye algunos procesos, como el sucesorio. Tu abogado te dice si aplica.",
      },
      {
        q: "¿CIRE compra si uno de los dueños no está de acuerdo?",
        a: "No. Para comprar necesitamos que vendan todos los titulares o herederos, o una resolución judicial que lo permita. Lo que sí hacemos es poner una oferta por escrito y explicarla a todos a la vez, que muchas veces es lo que destraba la conversación.",
      },
    ],
    cire: "Una sola oferta, por escrito y en dólares, explicada a todos los dueños a la vez. No compramos partes indivisas: compramos la propiedad entera cuando todos firman.",
    relacionadas: ["herencia-sucesion", "divorcio-separacion-inmueble", "vender-rapido"],
  },

  // ---------------------------------------------------------------- 3. Deudas
  {
    slug: "deudas-expensas-abl",
    titulo: "Vender una propiedad con deudas de expensas o ABL en CABA: qué opciones tenés",
    tituloCorto: "Deudas de expensas y ABL",
    metaTitulo: "Vender con deuda de expensas o ABL en CABA: opciones, plazos y riesgos",
    descripcion:
      "Cómo vender un departamento o una casa con deuda de expensas, ABL o servicios en Capital Federal: cancelar con el precio, plan de pagos de AGIP, qué puede hacer el consorcio y qué papeles pedir.",
    resumen: "Deuda de expensas, ABL o servicios: cancelarla con el precio, planes de AGIP y qué puede hacer el consorcio.",
    whatsapp: "Hola Mati, leí la guía sobre deudas de expensas y ABL y quiero contarte mi caso.",
    respuesta: [
      "Una propiedad con deudas de expensas o ABL se puede vender. Lo habitual es conocer el monto exacto antes de firmar y cancelar las deudas con parte del precio en la escritura, para que el comprador reciba la propiedad libre. La otra opción es regularizarlas antes, por ejemplo con un plan de facilidades de AGIP para el ABL [[ablPlanes]].",
      "Lo que no conviene es dejarlas correr: la deuda de expensas le permite al consorcio iniciar un juicio ejecutivo (art. 2048 del Código Civil y Comercial) [[ph]] [[ccyc]], y ambas generan intereses que achican lo que te queda al vender.",
    ],
    antes: [
      "Expensas: el administrador puede emitir un certificado de deuda que funciona como título para un juicio ejecutivo, que es un juicio corto con pocas posibilidades de defensa [[ph]]. Además del propietario, también están obligados a pagar los que tengan la posesión por cualquier título (art. 2050 del Código Civil y Comercial) [[ccyc]]. Si la deuda escala, el consorcio puede pedir el embargo de la unidad.",
      "ABL: la deuda se consulta en la web de la Ciudad con el número de partida, que figura en la boleta [[ablConsulta]]. AGIP tiene planes de facilidades para regularizarla; al momento de esta guía, un plan de hasta 12 cuotas sin interés y un plan permanente de hasta 36 cuotas, pero las condiciones cambian, así que verificalas antes [[ablPlanes]].",
      "En la escritura, el escribano pide los informes de deuda de expensas, ABL y servicios, y las deudas se descuentan del precio o se retienen para pagarlas. Por eso tener el monto real antes de negociar evita sorpresas el día de la firma.",
    ],
    caminos: [
      {
        nombre: "Vender y cancelar las deudas con parte del precio",
        que: "Se calcula la deuda total, se acuerda con el comprador y en la escritura se paga con el dinero de la venta.",
        cuando: "Cuando no tenés la plata para regularizar antes, o cuando querés cerrar el tema de una vez.",
        plazos: "Los de la venta. Con un comprador directo como CIRE, oferta 48 horas después de la visita y escritura en 90 días o menos.",
        costos: "La deuda con sus intereses, más los gastos normales de la venta.",
        riesgos: "Que aparezcan deudas que no tenías en cuenta (expensas extraordinarias, intereses de juicio). Pedí el detalle por escrito al administrador.",
      },
      {
        nombre: "Regularizar con un plan de pagos y vender después",
        que: "Adherir a un plan de facilidades de AGIP para el ABL o acordar un plan con el consorcio, y vender con las deudas al día.",
        cuando: "Cuando podés afrontar las cuotas y querés vender por inmobiliaria sin que la deuda espante compradores.",
        plazos: "El plan arranca rápido; la venta depende del mercado.",
        costos: "Las cuotas del plan. En AGIP, según el plan, con o sin interés [[ablPlanes]].",
        riesgos: "Seguir pagando cuotas y gastos mientras la propiedad no se vende. Si se cae el plan, vuelve la deuda.",
      },
      {
        nombre: "Esperar",
        que: "No hacer nada hasta que cambie la situación.",
        cuando: "Casi nunca conviene con deudas activas.",
        plazos: "Indefinido.",
        costos: "Intereses, honorarios de un eventual juicio ejecutivo y el costo de los meses que pasan.",
        riesgos: "Juicio ejecutivo del consorcio, embargo de la unidad y, en el extremo, subasta.",
      },
    ],
    tabla: {
      columnas: [CIRE_COL, "Regularizar con plan y vender por inmobiliaria", "Esperar"],
      filas: [
        ["Qué pasa con la deuda", "Se cancela con parte del precio en la escritura", "La vas pagando en cuotas", "Crece con intereses"],
        ["Plazo", "Oferta 48 h después de la visita, escritura en 90 días o menos", "Plan inmediato, venta en meses", "Indefinido"],
        ["Plata que tenés que poner antes", "Ninguna", "Las cuotas", "Ninguna, hasta que llega el juicio"],
        ["Precio", "Con descuento", "El de mercado, si aparece comprador", "Se erosiona mes a mes"],
        ["Te conviene si", "No tenés liquidez o querés cerrar ya", "Podés pagar cuotas y esperar", "Casi nunca"],
      ],
    },
    papeles: [
      "Últimas boletas de ABL con el número de partida, para consultar la deuda en la web de la Ciudad [[ablConsulta]].",
      "Liquidación de expensas y certificado o detalle de deuda pedido al administrador.",
      "Boletas de AySA y de otros servicios.",
      "Si hay juicio del consorcio: juzgado, número de expediente y monto reclamado.",
      "Escritura o título y DNI de los titulares.",
    ],
    faqs: [
      {
        q: "¿Se puede vender un departamento con deuda de expensas?",
        a: "Sí. Lo habitual es pedir el detalle de la deuda al administrador y cancelarla con parte del precio en la escritura, así el comprador recibe la unidad libre de deudas. El escribano se ocupa de pedir los informes.",
      },
      {
        q: "¿Quién paga la deuda de expensas cuando se vende?",
        a: "Se acuerda en la operación. En la práctica, la deuda anterior a la venta la cancela el vendedor con parte del precio. Queda por escrito en la oferta o en el boleto.",
      },
      {
        q: "¿Qué puede hacer el consorcio si no pago las expensas?",
        a: "El administrador puede emitir un certificado de deuda que permite iniciar un juicio ejecutivo, que es un juicio corto con poca posibilidad de prueba. Si la deuda no se paga, puede llegar al embargo de la unidad.",
      },
      {
        q: "¿Cómo sé cuánto debo de ABL?",
        a: "Con el número de partida, que figura en la boleta, en la web de la Ciudad de Buenos Aires. Tené en cuenta que ahí figuran las cuotas pendientes de pago.",
      },
      {
        q: "¿Hay plan de pagos para la deuda de ABL?",
        a: "Sí. AGIP tiene planes de facilidades para Inmobiliario y ABL. Al momento de esta guía ofrece un plan de hasta 12 cuotas sin interés y un plan permanente de hasta 36 cuotas. Revisá las condiciones vigentes en la web de AGIP.",
      },
      {
        q: "¿El inquilino tiene que pagar las expensas extraordinarias?",
        a: "No. El inquilino no tiene a su cargo las expensas comunes extraordinarias ni las cargas que gravan la propiedad; solo se le pueden poner a cargo las expensas por gastos habituales.",
      },
      {
        q: "¿CIRE compra propiedades con deudas?",
        a: "Sí. Analizamos la deuda con nuestros abogados y, cuando el caso lo permite, armamos la operación para cancelarla con parte del precio. El detalle queda por escrito en la oferta.",
      },
    ],
    cire: "Compramos departamentos, PH y casas en CABA con deudas de expensas, ABL o servicios. Calculamos la deuda con vos y la cancelamos con parte del precio en la escritura, cuando el caso lo permite.",
    relacionadas: ["embargo-o-inhibicion", "herencia-sucesion", "vender-rapido"],
  },

  // ---------------------------------------------------------------- 4. Embargo
  {
    slug: "embargo-o-inhibicion",
    titulo: "Propiedad con embargo o inhibición en CABA: se puede vender y cómo",
    tituloCorto: "Embargo o inhibición",
    metaTitulo: "Vender una propiedad embargada o con inhibición en CABA: caminos posibles",
    descripcion:
      "Diferencia entre embargo e inhibición general de bienes, cómo saber si tu propiedad tiene una, y los caminos para vender: cancelar con el precio, levantar la medida antes o sustituirla.",
    resumen: "Embargo o inhibición general de bienes: cómo saber si hay, diferencias y cómo se vende igual.",
    whatsapp: "Hola Mati, leí la guía sobre embargos e inhibiciones y quiero contarte mi caso.",
    respuesta: [
      "Una propiedad embargada se puede vender si la operación se arma para que el embargo se levante, en general pagando la deuda con parte del precio y con la orden del juzgado. La inhibición general de bienes es más restrictiva: mientras esté anotada, el escribano no puede escriturar una venta sin orden judicial [[inhibicion]]. En los dos casos, el primer paso es pedir el informe de dominio para saber exactamente qué hay [[informe1]].",
      "Los caminos son: cancelar la deuda con la venta, levantar la medida antes de vender, o pedirle al juez que la sustituya por otra garantía. Todos pasan por un abogado.",
    ],
    antes: [
      "El embargo recae sobre un bien determinado, por ejemplo tu departamento. La inhibición general no apunta a un bien: impide vender o gravar cualquier inmueble que la persona tenga o adquiera mientras esté anotada, y se ordena cuando no se conocen bienes para embargar [[inhibicion]].",
      "Ningún escribano puede autorizar la escritura de venta sin tener a la vista la certificación del Registro de la Propiedad sobre el estado jurídico del inmueble y de las personas (art. 23 de la Ley 17.801) [[ley17801]]. Ese certificado es el que muestra embargos, hipotecas e inhibiciones. Vos podés adelantarte pidiendo el Informe N° 1 de dominio y gravámenes, y el Informe N° 3 de titularidad, en el Registro de la Propiedad Inmueble de la Capital Federal [[informe1]] [[informe3]].",
    ],
    caminos: [
      {
        nombre: "Vender y cancelar la deuda con parte del precio",
        que: "Se identifica el expediente y el monto, se acuerda con el acreedor o se deposita en el juzgado, y en la escritura se paga y se pide el levantamiento.",
        cuando: "Cuando la deuda es menor que el valor de la propiedad y no tenés la plata para pagarla antes.",
        plazos: "Los de la venta más los del juzgado para ordenar el levantamiento. Con un comprador directo, la oferta llega 48 horas después de la visita.",
        costos: "La deuda, los intereses y las costas del juicio, más los gastos normales de la venta.",
        riesgos: "Que el monto actualizado sea mayor al esperado. Pedile a tu abogado la liquidación del expediente antes de negociar.",
      },
      {
        nombre: "Levantar la medida antes de vender",
        que: "Pagar o acordar con el acreedor y obtener la orden de levantamiento; recién después salir a vender con los papeles limpios.",
        cuando: "Cuando tenés cómo pagar y querés vender por inmobiliaria al comprador final.",
        plazos: "Lo que tarde el acuerdo y el oficio al Registro. Después, la venta.",
        costos: "La deuda, los honorarios y la inscripción del levantamiento.",
        riesgos: "Poner plata antes de vender. Si después la venta se demora, la plata quedó inmovilizada.",
      },
      {
        nombre: "Sustituir la medida",
        que: "Pedirle al juez que cambie el embargo o la inhibición por otra garantía suficiente, por ejemplo otro bien o una caución, para liberar la propiedad.",
        cuando: "Cuando tenés otros bienes o garantías y necesitás liberar este inmueble.",
        plazos: "Los del juzgado.",
        costos: "Honorarios y el costo de la garantía.",
        riesgos: "Depende de que el juez lo acepte. Es un camino técnico: solo con abogado.",
      },
    ],
    tabla: {
      columnas: [CIRE_COL, "Levantar la medida y vender por inmobiliaria", "Sustituir la medida"],
      filas: [
        ["Plata que tenés que poner antes", "Ninguna: se cancela con el precio", "La deuda completa", "Otra garantía"],
        ["Plazo", "Oferta 48 h después de la visita, escritura en 90 días o menos, sujeto al juzgado", "Levantamiento más venta, meses", "Lo que tarde el juzgado"],
        ["Precio", "Con descuento", "El de mercado, si aparece comprador", "No cambia el precio"],
        ["Te conviene si", "No tenés liquidez para pagar antes", "Podés pagar antes y esperar", "Tenés otros bienes y necesitás liberar este"],
      ],
    },
    papeles: [
      "Informe de dominio y gravámenes del inmueble [[informe1]].",
      "Juzgado, número de expediente y carátula de cada embargo o inhibición.",
      "Liquidación actualizada de la deuda, pedida a tu abogado o al del acreedor.",
      "Escritura o título y DNI de los titulares.",
      "Si hay hipoteca: datos del banco y saldo de la deuda.",
    ],
    faqs: [
      {
        q: "¿Se puede vender una propiedad embargada?",
        a: "Sí, si la operación se arma para levantar el embargo: lo habitual es pagar la deuda con parte del precio y obtener la orden del juzgado. El escribano no escritura sin resolver los gravámenes que muestra el certificado del Registro. Consultá con un abogado la estrategia para tu expediente.",
      },
      {
        q: "¿Qué diferencia hay entre embargo e inhibición?",
        a: "El embargo recae sobre un bien concreto. La inhibición general de bienes impide vender o gravar cualquier inmueble de la persona mientras esté anotada. Con una inhibición anotada, el escribano no puede escriturar sin orden judicial.",
      },
      {
        q: "¿Cómo sé si mi propiedad tiene un embargo?",
        a: "Pidiendo el Informe N° 1 de dominio y gravámenes en el Registro de la Propiedad Inmueble de la Capital Federal. Para saber si una persona tiene inhibiciones o qué inmuebles figuran a su nombre, existe el Informe N° 3 de titularidad.",
      },
      {
        q: "¿Me pueden rematar la casa por un embargo?",
        a: "Si la deuda no se paga y el acreedor avanza con la ejecución, el embargo puede terminar en subasta. Por eso conviene actuar antes: vender con la deuda cancelada con el precio suele dejarte bastante más que un remate.",
      },
      {
        q: "¿Una hipoteca impide vender?",
        a: "No. Se cancela con parte del precio en la escritura o, si el banco lo acepta, la asume el comprador. El escribano coordina la cancelación con el banco.",
      },
      {
        q: "¿CIRE compra propiedades embargadas?",
        a: "Sí, analizamos cada caso. Antes de ofertar, nuestro equipo de abogados revisa el embargo para confirmar que la compra se puede escriturar y cómo se levanta.",
      },
    ],
    cire: "Compramos propiedades embargadas en CABA cuando la compra se puede escriturar. Nuestros abogados revisan el expediente antes de ofertar y la operación se arma para cancelar la deuda con parte del precio.",
    relacionadas: ["deudas-expensas-abl", "vender-rapido", "divorcio-separacion-inmueble"],
  },

  // ---------------------------------------------------------------- 5. Ocupada
  {
    slug: "propiedad-ocupada",
    titulo: "Propiedad ocupada en CABA: inquilino que no se va o usurpación, qué podés hacer",
    tituloCorto: "Propiedad ocupada",
    metaTitulo: "Propiedad ocupada en CABA: inquilino que no se va, intrusos y usurpación. Caminos posibles",
    descripcion:
      "Qué hacer si tu propiedad está ocupada por un inquilino que no paga, un ocupante sin contrato o intrusos: acuerdo de desocupación, desalojo, denuncia por usurpación o vender con el inquilino adentro.",
    resumen: "Inquilino que no se va, ocupante precario o usurpación: acuerdo, desalojo, denuncia y venta con inquilino.",
    whatsapp: "Hola Mati, leí la guía sobre propiedades ocupadas y quiero consultarte.",
    respuesta: [
      "Depende de quién ocupa y con qué título. Si es un inquilino con contrato vigente, podés vender con el inquilino adentro: la locación sigue frente al nuevo dueño (art. 1189 del Código Civil y Comercial) [[ccyc]]. Si el contrato terminó o no paga, el camino es intimar y, si no se va, iniciar el juicio de desalojo (art. 1222 del Código Civil y Comercial y arts. 679 y siguientes del Código Procesal) [[alquileres]] [[cpccn]]. Si entraron por la fuerza o con engaño, además puede haber usurpación, que es un delito y se denuncia [[usurpacion]].",
      "En todos los casos la regla es la misma: nunca desalojar por mano propia. La restitución la ordena un juez.",
    ],
    antes: [
      "El juicio de desalojo procede contra inquilinos, subinquilinos, tenedores precarios, intrusos y cualquier ocupante que tenga que restituir el inmueble (art. 680) [[cpccn]]. Cuando la demanda es contra un intruso, el Código Procesal prevé que el juez pueda ordenar la entrega inmediata del inmueble si el derecho es verosímil y se da caución (art. 680 bis) [[cpccn]].",
      "Si es una vivienda alquilada y el problema es la falta de pago, antes de demandar hay que intimar al inquilino a pagar con un plazo no menor a 10 días corridos, indicando el lugar de pago [[alquileres]]. En los desalojos, la mediación previa es optativa para quien reclama (art. 6 de la Ley 26.589) [[mediacion]].",
      "En noviembre de 2026 el Congreso sancionó la Ley de Inviolabilidad de la Propiedad Privada, que lleva todos los desalojos al juicio sumarísimo y prevé la entrega anticipada bajo caución juratoria [[leyPropiedad]]. Al cierre de esta guía, consultá con tu abogado si ya está promulgada y desde cuándo rige, porque cambia los plazos.",
      "La usurpación es otra cosa: es un delito penal que implica quitarle la posesión o la tenencia a otra persona usando violencia, amenazas, engaños o abuso de confianza [[usurpacion]]. Una ocupación sin esos medios no es usurpación, aunque igual se reclama por la vía civil.",
    ],
    caminos: [
      {
        nombre: "Acuerdo de desocupación",
        que: "Negociar con el ocupante una fecha de salida, a veces con una compensación por mudanza, y firmarlo por escrito.",
        cuando: "Cuando el ocupante está dispuesto a irse y lo que falta es tiempo o plata para mudarse.",
        plazos: "Semanas o pocos meses, según lo que se acuerde.",
        costos: "Lo que se pacte, más honorarios del abogado que redacta el acuerdo.",
        riesgos: "Que no cumpla. El acuerdo bien redactado y homologado facilita el desalojo si después no se va.",
      },
      {
        nombre: "Juicio de desalojo",
        que: "Intimación previa si corresponde y demanda ante la justicia civil. El juez ordena la restitución y, si no se cumple, el lanzamiento.",
        cuando: "Cuando no hay acuerdo posible.",
        plazos: "De varios meses a más de un año según el caso y el juzgado. La nueva ley busca acortarlos; confirmá con tu abogado su vigencia.",
        costos: "Honorarios, tasa de justicia, notificaciones y, si hace falta, la caución para una entrega anticipada.",
        riesgos: "Tiempo y gastos mientras la propiedad no produce. Si el ocupante deteriora la propiedad, se suma el costo de reparar.",
      },
      {
        nombre: "Denuncia penal por usurpación",
        que: "Si entraron con violencia, amenazas, engaño o abuso de confianza, se denuncia en la comisaría o la fiscalía.",
        cuando: "Ante una ocupación reciente y con esos medios.",
        plazos: "Variables. La vía penal no reemplaza a la civil para recuperar la propiedad.",
        costos: "Patrocinio de un abogado.",
        riesgos: "Que el caso no encuadre como usurpación. Hacelo con asesoramiento.",
      },
      {
        nombre: "Vender con el inquilino adentro",
        que: "Si hay un contrato de alquiler vigente, se vende la propiedad alquilada: el contrato sigue con el nuevo dueño (art. 1189) [[ccyc]].",
        cuando: "Cuando el inquilino paga y el comprador es un inversor que busca renta.",
        plazos: "Los de la venta.",
        costos: "Los normales de la venta. El precio suele ser menor que el de la propiedad desocupada.",
        riesgos: "Menos compradores: el que busca para vivir no puede mudarse hasta que termine el contrato.",
      },
    ],
    tabla: {
      columnas: ["Acuerdo de desocupación", "Juicio de desalojo y después vender", "Vender con inquilino (contrato vigente)"],
      filas: [
        ["Plazo", "Semanas o pocos meses", "De meses a más de un año", "Los de la venta"],
        ["Costo", "La compensación que se pacte", "Abogados, tasa, notificaciones", "Menor precio de venta"],
        ["Certeza", "Depende de que el ocupante cumpla", "Alta, pero lenta", "Alta si el inquilino paga"],
        ["Te conviene si", "El ocupante está dispuesto a irse", "No hay acuerdo posible", "Hay contrato vigente y el inquilino cumple"],
      ],
    },
    papeles: [
      "Escritura o título y DNI de los titulares.",
      "Contrato de alquiler, si existe, y constancias de pagos o de deuda.",
      "Intimaciones enviadas (carta documento) y sus constancias de recepción.",
      "Si hubo ingreso por la fuerza: denuncia policial, fotos y testigos.",
      "Boletas de expensas, ABL y servicios para saber cuánto se acumuló.",
    ],
    faqs: [
      {
        q: "¿Puedo vender mi departamento si está alquilado?",
        a: "Sí. La venta no termina el contrato: la locación continúa con el nuevo dueño hasta su vencimiento. Suele venderse a inversores que buscan renta, y a un precio menor que desocupado.",
      },
      {
        q: "¿Cuánto tarda un desalojo en Capital Federal?",
        a: "Depende del tipo de ocupante, de las notificaciones y del juzgado: de varios meses a más de un año. Contra intrusos, el juez puede ordenar la entrega inmediata con caución. La Ley de Inviolabilidad de la Propiedad Privada, sancionada en noviembre de 2026, lleva los desalojos al juicio sumarísimo; consultá con tu abogado si ya rige.",
      },
      {
        q: "¿Qué tengo que hacer antes de pedir el desalojo de un inquilino que no paga?",
        a: "En alquileres de vivienda, intimarlo en forma fehaciente a pagar en un plazo no menor a 10 días corridos, indicando el lugar de pago. La intimación se hace al domicilio del contrato y vale aunque se niegue a recibirla.",
      },
      {
        q: "¿Ocupar una casa es delito?",
        a: "La usurpación es un delito cuando se le quita la posesión o la tenencia a otro con violencia, amenazas, engaños o abuso de confianza. Una ocupación sin esos medios no es delito, pero igual se puede recuperar la propiedad por la vía civil.",
      },
      {
        q: "¿Puedo cambiar la cerradura o sacar las cosas del ocupante?",
        a: "No. Desalojar por mano propia te puede traer problemas legales. La restitución la ordena un juez y la ejecuta un oficial de justicia.",
      },
      {
        q: "¿CIRE compra propiedades ocupadas?",
        a: "No. No compramos propiedades ocupadas. Si la situación cambia y la propiedad queda libre, escribinos y la miramos.",
      },
    ],
    cire: "CIRE no compra propiedades ocupadas, y preferimos decirlo de entrada. Si lográs la desocupación y la propiedad tiene otros problemas (deudas, obra, herencia), ahí sí podemos ayudarte.",
    relacionadas: ["deudas-expensas-abl", "embargo-o-inhibicion", "vender-rapido"],
  },

  // ---------------------------------------------------------------- 6. Deterioro
  {
    slug: "propiedad-deteriorada-mucha-obra",
    titulo: "Propiedad muy deteriorada o con mucha obra: ¿arreglo antes de vender o la vendo como está?",
    tituloCorto: "Mucha obra o deterioro",
    metaTitulo: "¿Arreglar antes de vender o vender como está? Propiedad deteriorada en CABA",
    descripcion:
      "Cómo decidir si conviene arreglar una propiedad deteriorada antes de venderla en CABA: cómo calcula un comprador, qué arreglos suman y cuáles no, y la cuenta para hacer antes de gastar.",
    resumen: "Humedad, instalaciones viejas o mucha obra: cuándo conviene arreglar y cuándo vender como está, con la cuenta.",
    whatsapp: "Hola Mati, leí la guía sobre arreglar antes de vender y quiero que miremos mi caso.",
    respuesta: [
      "Arreglar antes de vender conviene solo si lo que suma al precio es mayor que lo que cuesta la obra más los meses de espera. Con humedad, instalaciones viejas o mucha obra, casi siempre la cuenta da mejor vender como está a quien la va a remodelar, o hacer solo lo mínimo que frena el daño.",
      "Los caminos son tres: vender como está a un comprador directo, hacer arreglos chicos y vender por inmobiliaria, o encarar la obra completa y vender terminada.",
    ],
    antes: [
      "Quien compra para remodelar empieza por el final: parte de cuánto vale la propiedad terminada en su barrio y le descuenta la obra, los costos y el tiempo, y el riesgo. Lo que queda es lo que puede pagar hoy. Por eso un arreglo que el próximo dueño va a rehacer no suma nada.",
      "Suele sumar: vaciar y limpiar, frenar una pérdida o filtración activa para que el daño no crezca, tener los papeles en orden, y buenas fotos y planos si la vas a publicar. Rara vez suma: cocina o baño nuevos justo antes de vender, cambiar pisos o pintar si el comprador va a remodelar igual, ampliaciones sin permiso (pueden complicar la escritura) y arreglos a medias.",
    ],
    caminos: [
      {
        nombre: "Vender como está a un comprador directo",
        que: "Un inversor que remodela compra en el estado actual, sin pedirte arreglos.",
        cuando: "Con mucha obra, problemas de humedad o instalaciones, o cuando no tenés ni el tiempo ni la plata para encarar una obra.",
        plazos: "Con CIRE, oferta escrita 48 horas después de la visita y escritura en 90 días o menos.",
        costos: "Cero obra. El precio tiene descuento porque la obra y el riesgo los asume el comprador.",
        riesgos: "Recibís menos que el valor de la propiedad terminada. Es la contracara de no poner plata ni tiempo.",
      },
      {
        nombre: "Arreglos mínimos y venta por inmobiliaria",
        que: "Vaciar, limpiar, frenar filtraciones, ordenar papeles y publicar.",
        cuando: "Cuando el deterioro es superficial y la propiedad, ordenada, puede interesarle a alguien que busca para vivir.",
        plazos: "Semanas de preparación, más el tiempo de venta, que se mide en meses.",
        costos: "Poco dinero en arreglos, más la comisión inmobiliaria.",
        riesgos: "Que los compradores igual pidan rebaja por lo que no se arregló.",
      },
      {
        nombre: "Obra completa y venta terminada",
        que: "Remodelar a fondo y salir a vender como propiedad reciclada.",
        cuando: "Cuando tenés capital, tiempo, un equipo de obra confiable y la diferencia de precio lo justifica.",
        plazos: "Meses de obra más meses de venta.",
        costos: "La obra completa con imprevistos, más expensas, ABL y servicios durante la obra.",
        riesgos: "Se empieza por la pintura y aparecen la humedad, la instalación eléctrica y los caños: la obra se estira y el costo también. Y lo que a vos te gusta no siempre es lo que paga el mercado.",
      },
    ],
    tabla: {
      columnas: [CIRE_COL, "Arreglos mínimos y venta por inmobiliaria", "Obra completa y venta terminada"],
      filas: [
        ["Plata que ponés antes", "Ninguna", "Poca", "Mucha"],
        ["Plazo", "Oferta 48 h después de la visita, escritura en 90 días o menos", "Semanas más meses de venta", "Meses de obra más meses de venta"],
        ["Precio", "Con descuento", "El de mercado para su estado", "El más alto, si la obra sale bien"],
        ["Riesgo de obra", "Lo asume el comprador", "Bajo", "Todo tuyo"],
        ["Te conviene si", "Mucha obra y poco tiempo o capital", "Deterioro superficial", "Tenés capital, tiempo y equipo"],
      ],
    },
    calculo: {
      titulo: "La cuenta antes de arreglar",
      intro: "Completala con presupuestos reales. Si el resultado da negativo, el arreglo te cuesta plata.",
      filas: [
        "Cuánto más podrías pedir por la propiedad arreglada",
        "menos lo que cuesta el arreglo, con imprevistos",
        "menos lo que cuesta esperar mientras se hace (expensas, ABL y servicios por la cantidad de meses)",
        "igual a lo que te deja el arreglo",
      ],
    },
    papeles: [
      "Escritura o título y DNI de los titulares.",
      "Planos, si los tenés. Si hubo ampliaciones, saber si tienen permiso.",
      "Presupuestos de obra, si ya pediste alguno.",
      "Boletas de expensas, ABL y servicios.",
    ],
    faqs: [
      {
        q: "¿Conviene arreglar un departamento antes de venderlo?",
        a: "Solo si lo que suma al precio supera lo que cuesta la obra más los meses de espera. En propiedades con mucha obra, casi siempre conviene vender como está o hacer solo lo que frena el daño, como una filtración activa.",
      },
      {
        q: "¿Qué arreglos aumentan el valor de una propiedad antes de vender?",
        a: "Los que el próximo dueño no va a rehacer: vaciar y limpiar, frenar pérdidas o filtraciones, tener los papeles en orden y mostrarla bien. Cocina o baño nuevos justo antes de vender rara vez se recuperan.",
      },
      {
        q: "¿Cómo calcula una oferta quien compra para remodelar?",
        a: "Parte del valor de la propiedad terminada en su barrio y le resta la obra, los costos de compra y venta, el tiempo y el riesgo. Por eso la oferta se hace después de la visita: el estado real cambia los números.",
      },
      {
        q: "¿Se puede vender una propiedad con humedad o problemas estructurales?",
        a: "Sí. Lo importante es decir lo que sabés y que el comprador lo evalúe. Un comprador que remodela lo mira con criterio técnico y lo incluye en el precio. En problemas estructurales puede hacer falta un calculista.",
      },
      {
        q: "¿Una ampliación sin permiso impide vender?",
        a: "No siempre impide, pero puede complicar la escritura y bajar el precio, porque el comprador hereda el problema. Consultá con el escribano antes de publicar.",
      },
      {
        q: "¿CIRE compra propiedades para reciclar?",
        a: "Sí, es lo que hacemos: compramos departamentos, PH y casas en CABA como están y la obra la hacemos nosotros. Somos arquitectos: presupuestamos la obra completa y no descontamos defecto por defecto.",
      },
    ],
    cire: "La compramos como está y la obra la hacemos nosotros. Somos arquitectos: la evaluamos en la visita y la oferta llega por escrito y en dólares 48 horas después.",
    relacionadas: ["publicada-no-se-vende", "herencia-sucesion", "vender-rapido"],
  },

  // ---------------------------------------------------------------- 7. Divorcio
  {
    slug: "divorcio-separacion-inmueble",
    titulo: "Divorcio o separación con una propiedad en común: qué hacer con el inmueble",
    tituloCorto: "Divorcio o separación",
    metaTitulo: "Divorcio con propiedad en común en CABA: vender, comprar la parte o dividir",
    descripcion:
      "Qué pasa con la casa o el departamento en un divorcio en Argentina: bienes gananciales y propios, uso de la vivienda, vender de común acuerdo, que uno compre la parte del otro o la partición judicial.",
    resumen: "Divorcio o separación con inmueble en común: gananciales, uso de la vivienda, vender, comprar la parte o partir.",
    whatsapp: "Hola Mati, leí la guía sobre divorcio y propiedad en común y quiero contarte mi caso.",
    respuesta: [
      "Si la propiedad se compró durante el matrimonio bajo el régimen de comunidad, es ganancial: con el divorcio le corresponde la mitad a cada uno, salvo que acuerden otra cosa [[matrimonio]] [[divorcio]]. Las opciones son venderla de común acuerdo y repartir, que uno le compre su parte al otro, o, si no hay acuerdo, pedir la partición judicial.",
      "Ojo con la vivienda familiar: el juez puede atribuir su uso a uno de los dos y disponer que no se venda sin el acuerdo de ambos [[divorcio]]. Si hay hijos o una situación económica despareja, eso pesa.",
    ],
    antes: [
      "Desde el 1 de agosto de 2015 se puede elegir entre régimen de comunidad o de separación de bienes; si no se eligió, rige la comunidad. Son gananciales los bienes adquiridos durante el matrimonio, y propios los que cada uno tenía antes o recibió por herencia, legado o donación [[matrimonio]]. El divorcio termina el régimen de comunidad [[matrimonio]].",
      "Con el pedido de divorcio hay que presentar una propuesta reguladora que incluya qué pasa con la vivienda y la distribución de los bienes. El desacuerdo sobre la propuesta no frena la sentencia de divorcio: los bienes se pueden seguir discutiendo después [[divorcio]]. Mientras tanto, los bienes gananciales quedan en indivisión postcomunitaria y, para vender un inmueble ganancial, hace falta el asentimiento del otro (arts. 470 y 482 del Código Civil y Comercial) [[ccyc]].",
      "Aunque el inmueble sea propio de uno, si es la vivienda familiar, venderlo durante el matrimonio requiere el asentimiento del otro cónyuge (art. 456) [[ccyc]].",
    ],
    caminos: [
      {
        nombre: "Vender de común acuerdo y repartir",
        que: "Los dos firman la venta y se reparten el dinero según lo que corresponda a cada uno.",
        cuando: "Cuando ninguno de los dos quiere o puede quedarse con la propiedad.",
        plazos: "Los de la venta. Con un comprador directo como CIRE, oferta 48 horas después de la visita y escritura en 90 días o menos.",
        costos: "Los gastos de la venta y, si se vende por inmobiliaria, la comisión.",
        riesgos: "Desacuerdo sobre el precio o el momento. Una oferta escrita de un tercero sirve de referencia para los dos.",
      },
      {
        nombre: "Que uno le compre la parte al otro",
        que: "Uno se queda con la propiedad y compensa al otro, en dinero o con otros bienes, dentro de la división de bienes.",
        cuando: "Cuando uno quiere quedarse, por ejemplo por los hijos, y puede pagar.",
        plazos: "Lo que tarde el acuerdo, la homologación si corresponde y la escritura o inscripción.",
        costos: "Tasación, escribano, inscripción en el Registro de la Propiedad e impuestos según cómo se instrumente [[inscribirDeclaratoria]].",
        riesgos: "Fijar el valor. Sin un número de mercado, la discusión no cierra.",
      },
      {
        nombre: "Postergar la venta",
        que: "Mantener la propiedad en común por un tiempo, por ejemplo mientras uno vive ahí con los hijos, con un acuerdo escrito sobre gastos y fecha de venta.",
        cuando: "Cuando la prioridad es la estabilidad de los hijos o el mercado no acompaña.",
        plazos: "Lo que acuerden o fije el juez.",
        costos: "Expensas, ABL y mantenimiento, que hay que acordar quién paga.",
        riesgos: "Que el conflicto se estire y la propiedad se deteriore. Todo por escrito.",
      },
      {
        nombre: "Partición judicial",
        que: "Si no hay acuerdo, el juez divide los bienes. Un inmueble que no se puede dividir termina vendiéndose, a veces en subasta.",
        cuando: "Cuando no hay acuerdo posible.",
        plazos: "Largos, en muchos casos años. Antes de los reclamos patrimoniales suele haber mediación prejudicial obligatoria [[mediacion]].",
        costos: "Abogados, tasa de justicia, peritos.",
        riesgos: "Tiempo, costo y un precio que nadie controla.",
      },
    ],
    tabla: {
      columnas: ["Vender de común acuerdo a un comprador directo (como CIRE)", "Vender de común acuerdo por inmobiliaria", "Partición judicial"],
      filas: [
        ["¿Necesita a los dos?", "Sí, firman ambos", "Sí, firman ambos", "No: lo pide uno"],
        ["Plazo", "Oferta 48 h después de la visita, escritura en 90 días o menos", "Variable, meses", "Largo, en muchos casos años"],
        ["Precio", "Con descuento, cierto y por escrito", "El de mercado, si aparece comprador", "Incierto"],
        ["Te conviene si", "Quieren cerrar rápido y sin más discusión", "Pueden esperar y la propiedad está bien", "No hay acuerdo posible"],
      ],
    },
    papeles: [
      "Escritura o título: muestra si la compra fue antes o durante el matrimonio.",
      "Acta de matrimonio y, si existe, convención matrimonial (régimen de separación).",
      "Sentencia de divorcio y propuesta o convenio regulador, si ya están.",
      "DNI de ambos.",
      "Boletas de expensas, ABL y servicios, y datos de hipoteca si la hay.",
    ],
    faqs: [
      {
        q: "¿Qué pasa con la casa en un divorcio?",
        a: "Si se compró durante el matrimonio y rige la comunidad de bienes, es ganancial y en principio se divide por mitades, salvo otro acuerdo. Si es propia de uno (comprada antes o heredada), sigue siendo de ese cónyuge, aunque el juez puede atribuir el uso de la vivienda familiar al otro en ciertos casos.",
      },
      {
        q: "¿Puedo vender la casa si mi ex no quiere?",
        a: "Si es ganancial, no podés venderla sin su acuerdo: después del divorcio los bienes quedan indivisos hasta la partición, y si no hay acuerdo la partición la hace el juez. Consultá con tu abogado de familia.",
      },
      {
        q: "¿Quién se queda viviendo en la casa después del divorcio?",
        a: "Se puede acordar o pedírselo al juez, que tiene en cuenta quién cuida a los hijos, quién está en peor situación económica para conseguir vivienda, la salud y la edad. El juez puede fijar una renta compensatoria y disponer que el inmueble no se venda sin acuerdo de los dos.",
      },
      {
        q: "¿Puedo divorciarme aunque no estemos de acuerdo con los bienes?",
        a: "Sí. El desacuerdo sobre la propuesta reguladora no suspende la sentencia de divorcio. La división de los bienes se puede seguir discutiendo después.",
      },
      {
        q: "¿Un departamento que heredé es ganancial?",
        a: "No. Los bienes recibidos por herencia, legado o donación son propios, aunque los recibas durante el matrimonio.",
      },
      {
        q: "¿CIRE compra en casos de divorcio?",
        a: "Sí, cuando los dos titulares quieren vender. Damos una oferta por escrito y en dólares, la explicamos a ambos a la vez y, con los papeles en orden, podemos escriturar en menos de 30 días.",
      },
    ],
    cire: "En un divorcio, una oferta escrita, en dólares y con fecha de escritura saca la discusión del terreno personal: los dos ven el mismo número al mismo tiempo.",
    relacionadas: ["herederos-no-se-ponen-de-acuerdo", "vender-rapido", "embargo-o-inhibicion"],
  },

  // ---------------------------------------------------------------- 8. Urgencia
  {
    slug: "vender-rapido",
    titulo: "Necesito vender mi propiedad rápido en CABA: opciones reales y cuánto tardan",
    tituloCorto: "Necesito vender rápido",
    metaTitulo: "Vender una propiedad rápido en CABA: opciones, plazos reales y qué resignás",
    descripcion:
      "Cómo vender rápido un departamento, PH o casa en Capital Federal: compra directa con oferta en 48 horas, inmobiliaria con precio de salida, qué papeles acortan los plazos y qué resignás en cada camino.",
    resumen: "Urgencia por vender: compra directa, inmobiliaria con precio agresivo y qué papeles acortan los plazos.",
    whatsapp: "Hola Mati, leí la guía sobre vender rápido y necesito contarte mi caso.",
    respuesta: [
      "Lo más rápido es venderle a un comprador directo que compra como está: con CIRE la oferta llega por escrito 48 horas después de la visita y, con los papeles en orden, se puede escriturar en menos de 30 días. A cambio, el precio tiene descuento frente al de mercado.",
      "Si podés esperar algunos meses, una inmobiliaria con un precio de salida bien puesto puede pagarte más. Lo que más acorta cualquier camino es tener la documentación lista.",
    ],
    antes: [
      "Rapidez y precio máximo casi nunca van juntos. La pregunta útil es cuánto te cuesta cada mes de espera: expensas, ABL, servicios, la cuota de una deuda o la oportunidad que se te escapa.",
      "Lo que más demora una escritura son los papeles: títulos que no aparecen, una sucesión sin declaratoria, embargos, deudas sin calcular. El escribano necesita el certificado del Registro de la Propiedad antes de escriturar [[ley17801]], y vos podés adelantarte pidiendo el informe de dominio [[informe1]].",
    ],
    caminos: [
      {
        nombre: "Compra directa",
        que: "Un inversor visita, oferta y compra como está, sin publicar ni esperar a un comprador final.",
        cuando: "Cuando necesitás fecha cierta: mudanza, divorcio, deuda, una oportunidad que no espera, o una propiedad con problemas.",
        plazos: "Con CIRE: oferta escrita 48 horas después de la visita; escritura en 90 días desde que aceptás, o menos de 30 si la documentación está ordenada y el caso lo permite.",
        costos: "Sin comisión inmobiliaria. El precio tiene descuento porque el comprador asume obra, riesgo y gestión.",
        riesgos: "Dejar plata sobre la mesa si tu propiedad estaba en buen estado y podías esperar.",
      },
      {
        nombre: "Inmobiliaria con precio de salida",
        que: "Publicar a un precio por debajo de la competencia para generar consultas rápido.",
        cuando: "Cuando la propiedad está en buen estado, con papeles en orden, y podés esperar algunos meses.",
        plazos: "Variable. Un buen precio acorta, pero no hay fecha cierta.",
        costos: "Comisión inmobiliaria y la baja de precio que hiciste para acelerar.",
        riesgos: "Bajar el precio y que igual tarde. En propiedades con problemas, el comprador final las descarta.",
      },
      {
        nombre: "Conseguir liquidez sin vender todavía",
        que: "Alquilar, refinanciar la deuda o negociar plazos, para vender después sin apuro.",
        cuando: "Cuando la urgencia es de caja y no de la propiedad.",
        plazos: "Depende de cada alternativa.",
        costos: "Intereses o el costo de preparar la propiedad para alquilar.",
        riesgos: "Patear el problema y llegar a la venta con menos margen.",
      },
    ],
    tabla: {
      columnas: [CIRE_COL, "Inmobiliaria con precio de salida", "Esperar con liquidez puente"],
      filas: [
        ["Primera respuesta", "Oferta escrita 48 h después de la visita", "Consultas en días o semanas", "No aplica"],
        ["Escritura", "90 días o menos; menos de 30 con papeles en orden", "Sin fecha cierta", "Más adelante"],
        ["Precio", "Con descuento", "El de mercado menos la baja para acelerar", "El de mercado, si después vendés bien"],
        ["Comisión", "No", "Sí", "No aplica"],
        ["Te conviene si", "Necesitás fecha cierta o la propiedad tiene problemas", "Está bien y podés esperar unos meses", "La urgencia es de caja, no de la propiedad"],
      ],
    },
    papeles: [
      "Escritura o título (si no la encontrás, informe de dominio en el Registro [[informe1]]).",
      "DNI y estado civil de todos los titulares.",
      "Declaratoria de herederos, si viene de una herencia.",
      "Últimas boletas de ABL, AySA y expensas, y reglamento si es departamento o PH.",
      "Datos de hipoteca o embargo, si hay.",
    ],
    faqs: [
      {
        q: "¿Cuál es la forma más rápida de vender una propiedad en CABA?",
        a: "Venderle a un comprador directo que compra como está. Con CIRE, la oferta llega por escrito y en dólares 48 horas después de la visita, y con los papeles en orden se puede escriturar en menos de 30 días. El plazo estándar es de 90 días desde que aceptás la oferta.",
      },
      {
        q: "¿Cuánto menos me pagan si vendo rápido?",
        a: "Depende de la propiedad: del estado, la obra que necesita, los papeles y el barrio. Un comprador directo compra con descuento porque asume obra, riesgo y gestión. Lo justo es comparar esa oferta con lo que te cuesta cada mes de espera.",
      },
      {
        q: "¿Qué papeles necesito para vender rápido?",
        a: "Escritura o título, DNI de todos los titulares, declaratoria si es una herencia, boletas de ABL, AySA y expensas, y los datos de cualquier hipoteca o embargo. Tener todo listo es lo que más acorta la escritura.",
      },
      {
        q: "¿Comprar directo es más seguro que vender por inmobiliaria?",
        a: "Son caminos distintos. Lo importante en cualquiera es que la oferta sea por escrito, con precio, forma de pago y plazos, y que la escritura la haga un escribano.",
      },
      {
        q: "¿CIRE paga en dólares?",
        a: "Sí. La oferta es en dólares y queda por escrito, con el precio, la forma de pago y los plazos.",
      },
      {
        q: "¿En qué casos CIRE no compra?",
        a: "No compramos propiedades ocupadas ni fuera de la Ciudad de Buenos Aires, y algunos barrios con muy bajo potencial de reventa pueden quedar afuera. Tampoco somos la mejor opción si buscás el precio máximo y podés esperar.",
      },
    ],
    cire: "Te decimos rápido si podemos comprar. La oferta llega por escrito y en dólares 48 horas después de la visita, sin comisión, y con los papeles en orden escrituramos en menos de 30 días.",
    relacionadas: ["publicada-no-se-vende", "deudas-expensas-abl", "propiedad-deteriorada-mucha-obra"],
  },

  // ---------------------------------------------------------------- 9. No se vende
  {
    slug: "publicada-no-se-vende",
    titulo: "Mi propiedad está publicada hace meses y no se vende: qué puedo hacer",
    tituloCorto: "Publicada y no se vende",
    metaTitulo: "Mi propiedad no se vende: por qué pasa y qué caminos hay en CABA",
    descripcion:
      "Por qué una propiedad publicada no recibe ofertas en Capital Federal y qué hacer: revisar precio, estado y presentación, cambiar la forma de mostrarla, o vender a un comprador directo.",
    resumen: "Publicada sin ofertas: precio, estado y presentación, y cuándo conviene pasar a una compra directa.",
    whatsapp: "Hola Mati, leí la guía sobre propiedades que no se venden y quiero que miremos la mía.",
    respuesta: [
      "Cuando una propiedad lleva meses publicada sin ofertas, casi siempre es una mezcla de precio, estado y cómo se muestra. Los caminos son: ajustar el precio con datos de lo que realmente se vende, mejorar la presentación (fotos, video, planos y pauta), o pasar a una compra directa con fecha cierta.",
      "Lo que no funciona es dejarla igual esperando que cambie el mercado: cada mes suma gastos y la publicación vieja pierde interés.",
    ],
    antes: [
      "En los portales tu propiedad compite con cientos parecidas. Si el precio está por encima de las que se venden, o el estado no acompaña al precio, nadie llama. Y si las fotos no muestran lo mejor, la descartan antes de visitarla.",
      "Revisá tres cosas con honestidad: a qué precio se vendieron (no a cuánto se publican) propiedades comparables en tu barrio, qué obra necesita la tuya a los ojos de un comprador, y si los papeles están listos para escriturar sin demoras.",
    ],
    caminos: [
      {
        nombre: "Ajustar el precio con datos",
        que: "Comparar con propiedades similares vendidas, no con las publicadas, y reposicionar.",
        cuando: "Cuando la propiedad está bien pero el precio quedó alto.",
        plazos: "Las consultas suelen reaparecer rápido si el nuevo precio es competitivo.",
        costos: "La diferencia de precio.",
        riesgos: "Bajar de a poco y quedar siempre un paso atrás del mercado.",
      },
      {
        nombre: "Cambiar cómo se muestra",
        que: "Fotos profesionales, video, planos claros y pauta publicitaria para llegar al comprador correcto. CIRE ofrece este camino en exclusiva, con pauta y video.",
        cuando: "Cuando el precio es razonable pero la propiedad no llega a la gente indicada.",
        plazos: "Semanas para producir el material, más el tiempo de venta.",
        costos: "La producción y la comisión de la venta.",
        riesgos: "Que el problema real sea el precio o el estado, y la presentación no alcance.",
      },
      {
        nombre: "Venderle a un comprador directo",
        que: "Un inversor la compra como está, sin seguir esperando.",
        cuando: "Cuando necesita obra, tiene algún problema o ya te cansaste de esperar.",
        plazos: "Con CIRE, oferta escrita 48 horas después de la visita y escritura en 90 días o menos.",
        costos: "Sin comisión, con descuento frente al precio de mercado.",
        riesgos: "Recibir menos que si apareciera el comprador ideal, que hasta ahora no apareció.",
      },
    ],
    tabla: {
      columnas: [CIRE_COL, "Reposicionar y vender con pauta y video", "Dejarla igual"],
      filas: [
        ["Plazo", "Oferta 48 h después de la visita, escritura en 90 días o menos", "Semanas de preparación más venta", "Indefinido"],
        ["Precio", "Con descuento", "El de mercado, bien mostrado", "El publicado, que no está funcionando"],
        ["Esfuerzo", "Bajo", "Medio", "Bajo, pero con gastos corriendo"],
        ["Te conviene si", "Necesita obra o querés cerrar", "Está bien y el problema es cómo se muestra", "Nunca, si llevás meses sin ofertas"],
      ],
    },
    papeles: [
      "Escritura o título y DNI de los titulares.",
      "Link de la publicación actual y las consultas u ofertas que recibiste.",
      "Planos y fotos que tengas.",
      "Boletas de expensas, ABL y servicios.",
    ],
    faqs: [
      {
        q: "¿Por qué mi departamento no se vende?",
        a: "Casi siempre por una mezcla de precio, estado y presentación. Si el precio está por encima de lo que se vende en tu barrio, o el estado no lo justifica, o las fotos no ayudan, la propiedad no genera visitas.",
      },
      {
        q: "¿Cuánto tiempo es normal que una propiedad tarde en venderse?",
        a: "Varía mucho según el barrio, el estado y el precio. Si pasan varios meses sin visitas ni ofertas, la señal es clara: algo de precio, estado o presentación hay que cambiar.",
      },
      {
        q: "¿Conviene bajar el precio o cambiar de inmobiliaria?",
        a: "Primero entendé el porqué. Si hay visitas pero no ofertas, suele ser precio o estado. Si no hay visitas, suele ser precio o cómo se muestra. Cambiar de inmobiliaria sin cambiar nada de eso rara vez alcanza.",
      },
      {
        q: "Compré para invertir y no funcionó, ¿qué hago?",
        a: "Hacé la cuenta de cuánto te cuesta mantenerla por mes y compará con las opciones: reposicionarla con mejor presentación o venderla como está a un comprador directo.",
      },
      {
        q: "¿CIRE vende propiedades o solo compra?",
        a: "Las dos cosas. Te proponemos dos caminos: te la compramos, con oferta escrita en dólares 48 horas después de la visita, o la vendemos con pauta publicitaria y video, en exclusiva. En la visita los evaluamos con vos y elegís.",
      },
    ],
    cire: "Te damos dos caminos y elegís: te la compramos como está, o la vendemos con pauta y video en exclusiva. En la visita te decimos lo que vemos, con criterio de arquitectos.",
    relacionadas: ["vender-rapido", "propiedad-deteriorada-mucha-obra", "deudas-expensas-abl"],
  },
];
