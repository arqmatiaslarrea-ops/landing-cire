// Lector de informes del Registro (CABA): convierte el texto del PDF digital en datos estructurados.
const limpio = (s: string) => s.replace(/\s+/g, " ").trim();
const numAr = (s?: string | null) => {
  if (!s) return null;
  if (s.includes(",")) return Number(s.replace(/\./g, "").replace(",", "."));
  if (/^\d{1,3}(\.\d{3})+$/.test(s)) return Number(s.replace(/\./g, ""));
  return Number(s);
};

export function leer(texto: string) {
  const t = limpio(texto);
  const fecha = (t.match(/(?:Lunes|Martes|Miércoles|Miercoles|Jueves|Viernes|Sábado|Sabado|Domingo)\s+(\d{1,2}) de (\w+) de (\d{4})/i) || t.match(/BUENOS AIRES, (\d{1,2}) de (\w+) de (\d{4})/i));
  const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
  const firma = t.match(/Date:\s*(\d{4})\.(\d{2})\.(\d{2})/) || null;
  const entrada = t.match(/Entrada\s*\S+\s*-?\s*(\d{2})\/(\d{2})\/(\d{4})/);
  const iso = fecha ? `${fecha[3]}-${String(MESES.indexOf(fecha[2].toLowerCase()) + 1).padStart(2, "0")}-${fecha[1].padStart(2, "0")}`
    : firma ? `${firma[1]}-${firma[2]}-${firma[3]}` : entrada ? `${entrada[3]}-${entrada[2]}-${entrada[1]}` : null;

  if (/CONSTA INHIBICION|NO CONSTA INHIBICION|Inhibiciones/i.test(t) && /DESPACHO DE LA SOLICITUD/i.test(t)) {
    const persona = (t.match(/A NOMBRE DE:\s*\d{3}-([A-ZÁÉÍÓÚÑ ]+?)\s*\*/) || t.match(/\b\d{3}-([A-ZÁÉÍÓÚÑ]{2,}(?: [A-ZÁÉÍÓÚÑ]{2,})+)\s*\*/))?.[1]?.trim() || null;
    const dni = t.match(/LC\/LE\/DNI\s*([\d.]+)/i)?.[1]?.replace(/\./g, "") || null;
    const noConsta = /NO CONSTA INHIBICION/i.test(t);
    return { tipo: "inhibicion", fecha: iso, persona, dni, consta_inhibicion: !noConsta };
  }

  // Informe de dominio: la hoja digital "Folio Registro Matrícula - RPI"
  const desde = t.search(/Folio Registro Matr[ií]cula/i);
  const f = desde >= 0 ? t.slice(desde) : t;
  const matricula = f.match(/Referencia:\s*Folio Matr[ií]cula\s*([\d-]+\/\d+)/i)?.[1] || f.match(/(\d{1,3}-\d{3,7}\/\d+)/)?.[1] || null;
  const uf = matricula?.split("/")[1] || null;
  const nom = f.match(/CARRANZA|ENT\.|Calle/i) ? f.match(/(\d{1,3})\s+(\d{1,3})\s+(\d{1,4}[A-Z]?)\s+(\d{1,4}[A-Z]?)\s+(?:Circ|\d)/) : null;
  const nomenclatura = nom ? { circ: nom[1], secc: nom[2], manz: nom[3], parc: nom[4] } : null;
  const sup = f.match(/Superficie\s*([\d.,]+)\s*m2/i)?.[1];
  const porc = f.match(/Porcentual\s*([\d.,]+)\s*%/i)?.[1];
  const piso = f.match(/Piso:\s*([\w°º]+)/i)?.[1] || null;

  // Titulares: tabla resumen al pie ("NOMBRE DNI 12345678 1/1")
  const titulares: any[] = [];
  const res = f.slice(f.search(/resumen de titularidad/i) >= 0 ? f.search(/resumen de titularidad/i) : 0);
  for (const m of res.matchAll(/([A-ZÁÉÍÓÚÑ]+(?:,? [A-ZÁÉÍÓÚÑ]+)+)\s+DNI\s*(\d{7,8})\s+(\d+\/\d+)/g)) {
    const nombre = m[1].replace(/^.*?(Porción|Identificación)\s*/i, "").split(", ").reverse().join(" ").toLowerCase().replace(/\b\p{L}/gu, (c) => c.toUpperCase());
    if (!titulares.some((x) => x.dni === m[2])) titulares.push({ nombre, dni: m[2], proporcion: m[3] });
  }

  // Gravámenes de la hoja digital
  const gravamenes: any[] = [];
  for (const m of f.matchAll(/ASIENTO\s*(\d+)\s*-\s*(EMBARGO|HIPOTECA|INHIBICI[ÓO]N|BIEN DE FAMILIA|AFECTACI[ÓO]N[^-]{0,60}VIVIENDA|PROTECCI[ÓO]N[^-]{0,40}VIVIENDA|USUFRUCTO|LITIS)([\s\S]{0,700}?)(?=ASIENTO\s*\d+\s*-|El siguiente resumen|$)/gi)) {
    const clase = m[2].toUpperCase();
    const cuerpo = m[3];
    const tipo = /EMBARGO/.test(clase) ? "embargo" : /HIPOTECA/.test(clase) ? "hipoteca" : /INHIBI/.test(clase) ? "inhibicion" : /VIVIENDA|FAMILIA/.test(clase) ? "proteccion_vivienda" : "otro";
    const importe = cuerpo.match(/Importe:\s*(?:Pesos|\$|U\$S|D[óo]lares)?\s*([\d.,]+)/i)?.[1];
    const autos = cuerpo.match(/Autos:\s*(.+?)(?:Presentaci[óo]n|$)/i)?.[1]?.trim();
    const expte = cuerpo.match(/Expte\.?\s*N?º?\s*([\d/]+)/i)?.[1];
    const juzg = cuerpo.match(/Juzg\.?\s*(.+?)(?:Presentaci[óo]n|$)/i)?.[1]?.trim();
    const anotado = cuerpo.match(/Presentaci[óo]n Nro\.?:?\s*\d+\s*,?\s*(\d{2}\/\d{2}\/\d{4})/i)?.[1];
    const cancelado = /CANCELACI[ÓO]N|CANCELAD/i.test(cuerpo);
    gravamenes.push({
      asiento: Number(m[1]), tipo, cancelado,
      monto_ars: numAr(importe),
      expediente: expte ? `Expte ${expte}${juzg ? `, ${juzg.replace(/NACIONAL DE PRIMERA INSTANCIA\s*/i, "").replace(/\s*SEC\.? UNICA/i, "").toLowerCase().replace(/^\w/, (c) => c.toUpperCase())}` : ""}` : null,
      descripcion: limpio(`${clase.charAt(0) + clase.slice(1).toLowerCase()}${importe ? ` por $ ${importe}` : ""}${autos ? ` · ${autos.replace(/\s+/g, " ").slice(0, 140)}` : ""}${anotado ? ` · anotado ${anotado}` : ""}`),
    });
  }
  const antecedente_fr = /EXISTEN\s+GRAVAMENES[\s\S]{0,80}ANTECEDENTE/i.test(f);
  const proteccion = gravamenes.some((g) => g.tipo === "proteccion_vivienda" && !g.cancelado) || /AFECTACI[ÓO]N A PROTECCI[ÓO]N DE LA VIVIENDA|BIEN DE FAMILIA/i.test(t);
  return {
    tipo: "dominio", fecha: iso, matricula, unidad_funcional: uf, piso, nomenclatura,
    superficie_m2: numAr(sup), porcentual: numAr(porc), titulares,
    gravamenes: gravamenes.filter((g) => g.tipo !== "proteccion_vivienda"), proteccion_vivienda: proteccion, antecedente_fr,
  };
}

