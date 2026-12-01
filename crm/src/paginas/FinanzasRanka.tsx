import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { supabase, hoyBA } from "../config";
import { cargarFinanzas, altaMovimiento, borrarMovimiento, cobrar as cobrarFin, crearCobro as crearCobroFin, marcarVencido, cargarMensual, vigenteEn, cargarRecurrentes, registrarPago, TIPOS_UI, TIPOS_DE_SOCIO, FUERA_RESULTADO, type Capas, type Medio, type Movimiento, type CobroEsperado, type Partida, type FacturacionMes, type MargenCliente, type CostoRecurrente, type Fee, type PagoEsperado } from "../finanzas/datos";
import { puedeOperar, useMarca, useYo } from "../main";

// Finanzas de Ranka: caja, reserva de overhead en orden de recorte, cuentas por cobrar y movimientos.
// Lee del modelo común fin_* (doc 34): los totales vienen de la vista fin_v_capas. Moneda: ARS.
const TIPOS = TIPOS_UI;
const CATEGORIAS = ["Fee de cliente", "Producción", "Implementación de campañas", "Edición de video", "Diseño", "Sueldo", "Pauta propia", "Pauta de cliente", "Suite de IA — 3 asientos", "Hosting, dominios y landings", "Automatización y CRM", "Google Workspace — 3 usuarios", "Contador y gestoría", "Carga fiscal — monotributo", "Movilidad y viáticos", "Canva equipo", "Otros"];
const GRUPOS = [
  { t: "Se recorta primero", d: "Nadie afuera lo nota. Es el margen real de maniobra.", c: "g0" },
  { t: "Duele pero se puede", d: "Baja la capacidad de producción propia, no el servicio contratado.", c: "g1" },
  { t: "Compromete clientes", d: "Recortar acá es una decisión comercial, no financiera.", c: "g2" },
  { t: "Intocable", d: "Sin esto la agencia deja de funcionar o entra en deuda.", c: "g3" },
];
const ars = (n: number) => (n < 0 ? "−" : "") + "$" + Math.abs(Math.round(n)).toLocaleString("es-AR");
const hoyISO = () => hoyBA();
const mesDe = (f: string) => f.slice(0, 7);
const usd = (n: number | null) => (n === null ? "—" : "USD " + Math.round(n).toLocaleString("es-AR"));
const nombreMes = (m: string) => new Date(m + "-15").toLocaleDateString("es-AR", { month: "long", year: "numeric" });

