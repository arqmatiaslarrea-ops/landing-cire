// Mail diario de finanzas por unidad: cobros vencidos (con a quién reclamar), cobros y pagos por vencer y ajustes de fee.
// La dispara pg_cron L a V 9:15 (BA) con el secreto interno. Body opcional: { "simular": true } devuelve el mail sin mandarlo;
// { "hoy": "AAAA-MM-DD", "solo_a": "mail" } manda una prueba con esa fecha a una sola casilla.
import { createClient } from "npm:@supabase/supabase-js@2.45.0";
import { armarAlertas } from "./alertas.ts";

const REMITENTE = "CRM CIRE <crm@rankaagency.com>";
const UNIDADES: Record<string, string> = { ranka: "Ranka Agency", ranka_by_cire: "Ranka by CIRE", inmobiliaria: "Inmobiliaria CIRE", desarrolladora: "Desarrolladora CIRE", wholesaling: "Wholesaling CIRE" };
const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
const hoyBA = () => new Date(Date.now() - 3 * 3600000).toISOString().slice(0, 10);

Deno.serve(async (req) => {
  const { data: sec } = await sb.rpc("crm_secreto", { p_nombre: "crm_secreto_interno" });
  if (!sec || req.headers.get("x-crm-secreto") !== sec) return new Response("no", { status: 401 });
  const body = await req.json().catch(() => ({}));
  const hoy = /^\d{4}-\d{2}-\d{2}$/.test(body.hoy || "") ? body.hoy : hoyBA();
  const prueba = typeof body.solo_a === "string" && body.solo_a.includes("@");
  const [{ data: capas }, { data: cobros }, { data: pagos }, { data: fees }, { data: centros }, { data: usuarios }, { data: rel }] = await Promise.all([
    sb.from("fin_v_capas").select("*"),
    sb.from("fin_cobros_esperados").select("unidad,centro_id,concepto,monto,vence,estado").in("estado", ["a_cobrar", "vencido"]),
    sb.from("fin_pagos_esperados").select("unidad,proveedor,monto,vence,detalle").eq("estado", "a_pagar"),
    sb.from("fin_fees_recurrentes").select("unidad,centro_id,proximo_ajuste").is("hasta", null),
    sb.from("fin_centros").select("id,nombre"),
    sb.from("crm_usuarios").select("email,clave,unidades,admin,activo"),
    sb.from("crm_vista_relaciones").select("empresa,nombre,embudo,etapa").eq("etapa", "cliente"),
  ]);
  const nombre = (id: string) => (centros || []).find((c: any) => c.id === id)?.nombre || "";
  const contacto = (cliente: string) => (rel || []).find((r: any) => String(r.empresa || "").toLowerCase() === cliente.toLowerCase())?.nombre || null;
  const { data: clave } = await sb.rpc("crm_secreto", { p_nombre: "resend_api_key" });
  const salida: any[] = [];

  for (const cap of capas || []) {
    const u = cap.unidad as string;
    const a = armarAlertas({
      hoy, unidad: UNIDADES[u] || u,
      capas: { caja: Number(cap.caja), caja_libre_post_reserva: Number(cap.caja_libre_post_reserva), por_cobrar: Number(cap.por_cobrar), por_pagar: Number(cap.por_pagar ?? 0) },
      cobros: (cobros || []).filter((c: any) => c.unidad === u).map((c: any) => { const cl = nombre(c.centro_id); return { cliente: cl, concepto: c.concepto, monto: Number(c.monto), vence: c.vence, estado: c.estado, reclamar_a: contacto(cl) }; }),
      pagos: (pagos || []).filter((p: any) => p.unidad === u).map((p: any) => ({ proveedor: p.proveedor, monto: Number(p.monto), vence: p.vence, detalle: p.detalle })),
      fees: (fees || []).filter((f: any) => f.unidad === u).map((f: any) => ({ cliente: nombre(f.centro_id), proximo_ajuste: f.proximo_ajuste })),
    });
    if (!a.hay) { salida.push({ unidad: u, enviado: false, motivo: "nada para avisar" }); continue; }
    const todos = (usuarios || []).filter((x: any) => x.activo && !String(x.email).endsWith("@pendiente") && (x.admin || (x.unidades || []).includes(u))).map((x: any) => x.email);
    const destinos = prueba ? [body.solo_a] : todos;
    if (body.simular) { salida.push({ unidad: u, destinos, asunto: a.asunto, html: a.html }); continue; }
    const r = await fetch("https://api.resend.com/emails", {
      method: "POST", headers: { Authorization: `Bearer ${clave}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: REMITENTE, to: destinos, subject: (prueba ? "[Prueba] " : "") + a.asunto, html: a.html }),
    });
    salida.push({ unidad: u, enviado: r.ok, destinos, asunto: a.asunto, respuesta: (await r.text()).slice(0, 200) });
  }
  return new Response(JSON.stringify({ ok: true, hoy, salida }), { headers: { "Content-Type": "application/json" } });
});
