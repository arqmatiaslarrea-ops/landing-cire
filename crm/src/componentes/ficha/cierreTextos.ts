// Textos del cierre: el pedido único de documentación, los mensajes de la cuenta regresiva y la reserva.
// Salen de lo que Mati le fue pidiendo a los vendedores (Charcas 5245, nov-dic 2026) y de la ficha de la escribanía Torem.

export const FICHA_TOREM_URL = "https://drive.google.com/file/d/1JsZFf9QgzLh9YET7rmm_0mhsIoPFZ79z/view";
export const AGIP_ABL_URL = "https://lb.agip.gob.ar/ConsultaABL/";

export type Doc = { id: string; clave: string; nombre: string; detalle: string | null; quien: string; estado: string; nota: string | null; archivo_id: string | null; orden: number };
export type Bloq = { id: string; tipo: string; descripcion: string; monto_ars: number | null; expediente: string | null; estado: string; plan: string | null; retener_usd: number | null };

const usd = (n: number) => Math.round(n).toLocaleString("es-AR");

// Un solo mensaje con todo lo que falta del vendedor, para no pedir en tandas.
export function mensajePedido(nombre: string, docs: Doc[], escribano?: string | null) {
  const faltan = docs.filter((d) => d.quien === "vendedor" && ["pendiente", "pedido"].includes(d.estado));
  if (!faltan.length) return "";
  const lista = faltan.map((d, i) => `${i + 1}. ${d.nombre}${d.detalle ? ` (${d.detalle.charAt(0).toLowerCase() + d.detalle.slice(1)})` : ""}`).join("\n");
  return `Hola ${nombre}, ¿cómo estás? Para avanzar con la escribanía${escribano ? ` (${escribano.replace(/\s*\(.*\)/, "")})` : ""} te paso en un solo mensaje todo lo que necesitamos, así no te pido de a partes:\n\n${lista}\n\nTe adjunto la ficha de datos para completar. Podés mandarme fotos o PDF por acá; los originales (escritura y DNI) se llevan a la escribanía el día que coordinemos. Cualquier duda, me avisás.`;
}

export type Paso = { dias: number; titulo: string; texto: (n: string, f: string, extra: { escribano?: string | null; lugar?: string }) => string };
// Cuenta regresiva hacia la escritura. Cada paso tiene su mensaje para el vendedor.
export const CUENTA_REGRESIVA: Paso[] = [
  { dias: 10, titulo: "Confirmar fecha, hora y lugar", texto: (n, f, x) => `Hola ${n}! Te confirmo la escritura para el ${f}${x.escribano ? ` en la escribanía de ${x.escribano.replace(/\s*\(.*\)/, "")}` : ""}. ¿Te queda bien? Si necesitás cambiar algo avisame con tiempo así lo reacomodo con el escribano.` },
  { dias: 7, titulo: "Pedir el libre deuda del mes", texto: (n) => `Hola ${n}, ¿cómo va? Para la escritura necesitamos el libre deuda de expensas del mes y las últimas boletas pagas de ABL, AySA, luz y gas. ¿Se lo podés pedir a la administración esta semana?` },
  { dias: 3, titulo: "Qué llevar a la escritura", texto: (n, f) => `Hola ${n}! Se acerca el ${f}. Para ese día llevá:\n• DNI original\n• Escritura original (si no la dejaste en la escribanía)\n• Libre deuda de expensas y últimas boletas pagas\n• Las llaves y los controles de la propiedad\n\nLa propiedad tiene que estar vacía. Cualquier duda me escribís.` },
  { dias: 1, titulo: "Confirmación del día anterior", texto: (n, f, x) => `Hola ${n}, te recuerdo que mañana es la escritura (${f})${x.lugar ? ` en ${x.lugar}` : ""}. ¿Está todo ok de tu lado? Cualquier cosa me escribís hoy.` },
  { dias: 0, titulo: "Día de la escritura", texto: (n) => `Buen día ${n}! Hoy firmamos. Te espero en la escribanía. ¡Gracias por la confianza!` },
];

// Qué tiene que llevar el vendedor, adaptado al caso.
export function queLlevar(p: any): string[] {
  const t = (p.titulares || []) as any[];
  const l = ["DNI original de cada titular", "Escritura original", "Libre deuda de expensas del mes y últimas boletas pagas", "Llaves y controles: la propiedad vacía"];
  if (t.some((x) => /casad/i.test(x.estado_civil || ""))) l.push("Cónyuge presente con DNI (asentimiento)");
  if (p.es_herencia) l.push("Todos los herederos de la declaratoria, con DNI");
  if (t.length > 1) l.push(`Los ${t.length} titulares presentes (o poder especial para vender)`);
  return l;
}

