import { useEffect, useMemo, useState } from "react";
import { supabase, waLink } from "../../config";
import { useYo } from "../../main";
import { permitirReserva } from "./reserva";
import { AGIP_ABL_URL, CUENTA_REGRESIVA, FICHA_TOREM_URL, mensajePedido, queLlevar, textoReserva, type Bloq, type Doc } from "./cierreTextos";

// Panel de cierre (07/12/2026): de la oferta aceptada a la escritura, en una sola pantalla.
// 1. Perfil del cierre: qué datos faltan. 2. Declarado contra escritura. 3. Lector de informes.
// 4. Bloqueantes con plan. 5. Documentos para la escribanía (una sola entrega). 6. Cuenta regresiva. 7. Reserva.

const ESTADOS_DOC: Record<string, string> = { pendiente: "Pendiente", pedido: "Pedido", recibido: "Recibido", validado: "Validado", no_aplica: "No aplica" };
const QUIEN: Record<string, string> = { vendedor: "Del vendedor", escribano: "De la escribanía", cire: "De CIRE" };
const TIPOS_BLOQ: Record<string, string> = { embargo: "Embargo", hipoteca: "Hipoteca", inhibicion: "Inhibición", proteccion_vivienda: "Protección de la vivienda", deuda_abl: "Deuda de ABL", deuda_expensas: "Deuda de expensas", deuda_servicios: "Deuda de servicios", sucesion: "Sucesión", superficie: "Superficie", titularidad: "Titularidad", otro: "Otro" };
const ESTADOS_BLOQ: Record<string, string> = { abierto: "Sin plan", en_tramite: "En trámite", retencion: "Se retiene del precio", resuelto: "Resuelto" };

const dias = (f?: string | null) => (f ? Math.ceil((new Date(f + "T12:00").getTime() - Date.now()) / 864e5) : null);
const fLarga = (f: string) => new Date(f + "T12:00").toLocaleDateString("es-AR", { weekday: "long", day: "numeric", month: "long" });

