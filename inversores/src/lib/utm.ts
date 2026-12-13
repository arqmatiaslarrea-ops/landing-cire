// UTM de la visita (si vino por un anuncio), para saber qué campaña trajo a cada inversor
export function utmActual(): Record<string, string> {
  if (typeof window === "undefined") return {};
  const p = new URLSearchParams(window.location.search);
  const o: Record<string, string> = {};
  for (const k of ["utm_source", "utm_medium", "utm_campaign", "utm_content"]) {
    const v = p.get(k);
    if (v) o[k] = v.slice(0, 200);
  }
  return o;
}
