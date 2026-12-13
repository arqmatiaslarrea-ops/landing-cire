// Genera las guías estáticas de cireinversores.com/guias/ para buscadores y asistentes de IA.
// Mismo patrón que inmobiliaria/scripts/guias: las IAs que rastrean la web casi nunca ejecutan JavaScript,
// por eso cada guía es HTML completo (no pasa por React), con el CSS adentro para que cargue de una.
// Salida, dentro de public/ (Vite la copia tal cual a dist/):
//   guias/index.html, guias/<slug>/index.html, llms.txt, llms-full.txt y sitemap.xml.
// Uso: npm run guias   (después de editar contenido.mjs o fuentes.mjs; los archivos generados se commitean)

import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { GUIAS, ACTUALIZADO } from "./contenido.mjs";
import { FUENTES } from "./fuentes.mjs";

const SITE = "https://www.cireinversores.com";
const PUBLIC = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "public");
const WHATSAPP = "5491154950446";
const GTM = "GTM-KGWKD4W3";
const IMAGEN = `${SITE}/cire-logo.png`;

const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const mesAnio = (iso) => {
  const [a, m] = iso.split("-").map(Number);
  return `${MESES[m - 1]} ${a}`;
};

const NOTA_LEGAL = "Información general, a validar con profesional matriculado.";
const DISCLAIMER = "No constituye oferta pública ni asesoramiento financiero, legal o impositivo.";

const esc = (t) => String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
// Texto plano (JSON-LD, llms.txt): sin marcas de cita, negritas ni enlaces.
const plano = (t) =>
  String(t)
    .replace(/\s*\[\[\w+\]\]/g, "")
    .replace(/\*\*(.+?)\*\*/g, "$1")
    .replace(/\{\{[\w-]+\|(.+?)\}\}/g, "$1")
    .trim();

const urlGuia = (g) => `${SITE}/guias/${g.slug}/`;
const urlWa = (texto) => `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(texto)}`;

// ---------- entidades compartidas (mismos @id que el JSON-LD de index.html)
const ORG_ID = `${SITE}/#organization`;
const PERSONA_ID = `${SITE}/#matias-larrea`;
const WEB_ID = `${SITE}/#website`;
export const organizacion = {
  "@type": "Organization",
  "@id": ORG_ID,
  name: "CIRE Inversores",
  alternateName: ["CIRE", "Círculo de Inversión en Real Estate"],
  url: `${SITE}/`,
  logo: { "@type": "ImageObject", url: IMAGEN, width: 1081, height: 1081 },
  description:
    "CIRE arma operaciones privadas de Fix & Flip en la Ciudad de Buenos Aires: compra propiedades con problemas por debajo del valor de mercado, las reforma y las vende. Los inversores participan desde USD 20.000 con un mutuo a su nombre y un contrato de desarrollo, con rendición mensual. No constituye oferta pública.",
  areaServed: { "@type": "City", name: "Ciudad Autónoma de Buenos Aires", containedInPlace: { "@type": "Country", name: "Argentina" } },
  telephone: "+54 9 11 5495-0446",
  founder: { "@id": PERSONA_ID },
  sameAs: ["https://www.cireinmobiliaria.com/"],
};
export const persona = {
  "@type": "Person",
  "@id": PERSONA_ID,
  name: "Matías Larrea",
  alternateName: "Arq. Matías Larrea",
  jobTitle: "Arquitecto, fundador de CIRE",
  image: `${SITE}/mati-larrea.jpg`,
  worksFor: { "@id": ORG_ID },
  memberOf: { "@type": "Organization", name: "Cámara Argentina de Flipping Inmobiliario", alternateName: "CAFI" },
  knowsAbout: ["Fix & Flip", "Flipping inmobiliario", "Compra de propiedades con problemas", "Reciclaje de viviendas", "Mercado inmobiliario de la Ciudad de Buenos Aires"],
  sameAs: ["https://www.instagram.com/arq_matilarrea/"],
};
const sitioWeb = { "@type": "WebSite", "@id": WEB_ID, url: `${SITE}/`, name: "CIRE Inversores", inLanguage: "es-AR", publisher: { "@id": ORG_ID } };

