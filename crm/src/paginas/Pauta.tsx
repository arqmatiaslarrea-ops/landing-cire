import { useEffect, useMemo, useState } from "react";
import { supabase, traerTodo, hoyBA } from "../config";
import { useYo } from "../main";

// Pauta y aprendizaje: lo que pasa en las cuentas de anuncios de Meta (leído por la API, solo lectura),
// cruzado con lo que pasa en el CRM y con el contenido orgánico. Nada de esta página cambia campañas en Meta.

type Dia = {
  fecha: string; ad_id: string; cuenta_id: string; cuenta: string | null; campana_id: string; campana: string; conjunto: string; anuncio: string;
  inmueble_slug: string | null; objetivo: string | null; gasto: number; gasto_usd: number; moneda: string; impresiones: number; alcance: number;
  frecuencia: number | null; clics_link: number; vistas_landing: number; leads: number; mensajes: number; guardados: number; thruplays: number;
  titulo: string | null; texto: string | null; miniatura: string | null; permalink_ig: string | null; estado_anuncio: string | null;
};
type Suma = { gasto: number; ars: number; imp: number; cl: number; lpv: number; leads: number; msj: number; thru: number; guard: number; dias: Set<string> };
const vacia = (): Suma => ({ gasto: 0, ars: 0, imp: 0, cl: 0, lpv: 0, leads: 0, msj: 0, thru: 0, guard: 0, dias: new Set() });
const sumar = (s: Suma, d: Dia) => {
  s.gasto += Number(d.gasto_usd) || 0; s.ars += d.moneda === "ARS" ? Number(d.gasto) || 0 : 0; s.imp += +d.impresiones || 0; s.cl += +d.clics_link || 0;
  s.lpv += +d.vistas_landing || 0; s.leads += +d.leads || 0; s.msj += +d.mensajes || 0; s.thru += +d.thruplays || 0; s.guard += +d.guardados || 0; s.dias.add(d.fecha);
  return s;
};
const u = (n: number | null | undefined, dec = 0) => (n == null || !isFinite(n) ? "—" : "USD " + n.toLocaleString("es-AR", { maximumFractionDigits: dec, minimumFractionDigits: dec }));
const ars = (n: number) => "$ " + Math.round(n).toLocaleString("es-AR");
const num = (n: number) => Math.round(n).toLocaleString("es-AR");
const pct = (a: number, b: number, dec = 2) => (b ? ((100 * a) / b).toLocaleString("es-AR", { maximumFractionDigits: dec }) + "%" : "—");
const cpl = (s: Suma) => (s.leads ? s.gasto / s.leads : null);
const resultados = (s: Suma) => s.leads + s.msj;
const lunes = (f: string) => { const d = new Date(f + "T12:00:00"); const k = (d.getDay() + 6) % 7; d.setDate(d.getDate() - k); return d.toISOString().slice(0, 10); };
const mesDe = (f: string) => f.slice(0, 7);
const NOMBRE_MES = (m: string) => new Date(m + "-15T12:00:00").toLocaleDateString("es-AR", { month: "long", year: "numeric" });
const OBJ: Record<string, string> = { OUTCOME_LEADS: "Formularios", OUTCOME_TRAFFIC: "Tráfico", OUTCOME_ENGAGEMENT: "Interacción", OUTCOME_AWARENESS: "Alcance", OUTCOME_SALES: "Ventas", MESSAGES: "Mensajes" };
const TIPO_APR: Record<string, string> = {
  ganador: "Ganador", sin_resultado: "Gasta sin resultados", fatiga: "Cansancio", propiedad_inactiva: "Propiedad inactiva", faltan_leads: "Leads perdidos",
  seguimiento: "Seguimiento", calidad: "Calidad de leads", ritmo_gasto: "Ritmo de gasto", organico_ganador: "Orgánico", carruseles_sistema: "Carruseles automáticos",
  gancho_radar: "Radar de referentes", analista: "Análisis semanal",
};

// Anuncio ganador: el de menor costo por lead con al menos 3 leads; si la propiedad no tiene formularios, el de menor costo por visita a la web.
function ganador(ads: [string, Suma & { d: Dia }][]) {
  const conLeads = ads.filter(([, s]) => s.leads >= 3).sort((a, b) => a[1].gasto / a[1].leads - b[1].gasto / b[1].leads);
  if (conLeads.length) return { ad: conLeads[0], criterio: "menor costo por lead (mín. 3 leads)" };
  const conMsj = ads.filter(([, s]) => s.msj >= 3).sort((a, b) => a[1].gasto / a[1].msj - b[1].gasto / b[1].msj);
  if (conMsj.length) return { ad: conMsj[0], criterio: "menor costo por conversación" };
  const conLpv = ads.filter(([, s]) => s.lpv >= 50).sort((a, b) => a[1].gasto / a[1].lpv - b[1].gasto / b[1].lpv);
  if (conLpv.length) return { ad: conLpv[0], criterio: "menor costo por visita a la página" };
  return null;
}

