// Búsqueda por teléfono tolerante al formato argentino: acepta +54, 9, 0, 15, espacios y guiones.
// Devuelve los "finales" de número a buscar (hasta 8 dígitos), o [] si el texto no parece un teléfono.
export function colasTelefono(texto: string): string[] {
  const t = texto.trim();
  if (!t || /[a-záéíóúñ@]/i.test(t)) return [];
  let d = t.replace(/\D/g, "");
  if (d.length < 6) return [];
  if (d.startsWith("00")) d = d.slice(2);
  if (d.startsWith("54") && d.length >= 12) d = d.slice(2);
  if (d.startsWith("9") && d.length >= 11) d = d.slice(1);
  if (d.startsWith("0")) d = d.slice(1);
  const candidatos = [d];
  // Formato viejo de celular: característica + 15 + número (ej. 011 15 1234 5678 o 0351 15 123 4567)
  if (d.length === 12) for (const i of [2, 3, 4]) if (d.slice(i, i + 2) === "15") candidatos.push(d.slice(0, i) + d.slice(i + 2));
  return [...new Set(candidatos.map((c) => c.slice(-8)))];
}

export function coincideTelefono(telefono: string | null | undefined, colas: string[]) {
  if (!telefono || !colas.length) return false;
  const d = telefono.replace(/\D/g, "");
  return colas.some((c) => d.includes(c));
}
