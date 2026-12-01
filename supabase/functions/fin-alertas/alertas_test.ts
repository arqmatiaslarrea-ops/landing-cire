import { armarAlertas, type Entrada } from "./alertas.ts";
const ok = (c: boolean, m: string) => { if (!c) throw new Error(m); };

const base: Entrada = {
  hoy: "2026-12-07",
  unidad: "Ranka Agency",
  capas: { caja: 3013801, caja_libre_post_reserva: 513801, por_cobrar: 12442904, por_pagar: 5300000 },
  cobros: [
    { cliente: "Marcela Koury", concepto: "Fee noviembre", monto: 1846952, vence: "2026-12-05", estado: "vencido", reclamar_a: "Jorge Koury" },
    { cliente: "MAPRO", concepto: "Fee diciembre 2026", monto: 865000, vence: "2026-12-10", estado: "a_cobrar", reclamar_a: null },
    { cliente: "LUSINE", concepto: "Fee diciembre 2026", monto: 688000, vence: "2027-01-10", estado: "a_cobrar", reclamar_a: null },
  ],
  pagos: [
    { proveedor: "Tomi Cappiello", monto: 1360000, vence: "2026-12-10", detalle: "MK 310.000" },
    { proveedor: "Sueldo Sofi", monto: 3000000, vence: "2027-01-05", detalle: null },
  ],
  fees: [{ cliente: "Marcela Koury", proximo_ajuste: "2027-01-01" }, { cliente: "LUSINE", proximo_ajuste: null }],
};

Deno.test("arma vencidos con días de atraso y a quién reclamar", () => {
  const a = armarAlertas(base);
  ok(a.hay, "debería haber alertas");
  ok(a.vencidos.length === 1 && a.vencidos[0].dias === 2 && a.vencidos[0].reclamar_a === "Jorge Koury", JSON.stringify(a.vencidos));
  ok(a.asunto.includes("1 cobro vencido") && a.asunto.includes("$1.846.952"), a.asunto);
  ok(a.html.includes("Jorge Koury") && a.html.includes("hace 2 días"), "html sin reclamo");
});

Deno.test("por vencer: cobros a 3 días y pagos a 5 días, nada más lejano", () => {
  const a = armarAlertas(base);
  ok(a.cobrosPorVencer.map((c) => c.cliente).join() === "MAPRO", JSON.stringify(a.cobrosPorVencer));
  ok(a.pagosPorVencer.map((p) => p.proveedor).join() === "Tomi Cappiello", JSON.stringify(a.pagosPorVencer));
});

Deno.test("ajuste en la próxima factura dentro de 31 días", () => {
  const a = armarAlertas({ ...base, hoy: "2026-12-15" });
  ok(a.ajustes.length === 1 && a.ajustes[0].cliente === "Marcela Koury", JSON.stringify(a.ajustes));
  ok(armarAlertas(base).ajustes.length === 1, "el 07/12 el ajuste del 01/01 está a 25 días");
  ok(armarAlertas({ ...base, hoy: "2026-11-20" }).ajustes.length === 0, "a 42 días no avisa");
});

Deno.test("un ajuste solo dispara mail en la semana previa", () => {
  const solo = { ...base, cobros: [base.cobros[2]], pagos: [base.pagos[1]] };
  ok(!armarAlertas({ ...solo, hoy: "2026-12-07" }).hay, "a 25 días del ajuste no manda solo");
  ok(armarAlertas({ ...solo, hoy: "2026-12-26" }).hay, "a 6 días del ajuste sí manda");
});

Deno.test("sin nada urgente no hay mail", () => {
  const a = armarAlertas({ ...base, cobros: [base.cobros[2]], pagos: [base.pagos[1]], fees: [] });
  ok(!a.hay, "no debería mandar");
});

Deno.test("escapa HTML de los datos", () => {
  const a = armarAlertas({ ...base, cobros: [{ ...base.cobros[0], cliente: "<b>X</b>" }] });
  ok(!a.html.includes("<b>X</b>") && a.html.includes("&lt;b&gt;X&lt;/b&gt;"), "no escapó");
});
