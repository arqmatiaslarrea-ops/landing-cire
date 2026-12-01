// Carga el dólar blue y el oficial vendedor (Bluelytics) en fin_tc_blue y completa la dolarización de los movimientos que la esperaban.
// La dispara pg_cron L a V 22:15 UTC con el secreto interno del CRM.
import { createClient } from "npm:@supabase/supabase-js@2.45.0";
import { parseBluelytics } from "./parse.ts";

const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

Deno.serve(async (req) => {
  const { data: sec } = await sb.rpc("crm_secreto", { p_nombre: "crm_secreto_interno" });
  if (!sec || req.headers.get("x-crm-secreto") !== sec) return new Response("no", { status: 401 });
  const r = await fetch("https://api.bluelytics.com.ar/v2/evolution.json");
  if (!r.ok) return new Response(JSON.stringify({ ok: false, error: `bluelytics ${r.status}` }), { status: 502 });
  const filas = parseBluelytics(await r.json()).filter((c) => c.fecha >= "2026-01-01")
    .map((c) => ({ fecha: c.fecha, venta: c.venta, compra: c.compra, oficial_venta: c.oficial_venta, fuente: "bluelytics" }));
  const { error } = await sb.from("fin_tc_blue").upsert(filas, { onConflict: "fecha" });
  if (error) return new Response(JSON.stringify({ ok: false, error: error.message }), { status: 500 });
  const { data: completadas } = await sb.rpc("fin_completar_tc");
  return new Response(JSON.stringify({ ok: true, cargadas: filas.length, completadas }), { headers: { "Content-Type": "application/json" } });
});