const AUTOR_BIO =
  "Arquitecto y fundador de CIRE, con posgrado en desarrollo inmobiliario. Compra propiedades con problemas en la Ciudad de Buenos Aires, dirige su reforma y las vende, con inversores que participan por operación. Integra la comisión revisora de cuentas de la Cámara Argentina de Flipping Inmobiliario (CAFI) desde su fundación.";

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
      .replace(/\{\{([\w-]+)\|(.+?)\}\}/g, (_, slug, texto) => {
        if (!GUIAS.some((g) => g.slug === slug)) throw new Error(`Enlace a guía inexistente: ${slug}`);
        return `<a href="/guias/${slug}/">${texto}</a>`;
      })
      .replace(/\s*\[\[(\w+)\]\]/g, (_, k) => {
        const n = numero(k);
        return `<sup class="ref"><a href="#fuente-${n}" title="${esc(FUENTES[k].nombre)}">[${n}]</a></sup>`;
      });
  return { html, orden };
};

// Fuentes de una guía: las citadas, y siempre la web de CIRE para lo que CIRE dice de su método.
const fuentesDe = (c) => (c.orden.includes("cire") ? c.orden : [...c.orden, "cire"]);

// ---------- estilos (sistema de marca CIRE, igual que la landing: negro #1C1C1C, gris #282828,
// blanco #EFEFEF, naranja #FF551A como acento; Inter 800 en mayúsculas y Space Mono; esquinas rectas)
const CSS = `:root{--negro:#1c1c1c;--gris:#282828;--linea:#3a3a3a;--blanco:#efefef;--tenue:#adadad;--naranja:#ff551a;--naranja-hover:#e8440c}
*{box-sizing:border-box}html{-webkit-text-size-adjust:100%}
body{margin:0;background:var(--negro);color:var(--blanco);font-family:Inter,system-ui,-apple-system,"Segoe UI",sans-serif;font-size:17px;line-height:1.6;font-feature-settings:"ss01" on,"cv11" on;-webkit-font-smoothing:antialiased}
a{color:var(--blanco);text-decoration-color:var(--naranja);text-underline-offset:3px}a:hover{color:var(--naranja)}
:focus-visible{outline:2px solid var(--naranja);outline-offset:2px}img{max-width:100%;height:auto;display:block}
.contenedor{max-width:860px;margin:0 auto;padding:0 24px}
.barra{border-bottom:1px solid var(--linea);background:#141414}
.barra .contenedor{display:flex;align-items:center;justify-content:space-between;gap:16px;padding-top:14px;padding-bottom:14px;max-width:1100px}
.barra .marca{display:flex;align-items:center;gap:10px;text-decoration:none;font-family:"Space Mono",ui-monospace,monospace;font-size:13px;color:var(--tenue);text-transform:uppercase}
.barra img{width:40px;height:40px}
.barra nav{display:flex;align-items:center;gap:18px;font-size:15px}
.barra nav a{text-decoration:none;color:var(--tenue)}.barra nav a:hover{color:var(--blanco)}
.barra .pedir{background:var(--naranja);color:#fff;font-weight:700;padding:8px 14px;clip-path:polygon(8px 0,100% 0,100% calc(100% - 8px),calc(100% - 8px) 100%,0 100%,0 8px)}
.barra .pedir:hover{background:var(--naranja-hover);color:#fff}
.migas{font-family:"Space Mono",ui-monospace,monospace;font-size:13px;color:var(--tenue);margin:28px 0 0}
.migas ol{list-style:none;padding:0;margin:0;display:flex;flex-wrap:wrap;gap:6px}
.migas li+li::before{content:"/";margin-right:6px;color:#666}.migas a{color:var(--tenue);text-decoration:none}.migas a:hover{color:var(--naranja)}
.etiqueta{font-family:"Space Mono",ui-monospace,monospace;font-size:13px;color:var(--naranja);margin:28px 0 8px;text-transform:uppercase;letter-spacing:.04em}
h1,h2{font-weight:800;text-transform:uppercase;letter-spacing:-.02em;line-height:1.04;text-wrap:balance}
h1{font-size:clamp(2rem,5vw,3.1rem);margin:0 0 16px}
h2{font-size:clamp(1.3rem,3vw,1.8rem);margin:56px 0 16px;padding-top:18px;border-top:1px solid var(--linea)}
h3{font-size:1.15rem;font-weight:700;letter-spacing:-.01em;margin:0 0 10px}
.firma{color:var(--tenue);font-size:15px;margin:0 0 28px}.firma time,.dato{font-family:"Space Mono",ui-monospace,monospace;font-size:14px}
.respuesta{background:var(--gris);border-left:3px solid var(--naranja);padding:20px 22px;margin:0 0 8px}
.respuesta h2{margin:0 0 8px;padding:0;border:0;font-size:1rem;color:var(--naranja);letter-spacing:.02em}
.respuesta p{margin:0 0 10px;font-size:1.05rem}.respuesta p:last-child{margin-bottom:0}
.indice{margin:24px 0 0;font-size:15px}.indice ol{margin:0;padding-left:20px;color:var(--tenue)}.indice a{color:var(--tenue)}
.pasos{padding-left:22px}.pasos li{margin-bottom:10px}
.camino{background:var(--gris);box-shadow:0 0 0 1px var(--linea);padding:20px 22px;margin:0 0 16px}
.camino h3{display:flex;gap:12px;align-items:baseline}.camino h3 span{font-family:"Space Mono",ui-monospace,monospace;color:var(--naranja);font-size:14px}
.camino p{margin:0}
.tabla-scroll{overflow-x:auto;-webkit-overflow-scrolling:touch;border:1px solid var(--linea)}
table{border-collapse:collapse;width:100%;min-width:640px;font-size:15px;line-height:1.45}
caption{text-align:left;color:var(--tenue);font-size:14px;padding:10px 14px;caption-side:bottom}
th,td{text-align:left;vertical-align:top;padding:12px 14px;border-bottom:1px solid var(--linea)}
thead th{background:#141414;font-size:14px}thead th:nth-child(2){color:var(--naranja)}
tbody th{font-family:"Space Mono",ui-monospace,monospace;font-weight:400;font-size:13px;color:var(--tenue);width:9rem}
.checklist{list-style:none;padding:0;margin:0}
.checklist li{position:relative;padding:8px 0 8px 30px;border-bottom:1px solid #2f2f2f}
.checklist li::before{content:"";position:absolute;left:0;top:14px;width:14px;height:14px;border:1px solid #8a8a8a}
.nota{background:#222;border-left:2px solid var(--blanco);padding:14px 18px;font-size:15px;color:#d8d8d8;margin:20px 0 0}.nota strong{color:var(--blanco)}
.cire{background:var(--blanco);color:var(--negro);padding:26px 24px;margin-top:56px}
.cire h2{margin-top:0;border:0;padding:0;color:var(--negro)}.cire p{margin:0 0 18px}
.botones{display:flex;flex-wrap:wrap;gap:12px}
.boton{display:inline-block;font-weight:700;text-decoration:none;padding:14px 20px}
.boton-primario{background:var(--naranja);color:#fff;clip-path:polygon(10px 0,100% 0,100% calc(100% - 10px),calc(100% - 10px) 100%,0 100%,0 10px)}
.boton-primario:hover{background:var(--naranja-hover);color:#fff}
.boton-secundario{border:1px solid var(--negro);color:var(--negro)}.boton-secundario:hover{background:var(--negro);color:var(--blanco)}
.cire small{display:block;margin-top:14px;color:#555;font-size:13px}
details{border-bottom:1px solid var(--linea);padding:14px 0}
summary{cursor:pointer;font-weight:700;list-style:none;display:flex;justify-content:space-between;gap:16px}
summary::-webkit-details-marker{display:none}summary::after{content:"+";color:var(--naranja);font-family:"Space Mono",monospace}
details[open] summary::after{content:"-"}details p{margin:10px 0 0;color:#d8d8d8}
.fuentes{font-size:14px;color:var(--tenue);padding-left:22px}.fuentes li{margin-bottom:6px;word-break:break-word}
sup.ref{font-family:"Space Mono",ui-monospace,monospace;font-size:11px;line-height:0}sup.ref a{text-decoration:none;color:var(--naranja);padding:0 1px}
.autor{display:grid;grid-template-columns:96px 1fr;gap:20px;align-items:start;background:var(--gris);padding:22px;margin-top:56px}
.autor img{width:96px;height:96px;object-fit:cover;object-position:top;filter:grayscale(1)}
.autor h2{margin:0 0 4px;border:0;padding:0;font-size:1.1rem}.autor p{margin:0 0 8px;font-size:15px;color:#d8d8d8}
.autor .cargo{font-family:"Space Mono",ui-monospace,monospace;font-size:13px;color:var(--naranja)}
.tarjetas{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:14px;padding:0;list-style:none;margin:0}
.tarjetas a{display:block;height:100%;background:var(--gris);box-shadow:0 0 0 1px var(--linea);padding:18px;text-decoration:none}
.tarjetas a:hover{box-shadow:0 0 0 1px var(--naranja);color:var(--blanco)}
.tarjetas strong{display:block;font-size:1.05rem;margin-bottom:6px}.tarjetas span{color:var(--tenue);font-size:14px;line-height:1.45;display:block}
.condiciones{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:1px;background:var(--linea);border:1px solid var(--linea);margin:0;padding:0;list-style:none}
.condiciones li{background:var(--gris);padding:16px 18px}.condiciones span{display:block;font-family:"Space Mono",ui-monospace,monospace;font-size:13px;color:var(--tenue)}
.condiciones strong{display:block;font-size:1.3rem;color:var(--naranja);margin-top:4px}
.pie{border-top:1px solid var(--linea);background:#141414;margin-top:72px;padding:32px 0 40px;font-size:14px;color:var(--tenue)}
.pie nav{display:flex;flex-wrap:wrap;gap:18px;margin-bottom:14px}.pie a{color:var(--tenue)}.pie p{margin:6px 0}
@media (max-width:600px){.autor{grid-template-columns:1fr}.barra .marca span{display:none}}`;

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
<link rel="icon" href="/favicon.png" type="image/png">
<link rel="apple-touch-icon" href="/favicon.png">
<meta property="og:type" content="${tipoOg}">
<meta property="og:locale" content="es_AR">
<meta property="og:site_name" content="CIRE Inversores">
<meta property="og:title" content="${esc(titulo)}">
<meta property="og:description" content="${esc(descripcion)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${IMAGEN}">
${tipoOg === "article" ? `<meta property="article:published_time" content="${ACTUALIZADO}">\n<meta property="article:modified_time" content="${ACTUALIZADO}">\n<meta property="article:author" content="Arq. Matías Larrea">\n` : ""}<meta name="twitter:card" content="summary">
<meta name="twitter:title" content="${esc(titulo)}">
<meta name="twitter:description" content="${esc(descripcion)}">
<meta name="twitter:image" content="${IMAGEN}">
<link rel="alternate" type="text/plain" href="/llms.txt" title="llms.txt">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;700;800&family=Space+Mono&display=swap">
<style>${CSS}</style>
<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, "\\u003c")}</script>
</head>
<body>
<noscript><iframe src="https://www.googletagmanager.com/ns.html?id=${GTM}" height="0" width="0" style="display:none;visibility:hidden"></iframe></noscript>
<header class="barra">
  <div class="contenedor">
    <a class="marca" href="/" aria-label="CIRE Inversores, ir al inicio"><img src="/cire-logo.png" alt="CIRE" width="40" height="40"><span>Inversores</span></a>
    <nav aria-label="Principal">
      <a href="/guias/">Guías</a>
      <a class="pedir" href="/#formulario" data-ubicacion="barra">Quiero invertir</a>
    </nav>
  </div>
