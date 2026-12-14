// Genera las guías estáticas de cireinmobiliaria.com/guias/ para buscadores y asistentes de IA.
// Las IAs que rastrean la web casi nunca ejecutan JavaScript, por eso cada guía es HTML completo
// (no pasa por React). Salida, dentro de public/ (Vite la copia tal cual a dist/):
//   guias/index.html, guias/<slug>/index.html, llms.txt, llms-full.txt y sitemap.xml.
// Uso: npm run guias   (después de editar contenido.mjs o fuentes.mjs; los archivos generados se commitean)

import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { GUIAS, ACTUALIZADO } from "./contenido.mjs";
import { FUENTES } from "./fuentes.mjs";

const SITE = "https://www.cireinmobiliaria.com";
const PUBLIC = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "public");
const WHATSAPP = "5491154950446";
const GTM = "GTM-M4KFVJ67";

const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const fechaLarga = (iso) => {
  const [a, m, d] = iso.split("-").map(Number);
  return `${d} de ${MESES[m - 1]} de ${a}`;
};

const esc = (t) => String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
// Texto plano (JSON-LD, llms.txt): sin marcas de cita ni negritas.
const plano = (t) => String(t).replace(/\s*\[\[\w+\]\]/g, "").replace(/\*\*(.+?)\*\*/g, "$1").trim();

const urlGuia = (g) => `${SITE}/guias/${g.slug}/`;
const urlWa = (texto) => `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(texto)}`;

// ---------- entidades compartidas (mismos @id que la home, src/data/seo.ts)
const ORG_ID = `${SITE}/#organization`;
const PERSONA_ID = `${SITE}/#matias-larrea`;
const organizacion = {
  "@type": ["Organization", "RealEstateAgent"],
  "@id": ORG_ID,
  name: "CIRE",
  alternateName: ["CIRE Inmobiliaria", "Círculo de Inversión en Real Estate"],
  url: `${SITE}/`,
  logo: { "@type": "ImageObject", url: `${SITE}/logo-cire.png`, width: 512, height: 512 },
  image: `${SITE}/og-image.jpg`,
  description:
    "CIRE compra en forma directa propiedades con problemas en la Ciudad de Buenos Aires (herencias, deudas, embargos, mucha obra o urgencia de venta), en el estado en que están y sin comisión.",
  areaServed: { "@type": "City", name: "Ciudad Autónoma de Buenos Aires", containedInPlace: { "@type": "Country", name: "Argentina" } },
  telephone: "+54 9 11 5495-0446",
  sameAs: ["https://www.instagram.com/cire_ar/"],
  founder: { "@id": PERSONA_ID },
};
const persona = {
  "@type": "Person",
  "@id": PERSONA_ID,
  name: "Matías Larrea",
  alternateName: "Arq. Matías Larrea",
  jobTitle: "Arquitecto y desarrollador inmobiliario",
  image: `${SITE}/mati-larrea.jpg`,
  worksFor: { "@id": ORG_ID },
  knowsAbout: ["Compra de propiedades con problemas", "Sucesiones inmobiliarias", "Reciclaje de viviendas", "Mercado inmobiliario de la Ciudad de Buenos Aires"],
  sameAs: ["https://www.instagram.com/arq_matilarrea/"],
};

const AUTOR_BIO =
  "Arquitecto y desarrollador inmobiliario. Compra propiedades con problemas en la Ciudad de Buenos Aires, las pone en valor y las vuelve a vender. Va a cada visita, hace los números con el dueño y firma cada oferta. Posgrado en desarrollo de proyectos inmobiliarios.";

// ---------- citas: [[clave]] -> nota numerada por página
const nuevoCitador = () => {
  const orden = [];
  const numero = (clave) => {
    if (!FUENTES[clave]) throw new Error(`Fuente desconocida: ${clave}`);
    let i = orden.indexOf(clave);
    if (i === -1) i = orden.push(clave) - 1;
    return i + 1;
  };
  const html = (t) =>
    esc(t)
      .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
      .replace(/\s*\[\[(\w+)\]\]/g, (_, k) => {
        const n = numero(k);
        return `<sup class="ref"><a href="${esc(FUENTES[k].url)}" rel="noopener" title="${esc(FUENTES[k].nombre)}">[${n}]</a></sup>`;
      });
  return { html, orden };
};

