export type Cotizacion = { fecha: string; venta: number; compra: number; oficial_venta: number | null };

// Bluelytics /v2/evolution.json: [{ date, source: "Blue" | "Oficial", value_sell, value_buy }]
// Una fila por fecha con blue; el oficial vendedor (BNA) se agrega a la fila de su fecha.
export function parseBluelytics(json: unknown): Cotizacion[] {
  if (!Array.isArray(json)) return [];
  const blue = new Map<string, Cotizacion>();
  const oficial = new Map<string, number>();
  for (const x of json) {
    if (!x || typeof x !== "object") continue;
    const { date, source, value_sell, value_buy } = x as any;
    if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date)) continue;
    const venta = Number(value_sell), compra = Number(value_buy);
    if (!Number.isFinite(venta) || venta <= 0) continue;
    if (source === "Blue") blue.set(date, { fecha: date, venta, compra: Number.isFinite(compra) ? compra : venta, oficial_venta: null });
    else if (source === "Oficial") oficial.set(date, venta);
  }
  return [...blue.values()].map((c) => ({ ...c, oficial_venta: oficial.get(c.fecha) ?? null }));
}
