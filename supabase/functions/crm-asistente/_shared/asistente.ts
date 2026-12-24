export type Canal = "instagram" | "whatsapp";
export type Opcion = { id: string; titulo: string };
export type Salida = { texto: string; opciones?: Opcion[] };
export type Faq = { id: string; pregunta: string; claves: string[]; respuesta: string; activa?: boolean };
export type Estado = {
  nodo: string;
  vars: Record<string, any>;
  fallos: number;
  faqs: string[];
};
export type Accion =
  | { tipo: "lead"; datos: Record<string, any>; semaforo: "verde" | "amarillo"; resumen: string }
  | { tipo: "derivar"; a: "mati" | "juan_buceta"; motivo: string; resumen: string; prioridad: "alta" | "normal"; sigue?: boolean }
  | { tipo: "descarte"; motivo: string; resumen: string }
  | { tipo: "nota"; texto: string; codigo_ref?: string }
  | { tipo: "baja" };
// Propiedad en venta (crm_inmuebles_venta, estado activo). La pasa index.ts para que el asistente pueda dar el precio (23/12).
export type Inmueble = { slug: string; nombre: string; barrio?: string | null; precio_usd?: number | null; ambientes?: string | null; m2_totales?: number | null;
  expensas_ars?: number | null; destacados?: string | null; link_ficha?: string | null };
export type Entrada = { texto?: string; payload?: string; canal: Canal; telefono?: string; nombre?: string; media?: boolean;
  inmuebles?: Inmueble[]; contexto?: "historia" | "publicacion" | null };
export type Resultado = { estado: Estado; salidas: Salida[]; acciones: Accion[] };

export const ESTADO_INICIAL: Estado = { nodo: "INICIO", vars: {}, fallos: 0, faqs: [] };

export const norm = (s: string) =>
  (s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^\p{L}\p{N}?¿@.\s/:-]/gu, " ").replace(/\s+/g, " ").trim();
const tiene = (t: string, ...pats: (string | RegExp)[]) =>
  pats.some((p) => (typeof p === "string" ? new RegExp(`(^|[^a-z0-9])${p}`).test(t) : p.test(t)));
const pregunta = (t: string) => /\?/.test(t) || /^(como|cuanto|cuando|donde|que|quien|cual|por que|pagan|compran|cobran|hacen|tienen|puedo|se puede|es |son )/.test(t);
const primerNombre = (s?: string) => (s || "").trim().split(/\s+/)[0]?.replace(/^./, (c) => c.toUpperCase()) || "";
const telefonoDe = (t: string) => {
  const d = (t || "").replace(/\D/g, "");
  return d.length >= 8 && d.length <= 15 ? d : null;
};