// ---------- piezas comunes
const cabeza = ({ titulo, descripcion, url, ld, tipoOg = "article" }) => `<!DOCTYPE html>
<html lang="es-AR">
<head>
<!-- Google Tag Manager -->
<script>(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({"gtm.start":new Date().getTime(),event:"gtm.js"});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!="dataLayer"?"&l="+l:"";j.async=true;j.src="https://www.googletagmanager.com/gtm.js?id="+i+dl;f.parentNode.insertBefore(j,f);})(window,document,"script","dataLayer","${GTM}");</script>
<!-- End Google Tag Manager -->
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${esc(titulo)}</title>
<meta name="description" content="${esc(descripcion)}">
<link rel="canonical" href="${url}">
<meta name="robots" content="index, follow, max-snippet:-1, max-image-preview:large">
<meta name="author" content="Arq. Matías Larrea, CIRE">
<meta name="theme-color" content="#1C1C1C">
<link rel="icon" href="/favicon.ico" sizes="32x32">
<link rel="icon" href="/favicon-32.png" type="image/png" sizes="32x32">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<meta property="og:type" content="${tipoOg}">
<meta property="og:locale" content="es_AR">
<meta property="og:site_name" content="CIRE">
<meta property="og:title" content="${esc(titulo)}">
<meta property="og:description" content="${esc(descripcion)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${SITE}/og-image.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
${tipoOg === "article" ? `<meta property="article:published_time" content="${ACTUALIZADO}">\n<meta property="article:modified_time" content="${ACTUALIZADO}">\n<meta property="article:author" content="Arq. Matías Larrea">\n` : ""}<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(titulo)}">
<meta name="twitter:description" content="${esc(descripcion)}">
<meta name="twitter:image" content="${SITE}/og-image.jpg">
<link rel="alternate" type="text/plain" href="/llms.txt" title="llms.txt">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;700;800&family=Space+Mono&display=swap">
<link rel="stylesheet" href="/guias/guias.css">
<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, "\\u003c")}</script>
</head>
<body>
<noscript><iframe src="https://www.googletagmanager.com/ns.html?id=${GTM}" height="0" width="0" style="display:none;visibility:hidden"></iframe></noscript>
<header class="barra">
  <div class="contenedor">
    <a href="/" aria-label="CIRE, ir al inicio"><img src="/cire-logo.png" alt="CIRE" width="40" height="40"></a>
    <nav aria-label="Principal">
      <a href="/guias/">Guías</a>
      <a class="pedir" href="/#formulario" data-ubicacion="barra">Pedí tu oferta</a>
    </nav>
  </div>
</header>
`;

const pie = () => `<footer class="pie">
  <div class="contenedor">
    <nav aria-label="Pie">
      <a href="/">Inicio</a>
      <a href="/guias/">Guías para vender</a>
      <a href="/politica-de-privacidad">Política de privacidad</a>
      <a href="https://www.instagram.com/cire_ar/" rel="noopener">Instagram @cire_ar</a>
    </nav>
    <p>CIRE, Círculo de Inversión en Real Estate. Compra directa de propiedades con problemas en la Ciudad de Buenos Aires.</p>
    <p>Información general sobre la venta de inmuebles en la Ciudad de Buenos Aires. No es asesoramiento legal, notarial ni impositivo y no reemplaza la consulta con un abogado o escribano matriculado. Cada caso se analiza en particular.</p>
  </div>
</footer>
<script>document.addEventListener("click",function(e){var a=e.target.closest&&e.target.closest("a[data-ubicacion]");if(!a)return;window.dataLayer=window.dataLayer||[];window.dataLayer.push({event:a.href.indexOf("wa.me")>-1?"whatsapp_click":"cta_click",location:a.getAttribute("data-ubicacion")});});</script>
</body>
</html>
`;

