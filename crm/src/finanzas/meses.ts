// Vigente en el mes `periodo` (YYYY-MM-01): empezó antes de que termine el mes y no terminó antes de que empiece.
export function vigenteEn(c: { desde: string; hasta: string | null }, periodo: string) {
  const [y, m] = periodo.split("-").map(Number);
  const sig = m === 12 ? `${y + 1}-01-01` : `${y}-${String(m + 1).padStart(2, "0")}-01`;
  return c.desde < sig && (!c.hasta || c.hasta >= periodo);
}
