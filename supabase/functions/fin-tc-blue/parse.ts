export type Cotizacion = { fecha: string; venta: number; compra: number };

// Bluelytics /v2/evolution.json: [{ date, source: "Blue" | "Oficial", value_sell, value_buy }]
export function parseBluelytics(json: unknown): Cotizacion[] {
  if (!Array.isArray(json)) return [];
  const out: Cotizacion[] = [];
  for (const x of json) {
    if (!x || typeof x !== "object" || (x as any).source !== "Blue") continue;
    const { date, value_sell, value_buy } = x as any;
    if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date)) continue;
    const venta = Number(value_sell), compra = Number(value_buy);
    if (!Number.isFinite(venta) || venta <= 0) continue;
    out.push({ fecha: date, venta, compra: Number.isFinite(compra) ? compra : venta });
  }
  return out;
}
