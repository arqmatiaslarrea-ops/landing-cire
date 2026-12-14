// Procesos comerciales de captación (manual "Procesos comerciales CRM CIRE", 13/12/2026).
// Lógica pura, sin Supabase, para poder probarla con `deno test --no-check crm/pruebas/`.

export type Avatar = "A1" | "A2" | "A3" | "A4" | "A5" | "A6";
export const AVATARES: Record<Avatar, { nombre: string; corto: string }> = {
  A1: { nombre: "Heredero", corto: "Heredero" },
  A2: { nombre: "Hijo de propietario mayor", corto: "Hijo de mayor" },
  A3: { nombre: "Urgencia, deuda o embargo", corto: "Urgencia" },
  A4: { nombre: "Propiedad deteriorada", corto: "Deteriorada" },
  A5: { nombre: "Vendedor frustrado", corto: "Frustrado" },
  A6: { nombre: "Inmobiliaria o colega", corto: "Inmobiliaria" },
};

// Avatar inversor (Doc "Proceso comercial del avatar inversor", 13/12/2026). Misma regla que crm_avatar_inversor() en la base.
export type AvatarInversor = "I1" | "I2" | "I3" | "I4";
export const AVATARES_INVERSOR: Record<AvatarInversor, { nombre: string; corto: string }> = {
  I1: { nombre: "Pasivo con capital", corto: "Pasivo" },
  I2: { nombre: "Ahorrista que arranca", corto: "Arranca" },
  I3: { nombre: "Grupo o family office", corto: "Grupo" },
  I4: { nombre: "Colega que acerca capital", corto: "Colega" },
};
export function avatarInversor(d: Record<string, any> | null | undefined): AvatarInversor | null {
  const x = d || {};
  if (/(asesor|inmobiliari|traigo clientes|colega)/i.test(String(x.decision || ""))) return "I4";
  if (/(tercero|grupo|empresa|family|sociedad)/i.test(String(x.decision || ""))) return "I3";
  if (/(primera|sin experiencia)/i.test(String(x.experiencia || "")) || /(menos de|10k|20k - 50k|10\.000|20\.000)/i.test(String(x.capital || ""))) return "I2";
  if (String(x.capital || "")) return "I1";
  return null;
}
export const nombreAvatar = (a: string | null | undefined) =>
  !a ? null : (AVATARES as Record<string, { nombre: string }>)[a]?.nombre || (AVATARES_INVERSOR as Record<string, { nombre: string }>)[a]?.nombre || null;

// Descarte de inversores: solo motivos duros. Lo demás va a nutrición (carril NI) o a otro embudo.
export const MOTIVOS_DESCARTE_INVERSOR = [
  "Necesita el capital antes de 6 meses", "Pide rentabilidad garantizada", "El capital no puede ir a contrato ni mutuo",
  "Busca renta mensual (pasar a compradores)", "Dato falso o duplicado", "Baja (pidió que no le escribamos)", "Otro",
];
export const A_NUTRICION_INVERSOR: { motivo: string; carril: Carril }[] = [
  { motivo: "No responde (3 intentos en 72 h)", carril: "NI" },
  { motivo: "Capital menor a USD 20.000 por ahora", carril: "NI" },
  { motivo: "Capital disponible recién en 1 a 3 meses o explorando", carril: "NI" },
  { motivo: "Decide con alguien que todavía no habló", carril: "NI" },
];

export type Carril = "N1" | "N2" | "N3" | "N4" | "N5" | "NI" | "R" | "archivo";
export const CARRILES: Record<Carril, { nombre: string; quien: string }> = {
  N1: { nombre: "N1 · Fría", quien: "No respondió 3 intentos" },
  N2: { nombre: "N2 · Tibia", quien: "Sin urgencia, \"no por ahora\", solo tasaba o precio fuera de rango" },
  N3: { nombre: "N3 · Por trámite", quien: "Sucesión sin declaratoria o falta el acuerdo de un dueño" },
  N4: { nombre: "N4 · Familiar", quien: "Hijo cuyos padres no saben o no decidieron" },
  N5: { nombre: "N5 · Post-visita", quien: "Visitó y no aceptó la oferta ni la exclusiva" },
  NI: { nombre: "NI · Inversor", quien: "Inversor amarillo o sin respuesta: 5 toques en 6 meses" },
  R: { nombre: "Red · mensual", quien: "Inmobiliaria o colega: recontacto una vez por mes" },
  archivo: { nombre: "Archivo · trimestral", quien: "6 meses sin respuesta: chequeo cada 3 meses" },
};