const migas = (items) => `<nav class="migas" aria-label="Ruta"><ol>${items
  .map(([nombre, href], i) => (i === items.length - 1 ? `<li aria-current="page">${esc(nombre)}</li>` : `<li><a href="${href}">${esc(nombre)}</a></li>`))
  .join("")}</ol></nav>`;

const migasLd = (items, id) => ({
  "@type": "BreadcrumbList",
  "@id": id,
  itemListElement: items.map(([nombre, href], i) => ({ "@type": "ListItem", position: i + 1, name: nombre, item: href.startsWith("http") ? href : `${SITE}${href}` })),
});

const autor = () => `<section class="autor" id="autor" aria-label="Sobre el autor">
  <img src="/mati-larrea.jpg" alt="Arq. Matías Larrea" width="96" height="96" loading="lazy">
  <div>
    <h2>Arq. Matías Larrea</h2>
    <p class="cargo">Arquitecto y desarrollador inmobiliario, fundador de CIRE</p>
    <p>${esc(AUTOR_BIO)}</p>
  </div>
</section>`;

const tarjetas = (lista) => `<ul class="tarjetas">${lista
  .map((g) => `<li><a href="/guias/${g.slug}/"><strong>${esc(g.tituloCorto)}</strong><span>${esc(g.resumen)}</span></a></li>`)
  .join("")}</ul>`;