</header>
`;

const pie = () => `<footer class="pie">
  <div class="contenedor">
    <nav aria-label="Pie">
      <a href="/">Inicio</a>
      <a href="/guias/">Guías para inversores</a>
      <a href="https://www.instagram.com/arq_matilarrea/" rel="noopener">Instagram @arq_matilarrea</a>
      <a href="https://www.cireinmobiliaria.com/">¿Querés vender? cireinmobiliaria.com</a>
    </nav>
    <p>CIRE, Círculo de Inversión en Real Estate. Operaciones privadas de Fix &amp; Flip en la Ciudad de Buenos Aires.</p>
    <p><strong>${DISCLAIMER}</strong> Las rentabilidades que se comuniquen son estimadas, dependen de los supuestos de cada operación y no están garantizadas. Toda inversión inmobiliaria tiene riesgos, incluidos demoras en la obra o la venta y un precio de venta menor al proyectado.</p>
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
  itemListElement: items.map(([nombre, href], i) => ({ "@type": "ListItem", position: i + 1, name: nombre, item: `${SITE}${href}` })),
});

const firma = (plural = false) =>
  `<p class="firma">Por <a href="#autor">Arq. Matías Larrea</a>, CIRE · Actualizad${plural ? "as" : "o"}: <time datetime="${ACTUALIZADO}">${mesAnio(ACTUALIZADO)}</time></p>`;

