// Acceso al modelo financiero común (fin_*). Los totales salen de la vista fin_v_capas: el front no los recalcula.
import { supabase, traerTodo, hoyBA, type Unidad } from "../config";

export type FinUnidad = Unidad | "wholesaling";
export type Capas = { caja: number; custodia: number; por_cobrar: number; por_cobrar_vencido: number; deuda_socios: number; reserva: number; caja_libre: number; caja_libre_post_reserva: number; por_pagar: number; por_pagar_30: number };
export type Medio = "Ualá" | "Pagado por un socio";
// Forma que usa la página (etiquetas de siempre); id es el de fin_movimientos.
export type Movimiento = { id: string; fecha: string; tipo: string; contraparte: string; cliente: string | null; categoria: string | null; descripcion: string | null; monto: number; signo: number; medio: Medio; socio: string | null; cargado_por: string | null; estado: string };
export type CobroEsperado = { id: string; cliente: string; concepto: string; monto: number; estado: string; nota: string | null; vence: string | null };
export type Partida = { id: string; orden: number; nombre: string; monto: number; grupo: number; descripcion: string | null };
export type NuevoMovimiento = { fecha: string; tipo: string; medio: Medio; contraparte: string; cliente: string; categoria: string; monto: number; descripcion: string; socio?: string };
// Tipos que se imputan a la cuenta corriente de un socio (además de "Pagado por un socio")
export const TIPOS_DE_SOCIO = new Set(["Aporte de capital", "Retiro de socio", "Reintegro a socio"]);

// Las 10 opciones de la página y su tipo en fin_movimientos (misma tabla que la migración de crm_ranka_*).
export const TIPOS_UI: { t: string; s: 1 | -1 | 0; tipo: string; contraparte_tipo: string }[] = [
  { t: "Cobro de cliente", s: 1, tipo: "cobro", contraparte_tipo: "cliente" },
  { t: "Pago a proveedor", s: -1, tipo: "gasto", contraparte_tipo: "proveedor" },
  { t: "Gasto de estructura", s: -1, tipo: "gasto", contraparte_tipo: "otro" },
  { t: "Sueldo", s: -1, tipo: "sueldo", contraparte_tipo: "otro" },
  { t: "Pauta de terceros — entra", s: 1, tipo: "custodia_entra", contraparte_tipo: "otro" },
  { t: "Pauta de terceros — sale", s: -1, tipo: "custodia_sale", contraparte_tipo: "otro" },
  { t: "Devolución a cliente", s: -1, tipo: "devolucion", contraparte_tipo: "cliente" },
  { t: "Aporte de capital", s: 1, tipo: "aporte_socio", contraparte_tipo: "socio" },
  { t: "Retiro de socio", s: -1, tipo: "retiro_socio", contraparte_tipo: "socio" },
  { t: "Reintegro a socio", s: -1, tipo: "reintegro", contraparte_tipo: "socio" },
  { t: "Movimiento interno", s: 0, tipo: "pase_interno", contraparte_tipo: "otro" },
];
// Fuera del resultado del mes y del margen por cliente
export const FUERA_RESULTADO = new Set(["Pauta de terceros — entra", "Pauta de terceros — sale", "Aporte de capital", "Retiro de socio", "Reintegro a socio", "Movimiento interno"]);

const etiquetaDe = (tipo: string, contraparte_tipo: string | null) =>
  tipo === "gasto" ? (contraparte_tipo === "proveedor" ? "Pago a proveedor" : "Gasto de estructura") : TIPOS_UI.find((x) => x.tipo === tipo)?.t || tipo;
const ESTRUCTURA: Record<string, string> = { ranka: "Estructura Ranka" };
const nombreEstructura = (u: FinUnidad) => ESTRUCTURA[u] || `Estructura ${u}`;
const VACIAS: Capas = { caja: 0, custodia: 0, por_cobrar: 0, por_cobrar_vencido: 0, deuda_socios: 0, reserva: 0, caja_libre: 0, caja_libre_post_reserva: 0, por_pagar: 0, por_pagar_30: 0 };

