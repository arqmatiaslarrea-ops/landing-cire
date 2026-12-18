import Descartar from "../componentes/Descartar";
import Inmueble from "../componentes/Inmueble";
import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { EMBUDOS, PERFILES, PROXIMO_HITO, UNIDADES, etiqueta, fecha, supabase, waLink, type Perfil, type Unidad } from "../config";
import { puedeOperar, useMarca, useYo } from "../main";
import Registro from "../componentes/Registro";
import Descubrimiento from "../componentes/Descubrimiento";
import Temperatura, { hace } from "../componentes/Temperatura";
import AccionesSugeridas from "../componentes/ficha/AccionesSugeridas";
import Visitas, { type VisitasRef } from "../componentes/ficha/Visitas";
import OfertasNegociacion, { type OfertasRef } from "../componentes/ficha/OfertasNegociacion";
import BuscarInmobiliaria from "../componentes/ficha/BuscarInmobiliaria";
import Seguimiento from "../componentes/ficha/Seguimiento";
import Archivos from "../componentes/ficha/Archivos";
import ResponderWhatsApp from "../componentes/ficha/ResponderWhatsApp";
import { loaccDe, NOMBRE_LOACC } from "../componentes/ficha/acciones";
import type { Accion } from "../componentes/ficha/acciones";
import ProximoPaso from "../componentes/ProximoPaso";
import RegistrarSonda from "../componentes/RegistrarSonda";
import GuionesAvatar from "../componentes/ficha/GuionesAvatar";
import { AVATARES, AVATARES_INVERSOR, CARRILES, exigeProximoPaso, totalToques, type Avatar, type AvatarInversor, type Carril } from "../captacion";

// Datos que trajo el formulario o la planilla vieja, con nombres legibles. Lo que ya está en el bloque Inmueble no se repite.
const EN_INMUEBLE = new Set(["direccion", "barrio", "tamanio_m2", "precio_pretendido", "tipo_propiedad", "ambientes", "situacion", "urgencia", "titularidad", "cantidad_duenos", "acuerdo_duenos", "avanza_30_45", "restriccion_tiempo", "afectaciones", "publicada", "link_publicacion", "calificacion", "calificacion_motivos", "codigo_ref", "angulo", "fuente_datos"]);
const NOMBRES_DATO: Record<string, string> = { paga_expensas: "Paga expensas", info_adicional: "Info adicional", expectativa_precio: "Expectativa de precio", capital: "Capital disponible", experiencia: "Experiencia", zonas: "Zonas de interés", ticket: "Ticket" };
const vacio = (v: unknown) => v === null || v === undefined || v === "" || /^(no especificado|null|undefined|-)$/i.test(String(v).trim());
function datosPerfil(perfil: string, datos: Record<string, unknown> | null) {
  return Object.entries(datos || {})
    .filter(([k, v]) => !vacio(v) && !/^consent/i.test(k) && !(perfil === "vendedor_motivado" && EN_INMUEBLE.has(k)))
    .map(([k, v]) => [NOMBRES_DATO[k] || etiqueta(k).replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase()), v === true || v === "true" ? "Sí" : v === false || v === "false" ? "No" : String(v)] as [string, string]);
}
const persona = (clave?: string | null) => (!clave ? "—" : clave === "sistema" ? "Sistema" : clave.split(/[_.\s]/).map((x) => x.charAt(0).toUpperCase() + x.slice(1)).join(" "));
// Qué perfil de datos le corresponde a cada embudo: la ficha muestra primero los de la oportunidad abierta.
const PERFIL_DE_EMBUDO: Record<string, string> = { vendedores_motivados: "vendedor_motivado", compradores: "comprador", inversores: "inversor", inmobiliarias: "inmobiliaria", clientes_ranka: "inmobiliaria" };
const LOACC_ORDEN = ["L", "O", "A", "C1", "C2"];
const num = (v: unknown) => { const n = Number(String(v ?? "").replace(/[^\d.,]/g, "").replace(/\./g, "").replace(",", ".")); return Number.isFinite(n) && n > 0 ? n : null; };

