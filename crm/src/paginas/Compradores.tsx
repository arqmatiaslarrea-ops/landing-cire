import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { EMBUDOS, PROXIMO_HITO, supabase, waLink, traerTodo } from "../config";
import { puedeOperar, useYo } from "../main";
import Descartar from "../componentes/Descartar";

// Compradores interesados que dejan sus datos en las campañas, agrupados por inmueble en venta.
type Lead = any;
const ETAPAS = EMBUDOS.find((e) => e.id === "compradores")!.etapas;
const listo = (l: Lead) => /listo/i.test(l.etapa_compra || "");
const capitalPropio = (l: Lead) => /listo/i.test(l.capital || "");
const quiereVisita = (l: Lead) => /visita/i.test(l.interes_visita || "");

// Segmento y secuencia propuesta según lo que contestó en el formulario
function segmento(l: Lead): { id: string; nombre: string; color: string } {
  if (listo(l) && capitalPropio(l)) return { id: "cierre", nombre: "Listo y con capital", color: "seg-cierre" };
  if (/financiar el 100/i.test(l.capital || "")) return { id: "financia100", nombre: "Necesita financiar todo", color: "seg-frio" };
  if (/financiar/i.test(l.capital || "")) return { id: "financia", nombre: "Financia una parte", color: "seg-tibio" };
  if (/averiguando|más adelante/i.test(l.etapa_compra || "")) return { id: "nutrir", nombre: "Averiguando", color: "seg-frio" };
  return { id: "activo", nombre: "Buscando activamente", color: "seg-tibio" };
}
// Regla de Mati (14/12/2026): a compradores nunca les anticipamos ni hacemos llamadas, y no prometemos turnos.
// El primer WhatsApp ofrece la ficha (firma Juan, asistente de CIRE); la ficha se manda cuando responde.
function secuencia(l: Lead, inmueble: string, ficha?: string | null): { dia: string; canal: string; texto: string }[] {
  const n = (l.nombre || "").split(" ")[0];
  const s = segmento(l).id;
  const primero = { dia: "Hoy, en menos de 5 min", canal: "WhatsApp", texto: `Hola ${n}, ¿cómo estás? Me presento: soy Juan, asistente de CIRE. Quería saber si pudiste ver la ficha de ${inmueble} que consultaste. Aprovecho y te comento que viene teniendo buena cantidad de vistas. ¿Pudiste ver la ficha o querés que te la pase?` };
  const laFicha = ficha ? `Acá tenés la ficha de ${inmueble}: ${ficha}` : `Te paso la ficha de ${inmueble}.`;
  const respuesta = (pregunta: string) => ({ dia: "Cuando responde", canal: "WhatsApp", texto: `${laFicha}\n${pregunta}` });
  const visita = "Decime qué día y horario te sirven y lo coordinamos.";
  if (s === "cierre") return [
    primero,
    respuesta(`¿Te gustaría verla ${quiereVisita(l) ? "esta semana" : "en los próximos días"}? ${visita}`),
    { dia: "Día 2, si no respondió", canal: "WhatsApp", texto: `${n}, te dejo la ficha de ${inmueble} por si no llegaste a verla${ficha ? `: ${ficha}` : "."}\nSi te interesa verla, ${visita.charAt(0).toLowerCase() + visita.slice(1)}` },
    { dia: "Después de la visita", canal: "WhatsApp", texto: `¿Qué te pareció ${inmueble}? Si te cerró, armamos la oferta y se la presentamos al propietario.` },
  ];
  if (s === "financia" || s === "financia100") return [
    primero,
    respuesta("Para orientarte: ¿cómo pensás hacer la compra, con ahorros, vendiendo otra propiedad o con crédito?"),
    { dia: "Día 3, si no respondió", canal: "WhatsApp", texto: `${n}, ¿pudiste ver la ficha de ${inmueble}? Si ya tenés resuelta la forma de pago y te interesa verla, ${visita.charAt(0).toLowerCase() + visita.slice(1)}` },
    { dia: "Día 10", canal: "WhatsApp", texto: `${n}, ¿cómo vas con la búsqueda? Si querés ver ${inmueble}, ${visita.charAt(0).toLowerCase() + visita.slice(1)}` },
  ];
  if (s === "nutrir") return [
    primero,
    respuesta("¿Qué estás buscando exactamente: zona, ambientes y presupuesto?"),
    { dia: "Día 7", canal: "WhatsApp", texto: `${n}, ¿seguís buscando? Si me contás zona, ambientes y presupuesto, te aviso cuando tengamos algo que encaje.` },
    { dia: "Día 21", canal: "WhatsApp", texto: `${n}, ¿cómo va la búsqueda? Si querés, te mantengo al tanto de lo que entre en la zona.` },
  ];
  return [
    primero,
    respuesta(`¿Te gustaría verla? ${visita}`),
    { dia: "Día 3, si no respondió", canal: "WhatsApp", texto: `${n}, ¿pudiste ver la ficha de ${inmueble}? Si te interesa verla, ${visita.charAt(0).toLowerCase() + visita.slice(1)}` },
    { dia: "Día 7", canal: "WhatsApp", texto: `${n}, ¿la seguís considerando? Si no es lo que buscás, contame qué necesitás y te aviso cuando tengamos algo que encaje.` },
  ];
}

