// Arma el mail diario de finanzas de una unidad. Lógica pura: sin red ni base, para poder testearla.
export type Cobro = { cliente: string; concepto: string; monto: number; vence: string | null; estado: string; reclamar_a: string | null };
export type Pago = { proveedor: string; monto: number; vence: string | null; detalle: string | null };
export type FeeAjuste = { cliente: string; proximo_ajuste: string | null };
export type Entrada = {
  hoy: string; unidad: string;
  capas: { caja: number; caja_libre_post_reserva: number; por_cobrar: number; por_pagar: number };
  cobros: Cobro[]; pagos: Pago[]; fees: FeeAjuste[];
};

const DIAS_COBRO = 3, DIAS_PAGO = 5, DIAS_AJUSTE = 31;
const dia = (f: string) => Date.UTC(+f.slice(0, 4), +f.slice(5, 7) - 1, +f.slice(8, 10)) / 86400000;
const entre = (desde: string, hasta: string) => dia(hasta) - dia(desde);
export const ars = (n: number) => (n < 0 ? "−" : "") + "$" + Math.round(Math.abs(n)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
const esc = (s: unknown) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]!));
const fecha = (f: string) => `${f.slice(8, 10)}/${f.slice(5, 7)}`;
const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];

export function armarAlertas(e: Entrada) {
  const vencidos = e.cobros.filter((c) => c.estado === "vencido" || (c.estado === "a_cobrar" && c.vence && c.vence < e.hoy))
    .map((c) => ({ ...c, dias: c.vence ? entre(c.vence, e.hoy) : 0 })).sort((a, b) => b.dias - a.dias);
  const cobrosPorVencer = e.cobros.filter((c) => c.estado === "a_cobrar" && c.vence && c.vence >= e.hoy && entre(e.hoy, c.vence) <= DIAS_COBRO);
  const pagosPorVencer = e.pagos.filter((p) => p.vence && entre(e.hoy, p.vence) <= DIAS_PAGO).sort((a, b) => (a.vence! < b.vence! ? -1 : 1));
  const ajustes = e.fees.filter((f) => f.proximo_ajuste && f.proximo_ajuste >= e.hoy && entre(e.hoy, f.proximo_ajuste) <= DIAS_AJUSTE);
  // El ajuste viaja en cualquier mail del mes, pero por sí solo dispara el mail recién en la semana previa
  const ajusteCerca = ajustes.some((f) => entre(e.hoy, f.proximo_ajuste!) <= 7);
  const hay = vencidos.length + cobrosPorVencer.length + pagosPorVencer.length > 0 || ajusteCerca;

  const totVenc = vencidos.reduce((a, c) => a + c.monto, 0);
  const partes: string[] = [];
  if (vencidos.length) partes.push(`${vencidos.length} cobro${vencidos.length > 1 ? "s" : ""} vencido${vencidos.length > 1 ? "s" : ""} (${ars(totVenc)})`);
  if (pagosPorVencer.length) partes.push(`${pagosPorVencer.length} pago${pagosPorVencer.length > 1 ? "s" : ""} por vencer`);
  if (!partes.length && cobrosPorVencer.length) partes.push(`${cobrosPorVencer.length} cobro${cobrosPorVencer.length > 1 ? "s" : ""} por vencer`);
  if (!partes.length && ajustes.length) partes.push("ajuste de fee en la próxima factura");
  const asunto = `${e.unidad} · ${partes.join(" · ")}`;

  const fila = (a: string, b: string, c = "") => `<tr><td style="padding:6px 12px 6px 0;border-bottom:1px solid #e3e7e8">${a}</td><td style="padding:6px 0;border-bottom:1px solid #e3e7e8;text-align:right;white-space:nowrap">${b}</td>${c ? `<td style="padding:6px 0 6px 12px;border-bottom:1px solid #e3e7e8;color:#5f6b6f">${c}</td>` : ""}</tr>`;
  const bloque = (titulo: string, color: string, filas: string[]) => filas.length ? `<h3 style="margin:22px 0 6px;color:${color};font-size:15px">${titulo}</h3><table style="border-collapse:collapse;font-size:14px;width:100%">${filas.join("")}</table>` : "";

  const html = `<div style="font-family:Arial,sans-serif;font-size:15px;color:#1d2629;max-width:620px">
  <p style="margin:0;color:#5f6b6f">Finanzas · ${esc(e.unidad)} · ${fecha(e.hoy)}</p>
  <table style="margin:10px 0 4px;font-size:14px"><tr>
    <td style="padding-right:18px">Caja<br><b style="font-size:17px">${ars(e.capas.caja)}</b></td>
    <td style="padding-right:18px">Libre después de reserva<br><b style="font-size:17px;color:${e.capas.caja_libre_post_reserva < 0 ? "#c0392b" : "#1d2629"}">${ars(e.capas.caja_libre_post_reserva)}</b></td>
    <td style="padding-right:18px">Por cobrar<br><b style="font-size:17px">${ars(e.capas.por_cobrar)}</b></td>
    <td>Por pagar<br><b style="font-size:17px">${ars(e.capas.por_pagar)}</b></td></tr></table>
  ${bloque("Cobros vencidos: reclamar hoy", "#c0392b", vencidos.map((c) => fila(`<b>${esc(c.cliente)}</b> · ${esc(c.concepto)}<br><small style="color:#5f6b6f">Venció el ${c.vence ? fecha(c.vence) : "—"}, hace ${c.dias} día${c.dias === 1 ? "" : "s"}${c.reclamar_a ? ` · Reclamar a ${esc(c.reclamar_a)}` : ""}</small>`, ars(c.monto))))}
  ${bloque("Cobros que vencen en los próximos días", "#1d2629", cobrosPorVencer.map((c) => fila(`${esc(c.cliente)} · ${esc(c.concepto)}<br><small style="color:#5f6b6f">Vence el ${fecha(c.vence!)}</small>`, ars(c.monto))))}
  ${bloque("Pagos por vencer", "#1d2629", pagosPorVencer.map((p) => fila(`${esc(p.proveedor)}<br><small style="color:#5f6b6f">${p.vence! < e.hoy ? "Vencido el" : "Vence el"} ${fecha(p.vence!)}${p.detalle ? ` · ${esc(p.detalle.replace(/,/g, "."))}` : ""}</small>`, ars(p.monto))))}
  ${bloque("Ajuste de fee en la próxima factura", "#1d2629", ajustes.map((f) => fila(`${esc(f.cliente)}`, `factura de ${MESES[+f.proximo_ajuste!.slice(5, 7) - 1]}`)))}
  <p style="margin-top:22px"><a href="https://landing-cire.vercel.app/ranka/finanzas" style="background:#282828;color:#fff;padding:10px 16px;border-radius:8px;text-decoration:none">Abrir Finanzas</a></p>
  <p style="color:#8a9497;font-size:12px">Sale todos los días hábiles a las 9:15 si hay algo para mirar. Los cobros vencidos se repiten hasta que se marcan como cobrados.</p></div>`;

  return { hay, asunto, html, vencidos, cobrosPorVencer, pagosPorVencer, ajustes };
}