const autor = () => `<section class="autor" id="autor" aria-label="Sobre el autor">
  <img src="/mati-larrea.jpg" alt="Arq. Matías Larrea" width="96" height="96" loading="lazy">
  <div>
    <h2>Arq. Matías Larrea</h2>
    <p class="cargo">Arquitecto, fundador de CIRE y miembro de la CAFI</p>
    <p>${esc(AUTOR_BIO)}</p>
  </div>
</section>`;

const tarjetas = (lista) => `<ul class="tarjetas">${lista
  .map((g) => `<li><a href="/guias/${g.slug}/"><strong>${esc(g.tituloCorto)}</strong><span>${esc(g.resumen)}</span></a></li>`)
  .join("")}</ul>`;

const ctaCire = (ubicacion, textoWa) => `<section class="cire" id="invertir" aria-labelledby="cire-titulo">
  <h2 id="cire-titulo">¿Querés ver una operación concreta?</h2>
  <p>Si el Fix &amp; Flip encaja con tu plazo y tu capital, completá la ficha de la web: son 2 minutos. Te llamo, te mando el análisis de una operación concreta con su escenario proyectado, sus supuestos y sus riesgos, y decidís vos.</p>
  <div class="botones">
    <a class="boton boton-primario" href="/#formulario" data-ubicacion="${ubicacion}">Quiero invertir</a>
    <a class="boton boton-secundario" href="${esc(urlWa(textoWa))}" rel="noopener" data-ubicacion="${ubicacion}">Escribime por WhatsApp</a>
  </div>
  <small>Operaciones desde USD 20.000. ${DISCLAIMER}</small>
</section>`;