export default function FinanzasRanka() {
  useMarca("ranka");
  const yo = useYo();
  const opera = puedeOperar(yo, "ranka");
  const [capas, setCapas] = useState<Capas | null>(null);
  const [apertura, setApertura] = useState("");
  const [partidas, setPartidas] = useState<Partida[]>([]);
  const [movs, setMovs] = useState<Movimiento[]>([]);
  const [cobros, setCobros] = useState<CobroEsperado[]>([]);
  const [cortadas, setCortadas] = useState<Set<string>>(new Set());
  const [mes, setMes] = useState("");
  const [cliente, setCliente] = useState("");
  const [msg, setMsg] = useState("");
  const [clientes, setClientes] = useState<string[]>([]);
  const [socios, setSocios] = useState<{ clave: string; nombre: string }[]>([]);
  const vacio = { fecha: hoyISO(), tipo: "Cobro de cliente", medio: "Ualá" as Medio, socio: "", contraparte: "", cliente: "", categoria: "Fee de cliente", monto: "", descripcion: "" };
  const [f, setF] = useState(vacio);
  const [facturacion, setFacturacion] = useState<FacturacionMes[]>([]);
  const [margen, setMargen] = useState<MargenCliente[]>([]);
  const [costos, setCostos] = useState<CostoRecurrente[]>([]);
  const [periodo, setPeriodo] = useState("");
  const [fees, setFees] = useState<Fee[]>([]);
  const [pagos, setPagos] = useState<PagoEsperado[]>([]);

  const cargar = async () => {
    cargarRecurrentes("ranka").then((r) => { setFees(r.fees); setPagos(r.pagos); });
    cargarMensual("ranka").then((m) => { setFacturacion(m.facturacion); setMargen(m.margen); setCostos(m.costos); });
    const [d, cl] = await Promise.all([
      cargarFinanzas("ranka"),
      supabase.from("crm_vista_relaciones").select("empresa,nombre").eq("embudo", "clientes_ranka").eq("etapa", "cliente"),
      supabase.from("crm_usuarios").select("clave,nombre,unidades,admin"),
    ]).then(([d, cl, us]) => { setSocios((us.data || []).filter((u: any) => u.admin || (u.unidades || []).includes("ranka")).map((u: any) => ({ clave: u.clave, nombre: u.nombre }))); return [d, cl] as const; });
    setCapas(d.capas); setApertura(d.cuentas.find((c) => c.nombre === "Ualá")?.fecha_apertura || ""); setPartidas(d.partidas); setMovs(d.movimientos); setCobros(d.cobros);
    setClientes([...new Set([...(cl.data || []).map((x: any) => x.empresa || x.nombre), ...d.movimientos.map((x) => x.cliente).filter(Boolean) as string[], ...d.cobros.map((x) => x.cliente)])].filter((x) => x && x !== "Ranka" && x !== "Varios").sort());
  };
  useEffect(() => { cargar(); }, []);

  // Totales de la vista fin_v_capas; el recorte de partidas es solo una simulación en pantalla
  const cajaUala = capas?.caja || 0;
  const custodia = capas?.custodia || 0;
  const deudaSocios = capas?.deuda_socios || 0;
  const recortado = partidas.filter((p) => cortadas.has(p.id)).reduce((a, p) => a + Number(p.monto), 0);
  const overhead = (capas?.reserva || 0) - recortado;
  const libre = (capas?.caja_libre_post_reserva || 0) + recortado;
  const abiertos = cobros.filter((c) => c.estado === "a_cobrar" || c.estado === "vencido");
  const porCobrar = capas?.por_cobrar || 0;
  const vencido = capas?.por_cobrar_vencido || 0;

  const meses = useMemo(() => [...new Set(movs.map((m) => mesDe(m.fecha)))].sort().reverse(), [movs]);
  const mesActual = mes || meses[0] || mesDe(hoyISO());
  const delMes = movs.filter((m) => mesDe(m.fecha) === mesActual && !FUERA_RESULTADO.has(m.tipo));
  const ingresos = delMes.filter((m) => m.signo > 0).reduce((a, m) => a + Number(m.monto), 0);
  const egresos = delMes.filter((m) => m.signo < 0).reduce((a, m) => a + Number(m.monto), 0);

  // Devengado por mes de servicio: facturación (fin_v_facturacion), margen (fin_v_margen_cliente) y costos fijos
  const periodos = useMemo(() => [...new Set([...facturacion.map((x) => x.periodo), ...margen.map((x) => x.periodo)])].sort().reverse(), [facturacion, margen]);
  const per = periodo || periodos.find((p) => p <= hoyISO().slice(0, 7) + "-01" && facturacion.some((x) => x.periodo === p)) || periodos[0] || "";
  const factMes = facturacion.find((x) => x.periodo === per);
  const margenMes = margen.filter((x) => x.periodo === per).sort((a, b) => b.margen - a.margen);
  const directosMes = margenMes.reduce((a, x) => a + x.costos_directos, 0);
  const sueldosMes = costos.filter((c) => c.tipo === "fijo" && vigenteEn(c, per));
  const bonosMes = movs.filter((m) => m.categoria === "Bono" && mesDe(m.fecha) === per.slice(0, 7));
  const overheadTotal = partidas.reduce((a, p) => a + Number(p.monto), 0);
  const fijosMes = sueldosMes.reduce((a, c) => a + c.monto, 0) + bonosMes.reduce((a, m) => a + m.monto, 0) + overheadTotal;
  const facturadoMes = factMes?.facturado_ars || 0;
  const resultadoMes = facturadoMes - directosMes - fijosMes;

  const vis = movs.filter((m) => (!mes || mesDe(m.fecha) === mes) && (!cliente || m.cliente === cliente));

  const registrar = async (e: React.FormEvent) => {
    e.preventDefault();
    const monto = Number(String(f.monto).replace(/\D/g, ""));
    if (!f.contraparte.trim() || !monto) { setMsg("Completá la contraparte y el monto."); return; }
    try {
      await altaMovimiento("ranka", { ...f, monto, socio: f.socio || yo.clave }, yo.clave);
    } catch (err: any) { setMsg("No se pudo guardar: " + err.message); return; }
    setF({ ...vacio, fecha: f.fecha, medio: f.medio }); setMsg("Registrado. Lo ven los tres socios."); cargar();
  };
  const borrar = async (m: Movimiento) => {
    if (!window.confirm(`¿Borrar el movimiento de ${ars(m.monto)} con ${m.contraparte}?`)) return;
    try { await borrarMovimiento(m.id); } catch (err: any) { setMsg(err.message); }
    cargar();
  };
  const cobrar = async (c: CobroEsperado) => {
    try { await cobrarFin("ranka", c, yo.clave); } catch (err: any) { setMsg(err.message); return; }
    cargar();
  };
  const pagar = async (p: PagoEsperado) => {
    if (!window.confirm(`¿Registrar el pago de ${ars(p.monto)} a ${p.proveedor} desde Ualá con fecha de hoy?`)) return;
    try { await registrarPago(p.id, yo.clave); } catch (err: any) { setMsg(err.message); return; }
    cargar();
  };
  const fechaCorta = (f: string | null) => (f ? new Date(f + "T12:00").toLocaleDateString("es-AR", { day: "2-digit", month: "2-digit" }) : "");
  const cambiarEstado = async (c: CobroEsperado, _estado: "vencido") => { try { await marcarVencido(c.id); } catch (err: any) { setMsg(err.message); } cargar(); };
  const [nuevoCobro, setNuevoCobro] = useState<{ cliente: string; concepto: string; monto: string } | null>(null);
  const crearCobro = async () => {
    if (!nuevoCobro?.cliente || !nuevoCobro.concepto || !Number(nuevoCobro.monto.replace(/\D/g, ""))) return;
    try { await crearCobroFin("ranka", nuevoCobro.cliente, nuevoCobro.concepto, Number(nuevoCobro.monto.replace(/\D/g, ""))); } catch (err: any) { setMsg(err.message); return; }
    setNuevoCobro(null); cargar();
  };

  if (!opera) return <div className="rk-tarjeta"><h1>Finanzas de Ranka</h1><p className="sub">Esta sección es de los socios de Ranka.</p></div>;

  return (
    <div className="rk">
      <div className="cabecera">
        <div>
          <img className="rk-logo" src="/marca/ranka-logo.svg" alt="Ranka Agency" />
          <h1 style={{ marginTop: 10 }}>Finanzas</h1>
          <p className="sub">Cuánta plata hay y de quién es, qué está reservado para sostener la agencia y qué queda libre. Cada movimiento que cargan lo ven los tres socios.</p>
        </div>
        <Link to="/ranka" className="boton">Volver al panel</Link>
      </div>

      <div className="fz-tiles">
        <div><span>Caja en Ualá</span><b>{ars(cajaUala)}</b><small>Apertura validada al {apertura && new Date(apertura + "T12:00").toLocaleDateString("es-AR")} más lo aprobado</small></div>
        <div><span>Terceros en custodia</span><b>{ars(custodia)}</b><small>Pauta y anticipos de clientes: no es plata de Ranka</small></div>
        <div><span>Reserva de overhead</span><b>{ars(overhead)}</b><small>Un mes de agencia abierta{cortadas.size ? " (con recortes simulados)" : ""}</small></div>
        <div><span>Por pagar (30 días)</span><b>{ars(capas?.por_pagar_30 || 0)}</b><small>Proveedores y sueldos que vencen; ya descontado de lo libre</small></div>
        <div><span>Le debemos a socios</span><b>{ars(deudaSocios)}</b><small>Gastos que un socio pagó de su bolsillo, a reintegrar</small></div>
        <div className={libre < 0 ? "rojo" : "lima"}><span>Libre después de todo</span><b>{ars(libre)}</b><small>Lo único que se puede usar para otra cosa</small></div>
        <div><span>Por cobrar</span><b>{ars(porCobrar)}</b><small className={vencido ? "alerta" : ""}>{vencido ? `${ars(vencido)} vencidos` : "Nada vencido"}</small></div>
      </div>

      <div className="rk-columnas">
        <section className="rk-tarjeta">
          <div className="rk-tarjeta-cab"><h2>Reserva de overhead, en orden de recorte</h2><small className="sub">Tocá "Recortar" para simular. No se guarda.</small></div>
          <div className="fz-oh">
            {partidas.map((p) => (
              <div key={p.id} className={`fz-oh-fila ${GRUPOS[p.grupo].c} ${cortadas.has(p.id) ? "off" : ""}`}>
                <span className="fz-ord">{p.orden}</span>
                <div><strong>{p.nombre}</strong><small>{p.descripcion}</small></div>
                <b>{ars(Number(p.monto))}</b>
                <button className="chico" onClick={() => setCortadas((s) => { const n = new Set(s); n.has(p.id) ? n.delete(p.id) : n.add(p.id); return n; })}>{cortadas.has(p.id) ? "Reponer" : "Recortar"}</button>
              </div>
            ))}
          </div>
          <div className="fz-grupos">
            {GRUPOS.map((g, i) => <div key={g.t} className={g.c}><span>{g.t}</span><b>{ars(partidas.filter((p) => p.grupo === i).reduce((a, p) => a + Number(p.monto), 0))}</b><small>{g.d}</small></div>)}
          </div>
        </section>

        <section className="rk-tarjeta">
          <div className="rk-tarjeta-cab"><h2>Cuentas por cobrar</h2><button className="chico" onClick={() => setNuevoCobro({ cliente: "", concepto: "", monto: "" })}>+ Agregar</button></div>
          {nuevoCobro && (
            <div className="fz-nuevo">
              <input list="fz-clientes" placeholder="Cliente" value={nuevoCobro.cliente} onChange={(e) => setNuevoCobro({ ...nuevoCobro, cliente: e.target.value })} autoComplete="off" />
              <input placeholder="Concepto (ej.: fee noviembre)" value={nuevoCobro.concepto} onChange={(e) => setNuevoCobro({ ...nuevoCobro, concepto: e.target.value })} autoComplete="off" />
              <input placeholder="Monto" inputMode="numeric" value={nuevoCobro.monto} onChange={(e) => setNuevoCobro({ ...nuevoCobro, monto: e.target.value })} autoComplete="off" />
              <div className="fila"><button className="primario chico" onClick={crearCobro}>Guardar</button><button className="chico" onClick={() => setNuevoCobro(null)}>Cancelar</button></div>
            </div>
          )}
          {abiertos.map((c) => (
            <div key={c.id} className="item">
              <div className="item-txt">
                <span className="item-nombre">{c.cliente} · {ars(Number(c.monto))}</span>
                <small className={c.estado === "vencido" ? "alerta" : "sub"}>{c.estado === "vencido" ? "Vencido · " : ""}{c.concepto}{c.vence ? ` · vence ${fechaCorta(c.vence)}` : ""}</small>
                {c.nota && <small className="sub">{c.nota}</small>}
              </div>
              <div className="item-acc">
                <button className="chico primario" onClick={() => cobrar(c)}>Cobrado</button>
                {c.estado !== "vencido" && <button className="enlace chico" onClick={() => cambiarEstado(c, "vencido")}>Marcar vencido</button>}
              </div>
            </div>
          ))}
          {!abiertos.length && <p className="sub">No hay cobros pendientes.</p>}
          <p className="sub chico">Los fees se generan solos el día 1 de cada mes y pasan a vencidos al día siguiente del vencimiento. "Cobrado" registra el ingreso en Ualá con fecha de hoy.</p>
        </section>
      </div>

      <div className="rk-columnas">
        <section className="rk-tarjeta">
          <div className="rk-tarjeta-cab"><h2>Por pagar</h2><small className="sub">Proveedores y sueldos, generados el día 1</small></div>
          {pagos.map((p) => (
            <div key={p.id} className="item">
              <div className="item-txt">
                <span className="item-nombre">{p.proveedor} · {ars(p.monto)}</span>
                <small className="sub">{nombreMes(p.periodo.slice(0, 7))}{p.vence ? ` · vence ${fechaCorta(p.vence)}` : ""}</small>
                {p.detalle && <small className="sub">{p.detalle.replace(/,/g, ".")}</small>}
              </div>
              <div className="item-acc"><button className="chico primario" onClick={() => pagar(p)}>Pagado</button></div>
            </div>
          ))}
          {!pagos.length && <p className="sub">No hay pagos pendientes.</p>}
          <p className="sub chico">"Pagado" registra la salida de Ualá con fecha de hoy, imputada a cada cliente.</p>
        </section>
        <section className="rk-tarjeta">
          <div className="rk-tarjeta-cab"><h2>Fees por cliente</h2><small className="sub">Lo que se factura todos los meses</small></div>
          <table className="rk-tabla fz-tabla">
            <tbody>
              {fees.map((f) => <tr key={f.id}><td>{f.cliente}<small className="sub" style={{ display: "block" }}>{f.concepto !== "Fee" ? f.concepto + " · " : ""}{f.modalidad === "mes_en_curso" ? "paga el mes en curso" : "paga a mes vencido"}, día {f.dia_cobro}{f.proximo_ajuste ? ` · ajuste en ${nombreMes(f.proximo_ajuste.slice(0, 7))}` : ""}</small></td><td className="num">{f.moneda === "USD" ? usd(f.monto) : ars(f.monto)}</td></tr>)}
              {!fees.length && <tr><td className="sub">Todavía no hay fees cargados.</td></tr>}
            </tbody>
          </table>
        </section>
      </div>

      <section className="rk-tarjeta">
        <div className="rk-tarjeta-cab"><h2>Cargar un movimiento</h2><small className="sub">Montos en pesos y en positivo: el tipo define si entra o sale.</small></div>
        <form className="fz-form" onSubmit={registrar} autoComplete="off">
          <label className="campo chico">Fecha<input type="date" value={f.fecha} onChange={(e) => setF({ ...f, fecha: e.target.value })} required /></label>
          <label className="campo chico">Tipo<select value={f.tipo} onChange={(e) => setF({ ...f, tipo: e.target.value })}>{TIPOS.map((t) => <option key={t.t}>{t.t}</option>)}</select></label>
          <label className="campo chico">Medio<select value={f.medio} onChange={(e) => setF({ ...f, medio: e.target.value as Medio })}><option>Ualá</option><option>Pagado por un socio</option></select></label>
          {(f.medio === "Pagado por un socio" || TIPOS_DE_SOCIO.has(f.tipo)) && <label className="campo chico">Socio<select value={f.socio || yo.clave} onChange={(e) => setF({ ...f, socio: e.target.value })}>{socios.map((s) => <option key={s.clave} value={s.clave}>{s.nombre}</option>)}</select></label>}
          <label className="campo chico">Contraparte<input placeholder="MAPRO, Tomi, Ualá…" value={f.contraparte} onChange={(e) => setF({ ...f, contraparte: e.target.value })} required /></label>
          <label className="campo chico">Cliente al que se imputa<input list="fz-clientes" placeholder="Ranka si es estructura" value={f.cliente} onChange={(e) => setF({ ...f, cliente: e.target.value })} /></label>
          <label className="campo chico">Categoría<select value={f.categoria} onChange={(e) => setF({ ...f, categoria: e.target.value })}>{CATEGORIAS.map((c) => <option key={c}>{c}</option>)}</select></label>
          <label className="campo chico">Monto (ARS)<input inputMode="numeric" placeholder="0" value={f.monto} onChange={(e) => setF({ ...f, monto: e.target.value })} required /></label>
          <label className="campo chico fz-desc">Detalle<input placeholder="Opcional" value={f.descripcion} onChange={(e) => setF({ ...f, descripcion: e.target.value })} /></label>
          <button className="primario" type="submit">Registrar</button>
          <datalist id="fz-clientes">{["Ranka", ...clientes].map((c) => <option key={c} value={c} />)}</datalist>
        </form>
        {msg && <p className="sub chico" role="status">{msg}</p>}
      </section>

      <div className="rk-columnas">
        <section className="rk-tarjeta">
          <div className="rk-tarjeta-cab"><h2>Resultado de {nombreMes(mesActual)}</h2><small className="sub">Sin pauta de terceros, aportes ni retiros</small></div>
          <div className="fz-res">
            <div><span>Entró</span><b>{ars(ingresos)}</b></div>
            <div><span>Salió</span><b>{ars(egresos)}</b></div>
            <div className={ingresos - egresos < 0 ? "neg" : "pos"}><span>Resultado de caja</span><b>{ars(ingresos - egresos)}</b></div>
          </div>
          <p className="sub chico">Es caja, no devengado: un fee que se cobra a mes vencido cae en el mes en que entra la plata.</p>
        </section>
        <section className="rk-tarjeta">
          <div className="rk-tarjeta-cab"><h2>Facturación por mes</h2><small className="sub">Por mes de servicio, en USD al oficial vendedor</small></div>
          <table className="rk-tabla fz-tabla">
            <thead><tr><th>Mes</th><th className="num">Pesos</th><th className="num">TC oficial</th><th className="num">USD</th></tr></thead>
            <tbody>
              {facturacion.map((x) => <tr key={x.periodo} className={x.periodo === per ? "sel" : ""} onClick={() => setPeriodo(x.periodo)} style={{ cursor: "pointer" }}><td>{nombreMes(x.periodo.slice(0, 7))}</td><td className="num">{ars(x.facturado_ars)}</td><td className="num">{x.tc_oficial ? ars(x.tc_oficial) : "—"}</td><td className="num"><b>{usd(x.facturado_usd)}</b></td></tr>)}
              {!facturacion.length && <tr><td colSpan={4} className="sub">Sin cobros con mes de servicio.</td></tr>}
            </tbody>
          </table>
          <p className="sub chico">TC oficial vendedor del último día del mes (de hoy si el mes no terminó). Incluye lo facturado aunque todavía no se haya cobrado.</p>
        </section>
      </div>

      <section className="rk-tarjeta">
        <div className="rk-tarjeta-cab">
          <h2>Resultado estimado de {per ? nombreMes(per.slice(0, 7)) : "—"}</h2>
          <select value={per} onChange={(e) => setPeriodo(e.target.value)}>{periodos.map((p) => <option key={p} value={p}>{nombreMes(p.slice(0, 7))}</option>)}</select>
        </div>
        <div className="fz-res">
          <div><span>Facturado</span><b>{ars(facturadoMes)}</b><small>{usd(factMes?.facturado_usd ?? null)}</small></div>
          <div><span>Costos directos</span><b>{ars(directosMes)}</b></div>
          <div><span>Costos fijos</span><b>{ars(fijosMes)}</b></div>
          <div className={resultadoMes < 0 ? "neg" : "pos"}><span>Resultado estimado</span><b>{ars(resultadoMes)}</b><small>{factMes?.tc_oficial ? usd(resultadoMes / factMes.tc_oficial) : ""}</small></div>
        </div>
        <div className="rk-columnas">
          <div>
            <h3>Margen por cliente</h3>
            <table className="rk-tabla fz-tabla">
              <thead><tr><th>Cliente</th><th className="num">Facturado</th><th className="num">Costos directos</th><th className="num">Margen</th></tr></thead>
              <tbody>
                {margenMes.map((x) => <tr key={x.cliente}><td>{x.cliente}{x.detalle && <small className="sub" style={{ display: "block" }}>{x.detalle.replace(/,/g, ".")}</small>}</td><td className="num">{ars(x.facturado)}</td><td className="num">{ars(x.costos_directos)}</td><td className={`num ${x.margen < 0 ? "neg" : "pos"}`}>{ars(x.margen)}</td></tr>)}
                {!margenMes.length && <tr><td colSpan={4} className="sub">Sin facturación de clientes en este mes.</td></tr>}
              </tbody>
            </table>
            <p className="sub chico">Costos directos: proveedores asignados a cada cliente (implementador, diseño), vigentes en el mes.</p>
          </div>
          <div>
            <h3>Costos fijos</h3>
            <table className="rk-tabla fz-tabla">
              <tbody>
                {sueldosMes.map((c) => <tr key={c.id}><td>{c.proveedor}{c.nota && <small className="sub" style={{ display: "block" }}>{c.nota}</small>}</td><td className="num">{ars(c.monto)}</td></tr>)}
                {bonosMes.map((m) => <tr key={m.id}><td>Bono · {m.contraparte}<small className="sub" style={{ display: "block" }}>{m.descripcion}</small></td><td className="num">{ars(m.monto)}</td></tr>)}
                <tr><td>Overhead de la agencia<small className="sub" style={{ display: "block" }}>{partidas.length} partidas de la reserva (herramientas, contador, monotributo, viáticos, contingencia)</small></td><td className="num">{ars(overheadTotal)}</td></tr>
                <tr className="total"><td><b>Total fijos</b></td><td className="num"><b>{ars(fijosMes)}</b></td></tr>
              </tbody>
            </table>
            <p className="sub chico">Sin aguinaldo: los socios no se lo pagan por ahora.</p>
          </div>
        </div>
      </section>

      <section className="rk-tarjeta">
        <div className="rk-tarjeta-cab">
          <h2>Movimientos <small className="sub">{vis.length}</small></h2>
          <div className="fila">
            <select value={mes} onChange={(e) => setMes(e.target.value)} aria-label="Mes"><option value="">Todos los meses</option>{meses.map((m) => <option key={m} value={m}>{nombreMes(m)}</option>)}</select>
            <select value={cliente} onChange={(e) => setCliente(e.target.value)} aria-label="Cliente"><option value="">Todos los clientes</option>{["Ranka", "Varios", ...clientes].map((c) => <option key={c}>{c}</option>)}</select>
          </div>
        </div>
        <div className="tabla-scroll">
          <table className="rk-tabla fz-tabla">
            <thead><tr><th>Fecha</th><th>Tipo</th><th>Contraparte</th><th>Cliente</th><th>Detalle</th><th className="num">Monto</th><th>Medio</th><th></th></tr></thead>
            <tbody>
              {vis.map((m) => (
                <tr key={m.id} className={apertura && m.fecha < apertura ? "fz-previo" : ""}>
                  <td className="num">{new Date(m.fecha + "T12:00").toLocaleDateString("es-AR", { day: "2-digit", month: "2-digit" })}</td>
                  <td><span className="fz-pill">{m.tipo}</span></td>
                  <td>{m.contraparte}</td>
                  <td>{m.cliente || "—"}</td>
                  <td><small>{m.descripcion || m.categoria}</small></td>
                  <td className={`num ${m.signo > 0 ? "pos" : m.signo < 0 ? "neg" : ""}`}>{ars(m.monto * (m.signo || 1))}</td>
                  <td><small>{m.medio === "Pagado por un socio" ? `Pagado por ${m.socio || "socio"}` : m.medio}</small></td>
                  <td>{(yo.admin || m.cargado_por === yo.clave) && <button className="icono" onClick={() => borrar(m)} aria-label="Borrar movimiento" title="Borrar">✕</button>}</td>
                </tr>
              ))}
              {!vis.length && <tr><td colSpan={8} className="sub">No hay movimientos con estos filtros.</td></tr>}
            </tbody>
          </table>
        </div>
        <p className="sub chico">Importado: extracto de Ualá del 11/09 al 30/10 con la imputación por cliente ya resuelta. Lo anterior a la apertura del 06/09 ya está dentro del saldo de apertura.</p>
      </section>
    </div>
  );
}
