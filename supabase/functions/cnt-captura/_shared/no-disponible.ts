// Propiedad que CIRE dejó de vender (24/12/2026, Mati: Honorio). A quien pregunta por ella se le avisa UNA sola vez por
// persona que ya no está disponible. Sin ficha, sin precio, sin tarea para nadie. Lo usan cnt-captura (comentarios) y
// crm-asistente (mensajes privados): mismo archivo en las dos carpetas.
// Se maneja en asis_ajustes: no_disponible_modo (0 apagado, 1 prueba, 2 todos), no_disponible_desde (solo lo que llega
// después) y no_disponible_texto_<slug>. Vale solo para propiedades que NO están 'activo' en crm_inmuebles_venta.
export type Baja = { slug: string; nombre: string; ambientes: string | null; texto: string };
export type CfgBaja = { modo: number; desde: number; prueba: string[]; bajas: Baja[]; activos: string[]; phActivo: boolean };
export const NODO_ND = "NO_DISPONIBLE";

const min = (s: string) => (s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const limpio = (s: string) => ` ${min(s).replace(/[^a-z0-9]+/g, " ").trim()} `;

// Claves y altura de cada propiedad. Si nombran la calle con otra altura, no es la nuestra.
const CLAVES: Record<string, { re: RegExp; calle?: RegExp; altura?: string }> = {
  honorio: { re: / (honorio|onorio|cid campeador|pueyrredon 1148) /, calle: / (?:honorio|onorio)(?: pueyrredon| pueyredon)? (\d{2,5}) /, altura: "1148" },
};

export async function cargarCfgBaja(sb: any): Promise<CfgBaja> {
  const { data } = await sb.from("asis_ajustes").select("clave,valor").or("clave.like.no_disponible%,clave.eq.fichas_prueba_usuarios");
  const a: Record<string, string> = Object.fromEntries((data || []).map((r: any) => [r.clave, r.valor || ""]));
  const cfg: CfgBaja = { modo: Number(a.no_disponible_modo || 0), desde: Date.parse(a.no_disponible_desde || "") || Date.now(),
    prueba: (a.fichas_prueba_usuarios || "").split(",").map((s) => min(s.trim().replace(/^@/, ""))).filter(Boolean), bajas: [], activos: [], phActivo: false };
  if (!cfg.modo) return cfg;
  const { data: inms } = await sb.from("crm_inmuebles_venta").select("slug,nombre,ambientes,estado");
  for (const i of inms || []) {
    if (i.estado === "activo") { cfg.activos.push(i.slug, limpio(i.nombre).trim().split(" ")[0]); if (/^ph\b/i.test(i.ambientes || "")) cfg.phActivo = true; continue; }
    const texto = (a[`no_disponible_texto_${i.slug}`] || "").trim();
    if (texto) cfg.bajas.push({ slug: i.slug, nombre: i.nombre, ambientes: i.ambientes || null, texto });
  }
  return cfg;
}
export const habilitado = (cfg: CfgBaja, usuario: string | null, prueba = false) =>
  cfg.modo === 2 || (cfg.modo === 1 && (prueba || cfg.prueba.includes(min(usuario || "").replace(/^@/, ""))));

export const esVendedor = (texto: string) => {
  const t = limpio(texto);
  return / (vendo|vender|vendemos|venderla|venderlo|tasar|tasacion|heredamos|herede|herencia|sucesion|embargo|embargad[oa]) /.test(t) ||
    / mi (propiedad|depto|departamento|casa|ph) /.test(t) || / tengo (un|una) (ph|depto|departamento|casa|propiedad|local|terreno|inmueble) /.test(t) ||
    /quisiera que analicen|les traigo la propiedad|compran propiedades/.test(t);
};
export const nombraOferta = (texto: string) => / oferta /.test(limpio(texto));
const nombraActiva = (texto: string, cfg: CfgBaja) => cfg.activos.some((k) => k && limpio(texto).includes(` ${k} `));

/** Propiedad dada de baja que nombra el texto (o null). Si también nombra una activa, no decide. */
export function nombraBaja(texto: string, cfg: CfgBaja): Baja | null {
  const t = limpio(texto);
  if (!t.trim() || nombraActiva(texto, cfg) || / (soy|llamo|nombre es) (h?onorio) /.test(t)) return null;
  for (const b of cfg.bajas) {
    const c = CLAVES[b.slug] || { re: new RegExp(` ${limpio(b.slug).trim()} `) };
    const alt = c.calle ? t.match(c.calle)?.[1] : null;
    if (alt && alt !== c.altura) continue;
    if (c.re.test(t)) return b;
  }
  // "el PH", "este PH", "PH de Caballito": hoy no hay ningún PH en venta, así que solo puede ser el dado de baja.
  if (!cfg.phActivo && !/ busco /.test(t) && (/ (el|este|ese|del|al) ph /.test(t) || / ph (de|en|del) (el |la )?caballito /.test(t) || / ph caballito /.test(t))) {
    const phs = cfg.bajas.filter((b) => /^ph\b/i.test(b.ambientes || ""));
    if (phs.length === 1) return phs[0];
  }
  return null;
}
const PIDE = /(ficha|\binfo|precio|valor|cuanto|costo|dolares|\bph\b|detalle|\bdatos\b|metros|\bm2\b|expensas|visita|conocer|interes|consult|pasas|pasarias|pasame|pasan|manda|envia|direccion|ubicacion|donde|credito|\bapto|disponible|sigue|vende|vendio|ambientes|dormitorio|cochera|fotos|video|\bjoya\b|parrilla|\bver(lo|la)?\b|link|en venta)/;
export const pideInfo = (texto: string) => PIDE.test(min(texto)) || /\?/.test(texto || "");

/** ¿Corresponde el aviso? contexto = propiedad que ya se sabe por la pieza, la ficha automática o lo que dijo antes. */
export function correspondeAviso(texto: string, cfg: CfgBaja, x: { motivo?: string | null; contexto?: string | null } = {}): Baja | null {
  if (!cfg.modo || !cfg.bajas.length || x.motivo === "vender" || esVendedor(texto)) return null;
  const b = nombraBaja(texto, cfg);
  if (b) return b;
  if (nombraOferta(texto) || nombraActiva(texto, cfg) || !x.contexto || / (otr[oa]s?|similar|similares|busco) /.test(limpio(texto))) return null;
  const c = cfg.bajas.find((i) => i.slug === x.contexto);
  return c && pideInfo(texto) ? c : null;
}
/** Después del aviso: "gracias", "qué lástima", un emoji. No se contesta. */
export const esCierre = (texto: string, cfg: CfgBaja) =>
  !esVendedor(texto) && !nombraOferta(texto) && !nombraActiva(texto, cfg) && !/\?/.test(texto || "") && (texto || "").trim().length < 80 &&
  !/(busco|tenes|tienen|otra|otro|avisame|avisen|comprar)/.test(min(texto));

/** Ficha automática que mandó cnt-captura: de qué propiedad dada de baja era. */
export function fichaAutomaticaDe(texto: string | null | undefined, cfg: CfgBaja): string | null {
  const m = (texto || "").match(/Soy Mati Larrea, de CIRE Inmobiliaria\. Te paso la ficha de ([^(,\n]+)/);
  return m ? cfg.bajas.find((b) => limpio(b.nombre) === limpio(m[1]))?.slug || null : null;
}

/** Reserva el aviso para esa persona. false = ya lo recibió por otra vía. Si falla el envío, se libera. */
export async function reservar(sb: any, red: string, persona: string, slug: string, via: string): Promise<boolean> {
  const { error } = await sb.from("asis_no_disponible").insert({ red, persona: persona.toLowerCase(), slug, via });
  if (error && error.code !== "23505") throw new Error(`no_disponible: ${error.message}`);
  return !error;
}
export async function liberar(sb: any, red: string, persona: string, slug: string) {
  await sb.from("asis_no_disponible").delete().eq("red", red).eq("persona", persona.toLowerCase()).eq("slug", slug);
}