export default function Cierre({ propiedadId, contacto, rel, puede, alCambiar }: { propiedadId: string; contacto: any; rel: any; puede: boolean; alCambiar: () => void }) {
  const yo = useYo();
  const [p, setP] = useState<any>(null);
  const [docs, setDocs] = useState<Doc[]>([]);
  const [bloqs, setBloqs] = useState<Bloq[]>([]);
  const [oferta, setOferta] = useState<any>(null);
  const [archivos, setArchivos] = useState<Record<string, any>>({});
  const [editando, setEditando] = useState(false);
  const [f, setF] = useState<any>({});
  const [informe, setInforme] = useState<{ cargando?: boolean; error?: string; datos?: any; nombre?: string }>({});
  const [reserva, setReserva] = useState("");
  const [nuevoBloq, setNuevoBloq] = useState({ tipo: "otro", descripcion: "" });
  const [abl, setAbl] = useState("");
  const [guardandoRes, setGuardandoRes] = useState<{ cargando?: boolean; error?: string; url?: string }>({});

  const cargar = async () => {
    const [a, d, b, o, ar] = await Promise.all([
      supabase.from("crm_propiedades").select("*").eq("id", propiedadId).single(),
      supabase.from("crm_cierre_docs").select("*").eq("propiedad_id", propiedadId).order("orden"),
      supabase.from("crm_bloqueantes").select("*").eq("propiedad_id", propiedadId).order("created_at"),
      supabase.from("crm_ofertas").select("*").eq("propiedad_id", propiedadId).order("fecha", { ascending: false }).limit(1),
      supabase.from("crm_archivos").select("id,nombre,drive_url").eq("propiedad_id", propiedadId),
    ]);
    setP(a.data); setDocs((d.data || []) as Doc[]); setBloqs((b.data || []) as Bloq[]); setOferta(o.data?.[0] || null);
    setArchivos(Object.fromEntries((ar.data || []).map((x: any) => [x.id, x])));
  };
  useEffect(() => { cargar(); }, [propiedadId]);

  const t = useMemo(() => ((p?.titulares || []) as any[])[0] || {}, [p]);
  if (!p) return <div className="tarjeta">Cargando el cierre…</div>;

  const primer = contacto.nombre.split(" ")[0];
  const guardarP = async (cambios: any) => {
    const { error } = await supabase.from("crm_propiedades").update({ ...cambios, updated_at: new Date().toISOString() }).eq("id", propiedadId);
    if (error) return alert("No se pudo guardar: " + error.message);
    cargar();
  };

  // 1. Perfil del cierre: lo que hace falta saber para la reserva y la escritura
  const perfil: [string, unknown][] = [
    ["Nombre completo del titular", t.nombre && String(t.nombre).trim().split(/\s+/).length >= 2],
    ["DNI del titular", t.dni], ["CUIT o CUIL", t.cuit], ["Estado civil", t.estado_civil], ["Domicilio del titular", t.domicilio],
    ["Unidad funcional y piso", p.unidad_funcional && p.piso_depto], ["Matrícula", p.matricula], ["Partida (para consultar deudas)", p.partida],
    ["Nomenclatura catastral", p.nom_circ && p.nom_secc && p.nom_manz && p.nom_parc], ["Superficie según escritura", p.sup_titulo_m2], ["Superficie declarada por el vendedor", p.sup_declarada_m2],
    ["Escribano", p.escribano], ["Fecha de escritura", p.fecha_escritura],
  ];
  const faltanPerfil = perfil.filter(([, v]) => !v).map(([k]) => k);
  const pctPerfil = Math.round(((perfil.length - faltanPerfil.length) / perfil.length) * 100);

  // 2. Declarado contra escritura
  const dif = p.sup_titulo_m2 && p.sup_declarada_m2 ? Number(p.sup_titulo_m2) - Number(p.sup_declarada_m2) : null;
  const difPct = dif != null ? (dif / Number(p.sup_declarada_m2)) * 100 : null;

  // 5. Documentos
  const vendPend = docs.filter((d) => d.quien === "vendedor" && !["recibido", "validado", "no_aplica"].includes(d.estado));
  const sinPlan = bloqs.filter((b) => b.estado === "abierto");
  const listos = docs.filter((d) => ["recibido", "validado"].includes(d.estado)).length;
  const total = docs.filter((d) => d.estado !== "no_aplica").length;
  const reservaHabilitada = total > 0 && !vendPend.length && !sinPlan.length;
  const retencion = bloqs.filter((b) => b.estado === "retencion").reduce((s, b) => s + Number(b.retener_usd || 0), 0);

  const armar = async () => { const { error } = await supabase.rpc("crm_cierre_armar", { p_propiedad: propiedadId }); if (error) alert(error.message); cargar(); };
  const cambiarDoc = async (d: Doc, cambios: Partial<Doc>) => { await supabase.from("crm_cierre_docs").update({ ...cambios, updated_at: new Date().toISOString() }).eq("id", d.id); cargar(); };
  const pedirTodo = async () => {
    const msg = mensajePedido(primer, docs, p.escribano);
    if (!msg) return alert("No hay documentos del vendedor pendientes.");
    const url = waLink(contacto.telefono, msg);
    if (url) window.open(url, "_blank", "noopener"); else { await navigator.clipboard.writeText(msg); alert("Mensaje copiado: el contacto no tiene teléfono cargado."); }
    const ids = docs.filter((d) => d.quien === "vendedor" && d.estado === "pendiente").map((d) => d.id);
    if (ids.length) await supabase.from("crm_cierre_docs").update({ estado: "pedido", updated_at: new Date().toISOString() }).in("id", ids);
    await supabase.from("crm_activities").insert({ contact_id: contacto.id, unidad: rel.unidad, tipo: "whatsapp", autor: yo.clave, detalle: { resultado: "Pedido único de documentación para la escribanía", texto: msg, relation_id: rel.id } });
    cargar(); alCambiar();
  };

  // 3. Lector de informes del Registro (PDF digital de dominio o inhibición)
  const leerInforme = async (archivo: File) => {
    setInforme({ cargando: true, nombre: archivo.name });
    const b64 = await new Promise<string>((ok) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(",")[1]); r.readAsDataURL(archivo); });
    const { data, error } = await supabase.functions.invoke("crm-informe", { body: { pdf: b64 } });
    if (error || data?.error) return setInforme({ error: data?.error || "No se pudo leer el informe. ¿Es el PDF digital del Registro?" });
    setInforme({ datos: data, nombre: archivo.name });
  };
  const aplicarInforme = async () => {
    const d = informe.datos; if (!d) return;
    const cambios: any = {};
    if (d.tipo === "dominio") {
      Object.assign(cambios, { matricula: d.matricula || p.matricula, nom_circ: d.nomenclatura?.circ || p.nom_circ, nom_secc: d.nomenclatura?.secc || p.nom_secc, nom_manz: d.nomenclatura?.manz || p.nom_manz, nom_parc: d.nomenclatura?.parc || p.nom_parc, sup_titulo_m2: d.superficie_m2 ?? p.sup_titulo_m2, porcentual: d.porcentual ?? p.porcentual, informe_dominio_fecha: d.fecha || p.informe_dominio_fecha });
      if (d.unidad_funcional) cambios.unidad_funcional = d.unidad_funcional;
      if (d.titulares?.length) cambios.titulares = d.titulares.map((x: any, i: number) => ({ ...(((p.titulares || []) as any[])[i] || {}), ...x }));
      if (d.proteccion_vivienda) cambios.afectacion_vivienda = true;
      const nuevos = (d.gravamenes || []).filter((g: any) => !g.cancelado && !bloqs.some((b) => b.tipo === g.tipo && (!g.expediente || b.expediente === g.expediente)));
      if (nuevos.length) await supabase.from("crm_bloqueantes").insert(nuevos.map((g: any) => ({ propiedad_id: propiedadId, tipo: g.tipo, descripcion: g.descripcion, monto_ars: g.monto_ars || null, expediente: g.expediente || null, origen: "informe", responsable: yo.clave })));
      await supabase.from("crm_cierre_docs").update({ estado: "validado", nota: `Leído del informe del ${d.fecha || "Registro"}` }).eq("propiedad_id", propiedadId).eq("clave", "informe_dominio");
    } else if (d.tipo === "inhibicion") {
      Object.assign(cambios, { inhibicion_limpia: !d.consta_inhibicion, informe_inhibicion_fecha: d.fecha || p.informe_inhibicion_fecha });
      if (d.consta_inhibicion) await supabase.from("crm_bloqueantes").insert({ propiedad_id: propiedadId, tipo: "inhibicion", descripcion: `Consta inhibición a nombre de ${d.persona || "el titular"}`, origen: "informe", responsable: yo.clave });
      await supabase.from("crm_cierre_docs").update({ estado: "validado", nota: d.consta_inhibicion ? "Consta inhibición" : "No consta inhibición" }).eq("propiedad_id", propiedadId).eq("clave", "informe_inhibicion");
    }
    await guardarP(cambios);
    await supabase.rpc("crm_cierre_armar", { p_propiedad: propiedadId });
    setInforme({}); cargar();
  };

  // ABL: se consulta en AGIP con la partida (pide "No soy un robot") y se carga el resultado
  const consultarAbl = async () => { if (p.partida) await navigator.clipboard.writeText(String(p.partida).split("-")[0]).catch(() => null); window.open(AGIP_ABL_URL, "_blank", "noopener"); };
  const guardarAbl = async () => {
    const n = Number(abl.replace(/\./g, "").replace(",", "."));
    if (!Number.isFinite(n)) return;
    await guardarP({ abl_deuda_ars: n, abl_consultado_at: new Date().toISOString() });
    await supabase.from("crm_cierre_docs").update({ estado: n > 0 ? "pedido" : "validado", nota: n > 0 ? `Deuda de $ ${n.toLocaleString("es-AR")} al ${new Date().toLocaleDateString("es-AR")}` : `Sin deuda al ${new Date().toLocaleDateString("es-AR")}` }).eq("propiedad_id", propiedadId).eq("clave", "abl");
    if (n > 0 && !bloqs.some((b) => b.tipo === "deuda_abl" && b.estado !== "resuelto")) await supabase.from("crm_bloqueantes").insert({ propiedad_id: propiedadId, tipo: "deuda_abl", descripcion: `Deuda de ABL de $ ${n.toLocaleString("es-AR")}`, monto_ars: n, origen: "abl", responsable: yo.clave, plan: "Que la pague antes de la escritura o se descuenta del precio" });
    setAbl(""); cargar();
  };

  const cambiarBloq = async (b: Bloq, cambios: Partial<Bloq>) => { await supabase.from("crm_bloqueantes").update({ ...cambios, updated_at: new Date().toISOString() }).eq("id", b.id); cargar(); };
  const sumarBloq = async () => {
    if (!nuevoBloq.descripcion.trim()) return;
    await supabase.from("crm_bloqueantes").insert({ propiedad_id: propiedadId, tipo: nuevoBloq.tipo, descripcion: nuevoBloq.descripcion.trim(), responsable: yo.clave });
    setNuevoBloq({ tipo: "otro", descripcion: "" }); await supabase.rpc("crm_cierre_armar", { p_propiedad: propiedadId }); cargar();
  };

  const abrirEdicion = () => {
    setF({ ...t, unidad_funcional: p.unidad_funcional || "", piso_depto: p.piso_depto || "", matricula: p.matricula || "", partida: p.partida || "", nom_circ: p.nom_circ || "", nom_secc: p.nom_secc || "", nom_manz: p.nom_manz || "", nom_parc: p.nom_parc || "", sup_titulo_m2: p.sup_titulo_m2 ?? "", sup_declarada_m2: p.sup_declarada_m2 ?? "", escribano: p.escribano || "", fecha_escritura: p.fecha_escritura || "", es_herencia: !!p.es_herencia, afectacion_vivienda: !!p.afectacion_vivienda });
    setEditando(true);
  };
  const guardarEdicion = async () => {
    const { nombre, dni, cuit, estado_civil, domicilio, ...resto } = f;
    const titulares = [{ ...t, nombre, dni, cuit, estado_civil, domicilio }, ...(((p.titulares || []) as any[]).slice(1))];
    const num = (v: any) => (v === "" || v == null ? null : Number(String(v).replace(",", ".")));
    await guardarP({ ...resto, sup_titulo_m2: num(resto.sup_titulo_m2), sup_declarada_m2: num(resto.sup_declarada_m2), fecha_escritura: resto.fecha_escritura || null, titulares });
    await supabase.rpc("crm_cierre_armar", { p_propiedad: propiedadId });
    setEditando(false);
  };
  const campo = (k: string, label: string, tipo = "text") => <label className="campo chico">{label}<input type={tipo} value={f[k] ?? ""} onChange={(e) => setF({ ...f, [k]: e.target.value })} /></label>;

  const dEsc = dias(p.fecha_escritura);
  const informarPosesion = async () => {
    if (!window.confirm("¿Se firmó la escritura y se entregaron las llaves? La oportunidad pasa a Cerrado.")) return;
    await guardarP({ posesion_at: new Date().toISOString(), etapa_loacc: "C2" });
    await supabase.from("crm_relations").update({ etapa: "cerrado", estado: "cliente_activo", updated_at: new Date().toISOString() }).eq("id", rel.id);
    await supabase.from("crm_activities").insert({ contact_id: contacto.id, unidad: rel.unidad, tipo: "cambio_etapa", autor: yo.clave, detalle: { de: rel.etapa, a: "cerrado", embudo: rel.embudo, posesion: true } });
    alCambiar();
  };
  const guardarReserva = async () => {
    setGuardandoRes({ cargando: true });
    const { data, error } = await supabase.functions.invoke("crm-oferta", { body: { accion: "reserva", propiedad_id: propiedadId, texto: reserva } });
    if (error || data?.error) {
      let msg = data?.error || "No se pudo guardar en Drive.";
      try { const b = await (error as any)?.context?.json(); if (b?.error) msg = b.error; } catch { /* sin cuerpo */ }
      return setGuardandoRes({ error: msg });
    }
    setGuardandoRes({ url: data.url }); cargar();
  };
  const generarReserva = async () => {
    setGuardandoRes({});
    if (!reservaHabilitada && !(await permitirReserva(contacto.id, rel.unidad, yo.clave))) return;
    setReserva(textoReserva(p, oferta, bloqs, p.fecha_escritura));
  };

  return (
    <section className="tarjeta cierre">
      <div className="cierre-cab">
        <div>
          <h2 style={{ margin: 0 }}>Cierre · {p.direccion}{p.piso_depto ? ` ${p.piso_depto}` : ""}</h2>
          <p className="sub chico" style={{ margin: "4px 0 0" }}>De la oferta aceptada a la escritura. La reserva se habilita con toda la documentación del vendedor presentada.</p>
        </div>
        <div className="cierre-kpis">
          <span><b>{listos}/{total || "—"}</b> documentos</span>
          <span className={sinPlan.length ? "alerta" : ""}><b>{bloqs.filter((b) => b.estado !== "resuelto").length}</b> bloqueantes</span>
          {dEsc != null && <span className={dEsc <= 3 ? "alerta" : ""}><b>{dEsc >= 0 ? dEsc : 0}</b> días a la escritura</span>}
        </div>
      </div>

      {/* 1. Perfil del cierre */}
      <div className="cierre-bloque">
        <div className="fila" style={{ justifyContent: "space-between" }}>
          <h3>Perfil del cierre · {pctPerfil} %</h3>
          {puede && <button className="chico" onClick={abrirEdicion}>Completar datos</button>}
        </div>
        <div className="barra-avance"><span style={{ width: `${pctPerfil}%` }} /></div>
        {faltanPerfil.length ? <p className="chico" style={{ margin: "6px 0 0" }}>Falta: {faltanPerfil.map((k) => <span key={k} className="chip falta">{k}</span>)}</p> : <p className="chico sub">Perfil completo.</p>}
        {dif != null && (
          <p className={`chico ${Math.abs(difPct || 0) >= 2 ? "alerta" : "sub"}`} style={{ margin: "6px 0 0" }}>
            <b>Declarado contra escritura:</b> {String(p.sup_declarada_m2).replace(".", ",")} m² declarados, {String(p.sup_titulo_m2).replace(".", ",")} m² según escritura ({dif > 0 ? "+" : ""}{dif.toFixed(2).replace(".", ",")} m², {difPct!.toFixed(1).replace(".", ",")} %).
          </p>
        )}
      </div>

      {/* 3. Lector de informes */}
      <div className="cierre-bloque">
        <h3>Informes del Registro</h3>
        <p className="chico sub" style={{ margin: "2px 0 6px" }}>Dominio {p.informe_dominio_fecha ? `del ${new Date(p.informe_dominio_fecha + "T12:00").toLocaleDateString("es-AR")}` : "sin cargar"} · Inhibición {p.informe_inhibicion_fecha ? `del ${new Date(p.informe_inhibicion_fecha + "T12:00").toLocaleDateString("es-AR")}${p.inhibicion_limpia ? " (limpia)" : p.inhibicion_limpia === false ? " (CONSTA)" : ""}` : "sin cargar"}</p>
        {puede && <label className="boton chico">Subir informe (PDF del Registro)<input type="file" accept="application/pdf" hidden onChange={(e) => e.target.files?.[0] && leerInforme(e.target.files[0])} /></label>}
        {informe.cargando && <p className="chico sub">Leyendo {informe.nombre}…</p>}
        {informe.error && <p className="aviso">{informe.error}</p>}
        {informe.datos && (
          <div className="informe-leido">
            <p className="chico"><b>Informe de {informe.datos.tipo}</b>{informe.datos.fecha ? ` del ${informe.datos.fecha}` : ""}</p>
            {informe.datos.tipo === "dominio" ? (
              <ul className="chico">
                <li>Matrícula {informe.datos.matricula || "—"} · UF {informe.datos.unidad_funcional || "—"} · Nomenclatura {Object.values(informe.datos.nomenclatura || {}).join(" / ") || "—"}</li>
                <li>Superficie {informe.datos.superficie_m2 ?? "—"} m² · porcentual {informe.datos.porcentual ?? "—"} %</li>
                <li>Titulares: {(informe.datos.titulares || []).map((x: any) => `${x.nombre} (DNI ${x.dni}, ${x.proporcion})`).join("; ") || "—"}</li>
                {(informe.datos.gravamenes || []).map((g: any, i: number) => <li key={i} className={g.cancelado ? "sub" : "alerta"}>{TIPOS_BLOQ[g.tipo] || g.tipo}: {g.descripcion}{g.cancelado ? " (cancelado)" : ""}</li>)}
                {!informe.datos.gravamenes?.length && <li>Sin gravámenes vigentes en la hoja digital.</li>}
                {informe.datos.antecedente_fr && <li className="sub">La hoja dice que hay gravámenes en el antecedente FR digitalizado: revisá las fichas viejas del PDF.</li>}
              </ul>
            ) : <p className="chico">{informe.datos.consta_inhibicion ? <b className="alerta">Consta inhibición</b> : "No consta inhibición ni cesión"} · {informe.datos.persona}</p>}
            <div className="fila"><button className="primario chico" onClick={aplicarInforme}>Cargar en el perfil y los bloqueantes</button><button className="chico" onClick={() => setInforme({})}>Descartar</button></div>
          </div>
        )}
      </div>

      {/* 4. Bloqueantes */}
      <div className="cierre-bloque">
        <h3>Bloqueantes {retencion > 0 && <small className="sub">· retención total USD {retencion.toLocaleString("es-AR")}</small>}</h3>
        {bloqs.map((b) => (
          <div key={b.id} className={`item bloq ${b.estado}`}>
            <div className="item-txt">
              <span className="item-nombre">{TIPOS_BLOQ[b.tipo] || b.tipo}: {b.descripcion}{b.monto_ars ? ` · $ ${Number(b.monto_ars).toLocaleString("es-AR")}` : ""}</span>
              {b.expediente && <small className="sub">{b.expediente}</small>}
              <input className="chico" disabled={!puede} placeholder="Plan: qué hay que hacer y quién" defaultValue={b.plan || ""} onBlur={(e) => e.target.value !== (b.plan || "") && cambiarBloq(b, { plan: e.target.value || null })} />
            </div>
            <div className="item-acc">
              <select className="chico" disabled={!puede} value={b.estado} onChange={(e) => cambiarBloq(b, { estado: e.target.value })}>{Object.entries(ESTADOS_BLOQ).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
              {b.estado === "retencion" && <input className="chico" type="number" placeholder="USD a retener" defaultValue={b.retener_usd ?? ""} onBlur={(e) => cambiarBloq(b, { retener_usd: e.target.value ? Number(e.target.value) : null })} style={{ width: 110 }} />}
            </div>
          </div>
        ))}
        {!bloqs.length && <p className="chico sub">Sin bloqueantes cargados. Se cargan solos al subir el informe de dominio o al consultar el ABL.</p>}
        {puede && (
          <div className="fila" style={{ marginTop: 6 }}>
            <select className="chico" value={nuevoBloq.tipo} onChange={(e) => setNuevoBloq({ ...nuevoBloq, tipo: e.target.value })}>{Object.entries(TIPOS_BLOQ).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
            <input className="chico" style={{ flex: 1 }} placeholder="Describí el problema (ej. hipoteca sin cancelar)" value={nuevoBloq.descripcion} onChange={(e) => setNuevoBloq({ ...nuevoBloq, descripcion: e.target.value })} />
            <button className="chico" disabled={!nuevoBloq.descripcion.trim()} onClick={sumarBloq}>Sumar</button>
          </div>
        )}
      </div>

      {/* 5. Documentos para la escribanía */}
      <div className="cierre-bloque">
        <div className="fila" style={{ justifyContent: "space-between" }}>
          <h3>Documentos para la escribanía</h3>
          {puede && <div className="fila">
            <button className="chico" onClick={armar}>{docs.length ? "Actualizar lista" : "Armar la lista"}</button>
            {vendPend.length > 0 && <button className="chico primario" onClick={pedirTodo}>Pedir todo por WhatsApp ({vendPend.length})</button>}
          </div>}
        </div>
        <p className="chico sub" style={{ margin: "2px 0 8px" }}>Una sola entrega con todo, adaptada al caso (departamento, herencia, estado civil, bloqueantes). <a href={FICHA_TOREM_URL} target="_blank" rel="noreferrer">Ficha de datos de Torem</a> para adjuntar. Lo que el vendedor manda por WhatsApp se guarda solo en Archivos cuando la API está conectada.</p>
        {(["vendedor", "escribano", "cire"] as const).map((q) => {
          const grupo = docs.filter((d) => d.quien === q);
          if (!grupo.length) return null;
          return (
            <div key={q} className="docs-grupo">
              <h4>{QUIEN[q]}</h4>
              {grupo.map((d) => (
                <div key={d.id} className={`doc ${d.estado}`}>
                  <div className="doc-txt">
                    <span>{d.nombre}{d.archivo_id && archivos[d.archivo_id]?.drive_url && <> · <a href={archivos[d.archivo_id].drive_url} target="_blank" rel="noreferrer">ver</a></>}</span>
                    {(d.nota || d.detalle) && <small className="sub">{d.nota || d.detalle}</small>}
                    {d.clave === "abl" && puede && (
                      <span className="fila" style={{ marginTop: 4 }}>
                        <button className="chico" onClick={consultarAbl} title="Abre AGIP y copia la partida">Consultar en AGIP{p.partida ? ` (${p.partida})` : ""}</button>
                        <input className="chico" placeholder="Deuda en $ (0 si no debe)" value={abl} onChange={(e) => setAbl(e.target.value)} style={{ width: 150 }} />
                        <button className="chico" disabled={abl === ""} onClick={guardarAbl}>Guardar</button>
                      </span>
                    )}
                  </div>
                  <select className="chico" disabled={!puede} value={d.estado} onChange={(e) => cambiarDoc(d, { estado: e.target.value })}>{Object.entries(ESTADOS_DOC).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
                </div>
              ))}
            </div>
          );
        })}
        {!docs.length && <p className="chico sub">Todavía no está armada. Tocá "Armar la lista".</p>}
      </div>

      {/* 6. Cuenta regresiva */}
      <div className="cierre-bloque">
        <div className="fila" style={{ justifyContent: "space-between" }}>
          <h3>Cuenta regresiva a la escritura</h3>
          {puede && <label className="fila chico">Fecha <input type="date" value={p.fecha_escritura || ""} onChange={(e) => guardarP({ fecha_escritura: e.target.value || null })} /></label>}
        </div>
        {p.fecha_escritura ? (
          <ol className="regresiva">
            {CUENTA_REGRESIVA.map((paso) => {
              const cuando = new Date(new Date(p.fecha_escritura + "T12:00").getTime() - paso.dias * 864e5);
              const pasado = cuando.getTime() < Date.now() - 864e5;
              const msg = paso.texto(primer, fLarga(p.fecha_escritura), { escribano: p.escribano });
              return (
                <li key={paso.dias} className={pasado ? "pasado" : (dEsc ?? 99) <= paso.dias ? "ahora" : ""}>
                  <span className="regresiva-dia">{paso.dias ? `${paso.dias} días antes` : "El día"} · {cuando.toLocaleDateString("es-AR", { weekday: "short", day: "numeric", month: "numeric" })}</span>
                  <b>{paso.titulo}</b>
                  {waLink(contacto.telefono, msg) && <a className="chico" href={waLink(contacto.telefono, msg)!} target="_blank" rel="noreferrer">Mandar mensaje</a>}
                </li>
              );
            })}
          </ol>
        ) : <p className="chico sub">Cargá la fecha de escritura y se arman los avisos para preparar al vendedor.</p>}
        <details className="chico" style={{ marginTop: 6 }}>
          <summary>Qué tiene que llevar {primer} a la escritura</summary>
          <ul>{queLlevar(p).map((x) => <li key={x}>{x}</li>)}</ul>
        </details>
      </div>

      {/* 7. Reserva y posesión */}
      <div className="cierre-bloque fila" style={{ justifyContent: "space-between", flexWrap: "wrap", gap: 8 }}>
        <div className="chico">{reservaHabilitada ? <span>Documentación completa: la reserva está habilitada.</span> : <span className="sub">Reserva: faltan {vendPend.length} documentos del vendedor{sinPlan.length ? ` y ${sinPlan.length} bloqueantes sin plan` : ""}.</span>}</div>
        {puede && <div className="fila">
          <button className={reservaHabilitada ? "primario chico" : "chico"} onClick={generarReserva} title={reservaHabilitada ? "" : "Si se firmó fuera del sistema, te pide el motivo para convalidarla"}>Generar reserva</button>
          {rel.etapa !== "cerrado" && <button className="chico" onClick={informarPosesion}>Escriturado y posesión</button>}
        </div>}
      </div>

      {editando && (
        <div className="modal-fondo" onClick={() => setEditando(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-cab"><h2>Datos del cierre</h2><button className="icono" onClick={() => setEditando(false)} aria-label="Cerrar">✕</button></div>
            <h4>Titular</h4>
            <div className="grilla-campos">{campo("nombre", "Nombre completo")}{campo("dni", "DNI")}{campo("cuit", "CUIT o CUIL")}{campo("estado_civil", "Estado civil")}{campo("domicilio", "Domicilio")}</div>
            <h4>Inmueble</h4>
            <div className="grilla-campos">{campo("unidad_funcional", "Unidad funcional")}{campo("piso_depto", "Piso y depto")}{campo("matricula", "Matrícula")}{campo("partida", "Partida (con DV)")}{campo("nom_circ", "Circunscripción")}{campo("nom_secc", "Sección")}{campo("nom_manz", "Manzana")}{campo("nom_parc", "Parcela")}{campo("sup_titulo_m2", "m² según escritura", "number")}{campo("sup_declarada_m2", "m² declarados", "number")}</div>
            <label className="fila chico"><input type="checkbox" checked={!!f.es_herencia} onChange={(e) => setF({ ...f, es_herencia: e.target.checked })} /> Viene de una herencia</label>
            <label className="fila chico"><input type="checkbox" checked={!!f.afectacion_vivienda} onChange={(e) => setF({ ...f, afectacion_vivienda: e.target.checked })} /> Afectada a protección de la vivienda</label>
            <h4>Escritura</h4>
            <div className="grilla-campos">{campo("escribano", "Escribano")}{campo("fecha_escritura", "Fecha de escritura", "date")}</div>
            <div className="fila" style={{ justifyContent: "flex-end", marginTop: 12 }}><button className="primario" onClick={guardarEdicion}>Guardar</button></div>
          </div>
        </div>
      )}

      {reserva && (
        <div className="modal-fondo" onClick={() => setReserva("")}>
          <div className="modal ancho" onClick={(e) => e.stopPropagation()}>
            <div className="modal-cab"><h2>Reserva · {p.direccion}</h2><button className="icono" onClick={() => setReserva("")} aria-label="Cerrar">✕</button></div>
            <p className="sub chico">Armada con los datos del perfil, la oferta y los bloqueantes. Lo que dice [__] falta completar: editalo acá o en el documento. "Guardar en Drive" lo deja en la carpeta de ofertas y en Archivos.</p>
            <textarea className="reserva-texto" rows={22} value={reserva} onChange={(e) => setReserva(e.target.value)} />
            {guardandoRes.error && <p className="aviso">{guardandoRes.error}</p>}
            <div className="fila" style={{ justifyContent: "flex-end", marginTop: 10 }}>
              <button onClick={() => navigator.clipboard.writeText(reserva)}>Copiar</button>
              {guardandoRes.url ? <a href={guardandoRes.url} target="_blank" rel="noreferrer"><button className="primario">Abrir en Drive</button></a>
                : <button className="primario" disabled={guardandoRes.cargando} onClick={guardarReserva}>{guardandoRes.cargando ? "Guardando…" : "Guardar en Drive"}</button>}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