// Mismos días que crm_nutricion_dias() en la base
export const DIAS_CARRIL: Record<string, number[]> = {
  N1: [7, 21, 45, 75, 105, 135, 165],
  N2: [15, 30, 45, 60, 90, 120, 150, 180],
  N3: [15, 30, 45, 60, 75, 90, 120, 150, 180],
  N4: [0, 2, 5, 10, 20, 30, 60, 90, 120, 150, 180],
  N5: [15, 30, 60, 90],
  NI: [15, 45, 90, 135, 180],
};
export const totalToques = (carril: string | null | undefined) => (carril && DIAS_CARRIL[carril] ? DIAS_CARRIL[carril].length : null);

// Descarte solo por motivos duros (reemplaza la lista vieja en Vendedores motivados)
export const MOTIVOS_DESCARTE_VENDEDOR = [
  "Fuera de zona", "Ya vendió", "Dato falso o duplicado", "Baja (pidió que no le escribamos)", "No es el decisor",
  "Problema legal sin solución", "Tipo de propiedad fuera de criterio", "Otro",
];
// Lo que antes se descartaba y ahora va a un carril de nutrición
export const A_NUTRICION: { motivo: string; carril: Carril }[] = [
  { motivo: "No responde (3 intentos en 72 h)", carril: "N1" },
  { motivo: "No le interesa por ahora o solo quería saber cuánto vale", carril: "N2" },
  { motivo: "Precio fuera de rango (y no quiso exclusiva)", carril: "N2" },
  { motivo: "Sucesión sin declaratoria o falta el acuerdo de un dueño", carril: "N3" },
  { motivo: "Hijo que todavía no habló con los padres", carril: "N4" },
  { motivo: "Visitó y no aceptó la oferta ni la exclusiva", carril: "N5" },
];

// Avatar sugerido con lo que dijo el formulario (misma regla que crm_avatar_sugerido() en la base)
export function avatarSugerido(d: Record<string, any> | null | undefined, origen?: string | null): Avatar | null {
  const x = d || {};
  const sit = String(x.situacion || "");
  if (x.quien_carga === "inmobiliaria") return "A6";
  if (/(casa de (tus|mis) viejos|mis padres|propietario mayor)/i.test([x.angulo, sit, origen].filter(Boolean).join(" "))) return "A2";
  if (/(hered|herenc|suces)/i.test(sit)) return "A1";
  if (/(legal|deuda|embarg|vender r[aá]pido|urgen)/i.test(sit)) return "A3";
  if (/48 ?h/i.test([x.angulo, origen].filter(Boolean).join(" "))) return "A3";
  if (/(mal estado|mucha obra|deterior)/i.test(sit)) return "A4";
  if (/(inversi[oó]n que no funcion|no se vende|publicada)/i.test(sit)) return "A5";
  return null;
}