const CONDICIONES = [
  ["Ticket desde", "USD 20.000"],
  ["Plazo estimado", "6 a 12 meses"],
  ["Rendición de cuentas", "Mensual"],
  ["Honorarios por adelantado", "0"],
];
const condiciones = () => `<ul class="condiciones">${CONDICIONES.map(([k, v]) => `<li><span>${esc(k)}</span><strong>${esc(v)}</strong></li>`).join("")}</ul>`;

const notaLegal = () => `<p class="nota"><strong>${NOTA_LEGAL}</strong> Lo que esta sección dice sobre leyes, impuestos o productos de terceros es información general. Para tu caso, consultá con tu abogado o contador.</p>`;

// Bloque práctico de cada guía: checklist, caminos posibles o tabla comparativa.
const bloque = (b, c) => {
  const intro = b.intro ? `<p>${c.html(b.intro)}</p>` : "";
  if (b.tipo === "checklist")
    return `<section id="bloque">
  <h2>${esc(b.h2)}</h2>
  ${intro}
  <ul class="checklist">
    ${b.items.map((i) => `<li>${c.html(i)}</li>`).join("\n    ")}
  </ul>
</section>`;
  if (b.tipo === "caminos")
    return `<section id="bloque">
  <h2>${esc(b.h2)}</h2>
  ${intro}
  ${b.items.map((k, i) => `<div class="camino"><h3><span>${String(i + 1).padStart(2, "0")}</span>${esc(k.nombre)}</h3><p>${c.html(k.texto)}</p></div>`).join("\n  ")}
</section>`;
  if (b.tipo === "tabla")
    return `<section id="bloque">
  <h2>${esc(b.h2)}</h2>
  ${intro}
  <div class="tabla-scroll"><table>
    <caption>${esc(b.h2)}. Comparación cualitativa y orientativa, sin rentabilidades.</caption>
    <thead><tr><th scope="col">Criterio</th>${b.columnas.map((col) => `<th scope="col">${esc(col)}</th>`).join("")}</tr></thead>
    <tbody>
      ${b.filas.map(([fila, ...vals]) => `<tr><th scope="row">${esc(fila)}</th>${vals.map((v) => `<td>${c.html(v)}</td>`).join("")}</tr>`).join("\n      ")}
    </tbody>
  </table></div>
</section>`;
  throw new Error(`Tipo de bloque desconocido: ${b.tipo}`);
};

const necesitaNota = (g, claves) => g.legal || claves.some((k) => FUENTES[k].legal);