export default function Pauta() {
  const yo = useYo();
  const [vista, setVista] = useState<"resumen" | "propiedades" | "anuncios" | "aprendizaje">("resumen");
  const [dias, setDias] = useState(30);
  const [filas, setFilas] = useState<Dia[]>([]);
  const [cuentas, setCuentas] = useState<any[]>([]);
  const [corrida, setCorrida] = useState<any>(null);
  const [res, setRes] = useState<Record<string, any>>({});
  const [inm, setInm] = useState<Record<string, any>>({});
  const [apr, setApr] = useState<any[]>([]);
  const [otros, setOtros] = useState<any[]>([]);
  const [piezas, setPiezas] = useState<any[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const cargar = async () => {
    const desde = new Date(Date.now() - 400 * 864e5).toISOString().slice(0, 10);
    const [d, c, r, rs, iv, a, o, p] = await Promise.all([
      traerTodo<Dia>(() => supabase.from("meta_ads_diario_v").select("fecha,ad_id,cuenta_id,cuenta,campana_id,campana,conjunto,anuncio,inmueble_slug,objetivo,gasto,gasto_usd,moneda,impresiones,alcance,frecuencia,clics_link,vistas_landing,leads,mensajes,guardados,thruplays,titulo,texto,miniatura,permalink_ig,estado_anuncio").gte("fecha", desde).order("fecha", { ascending: false })),
      supabase.from("meta_ads_cuentas").select("*").order("gastado_total", { ascending: false }),
      supabase.from("meta_ads_corridas").select("id,inicio,fin,error,filas").order("id", { ascending: false }).limit(1),
      supabase.from("meta_resultados_inmueble").select("*"),
      supabase.from("crm_inmuebles_venta").select("slug,nombre,estado,precio_usd,orden"),
      supabase.from("meta_aprendizaje").select("*").in("estado", ["nueva", "vista"]).order("prioridad").order("generado_at", { ascending: false }).limit(200),
      supabase.from("mkt_gastos_otros_v").select("*").order("fecha", { ascending: false }),
      supabase.from("cnt_piezas_rendimiento").select("*").gte("publicado_at", new Date(Date.now() - 90 * 864e5).toISOString()),
    ]);
    if (d.error) setError("No pude leer la pauta: " + d.error.message);
    setFilas(d.data || []); setCuentas(c.data || []); setCorrida(r.data?.[0] || null);
    setRes(Object.fromEntries((rs.data || []).map((x: any) => [x.inmueble_slug, x])));
    setInm(Object.fromEntries((iv.data || []).map((x: any) => [x.slug, x])));
    setApr(a.data || []); setOtros(o.data || []); setPiezas(p.data || []); setCargando(false);
  };
  useEffect(() => { cargar(); }, []);

  const hoy = hoyBA();
  const desdeP = useMemo(() => new Date(Date.now() - dias * 864e5).toISOString().slice(0, 10), [dias]);
  const enPeriodo = useMemo(() => filas.filter((f) => f.fecha >= desdeP), [filas, desdeP]);
  const nombreInm = (s: string | null) => (s ? inm[s]?.nombre || ({ captacion: "Captación de vendedores", inversores: "Inversores" } as any)[s] || s : "Sin propiedad (marca u otros)");

  // ---------- Resumen de gasto ----------
  const resumen = useMemo(() => {
    const semana = lunes(hoy), mes = mesDe(hoy);
    const mesAnt = mesDe(new Date(new Date(mes + "-15T12:00:00").getTime() - 30 * 864e5).toISOString());
    const porSemana = new Map<string, Suma>(), porMes = new Map<string, Suma>(), porCuenta = new Map<string, { nombre: string; sem: Suma; mes: Suma; d30: Suma }>();
    const hace30 = new Date(Date.now() - 30 * 864e5).toISOString().slice(0, 10);
    for (const f of filas) {
      const w = lunes(f.fecha), m = mesDe(f.fecha);
      if (!porSemana.has(w)) porSemana.set(w, vacia()); sumar(porSemana.get(w)!, f);
      if (!porMes.has(m)) porMes.set(m, vacia()); sumar(porMes.get(m)!, f);
      if (!porCuenta.has(f.cuenta_id)) porCuenta.set(f.cuenta_id, { nombre: f.cuenta || f.cuenta_id, sem: vacia(), mes: vacia(), d30: vacia() });
      const c = porCuenta.get(f.cuenta_id)!;
      if (w === semana) sumar(c.sem, f); if (m === mes) sumar(c.mes, f); if (f.fecha >= hace30) sumar(c.d30, f);
    }
    const otrosMes = new Map<string, number>();
    for (const o of otros) { const m = mesDe(o.fecha); otrosMes.set(m, (otrosMes.get(m) || 0) + Number(o.monto_usd || 0)); }
    const semanas = [...porSemana.entries()].sort((a, b) => b[0].localeCompare(a[0])).slice(0, 12).reverse();
    const meses = [...new Set([...porMes.keys(), ...otrosMes.keys()])].sort().reverse().slice(0, 8);
    return { semana, mes, mesAnt, porSemana, porMes, porCuenta, otrosMes, semanas, meses };
  }, [filas, otros, hoy]);

  // ---------- Por propiedad ----------
  const propiedades = useMemo(() => {
    const m = new Map<string, { slug: string | null; total: Suma; ads: Map<string, Suma & { d: Dia }>; camps: Map<string, Suma & { nombre: string; obj: string | null }> }>();
    for (const f of enPeriodo) {
      const k = f.inmueble_slug || "_";
      if (!m.has(k)) m.set(k, { slug: f.inmueble_slug, total: vacia(), ads: new Map(), camps: new Map() });
      const p = m.get(k)!; sumar(p.total, f);
      if (!p.ads.has(f.ad_id)) p.ads.set(f.ad_id, Object.assign(vacia(), { d: f })); sumar(p.ads.get(f.ad_id)!, f);
      const ck = f.campana + " › " + f.conjunto;
      if (!p.camps.has(ck)) p.camps.set(ck, Object.assign(vacia(), { nombre: ck, obj: f.objetivo })); sumar(p.camps.get(ck)!, f);
    }
    return [...m.values()].sort((a, b) => b.total.gasto - a.total.gasto);
  }, [enPeriodo]);

  // ---------- Anuncios y campañas ----------
  const anuncios = useMemo(() => {
    const m = new Map<string, Suma & { d: Dia; fr: number; frImp: number }>();
    for (const f of enPeriodo) {
      if (!m.has(f.ad_id)) m.set(f.ad_id, Object.assign(vacia(), { d: f, fr: 0, frImp: 0 }));
      const a = m.get(f.ad_id)!; sumar(a, f); if (f.frecuencia) { a.fr += f.frecuencia * f.impresiones; a.frImp += +f.impresiones; }
    }
    return [...m.values()].sort((a, b) => b.gasto - a.gasto);
  }, [enPeriodo]);
  const campanas = useMemo(() => {
    const m = new Map<string, Suma & { nombre: string; obj: string | null; cuenta: string | null }>();
    for (const f of enPeriodo) { if (!m.has(f.campana_id)) m.set(f.campana_id, Object.assign(vacia(), { nombre: f.campana, obj: f.objetivo, cuenta: f.cuenta })); sumar(m.get(f.campana_id)!, f); }
    return [...m.values()].sort((a, b) => b.gasto - a.gasto);
  }, [enPeriodo]);

  // ---------- Buenas prácticas que salen de los datos (90 días) ----------
  const practicas = useMemo(() => {
    const desde90 = new Date(Date.now() - 90 * 864e5).toISOString().slice(0, 10);
    const f90 = filas.filter((f) => f.fecha >= desde90);
    const out: { titulo: string; detalle: string }[] = [];
    // Formularios contra tráfico
    const porObj = new Map<string, Suma>(); f90.forEach((f) => { const k = f.objetivo || "?"; if (!porObj.has(k)) porObj.set(k, vacia()); sumar(porObj.get(k)!, f); });
    const fo = porObj.get("OUTCOME_LEADS"), tr = porObj.get("OUTCOME_TRAFFIC");
    if (fo && tr && fo.leads && tr.lpv) out.push({ titulo: "Formularios contra tráfico", detalle: `Con formularios cada lead costó ${u(fo.gasto / fo.leads, 2)}. Con tráfico cada visita a la página costó ${u(tr.gasto / tr.lpv, 2)} y trajo ${tr.leads} leads medidos. El formulario da un dato de contacto que el CRM puede trabajar; el tráfico sirve si la página de destino convierte.` });
    // Remarketing contra público abierto
    const rm = vacia(), op = vacia(); f90.forEach((f) => { if (/rmkt|remarketing|retarget/i.test(f.conjunto)) sumar(rm, f); else if (/open|abierto|amplio/i.test(f.conjunto)) sumar(op, f); });
    if (rm.leads >= 3 && op.leads >= 3) out.push({ titulo: "Remarketing contra público abierto", detalle: `Remarketing: ${rm.leads} leads a ${u(cpl(rm), 2)}. Abierto: ${op.leads} leads a ${u(cpl(op), 2)}. ${cpl(rm)! < cpl(op)! ? "Quien ya vio la propiedad convierte más barato: conviene tener siempre un conjunto de remarketing prendido con poco presupuesto." : "El público abierto rinde mejor por ahora: el remarketing todavía tiene poca gente."}` });
    // Día de la semana
    const dia = Array.from({ length: 7 }, () => vacia()); f90.forEach((f) => sumar(dia[new Date(f.fecha + "T12:00:00").getDay()], f));
    const nombres = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
    const conCpl = dia.map((s, i) => ({ i, c: cpl(s), l: s.leads })).filter((x) => x.c != null && x.l >= 5).sort((a, b) => a.c! - b.c!);
    if (conCpl.length >= 4) out.push({ titulo: "Días más baratos", detalle: `El lead sale más barato los ${nombres[conCpl[0].i]} (${u(conCpl[0].c, 2)}) y más caro los ${nombres[conCpl[conCpl.length - 1].i]} (${u(conCpl[conCpl.length - 1].c, 2)}). Sirve para programar lanzamientos y cambios de creativo.` });
    // Video contra imagen (por si el anuncio tuvo reproducciones completas)
    const vid = vacia(), img = vacia(); f90.forEach((f) => sumar(f.thruplays > 0 ? vid : img, f));
    if (vid.leads >= 3 && img.leads >= 3) out.push({ titulo: "Video contra imagen", detalle: `Anuncios con video: ${u(cpl(vid), 2)} por lead. Sin video: ${u(cpl(img), 2)}. ${cpl(vid)! < cpl(img)! ? "El video viene ganando: priorizá recorridas y reels de las propiedades." : "La imagen viene ganando: probá placas claras con precio y dato clave."}` });
    // Orgánico
    const conT = piezas.filter((p) => p.tasa_valor != null && (p.alcance || 0) >= 50);
    const porFmt = new Map<string, number[]>(); conT.forEach((p) => { const k = `${p.formato || "?"}${p.origen === "sistema" ? " automático" : ""}`; if (!porFmt.has(k)) porFmt.set(k, []); porFmt.get(k)!.push(Number(p.tasa_valor)); });
    const fmts = [...porFmt.entries()].filter(([, v]) => v.length >= 2).map(([k, v]) => [k, v.reduce((a, b) => a + b, 0) / v.length] as [string, number]).sort((a, b) => b[1] - a[1]);
    if (fmts.length >= 2) out.push({ titulo: "Qué formato orgánico genera más valor", detalle: `Guardados, compartidos y comentarios sobre alcance (90 días): ${fmts.map(([k, v]) => `${k} ${v.toFixed(1)}%`).join(" · ")}. Lo que se guarda y se comparte es lo mejor para probar como anuncio.` });
    return out;
  }, [filas, piezas]);

  const marcar = async (id: string, estado: string) => {
    setApr((a) => a.filter((x) => estado === "vista" ? true : x.id !== id).map((x) => (x.id === id ? { ...x, estado } : x)));
    await supabase.from("meta_aprendizaje").update({ estado, estado_at: new Date().toISOString() }).eq("id", id);
  };

  const [nuevo, setNuevo] = useState({ fecha: hoy, concepto: "", monto: "", moneda: "ARS", inmueble_slug: "" });
  const guardarOtro = async () => {
    if (!nuevo.concepto || !nuevo.monto) return;
    const { error } = await supabase.from("mkt_gastos_otros").insert({ fecha: nuevo.fecha, concepto: nuevo.concepto, monto: Number(nuevo.monto), moneda: nuevo.moneda, inmueble_slug: nuevo.inmueble_slug || null, cargado_por: yo.email });
    if (error) { alert("No se pudo guardar: " + error.message); return; }
    setNuevo({ ...nuevo, concepto: "", monto: "" }); cargar();
  };
  const borrarOtro = async (id: string) => { if (!confirm("¿Borrar este gasto?")) return; await supabase.from("mkt_gastos_otros").delete().eq("id", id); cargar(); };

  if (cargando) return <div className="tarjeta"><p className="sub">Cargando la pauta…</p></div>;

  const sMes = resumen.porMes.get(resumen.mes) || vacia(), sMesAnt = resumen.porMes.get(resumen.mesAnt) || vacia(), sSem = resumen.porSemana.get(resumen.semana) || vacia();
  const otrosMes = resumen.otrosMes.get(resumen.mes) || 0;
  const maxSem = Math.max(1, ...resumen.semanas.map(([, s]) => s.gasto));
  const urgentes = apr.filter((a) => a.prioridad === 1).length;

  return (
    <>
      <div className="cabecera">
        <div>
          <h1>Pauta y aprendizaje</h1>
          <p className="sub">Campañas de Meta leídas por la API, cruzadas con los leads del CRM y el contenido orgánico. Solo lectura: nada de acá cambia campañas, presupuestos ni anuncios en Meta.</p>
        </div>
        <small className="sub">{corrida?.fin ? `Datos de Meta al ${new Date(corrida.fin).toLocaleString("es-AR", { dateStyle: "short", timeStyle: "short" })}` : "Todavía sin lectura de Meta"}{corrida?.error ? " · con avisos" : ""}</small>
      </div>
      {error && <div className="panel urgente">{error}</div>}

      <div className="filtros">
        <div className="segmentos">
          {([["resumen", "Gasto"], ["propiedades", "Por propiedad"], ["anuncios", "Campañas y anuncios"], ["aprendizaje", `Aprendizaje${urgentes ? ` (${urgentes})` : ""}`]] as const).map(([k, t]) => (
            <button key={k} className={vista === k ? "activo" : ""} onClick={() => setVista(k)}>{t}</button>
          ))}
        </div>
        {(vista === "propiedades" || vista === "anuncios") && (
          <select value={dias} onChange={(e) => setDias(Number(e.target.value))} aria-label="Período">
            {[[7, "Últimos 7 días"], [30, "Últimos 30 días"], [90, "Últimos 90 días"], [400, "Todo"]].map(([v, t]) => <option key={v} value={v}>{t}</option>)}
          </select>
        )}
      </div>

      {vista === "resumen" && (
        <>
          <div className="kpis">
            <div className="kpi-mini"><b>{u(sSem.gasto)}</b><span>Pauta esta semana · {ars(sSem.ars)}</span></div>
            <div className="kpi-mini"><b>{u(sMes.gasto)}</b><span>Pauta en {NOMBRE_MES(resumen.mes)} · {ars(sMes.ars)}</span></div>
            <div className="kpi-mini"><b>{u(sMesAnt.gasto)}</b><span>Pauta en {NOMBRE_MES(resumen.mesAnt)}</span></div>
            <div className="kpi-mini naranja"><b>{u(sMes.gasto + otrosMes)}</b><span>Marketing total del mes (pauta + otros gastos)</span></div>
            <div className="kpi-mini"><b>{num(sMes.leads)}</b><span>Leads de Meta este mes · {u(cpl(sMes), 2)} c/u</span></div>
          </div>

          <div className="panel">
            <h2>Gasto por semana</h2>
            <p className="sub chico">Últimas 12 semanas, en dólares al blue de cada día. Arriba de cada barra, los leads.</p>
            <div className="pauta-barras">
              {resumen.semanas.map(([w, s]) => (
                <div key={w} className="pauta-barra" title={`Semana del ${new Date(w + "T12:00:00").toLocaleDateString("es-AR")}: ${u(s.gasto)} · ${s.leads} leads`}>
                  <small>{s.leads}</small>
                  <i style={{ height: `${Math.max(2, (s.gasto / maxSem) * 120)}px` }} className={w === resumen.semana ? "actual" : ""} />
                  <b>{u(s.gasto)}</b>
                  <span>{new Date(w + "T12:00:00").toLocaleDateString("es-AR", { day: "numeric", month: "short" })}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="panel">
            <h2>Por cuenta publicitaria</h2>
            <div className="tabla-scroll"><table>
              <thead><tr><th>Cuenta</th><th>Esta semana</th><th>Este mes</th><th>Últimos 30 días</th><th>Leads 30 días</th><th>Gastado desde el inicio</th></tr></thead>
              <tbody>
                {cuentas.map((c) => { const k = resumen.porCuenta.get(c.id); return (
                  <tr key={c.id}><td><strong>{c.nombre}</strong><br /><small className="sub">{c.negocio || ""} · {c.moneda}</small></td>
                    <td>{u(k?.sem.gasto)}</td><td>{u(k?.mes.gasto)}</td><td>{u(k?.d30.gasto)}</td><td>{k?.d30.leads ?? 0}</td>
                    <td>{c.moneda === "ARS" ? ars(Number(c.gastado_total)) : u(Number(c.gastado_total))}</td></tr>
                ); })}
              </tbody>
            </table></div>
            {cuentas.length < 2 && <p className="sub chico">Por ahora el CRM ve una sola cuenta. Para sumar la otra, hay que darle acceso de lectura al usuario del sistema "Ranka" desde el Business Manager; apenas lo tenga, aparece sola acá.</p>}
          </div>

          <div className="panel">
            <h2>Por mes</h2>
            <div className="tabla-scroll"><table>
              <thead><tr><th>Mes</th><th>Pauta Meta</th><th>Otros gastos de marketing</th><th>Total marketing</th><th>Leads</th><th>Costo por lead</th><th>Conversaciones</th></tr></thead>
              <tbody>
                {resumen.meses.map((m) => { const s = resumen.porMes.get(m) || vacia(); const o = resumen.otrosMes.get(m) || 0; return (
                  <tr key={m}><td>{NOMBRE_MES(m)}</td><td>{u(s.gasto)}<br /><small className="sub">{ars(s.ars)}</small></td><td>{u(o)}</td><td><strong>{u(s.gasto + o)}</strong></td><td>{s.leads}</td><td>{u(cpl(s), 2)}</td><td>{s.msj}</td></tr>
                ); })}
              </tbody>
            </table></div>
          </div>

          <div className="panel">
            <h2>Otros gastos de marketing</h2>
            <p className="sub chico">Lo que no pasa por la cuenta de anuncios: honorarios del trafficker, diseño, edición, fotos, pauta pagada por fuera. Suma al total de marketing.</p>
            {(yo.admin || yo.unidades.includes("inmobiliaria") || yo.unidades.includes("desarrolladora")) && (
              <div className="filtros">
                <input type="date" value={nuevo.fecha} onChange={(e) => setNuevo({ ...nuevo, fecha: e.target.value })} aria-label="Fecha" />
                <input placeholder="Concepto (ej. Edición videos Acoyte)" value={nuevo.concepto} onChange={(e) => setNuevo({ ...nuevo, concepto: e.target.value })} style={{ minWidth: 240 }} />
                <input type="number" placeholder="Monto" value={nuevo.monto} onChange={(e) => setNuevo({ ...nuevo, monto: e.target.value })} style={{ width: 120 }} />
                <select value={nuevo.moneda} onChange={(e) => setNuevo({ ...nuevo, moneda: e.target.value })} aria-label="Moneda"><option>ARS</option><option>USD</option></select>
                <select value={nuevo.inmueble_slug} onChange={(e) => setNuevo({ ...nuevo, inmueble_slug: e.target.value })} aria-label="Propiedad"><option value="">General</option>{Object.values(inm).map((i: any) => <option key={i.slug} value={i.slug}>{i.nombre}</option>)}</select>
                <button className="primario" onClick={guardarOtro}>Sumar</button>
              </div>
            )}
            {otros.length ? (
              <div className="tabla-scroll"><table>
                <thead><tr><th>Fecha</th><th>Concepto</th><th>Propiedad</th><th>Monto</th><th>En USD</th><th></th></tr></thead>
                <tbody>{otros.slice(0, 30).map((o) => <tr key={o.id}><td>{new Date(o.fecha + "T12:00:00").toLocaleDateString("es-AR")}</td><td>{o.concepto}</td><td>{o.inmueble_slug ? nombreInm(o.inmueble_slug) : "General"}</td><td>{o.moneda === "ARS" ? ars(o.monto) : u(o.monto)}</td><td>{u(Number(o.monto_usd))}</td><td><button className="link chico" onClick={() => borrarOtro(o.id)}>Borrar</button></td></tr>)}</tbody>
              </table></div>
            ) : <p className="sub">Todavía no hay otros gastos cargados.</p>}
          </div>
        </>
      )}

      {vista === "propiedades" && (
        <>
          {!propiedades.length && <p className="sub">No hubo pauta en este período.</p>}
          {propiedades.map((p) => {
            const t = p.total; const g = ganador([...p.ads.entries()]); const r = p.slug ? res[p.slug] : null; const est = p.slug ? inm[p.slug]?.estado : null;
            const camps = [...p.camps.values()].sort((a, b) => (cpl(a) ?? 1e9) - (cpl(b) ?? 1e9));
            return (
              <div key={p.slug || "_"} className="panel">
                <div className="fila" style={{ justifyContent: "space-between", alignItems: "baseline", flexWrap: "wrap" }}>
                  <h2 style={{ margin: 0 }}>{nombreInm(p.slug)} {est && <span className={`chip ${est === "activo" ? "listo" : "vencida"}`}>{est}</span>}</h2>
                  <small className="sub">{t.dias.size} días con pauta · {p.ads.size} anuncios</small>
                </div>
                <div className="kpis" style={{ marginTop: 12 }}>
                  <div className="kpi-mini"><b>{u(t.gasto)}</b><span>Gasto · {ars(t.ars)}</span></div>
                  <div className="kpi-mini"><b>{num(t.leads)}</b><span>Leads de Meta · {u(cpl(t), 2)} c/u</span></div>
                  <div className="kpi-mini"><b>{num(t.msj)}</b><span>Conversaciones</span></div>
                  <div className="kpi-mini"><b>{pct(t.cl, t.imp)}</b><span>CTR · {num(t.imp)} impresiones</span></div>
                  <div className="kpi-mini"><b>{t.lpv ? u(t.gasto / t.lpv, 2) : "—"}</b><span>Por visita a la página · {num(t.lpv)}</span></div>
                </div>
                <div className="pauta-dos">
                  <div>
                    <h3>Anuncio ganador</h3>
                    {g ? (() => { const [, s] = g.ad; const d = s.d; return (
                      <div className="pauta-ganador">
                        {d.miniatura ? <img src={d.miniatura} alt="" loading="lazy" referrerPolicy="no-referrer" /> : <div className="pauta-sin-img" />}
                        <div>
                          <strong>{d.anuncio}</strong>
                          {d.titulo && <p className="chico" style={{ margin: "2px 0" }}>{d.titulo}</p>}
                          {d.texto && <blockquote className="pauta-cita">{d.texto.length > 260 ? d.texto.slice(0, 260) + "…" : d.texto}</blockquote>}
                          <small className="sub">{s.leads} leads a {u(cpl(s), 2)} · {s.msj} conversaciones · CTR {pct(s.cl, s.imp)} · gastó {u(s.gasto)}<br />Elegido por {g.criterio}. {d.permalink_ig && <a href={d.permalink_ig} target="_blank" rel="noreferrer">Ver en Instagram</a>}</small>
                        </div>
                      </div>
                    ); })() : <p className="sub">Todavía no hay un anuncio con resultados suficientes para elegir.</p>}
                    <h3 style={{ marginTop: 16 }}>Campañas y conjuntos</h3>
                    <div className="tabla-scroll"><table className="chico">
                      <thead><tr><th>Campaña › conjunto</th><th>Gasto</th><th>Leads</th><th>Costo por lead</th></tr></thead>
                      <tbody>{camps.slice(0, 6).map((c) => <tr key={c.nombre}><td>{c.nombre}<br /><small className="sub">{OBJ[c.obj || ""] || c.obj}</small></td><td>{u(c.gasto)}</td><td>{c.leads}</td><td>{u(cpl(c), 2)}</td></tr>)}</tbody>
                    </table></div>
                  </div>
                  <div>
                    <h3>Resultados comerciales (CRM)</h3>
                    {r ? (
                      <>
                        <div className="pauta-embudo">
                          {([["Leads en el CRM", r.leads_crm], ["Pidieron visita", r.quieren_visitar], ["Contactados", r.contactados], ["Con seguimiento registrado", r.con_seguimiento], ["Visitas o reuniones", r.visitas_o_reuniones], ["Descartados", r.descartados]] as [string, number][]).map(([k, v]) => (
                            <div key={k}><span>{k}</span><div className="barra"><i style={{ width: `${r.leads_crm ? Math.max(2, (100 * v) / r.leads_crm) : 0}%` }} /></div><b>{v}</b></div>
                          ))}
                        </div>
                        <small className="sub">Desde el inicio de la propiedad. Últimos 30 días: {r.leads_crm_30} leads. Último lead: {r.ultimo_lead ? new Date(r.ultimo_lead).toLocaleDateString("es-AR") : "—"}. {r.visitas_o_reuniones && t.gasto ? `Pauta del período por visita o reunión: ${u(t.gasto / r.visitas_o_reuniones)}.` : ""}</small>
                        {t.leads > 0 && r.leads_crm_30 < t.leads * 0.77 && dias <= 30 && <p className="chico" style={{ color: "var(--rojo)" }}>Meta cuenta {t.leads} leads en el período y el CRM tiene {r.leads_crm_30} en 30 días: hay leads que no están entrando.</p>}
                      </>
                    ) : <p className="sub">{p.slug ? "No hay leads de esta propiedad en el CRM." : "Pauta sin propiedad asignada: marca, captación u otros. Se asigna por el nombre de la campaña, el conjunto o el anuncio."}</p>}
                  </div>
                </div>
              </div>
            );
          })}
        </>
      )}

      {vista === "anuncios" && (
        <>
          <div className="panel">
            <h2>Campañas</h2>
            <div className="tabla-scroll"><table>
              <thead><tr><th>Campaña</th><th>Objetivo</th><th>Gasto</th><th>Impresiones</th><th>CTR</th><th>Leads</th><th>Costo por lead</th><th>Conversaciones</th><th>Visitas a la página</th></tr></thead>
              <tbody>{campanas.map((c) => <tr key={c.nombre}><td><strong>{c.nombre}</strong><br /><small className="sub">{c.cuenta}</small></td><td>{OBJ[c.obj || ""] || c.obj || "—"}</td><td>{u(c.gasto)}</td><td>{num(c.imp)}</td><td>{pct(c.cl, c.imp)}</td><td>{c.leads}</td><td>{u(cpl(c), 2)}</td><td>{c.msj}</td><td>{num(c.lpv)}{c.lpv ? <small className="sub"> · {u(c.gasto / c.lpv, 2)}</small> : null}</td></tr>)}</tbody>
            </table></div>
          </div>
          <div className="panel">
            <h2>Anuncios</h2>
            <p className="sub chico">Ordenados por gasto. En verde, los que traen leads más baratos que el promedio del período.</p>
            {(() => { const tot = anuncios.reduce((s, a) => { s.g += a.gasto; s.l += a.leads; return s; }, { g: 0, l: 0 }); const media = tot.l ? tot.g / tot.l : null; return (
              <div className="tabla-scroll"><table>
                <thead><tr><th></th><th>Anuncio</th><th>Propiedad</th><th>Gasto</th><th>CTR</th><th>Frecuencia</th><th>Leads</th><th>Costo por lead</th><th>Conversaciones</th><th>Estado</th></tr></thead>
                <tbody>{anuncios.map((a) => { const c = cpl(a); return (
                  <tr key={a.d.ad_id}>
                    <td>{a.d.miniatura ? <img src={a.d.miniatura} alt="" className="pauta-mini" loading="lazy" referrerPolicy="no-referrer" /> : null}</td>
                    <td><strong>{a.d.anuncio}</strong><br /><small className="sub">{a.d.conjunto}</small></td>
                    <td>{nombreInm(a.d.inmueble_slug)}</td><td>{u(a.gasto)}</td><td>{pct(a.cl, a.imp)}</td><td>{a.frImp ? (a.fr / a.frImp).toFixed(1) : "—"}</td>
                    <td>{a.leads}</td><td className={c != null && media != null && c < media ? "mejor" : ""}>{u(c, 2)}</td><td>{a.msj}</td>
                    <td><small>{({ ACTIVE: "Activo", PAUSED: "Pausado", CAMPAIGN_PAUSED: "Campaña pausada", ADSET_PAUSED: "Conjunto pausado", ARCHIVED: "Archivado" } as any)[a.d.estado_anuncio || ""] || a.d.estado_anuncio || "—"}</small></td>
                  </tr>
                ); })}</tbody>
              </table></div>
            ); })()}
          </div>
        </>
      )}

      {vista === "aprendizaje" && (
        <>
          <div className="panel">
            <h2>Recomendaciones</h2>
            <p className="sub chico">Se recalculan todos los días después de leer Meta: anuncios ganadores, anuncios que gastan sin resultados, cansancio del público, calidad de leads según el CRM, leads que no se trabajan, pauta en propiedades vendidas, y lo que enseñan el contenido orgánico y el radar de referentes. Son sugerencias: los cambios en Meta los hacés vos.</p>
            {!apr.length && <p className="sub">No hay recomendaciones abiertas.</p>}
            {[1, 2, 3].map((pr) => { const l = apr.filter((a) => a.prioridad === pr); if (!l.length) return null; return (
              <div key={pr} style={{ marginTop: 14 }}>
                <h3>{pr === 1 ? "Para mirar ya" : pr === 2 ? "Oportunidades" : "Para tener en cuenta"}</h3>
                {l.map((a) => (
                  <div key={a.id} className={`pauta-apr ${pr === 1 ? "urgente" : ""} ${a.estado === "vista" ? "vista" : ""}`}>
                    <div className="fila" style={{ justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
                      <span><span className="chip">{TIPO_APR[a.tipo] || a.tipo}</span>{a.inmueble_slug && <span className="chip">{nombreInm(a.inmueble_slug)}</span>}{a.fuente === "analista" && <span className="chip listo">Análisis</span>}</span>
                      <small className="sub">{new Date(a.generado_at).toLocaleDateString("es-AR")}</small>
                    </div>
                    <strong>{a.titulo}</strong>
                    {a.detalle && <p className="chico" style={{ margin: "4px 0" }}>{a.detalle}</p>}
                    {a.accion && <p className="chico" style={{ margin: "4px 0" }}><b>Qué haría:</b> {a.accion}</p>}
                    {a.evidencia?.url && <a className="chico" href={a.evidencia.url} target="_blank" rel="noreferrer">Ver la pieza</a>}
                    <div className="fila" style={{ gap: 6, marginTop: 6 }}>
                      <button className="chico" onClick={() => marcar(a.id, "aplicada")}>Lo apliqué</button>
                      {a.estado !== "vista" && <button className="chico" onClick={() => marcar(a.id, "vista")}>Visto</button>}
                      <button className="link chico" onClick={() => marcar(a.id, "descartada")}>Descartar</button>
                    </div>
                  </div>
                ))}
              </div>
            ); })}
          </div>
          <div className="panel">
            <h2>Buenas prácticas que salen de tus datos</h2>
            <p className="sub chico">Últimos 90 días de las cuentas de anuncios y de las piezas publicadas en @cire_ar y @arq_matilarrea.</p>
            {practicas.length ? practicas.map((p) => <div key={p.titulo} style={{ marginBottom: 10 }}><strong>{p.titulo}</strong><p className="chico" style={{ margin: "2px 0" }}>{p.detalle}</p></div>) : <p className="sub">Todavía no hay datos suficientes para comparar.</p>}
          </div>
          <div className="panel">
            <h2>Orgánico: qué piezas generan más valor</h2>
            <p className="sub chico">Guardados, compartidos y comentarios sobre alcance, en la última medición de cada pieza (90 días). Incluye los carruseles que publica el sistema.</p>
            <div className="tabla-scroll"><table className="chico">
              <thead><tr><th>Pieza</th><th>Cuenta</th><th>Formato</th><th>Alcance</th><th>Guardados</th><th>Compartidos</th><th>Valor</th></tr></thead>
              <tbody>{[...piezas].filter((p) => p.tasa_valor != null && p.origen !== "anuncio").sort((a, b) => b.tasa_valor - a.tasa_valor).slice(0, 12).map((p) => (
                <tr key={p.id}><td>{p.url ? <a href={p.url} target="_blank" rel="noreferrer">{(p.caption || "Sin texto").slice(0, 70)}</a> : (p.caption || "Sin texto").slice(0, 70)}</td><td>{p.cuenta}</td><td>{p.formato}{p.origen === "sistema" ? " · automático" : ""}</td><td>{num(p.alcance || 0)}</td><td>{p.guardados ?? 0}</td><td>{p.compartidos ?? 0}</td><td><b>{p.tasa_valor}%</b></td></tr>
              ))}</tbody>
            </table></div>
          </div>
        </>
      )}
    </>
  );
}