export default function Ficha() {
  const { id } = useParams();
  const [params, setParams] = useSearchParams();
  const navegar = useNavigate();
  const yo = useYo();
  const [c, setC] = useState<any>(null);
  const [perfiles, setPerfiles] = useState<any[]>([]);
  const [rels, setRels] = useState<any[]>([]);
  const [acts, setActs] = useState<any[]>([]);
  const [mensajes, setMensajes] = useState<any[]>([]);
  const [nota, setNota] = useState("");
  const [tareas, setTareas] = useState<any[]>([]);
  const [desc, setDesc] = useState<any[]>([]);
  const [vista, setVista] = useState<Record<string, any>>({});
  const [modal, setModal] = useState<"" | "registro" | "descubrimiento" | "sonda">("");
  const [sla, setSla] = useState<Record<string, any>>({});
  const [moverA, setMoverA] = useState<string | null>(null); // etapa elegida que espera el próximo paso
  const [propsC, setPropsC] = useState<any[]>([]);
  const [verTodoHolding, setVerTodoHolding] = useState(false);
  const [nuevoPerfil, setNuevoPerfil] = useState("");
  const [descartarN, setDescartarN] = useState(0);
  const [verImportados, setVerImportados] = useState(false);
  const [anuncios, setAnuncios] = useState<any[]>([]); // formularios de Meta que completó (uno por campaña)
  const [inmuebles, setInmuebles] = useState<any[]>([]);
  const ofertasRef = useRef<OfertasRef>(null);
  const visitasRef = useRef<VisitasRef>(null);

  const cargar = async () => {
    const [a, b, r, x, t, d, v, m] = await Promise.all([
      supabase.from("crm_contacts").select("*").eq("id", id).single(),
      supabase.from("crm_contact_profiles").select("*").eq("contact_id", id),
      supabase.from("crm_relations").select("*").eq("contact_id", id).order("created_at"),
      supabase.from("crm_activities").select("*").eq("contact_id", id).order("created_at", { ascending: false }),
      supabase.from("crm_tareas").select("*").eq("contact_id", id).eq("hecha", false).order("vence"),
      supabase.from("crm_descubrimientos").select("*").eq("contact_id", id).order("created_at", { ascending: false }),
      supabase.from("crm_vista_relaciones").select("id,temperatura,loacc_registrado").eq("contact_id", id),
      supabase.from("crm_mensajes").select("*").eq("contact_id", id).order("created_at", { ascending: false }).limit(200),
    ]);
    supabase.from("crm_propiedades").select("id,direccion,barrio,etapa_loacc,estrategia").eq("vendedor_contact_id", id).then(({ data }) => setPropsC(data || []));
    supabase.from("crm_vista_sla").select("relation_id,vence,vencida,sale_cuando").eq("contact_id", id).then(({ data }) => setSla(Object.fromEntries((data || []).map((z: any) => [z.relation_id, z]))));
    supabase.from("crm_leads_meta").select("lead_id,inmueble,anuncio,conjunto,creado,etapa_compra,capital,interes_visita").eq("contact_id", id).order("creado", { ascending: false }).then(async ({ data }) => {
      setAnuncios(data || []);
      const slugs = [...new Set((data || []).map((l: any) => l.inmueble).filter(Boolean))];
      if (slugs.length) setInmuebles((await supabase.from("crm_inmuebles_venta").select("*").in("slug", slugs)).data || []);
    });
    setTareas(t.data || []); setDesc(d.data || []); setMensajes(m.data || []);
    setVista(Object.fromEntries((v.data || []).map((z: any) => [z.id, z])));
    setC(a.data); setPerfiles(b.data || []); setRels(r.data || []); setActs(x.data || []);
  };
  useEffect(() => { cargar(); }, [id]);

  // Oportunidad en foco: la que viene del kanban (?rel=), si no la mía más reciente y abierta.
  const rel = useMemo(() => {
    const pedida = rels.find((r) => r.id === params.get("rel"));
    if (pedida) return pedida;
    const orden = [...rels].sort((x, y) => Number(y.estado !== "descartado") - Number(x.estado !== "descartado") || Number(puedeOperar(yo, y.unidad)) - Number(puedeOperar(yo, x.unidad)) || +new Date(y.updated_at || y.created_at) - +new Date(x.updated_at || x.created_at));
    return orden[0] || null;
  }, [rels, params]);
  useMarca(rel && String(rel.unidad).startsWith("ranka") ? "ranka" : null);

  if (!c) return <div className="cargando">Cargando…</div>;

  const puede = rel ? puedeOperar(yo, rel.unidad) : true;
  const emb = rel ? EMBUDOS.find((e) => e.id === rel.embudo) : null;
  const elegirRel = (rid: string) => setParams({ rel: rid }, { replace: true });
  const deLaUnidad = (a: any) => verTodoHolding || !rel || !a.unidad || a.unidad === rel.unidad;
  const vendedor = perfiles.find((p) => p.perfil === "vendedor_motivado")?.datos || null;
  const esVendedor = rel?.embudo === "vendedores_motivados" || (!rel && !!vendedor);
  const perfilFoco = rel ? PERFIL_DE_EMBUDO[rel.embudo] : null;
  const perfilesFoco = perfiles.filter((p) => !perfilFoco || p.perfil === perfilFoco);
  const perfilesOtros = perfiles.filter((p) => perfilFoco && p.perfil !== perfilFoco);
  const loacc = rel ? loaccDe(rel.embudo, rel.etapa, vista[rel.id]?.loacc_registrado) : null;

  const actualizarRel = async (cambios: any) => {
    if (!rel) return;
    const { error } = await supabase.from("crm_relations").update({ ...cambios, updated_at: new Date().toISOString() }).eq("id", rel.id);
    if (error) return alert("No tenés permiso para operar esta unidad.");
    if (cambios.etapa) await supabase.from("crm_activities").insert({ contact_id: id, unidad: rel.unidad, tipo: "cambio_etapa", autor: yo.clave, detalle: { de: rel.etapa, a: cambios.etapa, embudo: rel.embudo } });
    cargar();
  };
  const agregarNota = async () => {
    if (!nota.trim()) return;
    const { error } = await supabase.from("crm_activities").insert({ contact_id: id, unidad: rel?.unidad || null, tipo: "nota", autor: yo.clave, detalle: { texto: nota.trim(), relation_id: rel?.id || null } });
    if (error) return alert("No tenés permiso para cargar notas en esa unidad.");
    setNota(""); cargar();
  };
  const crearPropiedad = async () => {
    const p = vendedor || {};
    let direccion = p.direccion as string | undefined;
    if (vacio(direccion)) { document.getElementById("inmueble")?.scrollIntoView({ behavior: "smooth" }); return alert("Completá primero la calle y altura en el bloque Inmueble."); }
    const { data, error } = await supabase.from("crm_propiedades").insert({
      direccion, barrio: p.barrio || c.barrio || null, situacion: p.situacion || null, tipo: p.tipo_propiedad || null,
      m2_cubiertos: num(p.tamanio_m2), precio_pedido_usd: num(p.precio_pretendido), vendedor_contact_id: id, responsable: yo.clave, prospecto_por: yo.clave, etapa_loacc: "L",
    }).select("id").single();
    if (error) return alert("No se pudo crear la propiedad: " + error.message);
    navegar(`/propiedades/${data.id}`);
  };
  const abrirAccion = (que: NonNullable<Accion["abrir"]>) => {
    if (que === "registro") setModal("registro");
    if (que === "descubrimiento") setModal("descubrimiento");
    if (que === "propiedad") crearPropiedad();
    if (que === "descartar") setDescartarN((n) => n + 1);
    if (que === "sonda") setModal("sonda");
    if (que === "visita") visitasRef.current?.nueva();
    if (que === "oferta") { ofertasRef.current?.nueva(); setTimeout(() => document.getElementById("ofertas")?.scrollIntoView({ behavior: "smooth", block: "start" }), 50); }
  };
  const sumarPerfil = async () => {
    if (!nuevoPerfil) return;
    await supabase.from("crm_contact_profiles").insert({ contact_id: id, perfil: nuevoPerfil });
    setNuevoPerfil(""); cargar();
  };
  const sumarUnidad = async (embudoId: string) => {
    const e = EMBUDOS.find((x) => x.id === embudoId)!;
    const { data, error } = await supabase.from("crm_relations").insert({ contact_id: id, unidad: e.unidad, embudo: e.id, responsable: yo.clave, origen: "cruce entre unidades" }).select("id").single();
    if (error) return alert("No tenés permiso para abrir oportunidades en esa unidad.");
    await supabase.from("crm_activities").insert({ contact_id: id, unidad: e.unidad, tipo: "cruce_unidad", autor: yo.clave, detalle: { embudo: e.id } });
    await cargar(); elegirRel(data.id);
  };

  const primerNombre = c.nombre.split(" ")[0];
  const wa = waLink(c.telefono, `Hola ${primerNombre}, ¿cómo estás?`);
  const embudosLibres = EMBUDOS.filter((e) => !rels.some((r) => r.embudo === e.id) && puedeOperar(yo, e.unidad));
  const notas = acts.filter((a) => a.tipo === "nota" && deLaUnidad(a));
  const importados = acts.filter((a) => a.tipo === "importado").length;
  const primerImport = acts.find((a) => a.tipo === "importado")?.id;
  // Historial: gestiones + mensajes de WhatsApp, del más nuevo al más viejo
  const historial: any[] = [
    ...acts.filter((a) => a.tipo !== "nota" && deLaUnidad(a) && (verImportados || a.tipo !== "importado" || a.id === primerImport)).map((a) => ({ k: "a", t: a.created_at, a })),
    ...mensajes.map((m) => ({ k: "m", t: m.created_at, m })),
  ].sort((x, y) => +new Date(y.t) - +new Date(x.t));
  // Inmuebles por los que consultó en campañas: el del último anuncio primero
  const porInmueble = [...new Set(anuncios.map((l) => l.inmueble).filter(Boolean))].map((slug) => {
    const ls = anuncios.filter((l) => l.inmueble === slug);
    const i = inmuebles.find((x) => x.slug === slug);
    return { slug, i, nombre: i?.nombre || slug, ultimo: ls[0], anuncios: [...new Set(ls.map((l) => l.anuncio).filter((a) => a && !/permission/i.test(a)))] };
  });
  const interes = porInmueble[0] || null;
  const fichaInm = (i: any) => [i?.barrio, i?.ambientes || i?.descripcion, i?.m2_totales ? `${i.m2_totales} m²` : "", i?.precio_usd ? `USD ${Number(i.precio_usd).toLocaleString("es-AR")}` : ""].filter(Boolean).join(" · ");
  const tareasFoco = tareas.filter((t) => !rel || !t.relation_id || t.relation_id === rel.id || verTodoHolding);

  return (
    <>
      <div className="fila" style={{ justifyContent: "space-between" }}>
        <Link to={params.get("rel") && emb ? `/embudos?embudo=${emb.id}` : "/contactos"}>← {params.get("rel") && emb ? `Kanban · ${emb.nombre}` : "Contactos"}</Link>
      </div>

      {c.interno && <div className="aviso interno">Contacto interno: son datos propios cargados al probar los formularios. No es un lead y no cuenta en métricas.</div>}

      <header className="ficha-cab">
        <div>
          <div className="ficha-nombre-fila">
            <h1 className="ficha-nombre">{c.nombre}</h1>
            {porInmueble.map((p, k) => (
              <span key={p.slug} className={`chip-inmueble ${k === 0 ? "ultimo" : ""}`} title={`${p.anuncios.join(" · ") || "Formulario de Meta"} · ${fecha(p.ultimo.creado)}`}>{p.nombre}</span>
            ))}
            {porInmueble.length > 1 && <span className="sub chico">consultó {porInmueble.length} propiedades</span>}
          </div>
          <p className="sub" style={{ margin: "4px 0 0" }}>{perfiles.map((p) => <span key={p.perfil} className={`chip ${p.perfil}`}>{PERFILES[p.perfil as Perfil]}</span>)} Alta {fecha(c.created_at)}{rel?.origen ? ` · entró por ${rel.origen}` : ""}</p>
        </div>
        <div className="fila ficha-botones">
          {wa && <a href={wa} target="_blank" rel="noreferrer"><button>WhatsApp</button></a>}
          {c.telefono && <a href={`tel:${c.telefono}`}><button>Llamar</button></a>}
          {c.email && <a href={`mailto:${c.email}`}><button>Email</button></a>}
          {puede && rel && <button className="primario" onClick={() => setModal("registro")}>Registrar gestión</button>}
        </div>
      </header>

      {rels.length > 1 && (
        <nav className="oportunidades" aria-label="Oportunidades de este contacto">
          {rels.map((r) => (
            <button key={r.id} className={r.id === rel?.id ? "activo" : ""} onClick={() => elegirRel(r.id)}>
              {UNIDADES[r.unidad as Unidad]} · {EMBUDOS.find((e) => e.id === r.embudo)?.nombre || r.embudo}
              <small>{r.estado === "descartado" ? "descartada" : EMBUDOS.find((e) => e.id === r.embudo)?.etapas.find((x) => x.id === r.etapa)?.nombre}</small>
            </button>
          ))}
        </nav>
      )}

      {rel && (
        <section className="tarjeta estado-op">
          <div className="estado-cab">
            <div>
              <span className="sub">{UNIDADES[rel.unidad as Unidad]}</span>
              <h2 style={{ margin: "2px 0 0" }}>{emb?.nombre || rel.embudo} <Temperatura t={vista[rel.id]?.temperatura} /> {rel.semaforo && <span className={`chip sem-${rel.semaforo}`}>{rel.semaforo}</span>}</h2>
            </div>
            <div className="fila">
              <Link to={`/embudos?embudo=${rel.embudo}`} className="chico">Ver en el kanban</Link>
              {puede && <Descartar relationId={rel.id} embudo={rel.embudo} nombre={primerNombre} descartado={rel.estado === "descartado"} alCambiar={cargar} abrir={descartarN} />}
            </div>
          </div>
          {loacc && (
            <ol className="loacc" aria-label="Etapa LOACC">
              {LOACC_ORDEN.map((k) => <li key={k} className={k === loacc ? "actual" : LOACC_ORDEN.indexOf(k) < LOACC_ORDEN.indexOf(loacc) ? "hecho" : ""}><b>{k}</b> {NOMBRE_LOACC[k]}</li>)}
            </ol>
          )}
          <div className="estado-campos">
            <label className="campo chico">Etapa <span className="sub">(mueve la tarjeta en el kanban)</span>
              <select disabled={!puede} value={rel.etapa} onChange={(e) => {
                const et = e.target.value;
                if (["vendedores_motivados", "inversores"].includes(rel.embudo) && et === "nutricion") return setDescartarN((n) => n + 1); // nutrición se elige con su carril
                if (["vendedores_motivados", "inversores"].includes(rel.embudo) && et === "descartado") return setDescartarN((n) => n + 1); // descarte con motivo
                if (rel.embudo === "vendedores_motivados" && exigeProximoPaso(et)) return setMoverA(et);
                actualizarRel({ etapa: et, estado: ["descartado", "perdido"].includes(et) ? "descartado" : rel.estado === "descartado" ? "prospecto" : rel.estado });
              }}>
                {(emb?.etapas || [{ id: rel.etapa, nombre: rel.etapa }]).map((et) => <option key={et.id} value={et.id}>{et.nombre}</option>)}
              </select></label>
            <label className="campo chico">Relación
              <select disabled={!puede} value={rel.estado} onChange={(e) => actualizarRel({ estado: e.target.value })}>
                {["prospecto", "cliente_activo", "ex_cliente", "aliado", "descartado"].map((s) => <option key={s} value={s}>{etiqueta(s)}</option>)}
              </select></label>
            <div className="campo chico"><span>Responsable</span><strong>{persona(rel.responsable)}</strong></div>
            <div className="campo chico"><span>En esta etapa desde</span><strong>{hace(rel.etapa_desde || rel.created_at)}</strong></div>
            {sla[rel.id] && <div className="campo chico" title={sla[rel.id].sale_cuando || ""}><span>Tiempo máximo</span><strong className={sla[rel.id].vencida ? "alerta" : ""}>{sla[rel.id].vencida ? "Venció " : "Vence "}{new Date(sla[rel.id].vence).toLocaleString("es-AR", { weekday: "short", day: "numeric", month: "numeric", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })}</strong></div>}
            {rel.embudo === "vendedores_motivados" && (
              <label className="campo chico">Avatar
                <select disabled={!puede} value={rel.avatar || ""} title={rel.avatar_manual ? "Elegido a mano" : "Asignado por el formulario"} onChange={(e) => actualizarRel({ avatar: e.target.value || null, avatar_manual: true })}>
                  <option value="">Sin avatar (se define en el descubrimiento)</option>
                  {(Object.keys(AVATARES) as Avatar[]).map((a) => <option key={a} value={a}>{a} · {AVATARES[a].nombre}</option>)}
                </select></label>
            )}
            {rel.embudo === "inversores" && (
              <>
                <label className="campo chico">Avatar
                  <select disabled={!puede} value={rel.avatar || ""} title={rel.avatar_manual ? "Elegido a mano" : "Asignado por el formulario"} onChange={(e) => actualizarRel({ avatar: e.target.value || null, avatar_manual: true })}>
                    <option value="">Sin avatar (se define en la llamada)</option>
                    {(Object.keys(AVATARES_INVERSOR) as AvatarInversor[]).map((a) => <option key={a} value={a}>{a} · {AVATARES_INVERSOR[a].nombre}</option>)}
                  </select></label>
                <label className="campo chico">Semáforo <span className="sub">(confirmalo en la llamada)</span>
                  <select disabled={!puede} value={rel.semaforo || ""} onChange={(e) => actualizarRel({ semaforo: e.target.value || null })}>
                    <option value="">Sin calificar</option>
                    <option value="verde">Verde: a lista de espera</option>
                    <option value="amarillo">Amarillo: a nutrición</option>
                    <option value="rojo">Rojo: descartar</option>
                  </select></label>
              </>
            )}
            {rel.etapa === "nutricion" && rel.carril && <div className="campo chico"><span>Carril</span><strong>{CARRILES[rel.carril as Carril]?.nombre || rel.carril}{totalToques(rel.carril) ? ` · toque ${rel.toques_hechos} de ${totalToques(rel.carril)}` : ""}</strong></div>}
          </div>
          <div className="fila" style={{ marginTop: 8 }}>
            <input disabled={!puede} style={{ flex: 1 }} placeholder="Próximo paso (ej. llamar después de hablar con la hermana)" defaultValue={rel.proximo_paso || ""} key={rel.id + "p"} onBlur={(e) => e.target.value !== (rel.proximo_paso || "") && actualizarRel({ proximo_paso: e.target.value || null })} />
            <input disabled={!puede} type="date" key={rel.id + "f"} defaultValue={rel.proximo_paso_fecha?.slice(0, 10) || ""} onChange={(e) => actualizarRel({ proximo_paso_fecha: e.target.value || null })} />
          </div>
          {rel.embudo === "vendedores_motivados" && rel.estado !== "descartado" && exigeProximoPaso(rel.etapa) && !rel.proximo_paso_fecha && <p className="aviso chico">Falta el próximo paso con fecha: ningún lead abierto queda sin él.</p>}
          {rel.embudo === "compradores" && interes && (
            <div className="interes">
              <div>
                <span className="sub chico">Interesado en</span>
                <strong className="interes-nombre">{interes.nombre}</strong>
                <span className="sub">{fichaInm(interes.i)}{interes.i && interes.i.estado !== "activo" ? ` · ${interes.i.estado === "baja" ? "dado de baja" : interes.i.estado}` : ""}</span>
              </div>
              <div className="interes-anuncio">
                <span className="sub chico">Vio el anuncio</span>
                <span>{interes.anuncios[0] || "Formulario de Meta"}{interes.anuncios.length > 1 ? ` (+${interes.anuncios.length - 1})` : ""} · {fecha(interes.ultimo.creado)}</span>
                <span className="carta-meta">{[interes.ultimo.etapa_compra, interes.ultimo.capital, interes.ultimo.interes_visita].filter(Boolean).map((t: string) => <span key={t} className="chip">{t.charAt(0).toUpperCase() + t.slice(1)}</span>)}</span>
              </div>
              {porInmueble.length > 1 && <div className="interes-otros"><span className="sub chico">También consultó</span>{porInmueble.slice(1).map((p) => <span key={p.slug}>{p.nombre} <small className="sub">({fecha(p.ultimo.creado)})</small></span>)}</div>}
            </div>
          )}
          {rel.estado !== "descartado" && PROXIMO_HITO[rel.embudo]?.[rel.etapa] && <div className="hito"><b>Para avanzar:</b> {PROXIMO_HITO[rel.embudo][rel.etapa]}</div>}
          {!puede && <small className="sub">Solo lectura: esta oportunidad es de otra unidad.</small>}
        </section>
      )}

      <div className="ficha-v2">
        <div className="col-principal">
          {rel && <AccionesSugeridas rel={{ ...rel }} contacto={c} puede={puede} inmueble={rel.embudo === "compradores" ? interes?.nombre : null} abrir={abrirAccion} alCambiar={cargar} />}
          {(esVendedor || vendedor) && vendedor && (
            <div id="inmueble"><Inmueble contactId={id!} datos={vendedor} puede={puedeOperar(yo, "inmobiliaria") || puedeOperar(yo, "desarrolladora")} alGuardar={cargar} /></div>
          )}
          {rel && ["vendedores_motivados", "compradores", "exclusivas"].includes(rel.embudo) && (
            <Visitas ref={visitasRef} contacto={c} rel={rel} puede={puede} lugar={rel.embudo === "compradores" ? (interes?.nombre || "") : [vacio(vendedor?.direccion) ? "" : vendedor?.direccion, vendedor?.barrio].filter(Boolean).join(", ")} alCambiar={cargar} />
          )}
          {esVendedor && (puedeOperar(yo, "inmobiliaria") || puedeOperar(yo, "desarrolladora")) && (
            <OfertasNegociacion ref={ofertasRef} contactId={id!} rel={rel} puede={puede} direccion={vendedor?.direccion} barrio={vendedor?.barrio} propiedades={propsC} alCambiar={cargar} />
          )}
          <Archivos contacto={c} rel={rel} direccion={vacio(vendedor?.direccion) ? undefined : vendedor?.direccion} puede={puede} />

          <div className="tarjeta">
            <div className="fila" style={{ justifyContent: "space-between" }}>
              <h2 style={{ margin: 0 }}>Historial</h2>
              {rels.length > 1 && <label className="fila chico"><input type="checkbox" checked={verTodoHolding} onChange={(e) => setVerTodoHolding(e.target.checked)} /> Ver todo el holding</label>}
            </div>
            {puede && c.telefono && <ResponderWhatsApp contactId={id!} primerNombre={primerNombre} alEnviar={cargar} />}
            <ul className="linea-tiempo">
              {historial.map((h) => h.k === "m" ? (
                <li key={h.m.id} className={`msg ${h.m.direccion}`}>
                  <small>{new Date(h.t).toLocaleString("es-AR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })} · WhatsApp {h.m.direccion === "entrante" ? `de ${primerNombre}` : persona(h.m.enviado_por)}</small>
                  {h.m.texto || (h.m.tipo !== "text" ? `[${h.m.tipo === "image" ? "foto" : h.m.tipo === "document" ? "documento" : h.m.tipo}]` : "")}{h.m.archivo_id ? " · guardado en Archivos" : ""}
                  {h.m.estado === "failed" && <span className="alerta"> · No se entregó{h.m.error ? `: ${h.m.error}` : ""}</span>}
                </li>
              ) : (
                <li key={h.a.id}>
                  <small>{new Date(h.t).toLocaleString("es-AR", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })} · {persona(h.a.autor)}{h.a.unidad && verTodoHolding ? ` · ${UNIDADES[h.a.unidad as Unidad]}` : ""}</small>
                  {h.a.tipo === "cambio_etapa" ? `Etapa: ${EMBUDOS.find((e) => e.id === h.a.detalle?.embudo)?.etapas.find((x) => x.id === h.a.detalle?.de)?.nombre || etiqueta(h.a.detalle?.de || "")} → ${EMBUDOS.find((e) => e.id === h.a.detalle?.embudo)?.etapas.find((x) => x.id === h.a.detalle?.a)?.nombre || etiqueta(h.a.detalle?.a || "")}`
                    : h.a.tipo === "formulario_web" ? `Completó el formulario de ${h.a.detalle?.landing}`
                    : h.a.tipo === "formulario_meta" ? "Completó un formulario de Meta"
                    : h.a.tipo === "importado" ? `Importado de ${h.a.detalle?.fuente}${h.a.detalle?.estado_original ? ` (estado: ${h.a.detalle.estado_original})` : ""}`
                    : h.a.tipo === "sin_accion_post_formulario" ? <span className="alerta">{h.a.detalle?.nota}</span>
                    : ["llamada", "whatsapp", "visita", "reunion"].includes(h.a.tipo) ? <><b>{etiqueta(h.a.tipo)}:</b> {h.a.detalle?.resultado}{h.a.detalle?.texto ? ` — ${h.a.detalle.texto}` : ""}</>
                    : h.a.tipo === "descubrimiento" ? <><b>Descubrimiento:</b> semáforo {h.a.detalle?.semaforo}, urgencia {h.a.detalle?.urgencia}/10</>
                    : h.a.tipo === "descarte" ? <><b>Descartado:</b> {h.a.detalle?.motivo}</>
                    : h.a.tipo === "nutricion" ? <><b>Pasó a nutrición:</b> {CARRILES[h.a.detalle?.carril as Carril]?.nombre || h.a.detalle?.carril}{h.a.detalle?.motivo ? ` — ${h.a.detalle.motivo}` : ""}</>
                    : h.a.tipo === "sonda" ? <><b>Sonda con número:</b> USD {Number(h.a.detalle?.monto_usd || 0).toLocaleString("es-AR")} ({h.a.detalle?.canal})</>
                    : etiqueta(h.a.tipo)}
                </li>
              ))}
            </ul>
            {importados > 1 && <button className="enlace chico" onClick={() => setVerImportados(!verImportados)}>{verImportados ? "Ocultar importaciones" : `Ver ${importados - 1} importaciones más de planillas viejas`}</button>}
          </div>
        </div>

        <div className="col-lateral">
          <div className="tarjeta">
            <h2 style={{ marginTop: 0 }}>Contacto</h2>
            <dl className="datos compacta">
              <dt>Teléfono</dt><dd>{c.telefono || "—"}</dd>
              <dt>Email</dt><dd>{c.email || "—"}</dd>
              <dt>Barrio</dt><dd>{c.barrio || "—"}</dd>
              {c.empresa && <><dt>Empresa</dt><dd>{c.empresa}</dd></>}
            </dl>
            <BuscarInmobiliaria contactId={id!} orgId={c.organizacion_id} puede={puede} alCambiar={cargar} />
          </div>

          <Seguimiento contactId={id!} rel={rel} acts={acts} ultimoMensaje={mensajes[0] || null} puede={puede} alCambiar={cargar} />
          {rel?.embudo === "vendedores_motivados" && <GuionesAvatar avatar={rel.avatar} contacto={c} barrio={vendedor?.barrio || c.barrio} direccion={vendedor?.direccion} />}
          {rel?.embudo === "inversores" && <GuionesAvatar avatar={rel.avatar} contacto={c} barrio={c.barrio} grupos={["INV", "NI"]} sinAvatar="I1" />}

          <div className="tarjeta">
            <h2 style={{ marginTop: 0 }}>Notas</h2>
            <textarea rows={3} placeholder="Lo que conviene recordar de esta persona: acuerdos, quién decide, cómo prefiere que la contacten…" value={nota} onChange={(e) => setNota(e.target.value)} />
            <div className="fila" style={{ justifyContent: "flex-end", margin: "6px 0 10px" }}><button className="primario chico" disabled={!nota.trim() || !puede} onClick={agregarNota}>Guardar nota</button></div>
            {notas.map((n) => (
              <div key={n.id} className="nota">
                <p>{n.detalle?.texto}</p>
                <small className="sub">{persona(n.autor)} · {new Date(n.created_at).toLocaleDateString("es-AR", { day: "numeric", month: "short", year: "numeric" })}</small>
              </div>
            ))}
            {!notas.length && <p className="sub chico">Sin notas todavía.</p>}
          </div>

          <div className="tarjeta">
            <h2 style={{ marginTop: 0 }}>Tareas abiertas</h2>
            {tareasFoco.map((t) => (
              <div key={t.id} className={`item ${t.prioridad === "alta" ? "alta" : ""}`}>
                <div className="item-txt"><span className="item-nombre">{t.titulo}</span>
                  <small className={new Date(t.vence) < new Date() ? "alerta" : "sub"}>{new Date(t.vence).toLocaleString("es-AR", { weekday: "short", day: "numeric", month: "numeric", hour: "2-digit", minute: "2-digit" })} · {persona(t.responsable)}</small></div>
                <div className="item-acc"><button className="chico" onClick={async () => { await supabase.from("crm_tareas").update({ hecha: true, hecha_at: new Date().toISOString() }).eq("id", t.id); cargar(); }}>✓ Hecha</button></div>
              </div>
            ))}
            {!tareasFoco.length && <p className="sub chico">Sin tareas. Usá "Qué hago ahora" para dejar el próximo paso.</p>}
          </div>

          {esVendedor && (
            <div className="tarjeta">
              <h2 style={{ marginTop: 0 }}>Propiedad</h2>
              {propsC.map((p) => <div key={p.id} className="fila"><Link to={`/propiedades/${p.id}`}>{p.direccion}</Link> <small className="sub">{p.barrio} · {NOMBRE_LOACC[p.etapa_loacc] || p.etapa_loacc}</small></div>)}
              {!propsC.length && <p className="sub chico">Todavía no está creada. Crearla habilita el cálculo de la oferta máxima (ARV, obra, gastos) y generar el documento de la oferta.</p>}
              {!propsC.length && puede && <button className="chico" onClick={crearPropiedad}>Crear la propiedad con los datos del inmueble</button>}
            </div>
          )}

          {desc[0] && deLaUnidad(desc[0]) && (
            <details className="tarjeta">
              <summary><b>Último descubrimiento</b> <span className={`chip sem-${desc[0].semaforo}`}>{desc[0].semaforo}</span> <small className="sub">{hace(desc[0].created_at)}</small></summary>
              <small className="sub">{persona(desc[0].autor)} · urgencia {desc[0].urgencia}/10{desc[0].ocupada_conflicto ? " · OCUPADA CON CONFLICTO" : ""}</small>
              <dl className="datos">{Object.entries(desc[0].respuestas || {}).map(([k, v]) => <div key={k}><dt>{etiqueta(k)}</dt><dd>{String(v)}</dd></div>)}</dl>
            </details>
          )}

          <div className="tarjeta">
            <h2 style={{ marginTop: 0 }}>Datos del formulario</h2>
            {perfilesFoco.map((p) => {
              const filas = datosPerfil(p.perfil, p.datos);
              return filas.length ? <dl key={p.perfil} className="datos compacta">{filas.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl> : <p key={p.perfil} className="sub chico">Sin datos extra del formulario.</p>;
            })}
            {!perfilesFoco.length && <p className="sub chico">Sin datos de formulario para esta unidad.</p>}
            {perfilesOtros.length > 0 && (
              <details className="perfil-datos">
                <summary>Datos de otras unidades <small className="sub">({perfilesOtros.map((p) => PERFILES[p.perfil as Perfil]).join(", ")})</small></summary>
                {perfilesOtros.map((p) => <dl key={p.perfil} className="datos compacta">{datosPerfil(p.perfil, p.datos).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>)}
              </details>
            )}
            {puede && (
              <div className="fila" style={{ marginTop: 10 }}>
                <select value={nuevoPerfil} onChange={(e) => setNuevoPerfil(e.target.value)}>
                  <option value="">Etiquetar otro perfil…</option>
                  {Object.entries(PERFILES).filter(([k]) => !perfiles.some((p) => p.perfil === k)).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </select>
                <button className="chico" disabled={!nuevoPerfil} onClick={sumarPerfil}>Agregar</button>
              </div>
            )}
            {embudosLibres.length > 0 && (
              <div className="fila" style={{ marginTop: 8 }}>
                <select id="cruce" defaultValue="">
                  <option value="" disabled>Abrir oportunidad en otra unidad…</option>
                  {embudosLibres.map((e) => <option key={e.id} value={e.id}>{UNIDADES[e.unidad]} · {e.nombre}</option>)}
                </select>
                <button className="chico" onClick={() => { const v = (document.getElementById("cruce") as HTMLSelectElement).value; if (v) sumarUnidad(v); }}>Abrir</button>
              </div>
            )}
          </div>
        </div>
      </div>

      {modal === "registro" && rel && <Registro ctx={{ contactId: id!, nombre: c.nombre, telefono: c.telefono, relaciones: [rel, ...rels.filter((r) => r.id !== rel.id)].map((r) => ({ id: r.id, unidad: r.unidad, embudo: r.embudo })) }} alCerrar={(x) => { setModal(""); if (x) cargar(); }} />}
      {modal === "sonda" && rel && <RegistrarSonda contactId={id!} relationId={rel.id} unidad={rel.unidad} barrio={vendedor?.barrio || c.barrio} tipo={vendedor?.tipo_propiedad} m2={vendedor?.tamanio_m2} alCerrar={(x) => { setModal(""); if (x) cargar(); }} />}
      {moverA && rel && <ProximoPaso etapa={emb?.etapas.find((x) => x.id === moverA)?.nombre || moverA} sugerido={PROXIMO_HITO[rel.embudo]?.[moverA]} alCancelar={() => setMoverA(null)}
        alConfirmar={async (texto, fecha) => { const et = moverA; setMoverA(null); await actualizarRel({ etapa: et, estado: rel.estado === "descartado" ? "prospecto" : rel.estado, proximo_paso: texto, proximo_paso_fecha: fecha }); }} />}
      {modal === "descubrimiento" && <Descubrimiento contactId={id!} relationId={rels.find((r) => r.embudo === "vendedores_motivados")?.id || null} avatar={rels.find((r) => r.embudo === "vendedores_motivados")?.avatar || null} nombre={c.nombre} alCerrar={(x) => { setModal(""); if (x) cargar(); }} />}
    </>
  );
}