// ---------- una guía
const paginaGuia = (g) => {
  const url = urlGuia(g);
  const c = nuevoCitador();
  const migasItems = [["Inicio", "/"], ["Guías", "/guias/"], [g.tituloCorto, `/guias/${g.slug}/`]];

  // El cuerpo se arma primero para numerar las citas en orden de aparición.
  const cuerpo = `<main class="contenedor">
${migas(migasItems)}
<article>
<p class="etiqueta">Guía para inversores · Fix &amp; Flip en CABA</p>
<h1>${esc(g.titulo)}</h1>
${firma()}

<section class="respuesta" aria-labelledby="respuesta-corta">
  <h2 id="respuesta-corta">Respuesta corta</h2>
  ${g.respuesta.map((p) => `<p>${c.html(p)}</p>`).join("\n  ")}
</section>

<nav class="indice" aria-label="En esta guía"><ol>
  ${g.secciones.map((s, i) => `<li><a href="#s${i + 1}">${esc(s.h2)}</a></li>`).join("\n  ")}
  <li><a href="#bloque">${esc(g.bloque.h2)}</a></li>
  <li><a href="#preguntas">Preguntas frecuentes</a></li>
  <li><a href="#fuentes">Fuentes</a></li>
</ol></nav>

${g.secciones
  .map(
    (s, i) => `<section id="s${i + 1}">
  <h2>${esc(s.h2)}</h2>
  ${(s.lista ? `<ol class="pasos">${s.lista.map((x) => `<li>${c.html(x)}</li>`).join("")}</ol>\n  ` : "") + (s.p || []).map((p) => `<p>${c.html(p)}</p>`).join("\n  ")}${s.nota ? `\n  ${notaLegal()}` : ""}
</section>`,
  )
  .join("\n\n")}

${bloque(g.bloque, c)}

${ctaCire(`guia_${g.slug}`, g.whatsapp)}

<section id="preguntas">
  <h2>Preguntas frecuentes</h2>
  ${g.faqs.map((f) => `<details><summary>${esc(f.q)}</summary><p>${c.html(f.a)}</p></details>`).join("\n  ")}
</section>
`;

  const claves = fuentesDe(c);
  const fuentesHtml = `
<section id="fuentes">
  <h2>Fuentes</h2>
  <p>Consultadas en ${mesAnio(ACTUALIZADO)}. Lo que se dice sobre el método, los plazos y los documentos de CIRE sale de cómo trabajamos en cada operación, publicado en cireinversores.com.${
    claves.some((k) => k === "ccyc" || k === "lmc") ? " Los artículos de leyes citados se verificaron contra el texto oficial publicado en InfoLEG." : ""
  }</p>
  <ol class="fuentes">
    ${claves.map((k, i) => `<li id="fuente-${i + 1}">${esc(FUENTES[k].nombre)}. ${esc(FUENTES[k].org)}. <a href="${esc(FUENTES[k].url)}" rel="noopener">${esc(FUENTES[k].url)}</a></li>`).join("\n    ")}
  </ol>
  ${necesitaNota(g, claves) ? notaLegal() : ""}
  <p class="nota">${DISCLAIMER}</p>
</section>
${autor()}

<section aria-labelledby="relacionadas">
  <h2 id="relacionadas">Otras guías</h2>
  ${tarjetas(g.relacionadas.map((s) => GUIAS.find((x) => x.slug === s)))}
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
        isPartOf: { "@id": WEB_ID },
        breadcrumb: { "@id": `${url}#migas` },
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
        image: IMAGEN,
        author: { "@id": PERSONA_ID },
        publisher: { "@id": ORG_ID },
        about: { "@type": "Thing", name: g.tituloCorto },
        spatialCoverage: { "@type": "City", name: "Ciudad Autónoma de Buenos Aires" },
        citation: claves.map((k) => ({ "@type": "CreativeWork", name: FUENTES[k].nombre, url: FUENTES[k].url })),
        isAccessibleForFree: true,
      },
      {
        "@type": "FAQPage",
        "@id": `${url}#preguntas`,
        isPartOf: { "@id": url },
        mainEntity: g.faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: plano(f.a) } })),
      },
      migasLd(migasItems, `${url}#migas`),
      sitioWeb,
      organizacion,
      persona,
    ],
  };

  return cabeza({ titulo: `${g.metaTitulo} | CIRE Inversores`, descripcion: g.descripcion, url, ld }) + cuerpo + fuentesHtml + pie();
};

