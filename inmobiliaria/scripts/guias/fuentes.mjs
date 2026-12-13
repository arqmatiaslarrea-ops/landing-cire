// Fuentes citadas en las guías de /guias/. Cada afirmación legal o de trámite en contenido.mjs
// lleva [[clave]] y el generador la convierte en una nota numerada con el enlace a la fuente.
// Solo fuentes oficiales o primarias, salvo las marcadas como "prensa" (se usan cuando la norma
// todavía no tiene texto oficial publicado y se aclara en la guía).
// Revisadas el 13/12/2026.

export const FUENTES = {
  ccyc: {
    nombre: "Código Civil y Comercial de la Nación (Ley 26.994), texto actualizado",
    url: "https://www.argentina.gob.ar/normativa/nacional/ley-26994-235975/actualizacion",
    org: "Argentina.gob.ar, Información Legislativa",
  },
  sucesorio: {
    nombre: "Derecho Fácil: Sucesiones, proceso sucesorio",
    url: "https://www.argentina.gob.ar/justicia/derechofacil/leysimple/proceso-sucesorio",
    org: "Ministerio de Justicia de la Nación",
  },
  indivision: {
    nombre: "Derecho Fácil: Sucesiones, indivisión de la herencia",
    url: "https://www.argentina.gob.ar/justicia/derechofacil/leysimple/sucesiones-estado-de-indivision-de-la-herencia",
    org: "Ministerio de Justicia de la Nación",
  },
  matrimonio: {
    nombre: "Derecho Fácil: Matrimonio, los bienes",
    url: "https://www.argentina.gob.ar/justicia/derechofacil/leysimple/matrimonio-los-bienes",
    org: "Ministerio de Justicia de la Nación",
  },
  divorcio: {
    nombre: "Derecho Fácil: Divorcio",
    url: "https://www.argentina.gob.ar/justicia/derechofacil/leysimple/divorcio",
    org: "Ministerio de Justicia de la Nación",
  },
  ph: {
    nombre: "Derecho Fácil: Propiedad horizontal y expensas",
    url: "https://www.argentina.gob.ar/justicia/derechofacil/leysimple/propiedad-horizontal",
    org: "Ministerio de Justicia de la Nación",
  },
  alquileres: {
    nombre: "Derecho Fácil: Alquileres (intimación de pago y desalojo)",
    url: "https://www.argentina.gob.ar/justicia/derechofacil/leysimple/alquileres",
    org: "Ministerio de Justicia de la Nación",
  },
  usurpacion: {
    nombre: "Diferencias entre ocupación pacífica y usurpación",
    url: "https://www.argentina.gob.ar/obras-publicas/renabap/suspension-de-desalojos-de-barrios-populares/diferencias-entre-ocupacion",
    org: "Argentina.gob.ar",
  },
  rpi: {
    nombre: "Registro de la Propiedad Inmueble de la Capital Federal",
    url: "https://www.argentina.gob.ar/justicia/propiedadinmueble",
    org: "Ministerio de Justicia de la Nación",
  },
  informe1: {
    nombre: "Tramitar Informe N° 1, Dominio y Gravámenes",
    url: "https://www.argentina.gob.ar/servicio/tramitar-informe-ndeg-1-dominio-y-gravamenes",
    org: "Registro de la Propiedad Inmueble de la Capital Federal",
  },
  informe3: {
    nombre: "Tramitar Informe N° 3, Titularidad de dominio de una persona",
    url: "https://www.argentina.gob.ar/servicio/tramitar-informe-ndeg-3-titularidad-de-dominio-de-una-persona-o-persona-juridica",
    org: "Registro de la Propiedad Inmueble de la Capital Federal",
  },
  inscribirDeclaratoria: {
    nombre: "Inscribir una declaratoria de herederos o una partición",
    url: "https://www.argentina.gob.ar/servicio/inscribir-una-declaratoria-de-herederos-particion-hereditaria-disolucion-y-liquidacion-de",
    org: "Registro de la Propiedad Inmueble de la Capital Federal",
  },
  ley17801: {
    nombre: "Ley 17.801, Registro de la Propiedad Inmueble (texto actualizado)",
    url: "https://servicios.infoleg.gob.ar/infolegInternet/anexos/50000-54999/53050/texact.htm",
    org: "InfoLEG, Ministerio de Justicia",
  },
  cpccn: {
    nombre: "Código Procesal Civil y Comercial de la Nación (texto actualizado), juicio de desalojo",
    url: "https://servicios.infoleg.gob.ar/infolegInternet/anexos/15000-19999/16547/texact.htm",
    org: "InfoLEG, Ministerio de Justicia",
  },
  mediacion: {
    nombre: "Ley 26.589, Mediación prejudicial obligatoria",
    url: "https://servicios.infoleg.gob.ar/infolegInternet/anexos/165000-169999/166999/norma.htm",
    org: "InfoLEG, Ministerio de Justicia",
  },
  tasaJusticia: {
    nombre: "Ley 23.898, Tasas judiciales (texto actualizado)",
    url: "https://servicios.infoleg.gob.ar/infolegInternet/anexos/0-4999/298/texact.htm",
    org: "InfoLEG, Ministerio de Justicia",
  },
  ablConsulta: {
    nombre: "Inmobiliario/ABL: consulta de boletas, saldos y deuda",
    url: "https://buenosaires.gob.ar/tramites/inmobiliario-abl-consulta-de-boletas-saldos-y-deuda",
    org: "Gobierno de la Ciudad de Buenos Aires",
  },
  ablPlanes: {
    nombre: "Planes de facilidades de Inmobiliario/ABL",
    url: "https://www.agip.gob.ar/impuestos/inmobiliario-abl/planes",
    org: "AGIP",
  },
  cedular: {
    nombre: "Impuesto cedular sobre la venta de inmuebles",
    url: "https://www.afip.gob.ar/impuesto-cedular/",
    org: "ARCA (ex AFIP)",
  },
  inhibicion: {
    nombre: "Inhibición general de bienes y otras registraciones de carácter personal (Revista del Notariado)",
    url: "https://www.colegio-escribanos.org.ar/biblioteca/cgi-bin/ESCRI/ARTICULOS/67770.pdf",
    org: "Colegio de Escribanos de la Ciudad de Buenos Aires",
  },
  colegio: {
    nombre: "Colegio de Escribanos de la Ciudad de Buenos Aires",
    url: "https://www.colegio-escribanos.org.ar/",
    org: "Colegio de Escribanos de la Ciudad de Buenos Aires",
  },
  leyPropiedad: {
    nombre: "El Cronista: la Ley de Inviolabilidad de la Propiedad Privada y los desalojos (nov. 2026)",
    url: "https://www.cronista.com/economia-politica/como-recuperar-un-inmueble-con-la-nueva-ley-de-propiedad-privada-plazos-tramite-sumarisimo-y-requisitos/",
    org: "Prensa",
    prensa: true,
  },
};