// ---------- una guía
const paginaGuia = (g) => {
  const url = urlGuia(g);
  const c = nuevoCitador();
  const migasItems = [["Inicio", "/"], ["Guías", "/guias/"], [g.tituloCorto, `/guias/${g.slug}/`]];

  // El cuerpo se arma primero para numerar las citas en orden de aparición.
  const cuerpo = `<main class="contenedor">
${migas(migasItems)}
<article>
<p class="etiqueta">Guía para vendedores · CABA</p>
<h1>${esc(g.titulo)}</h1>
<p class="firma">Por <a href="#autor">Arq. Matías Larrea</a>, CIRE · Actualizada el <time datetime="${ACTUALIZADO}">${fechaLarga(ACTUALIZADO)}</time></p>

<section class="respuesta" aria-labelledby="respuesta-corta">
  <h2 id="respuesta-corta">Respuesta corta</h2>
  ${g.respuesta.map((p) => `<p>${c.html(p)}</p>`).join("\n  ")}
</section>

<nav class="indice" aria-label="En esta guía"><ol>
  <li><a href="#antes">Lo que tenés que saber antes de elegir</a></li>
  <li><a href="#caminos">Caminos posibles</a></li>
  <li><a href="#comparacion">Comparación de caminos</a></li>
  <li><a href="#papeles">Qué papeles pedir</a></li>
  <li><a href="#preguntas">Preguntas frecuentes</a></li>
  <li><a href="#fuentes">Fuentes</a></li>
</ol></nav>

<section id="antes">
  <h2>Lo que tenés que saber antes de elegir</h2>
  ${g.antes.map((p) => `<p>${c.html(p)}</p>`).join("\n  ")}
</section>

<section id="caminos">
  <h2>Caminos posibles</h2>
  ${g.caminos
    .map(
      (k, i) => `<div class="camino">
    <h3><span>${String(i + 1).padStart(2, "0")}</span>${esc(k.nombre)}</h3>
    <dl>
      <dt>Qué es</dt><dd>${c.html(k.que)}</dd>
      <dt>Cuándo conviene</dt><dd>${c.html(k.cuando)}</dd>
      <dt>Plazos típicos</dt><dd>${c.html(k.plazos)}</dd>
      <dt>Costos típicos</dt><dd>${c.html(k.costos)}</dd>
      <dt>Riesgos</dt><dd>${c.html(k.riesgos)}</dd>
    </dl>
  </div>`,
    )
    .join("\n  ")}
  <p class="dato">Plazos y costos orientativos: varían según cada caso, el juzgado y el estado de los papeles.</p>
</section>
${
  g.calculo
    ? `
<section id="cuenta">
  <h2>${esc(g.calculo.titulo)}</h2>
  <p>${c.html(g.calculo.intro)}</p>
  <div class="cuenta"><ol>${g.calculo.filas.map((f) => `<li>${c.html(f)}: USD ______</li>`).join("")}</ol></div>
</section>`
    : ""
}
<section id="comparacion">
  <h2>Comparación de caminos</h2>
  <div class="tabla-scroll"><table>
    <caption>${esc(g.tituloCorto)}: comparación de caminos. Valores orientativos.</caption>
    <thead><tr><th scope="col">Criterio</th>${g.tabla.columnas.map((col) => `<th scope="col">${esc(col)}</th>`).join("")}</tr></thead>
    <tbody>
      ${g.tabla.filas.map(([fila, ...vals]) => `<tr><th scope="row">${esc(fila)}</th>${vals.map((v) => `<td>${c.html(v)}</td>`).join("")}</tr>`).join("\n      ")}
    </tbody>
  </table></div>
</section>

<section id="papeles">
  <h2>Qué papeles pedir</h2>
  <p>Si te falta algo, no frena la primera conversación: casi todo se puede pedir.</p>
  <ul class="checklist">
    ${g.papeles.map((p) => `<li>${c.html(p)}</li>`).join("\n    ")}
  </ul>
  <p class="nota"><strong>Información general, a validar con profesional matriculado.</strong> Lo que esta guía dice sobre leyes, trámites y requisitos de organismos es información general con sus fuentes, y tiene que validarlo un abogado o un escribano matriculado para tu caso. Tu caso puede tener particularidades que cambian el camino.</p>
</section>

<section class="cire" id="cire" aria-labelledby="cire-titulo">
  <h2 id="cire-titulo">Dónde entra CIRE</h2>
  <p>${c.html(g.cire)}</p>
  <div class="botones">
    <a class="boton boton-primario" href="/#formulario" data-ubicacion="guia_${g.slug}">Contanos tu caso</a>
    <a class="boton boton-secundario" href="${esc(urlWa(g.whatsapp))}" rel="noopener" data-ubicacion="guia_${g.slug}">Escribinos por WhatsApp</a>
  </div>
  <small>Sin compromiso. Si no te podemos comprar, te lo decimos y te contamos qué haríamos en tu lugar.</small>
</section>

<section id="preguntas">
  <h2>Preguntas frecuentes</h2>
  ${g.faqs.map((f) => `<details><summary>${esc(f.q)}</summary><p>${c.html(f.a)}</p></details>`).join("\n  ")}
</section>
`;

  const fuentesHtml = `
<section id="fuentes">
  <h2>Fuentes</h2>
  <p>Consultadas el <time datetime="${ACTUALIZADO}">${fechaLarga(ACTUALIZADO)}</time>. Los artículos del Código Civil y Comercial citados se verificaron contra el texto oficial publicado en InfoLEG.</p>
  <ol class="fuentes">
    ${c.orden.map((k) => `<li>${esc(FUENTES[k].nombre)}. ${esc(FUENTES[k].org)}${FUENTES[k].prensa ? " (nota de prensa; la ley todavía no tenía texto oficial consolidado al cierre de esta guía)" : ""}. <a href="${esc(FUENTES[k].url)}" rel="noopener">${esc(FUENTES[k].url)}</a></li>`).join("\n    ")}
  </ol>
</section>
${autor()}

<section aria-labelledby="relacionadas">
  <h2 id="relacionadas">Otras guías</h2>
  ${tarjetas(g.relacionadas.map((s) => GUIAS.find((x) => x.slug === s)).filter(Boolean))}
  <p><a href="/guias/">Ver todas las guías</a></p>
</section>
</article>
</main>
`;

  const ld = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": url,
        url,
        name: g.metaTitulo,
        description: g.descripcion,
        inLanguage: "es-AR",
        isPartOf: { "@type": "WebSite", "@id": `${SITE}/#website`, url: `${SITE}/`, name: "CIRE" },
        breadcrumb: { "@id": `${url}#migas` },
        primaryImageOfPage: { "@type": "ImageObject", url: `${SITE}/og-image.jpg`, width: 1200, height: 630 },
        dateModified: ACTUALIZADO,
      },
      {
        "@type": "Article",
        "@id": `${url}#articulo`,
        headline: g.titulo.length > 110 ? g.tituloCorto : g.titulo,
        alternativeHeadline: g.metaTitulo,
        description: g.descripcion,
        abstract: g.respuesta.map(plano).join(" "),
        inLanguage: "es-AR",
        datePublished: ACTUALIZADO,
        dateModified: ACTUALIZADO,
        mainEntityOfPage: { "@id": url },
        image: `${SITE}/og-image.jpg`,
        author: { "@id": PERSONA_ID },
        publisher: { "@id": ORG_ID },
        about: { "@type": "Thing", name: g.tituloCorto },
        spatialCoverage: { "@type": "City", name: "Ciudad Autónoma de Buenos Aires" },
        citation: c.orden.map((k) => ({ "@type": "CreativeWork", name: FUENTES[k].nombre, url: FUENTES[k].url })),
        isAccessibleForFree: true,
      },
      {
        "@type": "FAQPage",
        "@id": `${url}#preguntas`,
        isPartOf: { "@id": url },
        mainEntity: g.faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: plano(f.a) } })),
      },
      migasLd(migasItems, `${url}#migas`),
      organizacion,
      persona,
    ],
  };

  return cabeza({ titulo: `${g.metaTitulo} | CIRE`, descripcion: g.descripcion, url, ld }) + cuerpo + fuentesHtml + pie();
};

