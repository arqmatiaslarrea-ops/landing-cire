import { parseBluelytics } from "./parse.ts";

Deno.test("se queda solo con el blue y arma la fecha", () => {
  const r = parseBluelytics([
    { date: "2026-11-27", source: "Blue", value_sell: 1230, value_buy: 1210 },
    { date: "2026-11-27", source: "Oficial", value_sell: 1050, value_buy: 1000 },
  ]);
  if (JSON.stringify(r) !== JSON.stringify([{ fecha: "2026-11-27", venta: 1230, compra: 1210 }])) throw new Error(JSON.stringify(r));
});

Deno.test("basura o vacío devuelve lista vacía sin tirar", () => {
  for (const x of [{}, null, "hola", [{ source: "Blue" }], [{ date: "x", source: "Blue", value_sell: "no" }]]) {
    const r = parseBluelytics(x);
    if (!Array.isArray(r) || r.length) throw new Error(JSON.stringify(x) + " → " + JSON.stringify(r));
  }
});