const nombrePropio = (n?: string | null) => (n || "").trim().toLowerCase().replace(/(^|\s)(\p{L})/gu, (_, a, b) => a + b.toUpperCase());
const oracion = (t: string) => { const x = t.trim(); return x.charAt(0).toUpperCase() + x.slice(1); };
const cuando = (s: string) => { const d = Math.floor((Date.now() - +new Date(s)) / 864e5); return d <= 0 ? "hoy" : d === 1 ? "ayer" : d < 30 ? `hace ${d} días` : new Date(s).toLocaleDateString("es-AR"); };

export default function Compradores() {
  const yo = useYo();
  const opera = puedeOperar(yo, "inmobiliaria");
  const [inm, setInm] = useState<any[]>([]);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [rels, setRels] = useState<Record<string, any>>({});
  const [sel, setSel] = useState<string>("");
  const [filtro, setFiltro] = useState<"todos" | "cierre" | "sin_tocar" | "descartados">("todos");
  const [abierto, setAbierto] = useState<Lead | null>(null);
  const [limite, setLimite] = useState(24);
  const [editando, setEditando] = useState<any | null>(null);
  // Los inmuebles vendidos, reservados o dados de baja quedan archivados: no se mezclan con lo que está a la venta
  const [verArchivados, setVerArchivados] = useState(false);
  const [usuarios, setUsuarios] = useState<any[]>([]);

  const cargar = async () => {
    const [i, l] = await Promise.all([
      supabase.from("crm_inmuebles_venta").select("*").order("orden"),
      traerTodo(() => supabase.from("crm_leads_meta").select("*").order("creado", { ascending: false })),
    ]);
    setInm(i.data || []); setLeads(l.data || []);
    supabase.from("crm_usuarios").select("clave,nombre,whatsapp,unidades").then(({ data }) => setUsuarios(data || []));
    const ids = [...new Set((l.data || []).map((x: any) => x.relation_id).filter(Boolean))];
    const mapa: Record<string, any> = {};
    for (let k = 0; k < ids.length; k += 300) {
      const { data } = await supabase.from("crm_relations").select("id,etapa,estado,updated_at").in("id", ids.slice(k, k + 300));
      (data || []).forEach((r: any) => { mapa[r.id] = r; });
    }
    setRels(mapa);
  };
  useEffect(() => { cargar(); }, []);

  const enVenta = inm.filter((i) => i.estado === "activo");
  const archivados = inm.filter((i) => i.estado !== "activo");
  const enVista = verArchivados ? archivados : enVenta;
  const slugsVista = new Set(enVista.map((i) => i.slug));
  const stats = (slug?: string) => {
    const ls = leads.filter((l) => (slug ? l.inmueble === slug : slugsVista.has(l.inmueble)));
    const activos = ls.filter((l) => rels[l.relation_id]?.estado !== "descartado");
    return {
      total: ls.length, activos: activos.length,
      semana: ls.filter((l) => Date.now() - +new Date(l.creado) < 7 * 864e5).length,
      cierre: activos.filter((l) => segmento(l).id === "cierre").length,
      visita: activos.filter(quiereVisita).length,
      sinTocar: activos.filter((l) => (rels[l.relation_id]?.etapa || "nuevo") === "nuevo").length,
    };
  };
  const nombreInm = (slug: string) => inm.find((i) => i.slug === slug)?.nombre || slug;
  const fichaInm = (slug: string) => { const i = inm.find((x) => x.slug === slug); return i?.link_ficha || i?.link_fotos || null; };
  useEffect(() => setLimite(24), [sel, filtro]);
  const vis = useMemo(() => leads.filter((l) => {
    const r = rels[l.relation_id];
    if (sel ? l.inmueble !== sel : !slugsVista.has(l.inmueble)) return false;
    if (filtro === "descartados") return r?.estado === "descartado";
    if (r?.estado === "descartado") return false;
    if (filtro === "cierre") return segmento(l).id === "cierre";
    if (filtro === "sin_tocar") return (r?.etapa || "nuevo") === "nuevo";
    return true;
  }), [leads, rels, sel, filtro, verArchivados, inm]);

  const moverEtapa = async (l: Lead, etapa: string) => {
    setRels((m) => ({ ...m, [l.relation_id]: { ...m[l.relation_id], etapa } }));
    await supabase.from("crm_relations").update({ etapa, updated_at: new Date().toISOString() }).eq("id", l.relation_id);
    await supabase.from("crm_activities").insert({ contact_id: l.contact_id, unidad: "inmobiliaria", tipo: "cambio_etapa", detalle: { embudo: "compradores", etapa } });
  };
  const registrarWa = async (l: Lead, texto: string) => {
    await supabase.from("crm_activities").insert({ contact_id: l.contact_id, unidad: "inmobiliaria", tipo: "whatsapp", detalle: { resultado: "Mensaje a comprador", texto } });
    if ((rels[l.relation_id]?.etapa || "nuevo") === "nuevo") moverEtapa(l, "contactado");
  };
  const g = stats();
  const actual = inm.find((i) => i.slug === sel);
  const faltanFicha = (i: any) => {
    if (!i) return [];
    const f: string[] = [];
    if (i.estado === "activo" && !i.precio_usd) f.push("precio");
    if (i.estado === "activo" && !i.link_fotos && !i.link_ficha) f.push("fotos o ficha");
    if (!usuarios.find((u) => u.clave === (i.atiende || "juan_buceta"))?.whatsapp) f.push("WhatsApp de quien atiende");
    return f;
  };
  const guardarFicha = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const t = (k: string) => String(f.get(k) || "").trim() || null;
    const n = (k: string) => { const v = Number(String(f.get(k) || "").replace(/\./g, "").replace(",", ".")); return Number.isFinite(v) && v > 0 ? v : null; };
    const { error } = await supabase.from("crm_inmuebles_venta").update({
      estado: t("estado") || "activo", ambientes: t("ambientes"), m2_totales: n("m2_totales"), precio_usd: n("precio_usd"), expensas_ars: n("expensas_ars"),
      destacados: t("destacados"), link_fotos: t("link_fotos"), link_video: t("link_video"), link_ficha: t("link_ficha"), atiende: t("atiende") || "juan_buceta",
    }).eq("slug", editando.slug);
    if (error) return alert("No se pudo guardar: " + error.message);
    const tel = t("whatsapp_atiende"); const quien = t("atiende") || "juan_buceta";
    if (tel !== (usuarios.find((u) => u.clave === quien)?.whatsapp || null)) {
      const r = await supabase.from("crm_usuarios").update({ whatsapp: tel }).eq("clave", quien);
      if (r.error) alert("La ficha se guardó, pero el WhatsApp solo lo puede cambiar un admin.");
    }
    setEditando(null); cargar();
  };

  return (
    <>
      <div className="compr-hero">
        <div>
          <span className="compr-marca">CIRE Inmobiliaria</span>
          <h1>Compradores interesados</h1>
          <p>Cada persona que dejó sus datos en una campaña, agrupada por el inmueble que consultó. Los nuevos entran solos desde los formularios de Meta.</p>
        </div>
        <div className="compr-hero-num">
          <div><b>{g.activos}</b><span>consultas activas</span></div>
          <div><b>{g.cierre}</b><span>listos y con capital</span></div>
          <div><b className={g.sinTocar ? "naranja" : ""}>{g.sinTocar}</b><span>consultas sin contactar</span></div>
          <div><b>{g.semana}</b><span>nuevos esta semana</span></div>
        </div>
      </div>

      <div className="compr-inmuebles">
        <button className={`compr-inm ${!sel ? "activo" : ""}`} onClick={() => setSel("")}>
          <span className="compr-inm-nombre">{verArchivados ? "Todos los archivados" : "Todos en venta"}</span><span className="compr-inm-num">{g.activos}</span><span className="sub chico">{enVista.length} inmuebles</span>
        </button>
        {enVista.map((i) => {
          const s = stats(i.slug);
          return (
            <button key={i.slug} className={`compr-inm ${sel === i.slug ? "activo" : ""}`} onClick={() => setSel(i.slug)}>
              <span className="compr-inm-nombre">{i.nombre}{i.estado !== "activo" && <small className="compr-estado"> · {i.estado === "baja" ? "dado de baja" : i.estado}</small>}</span>
              <span className="compr-inm-num">{s.activos}</span>
              <span className="sub chico">{i.barrio}{i.descripcion ? ` · ${i.descripcion}` : ""}</span>
              <span className="compr-calidad" title="Listos y con capital / quieren visitar / sin contactar">
                <i className="seg-cierre" style={{ flex: s.cierre || 0.0001 }} /><i className="seg-tibio" style={{ flex: Math.max(s.activos - s.cierre, 0) || 0.0001 }} />
              </span>
              <span className="chico">{s.cierre} listos · {s.visita} quieren visitar · <b className={s.sinTocar ? "naranja" : ""}>{s.sinTocar} sin tocar</b></span>
            </button>
          );
        })}
      </div>

      {archivados.length > 0 && (
        <div className="fila" style={{ margin: "6px 0 10px" }}>
          <button className="chico" onClick={() => { setVerArchivados(!verArchivados); setSel(""); }}>
            {verArchivados ? `← Volver a lo que está en venta (${enVenta.length})` : `Ver archivados: vendidos o dados de baja (${archivados.length})`}
          </button>
          {verArchivados && <span className="sub chico">Sus compradores siguen siendo una base para ofrecerles lo que está en venta.</span>}
        </div>
      )}

      {actual && actual.estado === "activo" && (
        <div className={`compr-ficha ${faltanFicha(actual).length ? "falta" : ""}`}>
          <div>
            <b>Ficha de {actual.nombre} para los mails automáticos</b>
            <span className="sub chico">{faltanFicha(actual).length ? `Falta: ${faltanFicha(actual).join(", ")}. Hasta completarla, los mails de este inmueble quedan frenados para revisión.` : `Completa. Los mails derivan al WhatsApp de ${usuarios.find((u) => u.clave === (actual.atiende || "juan_buceta"))?.nombre || "Juan Buceta"}.`}</span>
          </div>
          {opera && <button className="chico" onClick={() => setEditando(actual)}>Editar ficha</button>}
        </div>
      )}

      <div className="filtros">
        <div className="segmentos">
          {([["todos", "Todos"], ["cierre", "Listos y con capital"], ["sin_tocar", "Sin contactar"], ["descartados", "Descartados"]] as const).map(([k, v]) => <button key={k} className={filtro === k ? "activo" : ""} onClick={() => setFiltro(k)}>{v}</button>)}
        </div>
        <span className="sub">{vis.length} compradores{sel ? ` en ${nombreInm(sel)}` : ""}</span>
      </div>

      <div className="compr-lista">
        {vis.slice(0, limite).map((l) => {
          const r = rels[l.relation_id] || {}; const seg = segmento(l); const etapa = r.etapa || "nuevo";
          const primer = secuencia(l, nombreInm(l.inmueble), fichaInm(l.inmueble))[0];
          // De un inmueble archivado no se ofrece la ficha ni la secuencia (24/12/2026)
          const enVentaHoy = inm.find((x) => x.slug === l.inmueble)?.estado === "activo";
          const wa = enVentaHoy ? waLink(l.telefono, primer.texto) : null;
          return (
            <div key={l.lead_id} className="compr-card">
              <div className="compr-card-cab">
                <div>
                  <Link to={`/contactos/${l.contact_id}`} className="item-nombre">{nombrePropio(l.nombre) || "Sin nombre"}</Link>
                  <div className="sub chico" title={l.anuncio || ""}>{nombreInm(l.inmueble)} · {cuando(l.creado)}</div>
                </div>
                <span className={`compr-seg ${seg.color}`}>{seg.nombre}</span>
              </div>
              <div className="carta-meta">
                {[l.etapa_compra, l.capital, l.interes_visita].filter(Boolean).map((t) => <span key={t} className="chip">{oracion(t!)}</span>)}
              </div>
              <div className="compr-hito"><b>Próximo hito:</b> {PROXIMO_HITO.compradores[etapa] || "Cerrado"}</div>
              {opera && r.estado !== "descartado" && (
                <div className="compr-acc">
                  {wa && <a href={wa} target="_blank" rel="noreferrer" className="boton chico primario" onClick={() => registrarWa(l, primer.texto)}>WhatsApp</a>}
                  <select className="chico" value={etapa} onChange={(e) => moverEtapa(l, e.target.value)} aria-label="Etapa">
                    {ETAPAS.filter((e) => e.id !== "descartado").map((e) => <option key={e.id} value={e.id}>{e.nombre}</option>)}
                  </select>
                  {enVentaHoy && <button className="chico" onClick={() => setAbierto(l)}>Secuencia</button>}
                  {!enVentaHoy && <span className="sub chico">Ya no está en venta: no se le manda la ficha</span>}
                  <Descartar relationId={l.relation_id} nombre={(l.nombre || "").split(" ")[0]} alCambiar={cargar} />
                </div>
              )}
              {r.estado === "descartado" && <div style={{ marginTop: 6 }}><Descartar relationId={l.relation_id} descartado alCambiar={cargar} /></div>}
            </div>
          );
        })}
        {!vis.length && <p className="sub">No hay compradores con este filtro.</p>}
        {vis.length > limite && <button className="ver-mas compr-mas" onClick={() => setLimite(limite + 48)}>Ver {Math.min(48, vis.length - limite)} más · quedan {vis.length - limite}</button>}
      </div>

      {editando && (
        <div className="modal-fondo" onClick={() => setEditando(null)}>
          <form className="modal" onClick={(e) => e.stopPropagation()} onSubmit={guardarFicha}>
            <div className="modal-cab"><h2>Ficha de {editando.nombre}</h2><button type="button" className="icono" onClick={() => setEditando(null)} aria-label="Cerrar">✕</button></div>
            <p className="sub chico">Esto es lo que reciben por mail los compradores que vieron el anuncio. Sin datos del vendedor ni dirección exacta.</p>
            <div className="grilla-2">
              <label className="campo chico">Estado<select name="estado" defaultValue={editando.estado || "activo"}><option value="activo">Activo</option><option value="reservado">Reservado</option><option value="vendido">Vendido</option><option value="baja">Dado de baja</option></select></label>
              <label className="campo chico">Ambientes<input name="ambientes" defaultValue={editando.ambientes || editando.descripcion || ""} placeholder="3 ambientes, 1 baño, balcón" /></label>
              <label className="campo chico">Metros totales<input name="m2_totales" inputMode="decimal" defaultValue={editando.m2_totales || ""} /></label>
              <label className="campo chico">Precio (USD)<input name="precio_usd" inputMode="numeric" defaultValue={editando.precio_usd || ""} /></label>
              <label className="campo chico">Expensas (ARS)<input name="expensas_ars" inputMode="numeric" defaultValue={editando.expensas_ars || ""} /></label>
              <label className="campo chico">Atiende
                <select name="atiende" defaultValue={editando.atiende || "juan_buceta"}>{usuarios.filter((u) => (u.unidades || []).includes("inmobiliaria") || u.clave === "juan_buceta").map((u) => <option key={u.clave} value={u.clave}>{u.nombre}</option>)}</select></label>
            </div>
            <label className="campo chico">WhatsApp de quien atiende (con código de área)<input name="whatsapp_atiende" inputMode="tel" defaultValue={usuarios.find((u) => u.clave === (editando.atiende || "juan_buceta"))?.whatsapp || ""} placeholder="11 1234 5678" /></label>
            <label className="campo chico">Lo mejor de la propiedad (2 o 3 líneas)<textarea name="destacados" rows={3} defaultValue={editando.destacados || ""} placeholder="A 2 cuadras del subte A, luminoso, para entrar a vivir" /></label>
            <label className="campo chico">Link a fotos<input name="link_fotos" type="url" defaultValue={editando.link_fotos || ""} /></label>
            <label className="campo chico">Link al video<input name="link_video" type="url" defaultValue={editando.link_video || ""} /></label>
            <label className="campo chico">Ficha completa (portal o web)<input name="link_ficha" type="url" defaultValue={editando.link_ficha || ""} /></label>
            <div className="fila" style={{ justifyContent: "flex-end", marginTop: 10 }}><button type="button" onClick={() => setEditando(null)}>Cancelar</button><button className="primario">Guardar</button></div>
          </form>
        </div>
      )}

      {abierto && (
        <div className="modal-fondo" onClick={() => setAbierto(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-cab"><h2>Secuencia para {(abierto.nombre || "").split(" ")[0]}</h2><button className="icono" onClick={() => setAbierto(null)} aria-label="Cerrar">✕</button></div>
            <p className="sub chico">Propuesta según lo que contestó en el formulario: <b>{segmento(abierto).nombre}</b>. Cada mensaje se manda desde tu WhatsApp y queda registrado.</p>
            {secuencia(abierto, nombreInm(abierto.inmueble), fichaInm(abierto.inmueble)).map((p, i) => {
              const wa = p.canal === "WhatsApp" ? waLink(abierto.telefono, p.texto) : null;
              return (
                <div key={i} className="item">
                  <div className="item-txt"><span className="item-nombre">{p.dia} · {p.canal}</span><small>{p.texto}</small></div>
                  <div className="item-acc">{wa && <a href={wa} target="_blank" rel="noreferrer" onClick={() => registrarWa(abierto, p.texto)}><button className="chico">Enviar</button></a>}{p.canal === "Llamada" && abierto.telefono && <a href={`tel:${abierto.telefono}`}><button className="chico">Llamar</button></a>}</div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </>
  );
}