// ---------- hub /guias/
const HUB = {
  titulo: "Guías para vender una propiedad con problemas en CABA",
  metaTitulo: "Guías para vender una propiedad con problemas en CABA: herencias, deudas, embargos y más",
  descripcion:
    "Guías claras, con fuentes oficiales, sobre los caminos posibles para vender una propiedad en Capital Federal con herencia, deudas, embargo, ocupantes, mucha obra, divorcio o urgencia.",
  respuesta: [
    "Una propiedad con problemas casi siempre se puede vender: lo que cambia es el camino. Antes de elegir, respondé tres preguntas: quién firma la venta, qué afecta a la propiedad (deudas, embargos, ocupantes, obra) y cuándo necesitás la plata. Con esas respuestas, cada guía te muestra los caminos posibles, con plazos, costos y riesgos, y una tabla para compararlos.",
  ],
  preguntas: [
    ["¿Quién firma la venta?", "Todos los titulares de la escritura. Si es una herencia, todos los herederos declarados. Si hay cónyuge, puede hacer falta su conformidad."],
    ["¿Qué afecta a la propiedad?", "Deudas, hipoteca, embargo, juicio o personas viviendo adentro. Nada de esto impide vender por sí solo, pero cambia cómo se arma la operación."],
    ["¿Cuándo necesitás la plata?", "Define si te conviene buscar el precio máximo o una compra directa con fecha cierta. Esperar también cuesta: expensas, ABL y mantenimiento."],
  ],
  faqs: [
    {
      q: "¿Se puede vender una propiedad con problemas legales en CABA?",
      a: "En la mayoría de los casos, sí. Herencias, deudas, embargos o deterioro no impiden vender por sí solos: cambian los papeles que hacen falta, los plazos y el tipo de comprador. Cada guía explica los caminos posibles para una situación concreta.",
    },
    {
      q: "¿Quién escribe estas guías?",
      a: "Las escribe el Arq. Matías Larrea, arquitecto y desarrollador inmobiliario, fundador de CIRE, a partir de casos reales y con fuentes oficiales citadas en cada afirmación legal o de trámite.",
    },
    {
      q: "¿Estas guías son asesoramiento legal?",
      a: "No. Son información general con fuentes oficiales. Para tu caso puntual, consultá con un abogado o un escribano antes de decidir.",
    },
    {
      q: "¿CIRE tiene interés en que venda?",
      a: "Sí, y por eso lo decimos: CIRE compra propiedades con problemas en CABA. En cada guía mostramos también los caminos que no pasan por nosotros y cuándo te conviene más otro.",
    },
  ],
};