// Arma el texto de un guion. {link:clave} sale del material cargado; lo que falte queda marcado para completar a mano.
export function llenarGuion(texto: string, v: { nombre?: string | null; captador?: string | null; barrio?: string | null; calle?: string | null }, material: Record<string, string | null> = {}) {
  const faltan: string[] = [];
  const primer = (n?: string | null) => (n || "").trim().split(/\s+/)[0].toLowerCase().replace(/^\p{L}/u, (c) => c.toUpperCase());
  let t = texto
    .replace(/\{nombre\}/g, primer(v.nombre) || "")
    .replace(/\{captador\}/g, primer(v.captador) || "")
    .replace(/\{en_barrio\}/g, v.barrio ? ` en ${v.barrio}` : "")
    .replace(/\{barrio\}/g, () => { if (v.barrio) return v.barrio; faltan.push("barrio"); return "{barrio}"; })
    .replace(/\{calle\}/g, () => { if (v.calle) return v.calle; faltan.push("calle"); return "{calle}"; })
    .replace(/\{link:(\w+)\}/g, (m, k) => { if (material[k]) return material[k]!; faltan.push(`link ${k}`); return m; });
  for (const m of t.matchAll(/\{(día|hora|fecha)\}/g)) if (!faltan.includes(m[1])) faltan.push(m[1]);
  t = t.replace(/ ,/g, ",").replace(/\s{2,}/g, " ").trim();
  return { texto: t, faltan };
}

// Calle sin altura (para A5: "la propiedad de Av. Monroe")
export const calleSinAltura = (dir?: string | null) => (dir || "").replace(/\s+\d+.*$/, "").trim() || null;

// Paso de la secuencia por avatar que toca hoy. Devuelve null si no toca nada.
export type Guion = { id: string; grupo: string; tipo: string; paso: number; dia: number; llamada: boolean; texto: string; nota: string | null };
export function pasoQueToca(g: Guion[], avatar: string | null, pasoActual: number, desde: string | null, ahora = new Date()) {
  const pasos = g.filter((x) => x.tipo === "secuencia" && x.grupo === (avatar || "GEN")).sort((a, b) => a.paso - b.paso);
  const p = pasos.find((x) => x.paso === pasoActual);
  if (!p) return null;
  if (pasoActual === 0 || !desde) return p;
  const inicio = new Date(desde); inicio.setHours(0, 0, 0, 0);
  const vence = new Date(inicio.getTime() + p.dia * 864e5);
  return vence.getTime() <= ahora.getTime() ? p : null;
}
export const ultimoPaso = (g: Guion[], avatar: string | null) => Math.max(-1, ...g.filter((x) => x.tipo === "secuencia" && x.grupo === (avatar || "GEN")).map((x) => x.paso));

// Mensaje de nutrición según el toque: se rota por los textos del carril y el último se repite
export function toqueDeNutricion(g: Guion[], carril: string, toque: number) {
  const ts = g.filter((x) => x.tipo === "nutricion" && x.grupo === carril).sort((a, b) => a.paso - b.paso);
  if (!ts.length) return null;
  return ts[Math.min(toque, ts.length - 1)];
}

// Rango de sonda: USD por m² × m². El captador nunca tira un número fuera de ese rango.
export function rangoSonda(r: { usd_m2_min: number; usd_m2_max: number } | null | undefined, m2: number | null | undefined) {
  if (!r || !m2 || m2 <= 0) return null;
  const red = (n: number) => Math.round(n / 1000) * 1000;
  return { min: red(r.usd_m2_min * m2), max: red(r.usd_m2_max * m2) };
}
export const dentroDelRango = (monto: number, rango: { min: number; max: number } | null) => !!rango && monto >= rango.min && monto <= rango.max;

// Lunes de la semana (para saber si Mati cargó los rangos esta semana)
export function lunesDe(d: Date) { const x = new Date(d); x.setHours(0, 0, 0, 0); const w = (x.getDay() + 6) % 7; x.setDate(x.getDate() - w); return x; }
export const rangosAlDia = (actualizado: string | null | undefined, hoy = new Date()) => !!actualizado && new Date(actualizado) >= lunesDe(hoy);

// Meta diaria de la rutina
export const RUTINA_META = { ofertas: 5, recontactos: 5, frio: 5 };

// Etapas abiertas de vendedores en las que se exige próximo paso con fecha
export const ETAPAS_SIN_PROXIMO = new Set(["cerrado", "derivado_inmobiliaria", "derivado_abogado", "descartado", "nutricion", "perdido", "cliente", "invirtio"]);
export const exigeProximoPaso = (etapa: string) => !ETAPAS_SIN_PROXIMO.has(etapa);
