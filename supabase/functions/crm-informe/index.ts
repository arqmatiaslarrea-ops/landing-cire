// Lector de informes del Registro de la Propiedad Inmueble de CABA (PDF digital, firmado por GDE).
// Recibe el PDF en base64 y devuelve los datos estructurados: tipo de informe, matrícula, nomenclatura,
// superficie, titulares y gravámenes (embargos, hipotecas, protección de la vivienda) o, si es de inhibición,
// si consta o no. No guarda nada: la ficha muestra lo leído y el usuario decide cargarlo.
// Caso de prueba: informe de dominio de Charcas 5245 UF 5 (30/11/2026), con un embargo que pasó como "ok".
import { createClient } from "npm:@supabase/supabase-js@2.45.0";
import { extractText, getDocumentProxy } from "npm:unpdf@0.12.1";
import { decodeBase64 } from "jsr:@std/encoding@1/base64";
import { leer } from "./leer.ts";

const URL = Deno.env.get("SUPABASE_URL")!;
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type" };
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...cors, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const usuario = createClient(URL, Deno.env.get("SUPABASE_ANON_KEY")!, { global: { headers: { Authorization: req.headers.get("Authorization") || "" } } });
  const { data: activo } = await usuario.rpc("crm_activo");
  if (!activo) return json({ error: "no autorizado" }, 401);
  const { pdf } = await req.json().catch(() => ({}));
  if (!pdf) return json({ error: "Falta el PDF" }, 400);
  try {
    const doc = await getDocumentProxy(decodeBase64(pdf));
    const { text } = await extractText(doc, { mergePages: true });
    const texto = Array.isArray(text) ? text.join("\n") : text;
    if (!/REGISTRO DE LA PROPIEDAD INMUEBLE|Registro de la Propiedad/i.test(texto)) return json({ error: "No parece un informe del Registro de la Propiedad Inmueble." }, 422);
    return json(leer(texto));
  } catch (e) {
    return json({ error: "No se pudo leer el PDF: " + String(e) }, 422);
  }
});
