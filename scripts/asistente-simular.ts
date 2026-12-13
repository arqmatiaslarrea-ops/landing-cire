// Simulador del asistente de vendedores: corre conversaciones de ejemplo contra el motor, sin red ni base.
// Uso: node --experimental-strip-types scripts/asistente-simular.ts [nombre]
import { procesar, type Estado, type Canal } from "../supabase/functions/_shared/asistente.ts";
import { FAQ_BASE } from "../supabase/functions/_shared/asistente-faq.ts";

type Paso = string | { p: string } | { t: string };
const CASOS: Record<string, { canal: Canal; tel?: string; nombre?: string; pasos: Paso[] }> = {
  heredera_verde: { canal: "instagram", pasos: ["Hola, heredamos un depto con mis hermanos y queremos venderlo", { p: "si" }, "Av. Rivadavia 5200, Caballito", { p: "Departamento" }, { p: "herencia" }, { p: "si" }, { p: "si" }, "¿Cobran comisión?", { p: "obra" }, { p: "deudas" }, { p: "no" }, { p: "pronto" }, { p: "si" }, { p: "nada" }, "Laura Gómez 11 5555 1234"] },
  pregunta_precio_y_provincia: { canal: "instagram", pasos: ["hola cuanto me pagarian por mi casa?", { p: "no" }] },
  inmobiliaria: { canal: "instagram", pasos: ["Buenas, soy corredor y tengo un cliente que quiere vender un PH", { p: "si" }, "Gorriti 4800, Palermo", { p: "PH" }, { p: "inmobiliaria" }, "https://www.zonaprop.com.ar/propiedades/ejemplo.html sucesión con declaratoria, 3 herederos de acuerdo", "Pablo, 1144443333"] },
  pide_persona: { canal: "instagram", pasos: ["Quiero hablar con Mati", "Pasaje Coronda 1200, Villa Crespo", { p: "unico_dueno" }, "Marta", "11 4444 2222"] },
  pregunta_fuera_banco: { canal: "instagram", pasos: ["quiero vender mi departamento", { p: "si" }, "¿Ustedes me ayudan con la mudanza y el guardamuebles?"] },
  whatsapp_amarillo: { canal: "whatsapp", tel: "5491166667777", nombre: "Jorge", pasos: ["Hola CIRE, quiero vender una propiedad en CABA.", { p: "si" }, "Bolivia 2300, Floresta", { p: "Casa" }, { p: "copropietario" }, { p: "no_se" }, { p: "arreglos" }, { p: "ninguna" }, { p: "no" }, { p: "flexible" }, { p: "no" }, "Tengo que hablarlo con mi ex"] },
  ocupada: { canal: "instagram", pasos: ["vendo un ph", { p: "si" }, "Murguiondo 300, Liniers", { p: "PH" }, { p: "unico_dueno" }, { p: "obra" }, { p: "ocupada" }, { p: "no_se_va" }] },
  comprador: { canal: "instagram", pasos: ["Hola, me pasás la ficha del ph de Honorio? es apto crédito?", "Honorio Pueyrredón, Villa Crespo", "Nico 1133332222"] },
  ficha_whatsapp: { canal: "whatsapp", tel: "5491177778888", nombre: "Silvia", pasos: ["Hola CIRE, ¿cómo están? Soy Silvia Pérez.\nQuisiera que analicen si les interesa comprar mi propiedad.\nFicha: L-3F2A · HER\n\nDirección: Directorio 3100\nBarrio: Flores\nTipo de propiedad: PH", "¿Cuánto tardan en hacer la oferta?", "¿Cobran comisión?", "La llave la tiene mi hermano", "¿Me pueden recomendar un escribano?", "gracias"] },
  baja: { canal: "whatsapp", tel: "5491100000000", pasos: ["hola", "no me escriban más"] },
  audio: { canal: "instagram", pasos: ["vendo depto", "", ""] },
};

function correr(nombre: string) {
  const c = CASOS[nombre];
  let estado: Estado | null = null;
  console.log(`\n===== ${nombre} (${c.canal}) =====`);
  for (const paso of c.pasos) {
    const texto = typeof paso === "string" ? paso : "t" in paso ? paso.t : undefined;
    const payload = typeof paso === "object" && "p" in paso ? paso.p : undefined;
    const r = procesar(estado, { canal: c.canal, texto: texto ?? (payload ? undefined : ""), payload, telefono: c.tel, nombre: c.nombre }, FAQ_BASE);
    estado = r.estado;
    console.log(`\n👤 ${texto ?? `[toca: ${payload}]`}`);
    for (const s of r.salidas) console.log(`🤖 ${s.texto}${s.opciones ? `\n   [${s.opciones.map((o) => o.titulo).join("] [")}]` : ""}`);
    for (const a of r.acciones) console.log(`   ⚙️  ${JSON.stringify(a).slice(0, 400)}`);
  }
  console.log(`   (nodo final: ${estado?.nodo})`);
}
const arg = process.argv[2];
for (const n of arg ? [arg] : Object.keys(CASOS)) correr(n);
