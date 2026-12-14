import { avatarInversor, avatarSugerido, llenarGuion, pasoQueToca, rangoSonda, dentroDelRango, toqueDeNutricion, calleSinAltura, exigeProximoPaso, rangosAlDia, type Guion } from "../src/captacion.ts";
const ok = (c: boolean, m: string) => { if (!c) throw new Error(m); };

Deno.test("avatar desde el formulario", () => {
  ok(avatarSugerido({ situacion: "Propiedad heredada" }) === "A1", "heredada es A1");
  ok(avatarSugerido({ situacion: "Herencia o sucesión" }) === "A1", "sucesión es A1");
  ok(avatarSugerido({ situacion: "Problemas legales" }) === "A3", "legal es A3");
  ok(avatarSugerido({ situacion: "Propiedad en mal estado" }) === "A4", "mal estado es A4");
  ok(avatarSugerido({ situacion: "Inversión que no funcionó" }) === "A5", "inversión es A5");
  ok(avatarSugerido({ situacion: "Está publicada y no se vende" }) === "A5", "publicada es A5");
  ok(avatarSugerido({ situacion: "Otra situación compleja" }) === null, "otra no es avatar");
  ok(avatarSugerido({ situacion: "Propiedad heredada", quien_carga: "inmobiliaria" }) === "A6", "inmobiliaria gana");
  ok(avatarSugerido({ situacion: "Es la casa de mis viejos" }) === "A2", "casa de los viejos es A2");
  ok(avatarSugerido({}, "Meta · Anuncio 48 hs") === "A3", "anuncio 48 hs es A3");
});

Deno.test("guion con datos y faltantes", () => {
  const r = llenarGuion("Hola {nombre}, soy {captador}. Tu propiedad{en_barrio}. {link:guia_herederos}", { nombre: "MARÍA laura", captador: "Juan Pérez", barrio: "Coghlan" }, { guia_herederos: "https://x.y/g" });
  ok(r.texto === "Hola María, soy Juan. Tu propiedad en Coghlan. https://x.y/g", r.texto);
  ok(r.faltan.length === 0, "no falta nada");
  const s = llenarGuion("Tengo {día} a las {hora}. {link:hoja_padres}", { nombre: "Ana" }, {});
  ok(s.faltan.includes("día") && s.faltan.includes("hora") && s.faltan.includes("link hoja_padres"), s.faltan.join(","));
  ok(llenarGuion("Hola{en_barrio}.", {}).texto === "Hola.", "sin barrio no queda hueco");
});

const G: Guion[] = [
  { id: "A1-0", grupo: "A1", tipo: "secuencia", paso: 0, dia: 0, llamada: true, texto: "a", nota: null },
  { id: "A1-1", grupo: "A1", tipo: "secuencia", paso: 1, dia: 1, llamada: false, texto: "b", nota: null },
  { id: "A1-2", grupo: "A1", tipo: "secuencia", paso: 2, dia: 3, llamada: true, texto: "c", nota: null },
  { id: "N1-1", grupo: "N1", tipo: "nutricion", paso: 0, dia: 1, llamada: false, texto: "n1", nota: null },
  { id: "N1-2", grupo: "N1", tipo: "nutricion", paso: 1, dia: 2, llamada: false, texto: "n2", nota: null },
];
Deno.test("paso de la secuencia que toca hoy", () => {
  const lunes = "2026-12-14T15:00:00-03:00";
  ok(pasoQueToca(G, "A1", 0, null)?.id === "A1-0", "primer mensaje siempre");
  ok(pasoQueToca(G, "A1", 1, lunes, new Date("2026-12-14T20:00:00-03:00")) === null, "el día 1 no toca el mismo día");
  ok(pasoQueToca(G, "A1", 1, lunes, new Date("2026-12-15T09:00:00-03:00"))?.id === "A1-1", "el día 1 toca al día siguiente");
  ok(pasoQueToca(G, "A1", 2, lunes, new Date("2026-12-16T09:00:00-03:00")) === null, "el día 3 todavía no");
  ok(pasoQueToca(G, "A1", 3, lunes, new Date("2027-01-01T09:00:00-03:00")) === null, "terminó la secuencia");
  ok(toqueDeNutricion(G, "N1", 0)?.texto === "n1" && toqueDeNutricion(G, "N1", 7)?.texto === "n2", "el último texto se repite");
});

Deno.test("rango de sonda", () => {
  const r = rangoSonda({ usd_m2_min: 900, usd_m2_max: 1200 }, 70)!;
  ok(r.min === 63000 && r.max === 84000, JSON.stringify(r));
  ok(dentroDelRango(70000, r) && !dentroDelRango(90000, r), "fuera de rango no");
  ok(rangoSonda(null, 70) === null && rangoSonda({ usd_m2_min: 1, usd_m2_max: 2 }, 0) === null, "sin datos no hay rango");
});

Deno.test("varios", () => {
  ok(calleSinAltura("Av. Monroe 3311 UF 4") === "Av. Monroe", "calle sin altura");
  ok(exigeProximoPaso("contactado") && !exigeProximoPaso("nutricion") && !exigeProximoPaso("cerrado"), "próximo paso obligatorio en etapas abiertas");
  ok(rangosAlDia("2026-12-14T12:00:00-03:00", new Date("2026-12-16T10:00:00-03:00")) && !rangosAlDia("2026-12-11T12:00:00-03:00", new Date("2026-12-16T10:00:00-03:00")), "rangos de esta semana");
});

Deno.test("avatar inversor: misma regla que crm_avatar_inversor()", () => {
  ok(avatarInversor({ capital: "USD 50k - 100k", experiencia: "Compré 1 propiedad", decision: "Decido solo/a" }) === "I1", "esperaba I1");
  ok(avatarInversor({ capital: "USD 20k - 50k", experiencia: "Varias operaciones" }) === "I2", "esperaba I2");
  ok(avatarInversor({ capital: "Más de USD 200k", experiencia: "Sin experiencia" }) === "I2", "esperaba I2");
  ok(avatarInversor({ capital: "Más de USD 200k", decision: "Invierto por un grupo, empresa o family office" }) === "I3", "esperaba I3");
  ok(avatarInversor({ capital: "USD 50k - 100k", decision: "Soy asesor o inmobiliario y traigo clientes" }) === "I4", "esperaba I4");
  ok(avatarInversor({}) === null, "esperaba null");
});