export async function cargarFinanzas(unidad: FinUnidad) {
  const [cap, cen, cue, mov, cob, par] = await Promise.all([
    supabase.from("fin_v_capas").select("*").eq("unidad", unidad).maybeSingle(),
    supabase.from("fin_centros").select("id,nombre,tipo").eq("unidad", unidad),
    supabase.from("fin_cuentas").select("id,nombre,fecha_apertura").eq("unidad", unidad).eq("activa", true),
    traerTodo(() => supabase.from("fin_movimientos").select("*").eq("unidad", unidad).order("fecha", { ascending: false }).order("created_at", { ascending: false })),
    supabase.from("fin_cobros_esperados").select("*").eq("unidad", unidad).order("created_at"),
    supabase.from("fin_partidas").select("*").eq("unidad", unidad).eq("activa", true).order("orden"),
  ]);
  const centros = (cen.data || []) as { id: string; nombre: string; tipo: string }[];
  const centro = (id: string) => centros.find((c) => c.id === id);
  // Los centros de estructura se muestran como "Ranka" (o "Varios"), igual que antes
  const clienteDe = (id: string) => { const c = centro(id); if (!c) return null; if (c.tipo === "cliente" || c.nombre === "Varios") return c.nombre; return c.nombre === nombreEstructura(unidad) ? "Ranka" : c.nombre; };
  const capas: Capas = cap.data ? Object.fromEntries(Object.keys(VACIAS).map((k) => [k, Number((cap.data as any)[k]) || 0])) as Capas : VACIAS;
  const movimientos: Movimiento[] = (mov.data || []).map((m: any) => ({
    id: m.id, fecha: m.fecha, tipo: etiquetaDe(m.tipo, m.contraparte_tipo), contraparte: m.contraparte || "", cliente: clienteDe(m.centro_id),
    categoria: m.categoria, descripcion: m.descripcion, monto: Number(m.monto), signo: m.signo,
    medio: m.cuenta_id ? "Ualá" : "Pagado por un socio", socio: m.socio, cargado_por: m.cargado_por, estado: m.estado,
  }));
  const cobros: CobroEsperado[] = (cob.data || []).map((c: any) => ({ id: c.id, cliente: clienteDe(c.centro_id) || "Ranka", concepto: c.concepto, monto: Number(c.monto), estado: c.estado, nota: c.nota, vence: c.vence ?? null }));
  const partidas: Partida[] = (par.data || []).map((p: any) => ({ id: p.id, orden: p.orden, nombre: p.nombre, monto: Number(p.monto), grupo: p.grupo ?? 0, descripcion: p.descripcion }));
  const cuentas = (cue.data || []) as { id: string; nombre: string; fecha_apertura: string }[];
  return { capas, movimientos, cobros, partidas, centros, cuentas };
}

async function centroPara(unidad: FinUnidad, cliente: string) {
  const c = cliente.trim();
  const esCliente = c && !["Ranka", "Varios"].includes(c);
  const nombre = esCliente ? c : c === "Varios" ? "Varios" : nombreEstructura(unidad);
  const { data } = await supabase.from("fin_centros").select("id").eq("unidad", unidad).eq("nombre", nombre).maybeSingle();
  if (data) return data.id as string;
  const { data: nuevo, error } = await supabase.from("fin_centros").insert({ unidad, nombre, tipo: esCliente ? "cliente" : "estructura" }).select("id").single();
  if (error) throw error;
  return nuevo.id as string;
}
async function cuentaPrincipal(unidad: FinUnidad) {
  const { data, error } = await supabase.from("fin_cuentas").select("id").eq("unidad", unidad).eq("nombre", "Ualá").single();
  if (error) throw error;
  return data.id as string;
}

// Alta manual de un socio: queda aprobada por quien la carga. "Pagado por un socio" no mueve la cuenta: suma a reintegrar.
export async function altaMovimiento(unidad: FinUnidad, m: NuevoMovimiento, yo: string) {
  const t = TIPOS_UI.find((x) => x.t === m.tipo);
  if (!t) throw new Error(`Tipo desconocido: ${m.tipo}`);
  const porSocio = m.medio === "Pagado por un socio";
  const { error } = await supabase.from("fin_movimientos").insert({
    unidad, centro_id: await centroPara(unidad, m.cliente), cuenta_id: porSocio ? null : await cuentaPrincipal(unidad),
    socio: porSocio || TIPOS_DE_SOCIO.has(m.tipo) ? m.socio || yo : null, a_reintegrar: porSocio,
    fecha: m.fecha, tipo: t.tipo, contraparte_tipo: t.contraparte_tipo, contraparte: m.contraparte.trim(), categoria: m.categoria,
    monto: m.monto, signo: t.s, descripcion: m.descripcion || null, origen: "manual", estado: "aprobado",
    aprobado_por: yo, aprobado_en: new Date().toISOString(), cargado_por: yo,
  });
  if (error) throw error;
}

export async function borrarMovimiento(id: string) {
  const { error } = await supabase.from("fin_movimientos").delete().eq("id", id);
  if (error) throw error;
}

// "Cobrado": ingreso en la cuenta principal con fecha de hoy y el cobro marcado con su movimiento.
export async function cobrar(unidad: FinUnidad, c: CobroEsperado, yo: string) {
  const { data, error } = await supabase.from("fin_movimientos").insert({
    unidad, centro_id: await centroPara(unidad, c.cliente), cuenta_id: await cuentaPrincipal(unidad), fecha: hoyBA(), tipo: "cobro",
    contraparte_tipo: "cliente", contraparte: c.cliente, categoria: "Fee de cliente", descripcion: c.concepto, monto: c.monto, signo: 1,
    origen: "manual", estado: "aprobado", aprobado_por: yo, aprobado_en: new Date().toISOString(), cargado_por: yo,
  }).select("id").single();
  if (error) throw error;
  const r = await supabase.from("fin_cobros_esperados").update({ estado: "cobrado", movimiento_id: data.id }).eq("id", c.id);
  if (r.error) throw r.error;
}