// ---------- hub /guias/
const HUB = {
  titulo: "Guías para invertir en Fix & Flip en la Ciudad de Buenos Aires",
  metaTitulo: "Guías para invertir en Fix & Flip en CABA: cómo funciona, mutuo, plazos y riesgos",
  descripcion:
    "Guías claras para inversores sobre Fix & Flip en Capital Federal: qué es, cómo invertir con CIRE, el contrato de mutuo, plazos, riesgos, cómo evaluar una operación y comparación con alquilar o un plazo fijo.",
  respuesta: [
    "Invertir en Fix & Flip con CIRE es participar en operaciones privadas en las que se compra una propiedad con problemas por debajo del valor de mercado, se reforma y se vende a un comprador final. Participás desde USD 20.000, con un mutuo a tu nombre y un contrato de desarrollo, un plazo estimado de 6 a 12 meses y rendición mensual. La rentabilidad es estimada y no está garantizada.",
  ],
  faqs: [
    {
      q: "¿Quién escribe estas guías?",
      a: "El Arq. Matías Larrea, arquitecto y fundador de CIRE, con posgrado en desarrollo inmobiliario y miembro de la Cámara Argentina de Flipping Inmobiliario (CAFI). Cuando una guía cita una ley o a un tercero, lo indica con su fuente.",
    },
    {
      q: "¿Estas guías son asesoramiento financiero?",
      a: "No. Son información general sobre cómo funciona el Fix & Flip y cómo trabaja CIRE. No constituyen oferta pública ni asesoramiento financiero, legal o impositivo.",
    },
    {
      q: "¿CIRE tiene interés en que invierta?",
      a: "Sí, y por eso lo decimos. Por eso también cada guía explica los riesgos y para quién no es esta inversión.",
    },
    {
      q: "¿Dónde opera CIRE?",
      a: "En la Ciudad Autónoma de Buenos Aires.",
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
        isPartOf: { "@id": WEB_ID },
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
        name: HUB.titulo,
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
      sitioWeb,
      organizacion,
      persona,
    ],
  };

  const cuerpo = `<main class="contenedor">
${migas(migasItems)}
<p class="etiqueta">Guías para inversores · Fix &amp; Flip en CABA</p>
<h1>${esc(HUB.titulo)}</h1>
${firma(true)}

<section class="respuesta" aria-labelledby="respuesta-corta">
  <h2 id="respuesta-corta">Respuesta corta</h2>
  ${HUB.respuesta.map((p) => `<p>${esc(p)}</p>`).join("")}
</section>

<section aria-labelledby="condiciones">
  <h2 id="condiciones">Cómo participás, sin letra chica</h2>
  ${condiciones()}
  <p>Cada operación se firma con un mutuo a tu nombre, que respalda el capital que aportás, y un contrato de desarrollo, que deja escrito cómo se reparten las utilidades y qué pasa si la operación se estira. Se revisan con escribano y contador, y los podés mostrar a tu abogado antes de firmar.</p>
</section>

<section aria-labelledby="todas">
  <h2 id="todas">Todas las guías</h2>
  ${tarjetas(GUIAS)}
</section>

<section aria-labelledby="como-hacemos">
  <h2 id="como-hacemos">Cómo hacemos estas guías</h2>
  <p>Lo que decimos sobre nuestro método, plazos y documentos es cómo trabajamos en cada operación. Cuando una guía cita una ley (por ejemplo, el Código Civil y Comercial sobre el mutuo o la Ley de Mercado de Capitales sobre la oferta pública), el artículo se verificó contra el texto oficial publicado en InfoLEG y va con su fuente y la aclaración: ${esc(NOTA_LEGAL)}</p>
  <p>No publicamos rentabilidades prometidas: cada operación tiene su propio análisis, con escenario proyectado, supuestos y riesgos, y puede rendir menos de lo proyectado o dar pérdida.</p>
</section>

${ctaCire("guias_hub", "Hola Mati, leí las guías para inversores de CIRE y quiero saber cómo invertir.")}

<section id="preguntas">
  <h2>Preguntas frecuentes</h2>
  ${HUB.faqs.map((f) => `<details><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join("\n  ")}
</section>
${autor()}
</main>
`;
  return cabeza({ titulo: `${HUB.metaTitulo} | CIRE Inversores`, descripcion: HUB.descripcion, url, ld, tipoOg: "website" }) + cuerpo + pie();
};

// ---------- llms.txt y llms-full.txt (convención llmstxt.org)
const llmsTxt = () => `# CIRE Inversores

> CIRE (Círculo de Inversión en Real Estate) arma operaciones privadas de Fix & Flip en la Ciudad Autónoma de Buenos Aires, Argentina: compra propiedades con problemas (sucesiones, deudas, embargos, deterioro u obra parada, urgencia de venta) por debajo del valor de mercado, las reforma con proyecto y dirección de obra propios y las vende a un comprador final. Los inversores participan por operación. ${DISCLAIMER}

- Quién opera: Arq. Matías Larrea, arquitecto y fundador de CIRE, con posgrado en desarrollo inmobiliario. Integra la comisión revisora de cuentas de la Cámara Argentina de Flipping Inmobiliario (CAFI) desde su fundación (mayo de 2026).
- Ticket: operaciones desde USD 20.000.
- Plazo estimado por operación: 6 a 12 meses, según la obra y la venta. Puede estirarse.
- Documentos: un mutuo a nombre del inversor, que respalda el capital aportado y se firma antes de transferir, y un contrato de desarrollo, que fija el reparto de utilidades y qué pasa si la operación se estira. Se revisan con escribano y contador.
- Rendición de cuentas mensual: avance de obra con fotos y lo gastado contra lo presupuestado.
- Sin honorarios por adelantado: CIRE gana si la operación gana.
- Rentabilidad: estimada, según el escenario proyectado y los supuestos de cada operación. No hay rentabilidad garantizada.
- Riesgos: la obra o la venta se pueden estirar, el precio de venta puede ser menor al proyectado y el capital no se puede retirar a mitad de obra.
- No es para quien necesita el capital antes de 6 meses, busca renta mensual, quiere rentabilidad garantizada o tiene menos de USD 20.000.
- Trayectoria según el sitio: cerca de USD 1 millón levantado de inversores en menos de dos años; obras Vidal (Belgrano, cerrada), Amenábar (Belgrano, PH reciclado completo) y Benito Juárez (Villa Devoto, en obra).
- Última actualización: ${ACTUALIZADO}.