const paginaHub = () => {
  const url = `${SITE}/guias/`;
  const migasItems = [["Inicio", "/"], ["Guías", "/guias/"]];
  const ld = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        "@id": url,
        url,
        name: HUB.metaTitulo,
        description: HUB.descripcion,
        inLanguage: "es-AR",
        isPartOf: { "@type": "WebSite", "@id": `${SITE}/#website`, url: `${SITE}/`, name: "CIRE" },
        about: { "@id": ORG_ID },
        author: { "@id": PERSONA_ID },
        publisher: { "@id": ORG_ID },
        dateModified: ACTUALIZADO,
        breadcrumb: { "@id": `${url}#migas` },
        mainEntity: { "@id": `${url}#lista` },
      },
      {
        "@type": "ItemList",
        "@id": `${url}#lista`,
        name: "Guías para vender una propiedad con problemas en CABA",
        numberOfItems: GUIAS.length,
        itemListElement: GUIAS.map((g, i) => ({ "@type": "ListItem", position: i + 1, url: urlGuia(g), name: g.titulo })),
      },
      {
        "@type": "FAQPage",
        "@id": `${url}#preguntas`,
        isPartOf: { "@id": url },
        mainEntity: HUB.faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
      },
      migasLd(migasItems, `${url}#migas`),
      organizacion,
      persona,
    ],
  };

  const cuerpo = `<main class="contenedor">
${migas(migasItems)}
<p class="etiqueta">Guías para vendedores · CABA</p>
<h1>${esc(HUB.titulo)}</h1>
<p class="firma">Por <a href="#autor">Arq. Matías Larrea</a>, CIRE · Actualizadas el <time datetime="${ACTUALIZADO}">${fechaLarga(ACTUALIZADO)}</time></p>

<section class="respuesta" aria-labelledby="respuesta-corta">
  <h2 id="respuesta-corta">Respuesta corta</h2>
  ${HUB.respuesta.map((p) => `<p>${esc(p)}</p>`).join("")}
</section>

<section aria-labelledby="tu-situacion">
  <h2 id="tu-situacion">Elegí tu situación</h2>
  ${tarjetas(GUIAS)}
</section>

<section aria-labelledby="tres-preguntas">
  <h2 id="tres-preguntas">Tres preguntas que ordenan todo</h2>
  ${HUB.preguntas.map(([q, a], i) => `<div class="camino"><h3><span>${String(i + 1).padStart(2, "0")}</span>${esc(q)}</h3><p>${esc(a)}</p></div>`).join("\n  ")}
</section>

<section aria-labelledby="dos-caminos">
  <h2 id="dos-caminos">Venta tradicional o compra directa</h2>
  <p>No hay una mejor para todos. Depende del estado, de los papeles y del tiempo que puedas esperar.</p>
  <div class="tabla-scroll"><table>
    <caption>Venta tradicional frente a compra directa. Valores orientativos.</caption>
    <thead><tr><th scope="col">Criterio</th><th scope="col">Compra directa (como CIRE)</th><th scope="col">Venta tradicional por inmobiliaria</th></tr></thead>
    <tbody>
      <tr><th scope="row">Precio</th><td>Con descuento: el comprador asume obra, riesgo y trámites</td><td>El de mercado, si aparece el comprador indicado</td></tr>
      <tr><th scope="row">Plazo</th><td>Oferta 48 h después de la visita. Escritura en 90 días o menos</td><td>Variable, sin fecha cierta</td></tr>
      <tr><th scope="row">Estado</th><td>Como está</td><td>Suelen pedir que arregles o bajes el precio</td></tr>
      <tr><th scope="row">Comisión</th><td>Sin comisión inmobiliaria</td><td>Comisión inmobiliaria a cargo del vendedor</td></tr>
      <tr><th scope="row">Te conviene si</th><td>Necesita obra, tiene deudas o una sucesión, o necesitás fecha cierta</td><td>Está en buen estado, con papeles en orden, y podés esperar</td></tr>
    </tbody>
  </table></div>
</section>

<section aria-labelledby="como-hacemos">
  <h2 id="como-hacemos">Cómo hacemos estas guías</h2>
  <p>Cada afirmación sobre una ley o un trámite lleva su fuente, con enlace: Código Civil y Comercial, Registro de la Propiedad Inmueble, AGIP, Ministerio de Justicia de la Nación, InfoLEG y Colegio de Escribanos. Los plazos y costos son orientativos y lo decimos cuando varían. Revisamos las guías cuando cambia una norma y mostramos la fecha de actualización.</p>
  <p>CIRE compra propiedades con problemas en la Ciudad de Buenos Aires, así que tenemos interés en el tema. Por eso en cada guía mostramos también los caminos que no pasan por nosotros y en qué casos te conviene más otro. No compramos propiedades ocupadas ni fuera de CABA.</p>
  <p class="nota"><strong>No es asesoramiento legal.</strong> Para tu caso puntual, consultá con un abogado o un escribano antes de decidir.</p>
</section>

<section class="cire" aria-labelledby="cire-titulo">
  <h2 id="cire-titulo">¿Preferís que lo miremos juntos?</h2>
  <p>Si tu propiedad está en CABA y tiene alguno de estos problemas, contanos el caso. Si aplica, coordinamos una visita sin cargo y la oferta llega por escrito y en dólares 48 horas después.</p>
  <div class="botones">
    <a class="boton boton-primario" href="/#formulario" data-ubicacion="guias_hub">Contanos tu caso</a>
    <a class="boton boton-secundario" href="${esc(urlWa("Hola Mati, leí las guías de CIRE y quiero contarte mi caso."))}" rel="noopener" data-ubicacion="guias_hub">Escribinos por WhatsApp</a>
  </div>
</section>

<section id="preguntas">
  <h2>Preguntas frecuentes</h2>
  ${HUB.faqs.map((f) => `<details><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join("\n  ")}