export async function crearCobro(unidad: FinUnidad, cliente: string, concepto: string, monto: number) {
  const { error } = await supabase.from("fin_cobros_esperados").insert({ unidad, centro_id: await centroPara(unidad, cliente), concepto, monto, estado: "a_cobrar" });
  if (error) throw error;
}

export async function marcarVencido(id: string) {
  const { error } = await supabase.from("fin_cobros_esperados").update({ estado: "vencido" }).eq("id", id);
  if (error) throw error;
}

// Vista mensual (devengado): facturación por mes de servicio en USD al oficial vendedor, margen por cliente y costos fijos.
export type FacturacionMes = { periodo: string; facturado_ars: number; tc_oficial: number | null; facturado_usd: number | null };
export type MargenCliente = { periodo: string; cliente: string; facturado: number; costos_directos: number; detalle: string | null; margen: number };
export type CostoRecurrente = { id: string; tipo: "directo" | "fijo"; proveedor: string; categoria: string | null; monto: number; desde: string; hasta: string | null; centro_id: string | null; nota: string | null };

export async function cargarMensual(unidad: FinUnidad) {
  const [fa, ma, co] = await Promise.all([
    supabase.from("fin_v_facturacion").select("periodo,facturado_ars,tc_oficial,facturado_usd").eq("unidad", unidad).order("periodo", { ascending: false }),
    supabase.from("fin_v_margen_cliente").select("periodo,cliente,facturado,costos_directos,detalle,margen").eq("unidad", unidad),
    supabase.from("fin_costos_recurrentes").select("*").eq("unidad", unidad).order("monto", { ascending: false }),
  ]);
  const n = (x: any) => (x === null || x === undefined ? null : Number(x));
  const facturacion: FacturacionMes[] = (fa.data || []).map((f: any) => ({ periodo: f.periodo, facturado_ars: Number(f.facturado_ars), tc_oficial: n(f.tc_oficial), facturado_usd: n(f.facturado_usd) }));
  const margen: MargenCliente[] = (ma.data || []).map((m: any) => ({ periodo: m.periodo, cliente: m.cliente, facturado: Number(m.facturado), costos_directos: Number(m.costos_directos), detalle: m.detalle, margen: Number(m.margen) }));
  const costos: CostoRecurrente[] = (co.data || []).map((c: any) => ({ ...c, monto: Number(c.monto) }));
  return { facturacion, margen, costos };
}

export { vigenteEn } from "./meses";

// Fees por cliente y pagos esperados (etapa 2a). Si las tablas todavía no existen, devuelve listas vacías.
export type Fee = { id: string; cliente: string; concepto: string; monto: number; moneda: "ARS" | "USD"; modalidad: string; dia_cobro: number; proximo_ajuste: string | null; nota: string | null };
export type PagoEsperado = { id: string; proveedor: string; categoria: string | null; monto: number; periodo: string; vence: string | null; estado: string; detalle: string | null };

export async function cargarRecurrentes(unidad: FinUnidad) {
  const [fe, pa, ce] = await Promise.all([
    supabase.from("fin_fees_recurrentes").select("*").eq("unidad", unidad).is("hasta", null).order("monto", { ascending: false }),
    supabase.from("fin_pagos_esperados").select("*").eq("unidad", unidad).eq("estado", "a_pagar").order("vence"),
    supabase.from("fin_centros").select("id,nombre").eq("unidad", unidad),
  ]);
  const nombre = (id: string) => (ce.data || []).find((c: any) => c.id === id)?.nombre || "";
  const fees: Fee[] = (fe.data || []).map((f: any) => ({ id: f.id, cliente: nombre(f.centro_id), concepto: f.concepto, monto: Number(f.monto), moneda: f.moneda, modalidad: f.modalidad, dia_cobro: f.dia_cobro, proximo_ajuste: f.proximo_ajuste, nota: f.nota }));
  const pagos: PagoEsperado[] = (pa.data || []).map((p: any) => ({ id: p.id, proveedor: p.proveedor, categoria: p.categoria, monto: Number(p.monto), periodo: p.periodo, vence: p.vence, estado: p.estado, detalle: p.detalle }));
  return { fees, pagos };
}

// "Pagado": la base registra un movimiento por cliente (o uno a estructura si el monto se corrigió) y cierra el pago.
export async function registrarPago(id: string, yo: string, socio?: string) {
  const { error } = await supabase.rpc("fin_registrar_pago", { p_pago: id, p_fecha: hoyBA(), p_yo: yo, p_socio: socio ?? null });
  if (error) throw error;
}
