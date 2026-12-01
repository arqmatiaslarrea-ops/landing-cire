import { vigenteEn } from "../src/finanzas/meses.ts";
const ok = (c: boolean, m: string) => { if (!c) throw new Error(m); };
Deno.test("vigencia por mes", () => {
  ok(vigenteEn({ desde: "2026-11-01", hasta: null }, "2026-11-01"), "arranca el mes");
  ok(!vigenteEn({ desde: "2026-12-01", hasta: null }, "2026-11-01"), "todavía no arrancó");
  ok(vigenteEn({ desde: "2026-11-15", hasta: null }, "2026-11-01"), "arranca a mitad de mes");
  ok(!vigenteEn({ desde: "2026-10-01", hasta: "2026-10-31" }, "2026-11-01"), "terminó el mes anterior");
  ok(vigenteEn({ desde: "2026-10-01", hasta: "2026-11-10" }, "2026-11-01"), "termina dentro del mes");
  ok(vigenteEn({ desde: "2026-12-01", hasta: null }, "2026-12-01"), "diciembre cruza de año");
});