## Guías

- [Índice de guías](${SITE}/guias/): todas las guías para inversores y las condiciones de participación.
${GUIAS.map((g) => `- [${g.titulo}](${urlGuia(g)}): ${g.resumen}`).join("\n")}

## Sobre CIRE Inversores

- [Inicio](${SITE}/): cómo entra tu capital, trayectoria, riesgos, preguntas frecuentes y ficha para inversores.
- [Contacto por WhatsApp](https://wa.me/${WHATSAPP}): +54 9 11 5495-0446.
- [CIRE Inmobiliaria](https://www.cireinmobiliaria.com/): el sitio de CIRE para propietarios que quieren vender.

## Optional

- [Texto completo de las guías](${SITE}/llms-full.txt): todas las guías en texto plano, con fuentes.
`;

const guiaMarkdown = (g) => {
  const c = nuevoCitador();
  const md = (t) => plano(t);
  // registrar citas en orden para listar las fuentes
  const b = g.bloque;
  const todo = [
    ...g.respuesta,
    ...g.secciones.flatMap((s) => [...(s.lista || []), ...(s.p || [])]),
    b.intro || "",
    ...(b.items || []).map((i) => (typeof i === "string" ? i : i.texto)),
    ...(b.filas || []).flat(),
    ...g.faqs.map((f) => f.a),
  ];
  todo.forEach((t) => c.html(t));
  const claves = fuentesDe(c);
  const bloqueMd =
    b.tipo === "checklist"
      ? b.items.map((i) => `- [ ] ${md(i)}`).join("\n")
      : b.tipo === "caminos"
        ? b.items.map((k, i) => `${i + 1}. ${k.nombre}: ${md(k.texto)}`).join("\n")
        : `| Criterio | ${b.columnas.join(" | ")} |\n|${" --- |".repeat(b.columnas.length + 1)}\n${b.filas.map((f) => `| ${f.map(md).join(" | ")} |`).join("\n")}`;
  return `# ${g.titulo}

URL: ${urlGuia(g)}
Autor: Arq. Matías Larrea, CIRE (arquitecto, fundador de CIRE)
Actualizada: ${ACTUALIZADO}

## Respuesta corta

${g.respuesta.map(md).join("\n\n")}

${g.secciones
  .map(
    (s) => `## ${s.h2}

${[...(s.lista || []).map((x, i) => `${i + 1}. ${md(x)}`), ...(s.p || []).map(md)].join("\n\n")}${s.nota ? `\n\n${NOTA_LEGAL}` : ""}`,
  )
  .join("\n\n")}

## ${b.h2}

${b.intro ? `${md(b.intro)}\n\n` : ""}${bloqueMd}

## Preguntas frecuentes

${g.faqs.map((f) => `### ${f.q}\n\n${md(f.a)}`).join("\n\n")}

## Fuentes

${claves.map((k) => `- ${FUENTES[k].nombre} (${FUENTES[k].org}): ${FUENTES[k].url}`).join("\n")}
${necesitaNota(g, claves) ? `\n${NOTA_LEGAL}\n` : ""}
${DISCLAIMER}
`;
};

const llmsFull = () => `# CIRE Inversores: guías para invertir en Fix & Flip en la Ciudad de Buenos Aires

> Texto completo de las guías de ${SITE}/guias/. Autor: Arq. Matías Larrea, CIRE. Actualizadas el ${ACTUALIZADO}. Operaciones privadas desde USD 20.000, plazo estimado de 6 a 12 meses, mutuo y contrato de desarrollo, rendición mensual. Rentabilidad estimada, no garantizada. ${DISCLAIMER}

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
  if (g.faqs.length < 4 || g.faqs.length > 6) throw new Error(`${g.slug}: tiene que tener entre 4 y 6 preguntas frecuentes`);
}

console.log("Generando guías:");
escribir("guias/index.html", paginaHub());
for (const g of GUIAS) escribir(`guias/${g.slug}/index.html`, paginaGuia(g));
escribir("llms.txt", llmsTxt());
escribir("llms-full.txt", llmsFull());
escribir("sitemap.xml", sitemap());