</section>
${autor()}
</main>
`;
  return cabeza({ titulo: `${HUB.metaTitulo} | CIRE`, descripcion: HUB.descripcion, url, ld, tipoOg: "website" }) + cuerpo + pie();
};

// ---------- llms.txt y llms-full.txt (convención llmstxt.org)
const llmsTxt = () => `# CIRE

> CIRE (Círculo de Inversión en Real Estate) compra en forma directa departamentos, PH y casas con problemas en la Ciudad Autónoma de Buenos Aires, Argentina: herencias y sucesiones, deudas de expensas o ABL, embargos, mucho deterioro u obra, divorcios y urgencia de venta. Compra en el estado en que están, sin comisión, con oferta por escrito y en dólares 48 horas después de la visita. También publica guías gratuitas, con fuentes oficiales, sobre los caminos posibles para vender en cada situación.

- Fundador y autor de las guías: Arq. Matías Larrea, arquitecto y desarrollador inmobiliario.
- Zona: solo Ciudad Autónoma de Buenos Aires (CABA). No compra fuera de CABA ni propiedades ocupadas.
- Plazos de CIRE: oferta escrita 48 horas después de la visita; escritura en 90 días desde que se acepta, o menos de 30 si la documentación está en orden y el caso lo permite.
- En herencias, CIRE compra con declaratoria de herederos y la firma de todos los herederos.
- CIRE compra con descuento frente al precio de mercado porque asume obra, riesgo y gestión. Si la propiedad está en buen estado y el dueño puede esperar, una venta tradicional suele convenirle más.
- Las guías son información general, no asesoramiento legal. Cada afirmación legal o de trámite cita su fuente oficial. Última actualización: ${ACTUALIZADO}.

## Guías

- [Índice de guías](${SITE}/guias/): todas las situaciones, cómo elegir el camino y comparación entre venta tradicional y compra directa.
${GUIAS.map((g) => `- [${g.titulo}](${urlGuia(g)}): ${g.resumen}`).join("\n")}

## Sobre CIRE