// Texto de la reserva con las cláusulas que corresponden al caso. Base: reserva de Charcas 5245 (v3, 07/12/2026).
export function textoReserva(p: any, oferta: any, bloqueantes: Bloq[], fechaEscritura?: string | null) {
  const t = ((p.titulares || []) as any[])[0] || {};
  const monto = Number(oferta?.monto_usd || 0), reserva = Number(oferta?.reserva_usd || 1000);
  const emb = bloqueantes.find((b) => b.tipo === "embargo" && b.estado !== "resuelto");
  const prot = p.afectacion_vivienda;
  const sup = p.sup_titulo_m2 ? `Superficie total según título: ${String(p.sup_titulo_m2).replace(".", ",")} m²${p.porcentual ? `, porcentual ${String(p.porcentual).replace(".", ",")} %` : ""}.` : "Superficie según título: [__] m².";
  const fEsc = fechaEscritura ? new Date(fechaEscritura + "T12:00").toLocaleDateString("es-AR", { day: "numeric", month: "long", year: "numeric" }) : "[__]";
  const c: string[] = [];
  c.push(`En la Ciudad Autónoma de Buenos Aires, a los [__] días del mes de [__] de ${new Date().getFullYear()}, entre ${t.nombre || "[nombre del titular]"}, DNI ${t.dni || "[__]"}${t.cuit ? `, CUIT ${t.cuit}` : ""}${t.estado_civil ? `, ${t.estado_civil}` : ""}, con domicilio en ${t.domicilio || "[__]"}, en adelante "la Vendedora", y Matías Ignacio Larrea, DNI 39.906.766, con domicilio en [__], CABA, quien actúa en comisión, en adelante "el Reservante", acuerdan la presente reserva de compra, sujeta a las siguientes cláusulas:`);
  c.push(`1. Objeto. La Vendedora recibe del Reservante, en este acto, la suma de dólares estadounidenses billete USD ${usd(reserva)} en concepto de reserva por la compra de la Unidad Funcional ${p.unidad_funcional || "[__]"}${p.piso_depto ? `, ${p.piso_depto}` : ""}, del inmueble sito en ${p.direccion}, ${p.barrio || ""}, Ciudad Autónoma de Buenos Aires. Matrícula ${p.matricula || "[__]"}. Nomenclatura Catastral: Circ. ${p.nom_circ || "[__]"}, Secc. ${p.nom_secc || "[__]"}, Manz. ${p.nom_manz || "[__]"}, Parc. ${p.nom_parc || "[__]"}. Partida ${p.partida || "[__]"}. ${sup} Este documento sirve de suficiente recibo.`);
  c.push(`2. Precio y forma de pago. El precio total y convenido es de dólares estadounidenses billete USD ${monto ? usd(monto) : "[__]"}, libre de gastos de escrituración para la Vendedora. La reserva se imputa a cuenta de precio. El saldo se paga en su totalidad en el acto de la escritura traslativa de dominio y entrega de la posesión${emb ? ", con la retención que corresponda según la cláusula 4" : ""}. El pago se hará exclusivamente en dólares estadounidenses billete, de nueva denominación, sin marcas, roturas, sellos ni deterioro (art. 765 del Código Civil y Comercial).`);
  c.push(`3. Informes. Las partes dejan constancia de los informes de dominio${p.informe_dominio_fecha ? ` del ${new Date(p.informe_dominio_fecha + "T12:00").toLocaleDateString("es-AR")}` : ""} y de inhibiciones${p.inhibicion_limpia ? ", del que no surge inhibición a nombre de la Vendedora" : ""}.${emb ? ` Del informe de dominio surge un embargo por $ ${Number(emb.monto_ars || 0).toLocaleString("es-AR", { minimumFractionDigits: 2 })}${emb.expediente ? ` (${emb.expediente})` : ""}.` : ""}${prot ? " El inmueble está afectado al régimen de protección de la vivienda." : ""}`);
  if (emb || prot) c.push(`4. Levantamientos.${emb ? " La Vendedora se obliga a obtener, antes de la escritura, el libre deuda que incluya intereses, costas y honorarios, la orden judicial de levantamiento del embargo y su inscripción en el Registro. Si a la fecha de la escritura el levantamiento no estuviera inscripto, el escribano retendrá del saldo la suma necesaria y la entregará a la Vendedora una vez inscripto." : ""}${prot ? " La desafectación del régimen de protección de la vivienda la tramita el escribano en la escritura, sin costo para la Vendedora." : ""}`);
  c.push(`5. Deudas y documentación. Los impuestos, tasas, expensas y servicios hasta la posesión están a cargo de la Vendedora; las deudas a la fecha de la escritura se descuentan del precio. Antes de la escritura la Vendedora entrega al escribano el título original, copia del DNI, los datos de la administración, el libre deuda de expensas y las constancias de libre deuda de servicios.`);
  c.push(`6. Escritura. Se firmará el ${fEsc}${p.escribano ? `, ante el escribano ${p.escribano}, designado por el Reservante` : ""}. El plazo podrá prorrogarse de común acuerdo y por escrito.`);
  c.push(`7. Posesión. Se entrega en el acto de la escritura, libre de ocupantes, con todo lo plantado, instalado, empotrado y amurado, en el estado de la visita.`);
  c.push(`8. Reserva en comisión. El Reservante podrá designar al comprador definitivo o ceder su posición hasta la escritura, respetando las condiciones pactadas.`);
  c.push(`9. Comercialización. Mientras esté vigente, la Vendedora autoriza al Reservante a publicar el inmueble y coordinar visitas con 24 horas de aviso.`);
  c.push(`10. Sin comisión ni gastos para la Vendedora. No interviene corredor por la parte vendedora. Los honorarios del escribano, informes, certificados y gastos de la escritura están a cargo del Reservante.`);
  c.push(`11. Seña penitencial. Con la firma, la reserva toma el carácter de seña penitencial (art. 1059 CCyC): si el Reservante desiste, pierde la reserva; si desiste la Vendedora, la devuelve más otra suma igual.${emb ? " Si el embargo no pudiera levantarse ni cancelarse con retención, el Reservante podrá retirarse con devolución simple de la reserva." : ""}`);
  c.push(`12. Declaraciones y jurisdicción. La Vendedora declara ser titular y tener plenas facultades para vender, y conocer que se trata de una oferta de inversor que no responde a valores de consumo final. Las partes se someten a los Tribunales Ordinarios de la Ciudad Autónoma de Buenos Aires.`);
  return `RESERVA DE COMPRA EN COMISIÓN\n\n${c.join("\n\n")}\n\nSe firman dos ejemplares de un mismo tenor.\n\n______________________        ______________________\nLa Vendedora                          El Reservante`;
}