// Nombre del perfil (Instagram) o de WhatsApp: se usa si parece un nombre de persona, para no volver a preguntarlo (23/12, Mati).
export const nombreValido = (s?: string | null) => {
  const x = (s || "").replace(/[^\p{L}\s'.-]/gu, " ").replace(/\s+/g, " ").trim();
  if (x.length < 2 || x.length > 40 || x.split(" ").length > 4) return null;
  if (/(propiedad|inmobiliaria|negocio|ventas|oficial|store|shop|empresa|construc|desarroll|real estate|grupo)/i.test(x)) return null;
  return x;
};

// Qué propiedad nombra un texto. Devuelve el slug solo si una sola propiedad suma más coincidencias que las otras.
const STOP_DEST = new Set(["expensas", "metros", "entrada", "completa", "estacion", "credito", "profesional", "independiente", "parque", "placares", "dormitorios", "ambientes"]);
export function clavesInmueble(i: Inmueble): string[] {
  const k = new Set<string>([norm(i.slug)]);
  for (const w of norm(i.nombre || "").replace(/[^a-z0-9 ]+/g, " ").split(" ")) if (w.length >= 5) k.add(w);
  const amb = norm(i.ambientes || "");
  if (/^ph\b/.test(amb)) k.add("ph");
  if (/^(departamento|depto|monoambiente)/.test(amb)) { k.add("depto"); k.add("departamento"); k.add("dpto"); }
  if (/^casa\b/.test(amb)) k.add("casa");
  for (const w of norm(i.destacados || "").replace(/[^a-z0-9 ]+/g, " ").split(" ")) if (w.length >= 7 && !STOP_DEST.has(w)) k.add(w);
  return [...k].filter(Boolean);
}
export function detectarInmueble(texto: string, inmuebles: Inmueble[] = []): string | null {
  const t = ` ${norm(texto).replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ")} `;
  if (!t.trim() || !inmuebles.length) return null;
  const puntos = inmuebles.map((i) => ({ slug: i.slug, p: clavesInmueble(i).filter((k) => t.includes(` ${k} `) || (k.length >= 7 && t.includes(` ${k}`))).length }));
  puntos.sort((a, b) => b.p - a.p);
  if (!puntos[0].p || (puntos[1] && puntos[1].p === puntos[0].p)) return null;
  return puntos[0].slug;
}
const usd = (n?: number | null) => (n ? `USD ${Math.round(Number(n)).toLocaleString("es-AR")}` : "");
const tipoDe = (i: Inmueble) => (/^ph\b/i.test(i.ambientes || "") ? "PH" : /^casa/i.test(i.ambientes || "") ? "Casa" : "Depto");
export function fichaTexto(i: Inmueble, corta = false): string {
  const partes: string[] = [];
  const tipo = tipoDe(i);
  const titulo = `${tipo === "Casa" ? "La casa" : `El ${tipo === "PH" ? "PH" : "depto"}`} de ${i.nombre}${i.barrio ? ` (${i.barrio})` : ""}`;
  if (corta && i.precio_usd) return `${titulo} está en ${usd(i.precio_usd)}.`;
  partes.push(i.precio_usd ? `${titulo} está en ${usd(i.precio_usd)}.` : `${titulo}: el precio te lo confirma Juan.`);
  const det = [i.ambientes, i.m2_totales ? `${i.m2_totales} m²` : ""].filter(Boolean).join(", ");
  if (det) partes.push(`${det}.`);
  if (i.destacados) partes.push(i.destacados.trim());
  if (i.link_ficha) partes.push(`Ficha con fotos: ${i.link_ficha}`);
  return partes.join(" ").replace(/\.\./g, ".").replace(" Ficha con fotos:", "\n\nFicha con fotos:");
}
const pidePrecio = (t: string) => tiene(t, "precio", "valor", "cuanto (sale|cuesta|esta|piden|vale|es)", "en cuanto", "cuanto\\??$", "dolares", "usd");
const etiquetaInm = (i: Inmueble) => `${tipoDe(i)} ${i.nombre.split(" ")[0]}`.slice(0, 20);

export function buscarFaq(texto: string, faqs: Faq[]): Faq | null {
  const t = norm(texto);
  if (!t || t.length < 3) return null;
  let mejor: Faq | null = null, puntos = 0;
  for (const f of faqs) {
    if (f.activa === false) continue;
    const p = f.claves.filter((c) => new RegExp(c).test(t)).length;
    if (p > puntos) { mejor = f; puntos = p; }
  }
  return mejor;
}

const esBaja = (t: string) => tiene(t, /^(baja|stop)$/, "no me escriban", "no me escribas", "dejen de escribir", "no quiero que me escriban", "no me molesten");
const pidePersona = (t: string) =>
  tiene(t, "hablar con (una persona|alguien|un humano|mati|matias)", "quiero hablar", "llamame", "llamenme", "me llaman", "me pueden llamar",
    "pasame con", "atencion humana", "persona real", "operador");
const quiereVender = (t: string) =>
  tiene(t, "vend", "tasa", "herede", "herencia", "sucesion", "embarg", "mi propiedad", "mi depto", "mi departamento", "mi casa", "mi ph", "tengo un (ph|depto|departamento|casa)", "comprar mi", "compran propiedades", "les interesa comprar");
const quiereComprar = (t: string) =>
  tiene(t, "ficha", "apto credito", "sigue disponible", "esta disponible", "visitar", "verla", "verlo", "busco (comprar|depto|departamento|ph|casa)", "quiero comprar", "zonaprop", "argenprop", "expensas", /^info/, "mas info", "me interesa");

// Comprador: pide ficha, precio, detalles de una propiedad publicada. Las respuestas del banco son para quien vende,
// así que con un comprador solo se usan las que sirven para los dos; el resto pasa a Juan (15/12).
const esComprador = (t: string) =>
  !quiereVender(t) && (quiereComprar(t) || tiene(t, "precio", "cuanto (sale|cuesta|esta|piden)", "presupuesto", "ambientes", "dormitorio", "cochera", "balcon",
    "a la calle", "contrafrente", "contra frente", "me pasas", "me pasarias", "disponible", "apto", "el ph", "este ph", "el depto", "este depto", "la propiedad"));
const FAQ_COMPRADOR = new Set(["alquiler", "es_bot"]);
const faqsPara = (v: Record<string, any>, faqs: Faq[]) => (v.motivo === "comprar" ? faqs.filter((f) => FAQ_COMPRADOR.has(f.id)) : faqs);
const PASO_A_JUAN = "Esa se la paso a Juan, que atiende a quienes buscan comprar, y te responde por acá.";

const op = (id: string, titulo: string): Opcion => ({ id, titulo });
const SI_NO = [op("si", "Sí"), op("no", "No")];

type Nodo = {
  pregunta: (v: Record<string, any>, c: Canal) => Salida;
  leer: (t: string, payload: string | undefined, v: Record<string, any>, e: Entrada) => Record<string, any> | null;
  siguiente: (v: Record<string, any>, e: Entrada) => string;
  libre?: boolean;
};

const elegir = (opciones: Opcion[], sinonimos: Record<string, (string | RegExp)[]>) =>
  (t: string, payload?: string) => {
    if (payload && opciones.some((o) => o.id === payload)) return payload;
    const n = /^\d$/.test(t) ? Number(t) : 0;
    if (n >= 1 && n <= opciones.length) return opciones[n - 1].id;
    for (const o of opciones) if (norm(o.titulo) === t) return o.id;
    for (const [id, pats] of Object.entries(sinonimos)) if (tiene(t, ...pats)) return id;
    return null;
  };

const OP = {
  menu: [op("vender", "Quiero vender"), op("comprar", "Busco comprar"), op("otra", "Otra consulta")],
  tipo: [op("Departamento", "Departamento"), op("PH", "PH"), op("Casa", "Casa"), op("Otro", "Otro")],
  tit: [op("unico_dueno", "Soy el único dueño"), op("copropietario", "Somos varios dueños"), op("herencia", "Es una herencia"),
    op("familiar", "Es de un familiar"), op("inmobiliaria", "Soy inmobiliaria")],
  decl: [op("si", "Sí, ya está"), op("tramite", "Está en trámite"), op("no", "Todavía no")],
  acuerdo: [op("si", "Todos de acuerdo"), op("no", "Falta alguno"), op("no_se", "No sé")],
  estado: [op("bueno", "Lista para vivir"), op("arreglos", "Necesita arreglos"), op("obra", "Necesita mucha obra")],
  afect: [op("ninguna", "Ninguna"), op("deudas", "Deudas expensas/ABL"), op("embargo", "Embargo o inhibición"), op("hipoteca", "Hipoteca"),
    op("juicio", "Juicio"), op("ocupada", "Está ocupada"), op("no_se", "No sé")],
  ocup: [op("se_va", "Sí, se va"), op("no_se_va", "No quiere irse"), op("no_se", "No sé")],
  publi: [op("si", "Sí, está publicada"), op("no", "No está publicada")],
  urg: [op("urgente", "En menos de 2 meses"), op("pronto", "De 2 a 6 meses"), op("flexible", "Sin apuro")],
  a3045: [op("si", "Sí"), op("con_restriccion", "Sí, con condiciones"), op("no", "No por ahora")],
  extra: [op("nada", "No, eso es todo")],
};

export const NODOS: Record<string, Nodo> = {
  MENU: {
    pregunta: () => ({ texto: "¿En qué te puedo ayudar?", opciones: OP.menu }),
    leer: (t, p) => {
      const id = elegir(OP.menu, { vender: ["vend", "tasa", "herenc", "sucesion"], comprar: ["compr", "busco", "ficha", "alquil"], otra: ["otra", "consulta"] })(t, p);
      return id ? { motivo: id } : null;
    },
    siguiente: (v) => (v.motivo === "vender" ? "V_INTRO" : v.motivo === "comprar" ? "C_PROP" : "O_CONSULTA"),
  },
  V_CABA: {
    pregunta: () => ({ texto: "Primero: ¿la propiedad está en Capital Federal (CABA)?", opciones: SI_NO }),
    leer: (t, p) => {
      const id = elegir(SI_NO, { si: [/^s/, "caba", "capital"], no: [/^no/, "provincia", "gba", "zona (norte|sur|oeste)", "conurbano"] })(t, p);
      return id ? { caba: id === "si" } : null;
    },
    siguiente: (v) => (v.caba ? (v.direccion ? "V_TIPO" : "V_DIR") : "FIN_ZONA"),
  },
  V_DIR: {
    libre: true,
    pregunta: () => ({ texto: "¿Cuál es la dirección? Con calle y altura aproximada alcanza, y el barrio si lo sabés." }),
    leer: (t, _p, _v, e) => {
      const crudo = (e.texto || "").trim();
      if (crudo.length < 4 || !/[a-zA-Z]/.test(crudo) || pregunta(t)) return null;
      return { direccion: crudo.slice(0, 200) };
    },
    siguiente: (v) => (v.rapido ? "V_TIT" : "V_TIPO"),
  },
  V_TIPO: {
    pregunta: () => ({ texto: "¿Qué tipo de propiedad es?", opciones: OP.tipo }),
    leer: (t, p) => {
      const id = elegir(OP.tipo, { Departamento: ["depto", "departamento", "dpto", "monoambiente", /\d amb/], PH: [/^ph/, " ph"], Casa: ["casa", "chalet"], Otro: ["local", "lote", "terreno", "galpon", "oficina", "otro"] })(t, p);
      return id ? { tipo_propiedad: id } : null;
    },
    siguiente: () => "V_TIT",
  },
  V_TIT: {
    pregunta: () => ({ texto: "¿Quién es el dueño hoy?", opciones: OP.tit }),
    leer: (t, p) => {
      const id = elegir(OP.tit, {
        unico_dueno: ["unico", "solo yo", "es mia", "es mio", "a mi nombre"], copropietario: ["varios", "somos \\d", "con mi (hermano|hermana|ex|esposa|marido|socio)", "condominio"],
        herencia: ["herencia", "herede", "heredamos", "sucesion", "heredero"], familiar: ["mi (mama|papa|madre|padre|abuel|tio|tia|viejo|vieja)", "mis (padres|viejos|abuelos)", "familiar"],
        inmobiliaria: ["inmobiliaria", "corredor", "martillero", "colega", "broker", "cliente mio"],
      })(t, p);
      return id ? { titularidad: id } : null;
    },
    siguiente: (v) => (v.titularidad === "herencia" ? "V_DECL" : v.titularidad === "copropietario" ? "V_ACUERDO" : v.titularidad === "inmobiliaria" ? "I_PROP" : v.rapido ? "CONTACTO" : "V_ESTADO"),
  },
  V_DECL: {
    pregunta: () => ({ texto: "¿Ya tienen la declaratoria de herederos?", opciones: OP.decl }),
    leer: (t, p) => {
      const id = elegir(OP.decl, { si: [/^s/, "ya esta", "ya tenemos", "salio"], tramite: ["tramite", "en eso", "iniciada", "iniciamos", "esta en curso"], no: [/^no/, "todavia", "nada", "ni empezamos"] })(t, p);
      return id ? { declaratoria: id } : null;
    },
    siguiente: () => "V_ACUERDO",
  },
  V_ACUERDO: {
    pregunta: (v) => ({ texto: v.titularidad === "herencia" ? "¿Están todos los herederos de acuerdo en vender?" : "¿Están todos los dueños de acuerdo en vender?", opciones: OP.acuerdo }),
    leer: (t, p) => {
      const id = elegir(OP.acuerdo, { si: [/^s/, "todos", "de acuerdo"], no: [/^no$/, "falta", "uno no", "no quiere", "no estan"], no_se: ["no se", "ni idea", "no sabemos"] })(t, p);
      return id ? { acuerdo_duenos: id } : null;
    },
    siguiente: (v) => (v.rapido ? "CONTACTO" : "V_ESTADO"),
  },
  V_ESTADO: {
    pregunta: () => ({ texto: "¿Cómo está la propiedad hoy?", opciones: OP.estado }),
    leer: (t, p) => {
      const id = elegir(OP.estado, { bueno: ["buen estado", "lista", "impecable", "para entrar", "reciclad"], arreglos: ["arreglo", "detalle", "pintura", "humedad"], obra: ["mucha obra", "reciclar", "destruid", "mal estado", "tirar abajo", "demoler", "a refaccionar", "refaccion total"] })(t, p);
      return id ? { estado: id } : null;
    },
    siguiente: () => "V_AFECT",
  },
  V_AFECT: {
    pregunta: () => ({ texto: "¿Tiene alguna de estas situaciones? Si hay más de una, elegí la principal y la otra me la contás al final.", opciones: OP.afect }),
    leer: (t, p) => {
      const id = elegir(OP.afect, {
        ninguna: ["ninguna", "nada", "esta limpia", "libre de deuda", /^no$/], deudas: ["deuda", "expensas", "abl", "debe"], embargo: ["embarg", "inhibi"], hipoteca: ["hipotec"],
        juicio: ["juicio", "litigio", "demanda"], ocupada: ["ocupad", "inquilino", "intrus", "usurpa"], no_se: ["no se", "ni idea"],
      })(t, p);
      return id ? { afectacion: id } : null;
    },
    siguiente: (v) => (v.afectacion === "ocupada" ? "V_OCUP" : "V_PUBLI"),
  },
  V_OCUP: {
    pregunta: () => ({ texto: "¿La persona que la ocupa se va a ir sin problema?", opciones: OP.ocup }),
    leer: (t, p) => {
      const id = elegir(OP.ocup, { se_va: [/^si/, "se va", "se muda", "contrato termina", "vence"], no_se_va: ["no quiere", "no se va", "no se quiere ir", "intrus", "usurp"], no_se: ["no se", "ni idea"] })(t, p);
      return id ? { ocupacion: id } : null;
    },
    siguiente: (v) => (v.ocupacion === "no_se_va" ? "FIN_OCUPADA" : "V_PUBLI"),
  },
  V_PUBLI: {
    pregunta: () => ({ texto: "¿La tenés publicada con alguna inmobiliaria o en un portal?", opciones: OP.publi }),
    leer: (t, p, _v, e) => {
      const link = (e.texto || "").match(/https?:\/\/\S+/)?.[0];
      if (link) return { publicada: "si", link_publicacion: link.slice(0, 300) };
      const id = elegir(OP.publi, { si: [/^si/, "esta publicada", "zonaprop", "argenprop", "mercadolibre", "inmobiliaria"], no: [/^no/, "nunca"] })(t, p);
      return id ? { publicada: id } : null;
    },
    siguiente: (v) => (v.publicada === "si" && !v.link_publicacion ? "V_LINK" : "V_URG"),
  },
  V_LINK: {
    libre: true,
    pregunta: () => ({ texto: "Si tenés el link del aviso, pasámelo. Si no, escribí \"no\" y seguimos." }),
    leer: (t, _p, _v, e) => {
      const link = (e.texto || "").match(/https?:\/\/\S+/)?.[0];
      if (link) return { link_publicacion: link.slice(0, 300) };
      if (tiene(t, /^no/, "no lo tengo", "despues", "seguimos")) return { link_publicacion: null };
      return null;
    },
    siguiente: () => "V_URG",
  },
  V_URG: {
    pregunta: () => ({ texto: "¿En cuánto tiempo necesitás vender?", opciones: OP.urg }),
    leer: (t, p) => {
      const id = elegir(OP.urg, { urgente: ["urgente", "ya", "rapido", "cuanto antes", "este mes", "1 mes", "un mes"], pronto: ["meses", "pronto"], flexible: ["sin apuro", "no tengo apuro", "flexible", "puedo esperar", "no hay apuro"] })(t, p);
      return id ? { urgencia: id } : null;
    },
    siguiente: () => "V_3045",
  },
  V_3045: {
    pregunta: () => ({ texto: "Si llegáramos a un valor de común acuerdo, ¿podrías avanzar en los próximos 30 a 45 días?", opciones: OP.a3045 }),
    leer: (t, p) => {
      const id = elegir(OP.a3045, { si: [/^si$/, /^si,? claro/, "dale", "obvio", "por supuesto"], con_restriccion: ["condicion", "depende", "si pero", "siempre que"], no: [/^no/, "por ahora no", "todavia no", "mas adelante"] })(t, p);
      return id ? { avanza_30_45: id } : null;
    },
    siguiente: (v) => (v.avanza_30_45 === "con_restriccion" ? "V_RESTR" : "V_EXTRA"),
  },
  V_RESTR: {
    libre: true,
    pregunta: () => ({ texto: "Contame: ¿qué condición o restricción de tiempo tenés?" }),
    leer: (_t, _p, _v, e) => ((e.texto || "").trim().length >= 2 ? { restriccion_tiempo: (e.texto || "").trim().slice(0, 300) } : null),
    siguiente: () => "V_EXTRA",
  },
  V_EXTRA: {
    libre: true,
    pregunta: () => ({ texto: "Última: ¿hay algo más que debamos saber de la propiedad o de la venta? Si no, tocá el botón.", opciones: OP.extra }),
    leer: (t, p, _v, e) => {
      if (p === "nada" || tiene(t, /^no\b/, /^nada/, "eso es todo", "es todo", /^listo/)) return { info_adicional: null };
      const x = (e.texto || "").trim();
      return x.length >= 2 ? { info_adicional: x.slice(0, 600) } : null;
    },
    siguiente: () => "CONTACTO",
  },
  CONTACTO: {
    libre: true,
    pregunta: (v, c) =>
      c === "whatsapp"
        ? { texto: v.nombre ? "" : "¿Cómo te llamás?" }
        : v.motivo === "comprar" && v.inmueble && v.nombre
          ? { texto: "Si querés verla o que Juan te cuente más, pasame tu WhatsApp con código de área (por ejemplo 11 5555 5555) y te escribe por ahí." }
          : { texto: v.nombre ? "¿A qué número de WhatsApp te escribimos? Con código de área alcanza (por ejemplo 11 5555 5555)." : "Para pasarle tu caso al equipo: ¿cómo te llamás y a qué número de WhatsApp te escribimos?" },
    leer: (t, _p, v, e) => {
      const x = (e.texto || "").trim();
      const tel = e.canal === "whatsapp" ? e.telefono || null : telefonoDe(x) || v.telefono || null;
      const sinTel = x.replace(/[+\d\s().-]{6,}/g, " ").replace(/\b(mi|nombre|es|soy|me llamo|tel|telefono|whatsapp|wsp|wpp|numero|cel)\b/gi, " ").replace(/[,:;]/g, " ").trim();
      const nombre = v.nombre || (sinTel.length >= 2 && sinTel.length <= 60 && /[a-zA-Z]/.test(sinTel) ? sinTel.replace(/\s+/g, " ") : null);
      const out: Record<string, any> = {};
      if (nombre) out.nombre = nombre;
      if (tel) out.telefono = tel;
      return Object.keys(out).length ? out : null;
    },
    siguiente: (v, e) => (v.nombre && (v.telefono || e.canal === "whatsapp") ? "CIERRE" : "CONTACTO"),
  },
  I_PROP: {
    libre: true,
    pregunta: () => ({ texto: "Trabajamos con colegas y respetamos tu comisión. Pasame el link del aviso o la dirección y la situación de la propiedad, y se lo paso a Mati." }),
    leer: (_t, _p, _v, e) => {
      const x = (e.texto || "").trim();
      if (x.length < 4) return null;
      const link = x.match(/https?:\/\/\S+/)?.[0];
      return { info_adicional: x.slice(0, 600), link_publicacion: link || null };
    },
    siguiente: () => "CONTACTO",
  },
  C_PROP: {
    libre: true,
    pregunta: (v) => {
      const ops: Opcion[] = (v._inms || []).map((i: Inmueble) => op(`inm:${i.slug}`, etiquetaInm(i)));
      return ops.length
        ? { texto: "¿Por cuál propiedad consultás? Elegila abajo o escribime la calle o el barrio.", opciones: ops }
        : { texto: "¿Por qué propiedad consultás? Pasame el link, la calle o el barrio, y le paso tu consulta a Juan, que atiende a quienes buscan comprar." };
    },
    leer: (_t, p, _v, e) => {
      const x = (e.texto || "").trim();
      const porBoton = p?.startsWith("inm:") ? p.slice(4) : null;
      const slug = porBoton || detectarInmueble(x, e.inmuebles || []);
      if (slug) return { inmueble: slug, consulta_compra: (e.inmuebles || []).find((i) => i.slug === slug)?.nombre || slug };
      return x.length >= 3 ? { consulta_compra: x.slice(0, 300) } : null;
    },
    siguiente: (v) => (v.inmueble ? "C_FICHA" : "CONTACTO"),
  },
  O_CONSULTA: {
    libre: true,
    pregunta: () => ({ texto: "Contame tu consulta." }),
    leer: (_t, _p, _v, e) => {
      const x = (e.texto || "").trim();
      return x.length >= 3 ? { consulta: x.slice(0, 600) } : null;
    },
    siguiente: () => "DERIVAR_CONSULTA",
  },
};

const bienvenida = (v: Record<string, any>) => { const n = primerNombre(v.nombre);
  return `¡Hola${n ? `, ${n}` : ""}! Soy el asistente automático de CIRE, no Mati. Te ayudo con lo básico y le paso todo al equipo para que te escriba.`; };
const INTRO_VENTA = "Compramos propiedades en Capital Federal, sobre todo las que tienen alguna complicación. Te hago unas preguntas cortas y, si es un caso para nosotros, le paso tu caso a Mati.";
const NO_ENTENDI = "No te entendí. ¿Me elegís una de las opciones o me lo escribís con otras palabras?";
const AUDIO = "Todavía no puedo escuchar audios. ¿Me lo escribís?";
const PASO_A_MATI = "Esa no la tengo resuelta: se la paso a Mati y te la responde él por acá.";

const etiqueta = (lista: Opcion[], id?: string) => lista.find((o) => o.id === id)?.titulo || id || "—";

export function resumen(v: Record<string, any>, canal: Canal): string {
  const l: string[] = [];
  if (v.motivo === "comprar") l.push(`Comprador. Consulta por: ${v.consulta_compra || v.inmueble || "—"}${v.inmueble ? ` (propiedad: ${v.inmueble}${v.ficha_enviada ? ", ya recibió precio y ficha" : ""})` : ""}`);
  if (v.contexto === "historia") l.push("Escribió respondiendo a una historia de @cire_ar.");
  if (v.titularidad === "inmobiliaria") l.push("Inmobiliaria o corredor que trae la propiedad de un cliente.");
  if (v.direccion) l.push(`Dirección: ${v.direccion}${v.caba === false ? " (fuera de CABA)" : ""}`);
  if (v.tipo_propiedad) l.push(`Tipo: ${v.tipo_propiedad}`);
  if (v.titularidad && v.titularidad !== "inmobiliaria") l.push(`Dueño: ${etiqueta(OP.tit, v.titularidad)}${v.declaratoria ? ` · declaratoria: ${etiqueta(OP.decl, v.declaratoria)}` : ""}${v.acuerdo_duenos ? ` · acuerdo: ${etiqueta(OP.acuerdo, v.acuerdo_duenos)}` : ""}`);
  if (v.estado) l.push(`Estado: ${etiqueta(OP.estado, v.estado)}`);
  if (v.afectacion) l.push(`Situación: ${etiqueta(OP.afect, v.afectacion)}${v.ocupacion ? ` (${etiqueta(OP.ocup, v.ocupacion)})` : ""}`);
  if (v.publicada) l.push(`Publicada: ${v.publicada === "si" ? `sí${v.link_publicacion ? ` (${v.link_publicacion})` : ""}` : "no"}`);
  if (v.urgencia) l.push(`Plazo: ${etiqueta(OP.urg, v.urgencia)}`);
  if (v.avanza_30_45) l.push(`Avanza en 30-45 días: ${etiqueta(OP.a3045, v.avanza_30_45)}${v.restriccion_tiempo ? ` (${v.restriccion_tiempo})` : ""}`);
  if (v.info_adicional) l.push(`Agregó: ${v.info_adicional}`);
  if (v.consulta) l.push(`Consulta: ${v.consulta}`);
  if (v.primer_mensaje && v.motivo !== "vender") l.push(`Primer mensaje: ${v.primer_mensaje}`);
  if (v.preguntas?.length) l.push(`Preguntó: ${v.preguntas.join(" | ")}`);
  l.push(`Canal: ${canal === "instagram" ? `Instagram${v.ig_usuario ? ` @${v.ig_usuario}` : ""}` : "WhatsApp"}${v.telefono ? ` · WhatsApp ${v.telefono}` : ""}`);
  return l.join("\n");
}

export function semaforo(v: Record<string, any>): { color: "verde" | "amarillo"; motivos: string[] } {
  const m: string[] = [];
  if (v.titularidad === "familiar") m.push("escribe un familiar: confirmar que los dueños quieren vender");
  if (v.titularidad === "herencia" && v.declaratoria && v.declaratoria !== "si") m.push("la declaratoria de herederos todavía no está");
  if (["no", "no_se"].includes(v.acuerdo_duenos)) m.push("falta confirmar el acuerdo de todos los dueños");
  if (v.avanza_30_45 === "no") m.push("no avanzaría en 30 a 45 días");
  if (v.avanza_30_45 === "con_restriccion") m.push("avanza con una condición de tiempo");
  if (v.afectacion === "juicio") m.push("tiene un juicio: revisarlo con abogado");
  if (v.afectacion === "ocupada" && v.ocupacion !== "se_va") m.push("está ocupada");
  return { color: m.length ? "amarillo" : "verde", motivos: m };
}

export function datosLead(v: Record<string, any>, canal: Canal): Record<string, any> {
  const relacion = v.titularidad === "herencia" ? (v.declaratoria === "si" ? "heredero_declaratoria" : "heredero_sin_declaratoria")
    : v.titularidad === "inmobiliaria" ? "otro" : v.titularidad || null;
  const relacionFinal = v.titularidad === "herencia" && v.declaratoria === "tramite" ? "otro" : relacion;
  const situacion = v.titularidad === "herencia" ? "herencia" : v.afectacion && ["deudas", "embargo", "hipoteca", "juicio"].includes(v.afectacion) ? "legal"
    : v.estado === "obra" ? "deterioro" : v.urgencia === "urgente" ? "urgencia" : v.publicada === "si" ? "frustrado" : "otro";
  const afect = v.afectacion ? [v.afectacion === "ocupada" && v.ocupacion === "se_va" ? "ninguna" : v.afectacion] : null;
  return {
    nombre: v.nombre || v.ig_usuario || "Instagram",
    telefono: v.telefono,
    direccion: v.direccion || null,
    tipo_propiedad: v.tipo_propiedad || null,
    situacion,
    urgencia: v.urgencia === "urgente" ? "Urgente (menos de 2 meses)" : v.urgencia === "pronto" ? "Pronto (de 2 a 6 meses)" : v.urgencia === "flexible" ? "Flexible, puedo esperar" : null,
    relacion_propiedad: relacionFinal,
    acuerdo_duenos: v.acuerdo_duenos || null,
    afectaciones: afect,
    publicada: v.publicada || null,
    link_publicacion: v.link_publicacion || null,
    avanza_30_45: v.avanza_30_45 || null,
    restriccion_tiempo: v.restriccion_tiempo || null,
    info_adicional: resumen(v, canal),
    consent_whatsapp: true,
    version_form: "v2",
    origen_importacion: canal === "instagram" ? "asistente_instagram" : "asistente_whatsapp",
    utm_source: canal,
    utm_medium: "asistente",
    angulo: v.angulo || null,
    utm_content: v.angulo || v.palabra_clave || null,
  };
}

export function procesar(estadoPrevio: Estado | null, e: Entrada, faqs: Faq[]): Resultado {
  const estado: Estado = structuredClone(estadoPrevio || ESTADO_INICIAL);
  const v = estado.vars;
  if (e.nombre && !v.nombre) { const nv = nombreValido(e.nombre); if (nv) { v.nombre = nv; v.nombre_de_perfil = true; } }
  if (e.contexto && !v.contexto) v.contexto = e.contexto;
  const inms = e.inmuebles || [];
  if (e.telefono && !v.telefono) v.telefono = e.telefono;
  const salidas: Salida[] = [];
  const acciones: Accion[] = [];
  const t = norm(e.texto || "");
  const listo = (): Resultado => ({ estado, salidas: salidas.filter((s) => s.texto), acciones });

  if (["CERRADO", "BAJA"].includes(estado.nodo) && !e.payload) {
    if (estado.nodo === "BAJA") return listo();
    Object.assign(estado, structuredClone(ESTADO_INICIAL), { vars: { ig_usuario: v.ig_usuario, nombre: v.nombre, telefono: v.telefono, palabra_clave: v.palabra_clave, angulo: v.angulo, pieza_id: v.pieza_id, pieza_inmueble: v.pieza_inmueble, inmueble: v.inmueble, ficha_enviada: v.ficha_enviada, nombre_de_perfil: v.nombre_de_perfil } });
  }

  if (esBaja(t)) {
    estado.nodo = "BAJA";
    salidas.push({ texto: "Listo, no te escribimos más. Si en algún momento querés retomar, escribinos por acá." });
    acciones.push({ tipo: "baja" });
    return listo();
  }
  if (!t && !e.payload) {
    if (!e.media || v.audio_avisado) return listo();
    v.audio_avisado = true;
    salidas.push({ texto: AUDIO });
    if (estado.nodo !== "INICIO") salidas.push(NODOS[estado.nodo]?.pregunta(v, e.canal) || { texto: "" });
    return listo();
  }

  if (estado.nodo === "INICIO" && /quisiera que analicen|les traigo la propiedad|^hola cire.*ficha: l-/s.test(t)) {
    const cod = (e.texto || "").match(/Ficha:\s*(L-[A-Z0-9]{4})/i)?.[1]?.toUpperCase();
    v.motivo = "vender"; v.desde_ficha = true; if (cod) v.codigo_ref = cod;
    const dir = (e.texto || "").match(/Direcci[oó]n:\s*(.+)/i)?.[1]?.trim();
    if (dir && dir !== "—") v.direccion = dir.slice(0, 200);
    const nom = (e.texto || "").match(/Soy ([^.,\n]{2,40})/)?.[1]?.trim();
    if (nom && !v.nombre) v.nombre = nom;
    const n = primerNombre(v.nombre);
    salidas.push({ texto: `¡Gracias${n ? `, ${n}` : ""}! Soy el asistente automático de CIRE, no Mati. Recibí la ficha${v.direccion ? ` de ${v.direccion}` : ""} y ya está en manos del equipo: Mati la revisa y te escribe por acá.` });
    salidas.push({ texto: "Mientras tanto, si tenés alguna duda (cómo seguimos, papeles, comisión, cómo pagamos), escribímela y te respondo." });
    acciones.push({ tipo: "nota", texto: "Llegó por WhatsApp el mensaje del formulario con la ficha. El asistente avisó que Mati la revisa.", codigo_ref: cod });
    estado.nodo = "PREGUNTAS";
    return listo();
  }
  if (estado.nodo === "PREGUNTAS") {
    const faq = buscarFaq(e.texto || "", faqsPara(v, faqs));
    if (pidePersona(t)) return derivar(estado, salidas, acciones, e, "Pidió hablar con una persona", v.motivo === "comprar" ? "Dale, le aviso a Juan y te escribe por acá." : "Dale, le aviso a Mati y te escribe por acá.");
    if (faq) {
      estado.faqs.push(faq.id);
      v.preguntas = [...(v.preguntas || []), (e.texto || "").slice(0, 200)].slice(-6);
      salidas.push({ texto: faq.respuesta }, { texto: "¿Algo más que quieras saber?" });
      return listo();
    }
    if (pregunta(t)) {
      v.preguntas = [...(v.preguntas || []), (e.texto || "").slice(0, 200)].slice(-6);
      const aJuan = v.motivo === "comprar";
      acciones.push({ tipo: "derivar", a: aJuan ? "juan_buceta" : "mati", motivo: `Pregunta sin respuesta en el banco: "${(e.texto || "").slice(0, 300)}"`, resumen: resumen(v, e.canal), prioridad: "alta", sigue: true });
      salidas.push({ texto: aJuan ? PASO_A_JUAN : PASO_A_MATI });
      return listo();
    }
    if (tiene(t, /^(gracias|ok|oka|dale|joya|genial|perfecto|listo|buenisimo|bueno)\b/) && t.length < 25) {
      salidas.push({ texto: "¡De nada! Cualquier cosa, escribime por acá." });
      return listo();
    }
    acciones.push({ tipo: "nota", texto: (e.texto || "").slice(0, 600), codigo_ref: v.codigo_ref });
    salidas.push({ texto: "Anotado, se lo sumo a tu ficha para Mati." });
    return listo();
  }

  if (estado.nodo === "INICIO") {
    salidas.push({ texto: bienvenida(v) });
    // Comprador: si la propiedad ya se sabe (pieza, historia, palabra clave o el texto), no se pregunta (23/12, Mati).
    const slugInicio = v.inmueble || (v.pieza_inmueble && inms.some((i) => i.slug === v.pieza_inmueble) ? v.pieza_inmueble : null) || detectarInmueble(e.texto || "", inms);
    if (esComprador(t) || (slugInicio && !quiereVender(t))) {
      v.primer_mensaje = (e.texto || "").slice(0, 300);
      v.motivo = "comprar";
      if (slugInicio) v.inmueble = slugInicio;
      if (pidePersona(t)) return derivar(estado, salidas, acciones, e, "Comprador: pidió hablar con una persona", "Dale, le aviso a Juan, que atiende a quienes buscan comprar, y te escribe por acá.");
      const fc = buscarFaq(e.texto || "", faqsPara(v, faqs));
      if (fc) { salidas.push({ texto: fc.respuesta }); estado.faqs.push(fc.id); }
      if (v.inmueble) return conInmueble(estado, salidas, e, inms);
      return preguntar("C_PROP", estado, salidas, e);
    }
    const faq = buscarFaq(e.texto || "", faqs);
    if (faq) { salidas.push({ texto: faq.respuesta }); estado.faqs.push(faq.id); }
    if (pidePersona(t)) return modoRapido(estado, salidas, e);
    v.primer_mensaje = (e.texto || "").slice(0, 300);
    if (quiereVender(t) || (v.pieza_id && !v.pieza_inmueble && !quiereComprar(t))) { v.motivo = "vender"; salidas.push({ texto: INTRO_VENTA }); return preguntar("V_CABA", estado, salidas, e); }
    if (quiereComprar(t) && !faq) { v.motivo = "comprar"; return preguntar("C_PROP", estado, salidas, e); }
    if (faq) { v.preguntas = [...(v.preguntas || []), (e.texto || "").slice(0, 200)]; }
    return preguntar("MENU", estado, salidas, e);
  }

  const nodo = NODOS[estado.nodo];
  if (!nodo) return listo();

  if (pidePersona(t) && !e.payload) {
    if (v.motivo === "vender" && v.direccion && v.titularidad) return preguntar("CONTACTO", estado, [...salidas, { texto: "Dale. Ya casi está: con tu contacto le paso tu caso a Mati." }], e);
    if (v.motivo !== "vender") return derivar(estado, salidas, acciones, e, "Pidió hablar con una persona", v.motivo === "comprar" ? "Dale, le aviso a Juan y te escribe por acá." : "Dale, le aviso a Mati y te escribe por acá.");
    return modoRapido(estado, salidas, e);
  }

  // Comprador en medio del flujo: si nombra la propiedad o pide el precio de la que ya se sabe, se responde con la ficha (23/12).
  if (v.motivo === "comprar" && !e.payload && estado.nodo !== "C_PROP") {
    const slug = !v.inmueble ? detectarInmueble(e.texto || "", inms) : null;
    if (slug) { v.inmueble = slug; v.consulta_compra = v.consulta_compra || (inms.find((i) => i.slug === slug)?.nombre ?? slug); return conInmueble(estado, salidas, e, inms); }
    const inm = inms.find((i) => i.slug === v.inmueble);
    if (inm && pidePrecio(t)) { salidas.push({ texto: fichaTexto(inm, !!v.ficha_enviada) }); v.ficha_enviada = true; salidas.push(nodo.pregunta({ ...v, _inms: inms }, e.canal)); return listo(); }
    if (estado.nodo === "CONTACTO" && e.canal === "instagram" && v.nombre && !telefonoDe(e.texto || "") &&
        tiene(t, /^(no|gracias|ok|oka|dale|joya|genial|perfecto|listo|buenisimo|bueno|solo queria)\b/) && t.length < 60) {
      salidas.push({ texto: `¡De nada${primerNombre(v.nombre) ? `, ${primerNombre(v.nombre)}` : ""}! Cuando quieras verla, pasame tu WhatsApp por acá y Juan te escribe para coordinar.` });
      return listo();
    }
  }
  // Un comprador que hace una pregunta en medio del flujo: no se toma como dato; se la pasa a Juan y se sigue.
  if (v.motivo === "comprar" && !e.payload && pregunta(t) && t.length > 6 && !buscarFaq(e.texto || "", faqsPara(v, faqs))) {
    v.preguntas = [...(v.preguntas || []), (e.texto || "").slice(0, 200)].slice(-6);
    acciones.push({ tipo: "derivar", a: "juan_buceta", motivo: `Pregunta de comprador: "${(e.texto || "").slice(0, 300)}"`, resumen: resumen(v, e.canal), prioridad: "alta", sigue: true });
    salidas.push({ texto: PASO_A_JUAN }, { texto: "Mientras tanto, sigamos:" }, nodo.pregunta({ ...v, _inms: inms }, e.canal));
    return listo();
  }
  const leido = nodo.leer(t, e.payload, v, e);
  if (leido) {
    Object.assign(v, leido);
    estado.fallos = 0;
    return avanzar(nodo.siguiente(v, e), estado, salidas, acciones, e);
  }

  const faq = buscarFaq(e.texto || "", faqsPara(v, faqs));
  if (faq) {
    salidas.push({ texto: faq.respuesta });
    estado.faqs.push(faq.id);
    v.preguntas = [...(v.preguntas || []), (e.texto || "").slice(0, 200)].slice(-6);
    salidas.push(nodo.pregunta({ ...v, _inms: inms }, e.canal));
    return listo();
  }
  if (pregunta(t) && t.length > 6) {
    v.preguntas = [...(v.preguntas || []), (e.texto || "").slice(0, 200)].slice(-6);
    acciones.push({ tipo: "derivar", a: v.motivo === "comprar" ? "juan_buceta" : "mati", motivo: `Pregunta sin respuesta en el banco: "${(e.texto || "").slice(0, 300)}"`, resumen: resumen(v, e.canal), prioridad: "alta", sigue: true });
    salidas.push({ texto: v.motivo === "comprar" ? PASO_A_JUAN : PASO_A_MATI }, { texto: "Mientras tanto, sigamos:" }, nodo.pregunta({ ...v, _inms: inms }, e.canal));
    return listo();
  }
  estado.fallos++;
  if (estado.fallos >= 3) return derivar(estado, salidas, acciones, e, `El asistente no entendió tres respuestas seguidas (última: "${(e.texto || "").slice(0, 200)}")`, v.motivo === "comprar" ? "Mejor te paso con Juan, que lo sigue con vos por acá." : "Mejor te paso con Mati, que lo sigue con vos por acá.");
  salidas.push({ texto: NO_ENTENDI }, nodo.pregunta({ ...v, _inms: inms }, e.canal));
  return listo();
}

function conInmueble(estado: Estado, salidas: Salida[], e: Entrada, inms: Inmueble[], acciones: Accion[] = []): Resultado {
  const v = estado.vars;
  const inm = inms.find((i) => i.slug === v.inmueble);
  if (inm) { salidas.push({ texto: fichaTexto(inm) }); v.ficha_enviada = true; v.consulta_compra = v.consulta_compra || inm.nombre; }
  return preguntar("CONTACTO", estado, salidas, e, acciones);
}

function preguntar(nodo: string, estado: Estado, salidas: Salida[], e: Entrada, acciones: Accion[] = []): Resultado {
  estado.nodo = nodo;
  estado.fallos = 0;
  const s = NODOS[nodo].pregunta({ ...estado.vars, _inms: e.inmuebles || [] }, e.canal);
  if (s.texto) salidas.push(s);
  else if (nodo === "CONTACTO") {
    const sig = NODOS.CONTACTO.siguiente(estado.vars, e);
    if (sig !== "CONTACTO") return avanzar(sig, estado, salidas, acciones, e);
    salidas.push({ texto: "¿Cómo te llamás?" });
  }
  return { estado, salidas: salidas.filter((x) => x.texto), acciones };
}

function modoRapido(estado: Estado, salidas: Salida[], e: Entrada): Resultado {
  estado.vars.motivo = "vender";
  estado.vars.rapido = true;
  salidas.push({ texto: "Dale, te paso con Mati. Antes necesito solo dos datos para que llegue con tu caso: la dirección de la propiedad y quién es el dueño." });
  return preguntar("V_DIR", estado, salidas, e);
}

function derivar(estado: Estado, salidas: Salida[], acciones: Accion[], e: Entrada, motivo: string, texto: string): Resultado {
  salidas.push({ texto });
  const a = estado.vars.motivo === "comprar" ? "juan_buceta" : "mati";
  acciones.push({ tipo: "derivar", a, motivo, resumen: resumen(estado.vars, e.canal), prioridad: "alta" });
  estado.nodo = "HUMANO";
  return { estado, salidas: salidas.filter((x) => x.texto), acciones };
}

function avanzar(sig: string, estado: Estado, salidas: Salida[], acciones: Accion[], e: Entrada): Resultado {
  const v = estado.vars;
  const n = primerNombre(v.nombre);
  if (sig === "C_FICHA") return conInmueble(estado, salidas, e, e.inmuebles || [], acciones);
  if (sig === "V_INTRO") {
    salidas.push({ texto: INTRO_VENTA });
    return preguntar("V_CABA", estado, salidas, e, acciones);
  }
  if (sig === "FIN_ZONA") {
    salidas.push({ texto: "Gracias por escribirnos. Por ahora compramos solo en Capital Federal, así que en este caso no te vamos a poder ayudar. Si más adelante tenés algo en CABA, escribinos por acá." });
    acciones.push({ tipo: "descarte", motivo: "fuera_de_zona", resumen: resumen(v, e.canal) });
    estado.nodo = "CERRADO";
    return { estado, salidas, acciones };
  }
  if (sig === "FIN_OCUPADA") {
    salidas.push({ texto: "Gracias por contarlo. Cuando hay alguien que no quiere irse no compramos, porque no podemos escriturar con la propiedad ocupada. Si la situación cambia, escribinos y la miramos." });
    acciones.push({ tipo: "descarte", motivo: "ocupada", resumen: resumen(v, e.canal) });
    estado.nodo = "CERRADO";
    return { estado, salidas, acciones };
  }
  if (sig === "DERIVAR_CONSULTA") {
    return derivar(estado, salidas, acciones, e, `Otra consulta: "${v.consulta}"`, "Gracias. Se la paso a Mati y te responde él por acá.");
  }
  if (sig === "CIERRE") {
    estado.nodo = "CERRADO";
    if (v.motivo === "comprar") {
      salidas.push({ texto: `¡Gracias${n ? `, ${n}` : ""}! Le paso tu consulta a Juan, que atiende las visitas, y te escribe por WhatsApp${v.ficha_enviada ? " para coordinar" : " con la ficha"}.` });
      acciones.push({ tipo: "derivar", a: "juan_buceta", motivo: "Comprador interesado", resumen: resumen(v, e.canal), prioridad: "normal" });
      return { estado, salidas, acciones };
    }
    if (v.titularidad === "inmobiliaria") {
      salidas.push({ texto: `¡Gracias${n ? `, ${n}` : ""}! Le paso la propiedad a Mati y te escribe por WhatsApp.` });
      acciones.push({ tipo: "derivar", a: "mati", motivo: "Inmobiliaria trae una propiedad", resumen: resumen(v, e.canal), prioridad: "normal" });
      return { estado, salidas, acciones };
    }
    const s = semaforo(v);
    if (s.color === "verde") {
      salidas.push({ texto: `¡Listo${n ? `, ${n}` : ""}! Por lo que me contás, puede ser un caso para nosotros. Le paso todo a Mati y te escribe por WhatsApp para coordinar una llamada corta o la visita. La oferta la hacemos después de ver la propiedad: por escrito, en dólares y dentro de las 48 horas.` });
    } else {
      salidas.push({ texto: `Gracias${n ? `, ${n}` : ""}. Hay un par de cosas que conviene charlar antes de avanzar (${s.motivos.join("; ")}). Le paso tu caso a Mati y te escribe por WhatsApp.` });
    }
    acciones.push({ tipo: "lead", datos: datosLead(v, e.canal), semaforo: s.color, resumen: resumen(v, e.canal) });
    return { estado, salidas, acciones };
  }
  return preguntar(sig, estado, salidas, e, acciones);
}

export function unir(salidas: Salida[]): Salida[] {
  const s = salidas.filter((x) => x.texto).filter((x, i, arr) => !(i > 0 && x.texto === arr[i - 1].texto));
  if (s.length <= 1) return s;
  const ultima = s[s.length - 1];
  const opciones = ultima.opciones;
  const todo = s.map((x) => x.texto).join("\n\n");
  if (todo.length <= 950) return [{ texto: todo, opciones }];
  return [{ texto: s.slice(0, -1).map((x) => x.texto).join("\n\n") }, ultima];
}

export type MsgIG = { id: string; from?: { id: string }; message?: string; created_time: string; attachments?: { data?: { mime_type?: string }[] }; story?: any; shares?: any };
export const fechaIG = (s: string) => Date.parse(String(s || "").replace(/([+-]\d{2})(\d{2})$/, "$1:$2"));
const esMediaIG = (m: MsgIG) => (m.attachments?.data || []).some((a) => /^(audio|video)\//.test(a.mime_type || ""));
export function entrantesIG(msgs: MsgIG[], igPropio: string, vistos: Set<string>, limite: number) {
  const nuevos = msgs.filter((m) => m.from?.id !== igPropio && !vistos.has(m.id));
  const procesar = nuevos.filter((m) => fechaIG(m.created_time) >= limite && ((m.message || "").trim() || esMediaIG(m)));
  const ids = new Set(procesar.map((m) => m.id));
  return { soloRegistrar: nuevos.filter((m) => !ids.has(m.id)), procesar: procesar.map((m) => ({ ...m, media: esMediaIG(m) })) };
}