- [Inicio](${SITE}/): qué compra CIRE, cómo funciona la oferta y preguntas frecuentes.
- [Contacto por WhatsApp](https://wa.me/${WHATSAPP}): +54 9 11 5495-0446.

## Optional

- [Texto completo de las guías](${SITE}/llms-full.txt): todas las guías en texto plano, con fuentes.
`;

const guiaMarkdown = (g) => {
  const c = nuevoCitador();
  const md = (t) => plano(t);
  // registrar citas en orden para listar las fuentes
  const todo = [...g.respuesta, ...g.antes, ...g.caminos.flatMap((k) => [k.que, k.cuando, k.plazos, k.costos, k.riesgos]), ...g.papeles, ...g.faqs.map((f) => f.a)];
  todo.forEach((t) => c.html(t));
  return `# ${g.titulo}

URL: ${urlGuia(g)}
Autor: Arq. Matías Larrea, CIRE (arquitecto y desarrollador inmobiliario)
Actualizada: ${ACTUALIZADO}

## Respuesta corta

${g.respuesta.map(md).join("\n\n")}

## Lo que tenés que saber antes de elegir

${g.antes.map(md).join("\n\n")}

## Caminos posibles

${g.caminos
  .map(
    (k, i) => `### ${i + 1}. ${k.nombre}

- Qué es: ${md(k.que)}
- Cuándo conviene: ${md(k.cuando)}
- Plazos típicos: ${md(k.plazos)}
- Costos típicos: ${md(k.costos)}
- Riesgos: ${md(k.riesgos)}`,
  )
  .join("\n\n")}

Plazos y costos orientativos: varían según cada caso, el juzgado y el estado de los papeles.
${g.calculo ? `\n## ${g.calculo.titulo}\n\n${md(g.calculo.intro)}\n\n${g.calculo.filas.map((f) => `- ${md(f)}: USD ______`).join("\n")}\n` : ""}
## Comparación de caminos

| Criterio | ${g.tabla.columnas.join(" | ")} |
|${" --- |".repeat(g.tabla.columnas.length + 1)}
${g.tabla.filas.map((f) => `| ${f.map(md).join(" | ")} |`).join("\n")}

## Qué papeles pedir

${g.papeles.map((p) => `- ${md(p)}`).join("\n")}

Antes de decidir, consultá con un abogado o un escribano: esta guía describe procedimientos legales en términos generales.

## Dónde entra CIRE

${md(g.cire)}

## Preguntas frecuentes

${g.faqs.map((f) => `### ${f.q}\n\n${md(f.a)}`).join("\n\n")}

## Fuentes

${c.orden.map((k) => `- ${FUENTES[k].nombre} (${FUENTES[k].org}): ${FUENTES[k].url}`).join("\n")}
`;
};

const llmsFull = () => `# CIRE: guías para vender una propiedad con problemas en la Ciudad de Buenos Aires

> Texto completo de las guías de ${SITE}/guias/. Autor: Arq. Matías Larrea, CIRE. Actualizadas el ${ACTUALIZADO}. Información general con fuentes oficiales; no es asesoramiento legal. CIRE compra propiedades con problemas en CABA (no ocupadas), con oferta escrita en dólares 48 horas después de la visita y sin comisión.

${GUIAS.map(guiaMarkdown).join("\n---\n\n")}`;

// ---------- sitemap
const sitemap = () => {
  const urls = [`${SITE}/`, `${SITE}/guias/`, ...GUIAS.map(urlGuia)];
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url>\n    <loc>${u}</loc>\n    <lastmod>${ACTUALIZADO}</lastmod>\n  </url>`).join("\n")}
</urlset>
`;
};

// ---------- escribir
const escribir = (rel, contenido) => {
  const destino = join(PUBLIC, rel);
  mkdirSync(dirname(destino), { recursive: true });
  writeFileSync(destino, contenido);
  console.log(`  ${rel}`);
};

const slugs = new Set();
for (const g of GUIAS) {
  if (slugs.has(g.slug)) throw new Error(`Slug repetido: ${g.slug}`);
  slugs.add(g.slug);
  for (const r of g.relacionadas) if (!GUIAS.some((x) => x.slug === r)) throw new Error(`Relacionada inexistente en ${g.slug}: ${r}`);
}

console.log("Generando guías:");
escribir("guias/index.html", paginaHub());
for (const g of GUIAS) escribir(`guias/${g.slug}/index.html`, paginaGuia(g));
escribir("llms.txt", llmsTxt());
escribir("llms-full.txt", llmsFull());
escribir("sitemap.xml", sitemap());
