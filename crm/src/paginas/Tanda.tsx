import Descartar from "../componentes/Descartar";
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { supabase, waLink, hoyBA } from "../config";
import { puedeOperar, useYo } from "../main";
import { nivelTemp } from "../componentes/Temperatura";
import TandaCaptacion from "../componentes/TandaCaptacion";
import TandaListas from "../componentes/TandaListas";
import Rutina from "../componentes/Rutina";

// Tanda diaria de WhatsApp asistida: el CRM arma la lista y el mensaje; la persona envía con un clic desde su WhatsApp.
// Sin envíos automáticos: así no se arriesga el número.
const ZONAS = ["Saavedra", "Coghlan", "Villa Urquiza", "Villa Pueyrredón", "Nuñez", "Belgrano", "Villa Ortúzar", "Colegiales", "Villa Devoto", "Villa del Parque", "Agronomía", "Parque Chas"];
const hoyISO = () => hoyBA();
const nombre1 = (n: string) => (n || "").trim().split(" ")[0].toLowerCase().replace(/^\p{L}/u, (c) => c.toUpperCase());
// Reactivación de compradores de inmuebles archivados (lista armada el 09/12/2026): de a 25 por día hábil.
// Es el nombre de la lista en la base: no cambiarlo acá solo. Lo que se ofrece sale de los inmuebles activos.
const LISTA_REACTIVACION = "Reactivación compradores: Acoyte y Honorio";
const POR_DIA = 25;
const usd = (n: number) => `USD ${Number(n).toLocaleString("es-AR")}`;

export default function Tanda() {
  const yo = useYo();
  const [leads, setLeads] = useState<any[]>([]);
  const [inmos, setInmos] = useState<any[]>([]);
  const [hechos, setHechos] = useState<Set<string>>(new Set());
  const [zona, setZona] = useState(() => ZONAS[Math.floor(Date.now() / 864e5) % ZONAS.length]);
  const [cuantas, setCuantas] = useState(10);
  const [compr, setCompr] = useState<any[]>([]);
  const [comprHoy, setComprHoy] = useState(0);
  const [comprQuedan, setComprQuedan] = useState(0);
  const [listaId, setListaId] = useState<string | null>(null);
  const [arranca, setArranca] = useState<string | null>(null); // fecha desde la que se manda (filtros.desde)
  const [enVenta, setEnVenta] = useState<any[]>([]);

  useEffect(() => {
    // Los nuevos y los que no responden los lleva la secuencia por avatar; acá van los que ya hablaron y se enfriaron
    supabase.from("crm_vista_relaciones").select("id,contact_id,nombre,telefono,inm_direccion,inm_barrio,situacion,etapa,estado,temperatura,ultima_gestion,unidad,baja_at")
      .eq("embudo", "vendedores_motivados").in("etapa", ["contactado", "descubrimiento", "reunion_familiar"]).neq("estado", "descartado").not("telefono", "is", null).limit(2000)
      .then(({ data }) => setLeads((data || []).filter((r: any) => !r.baja_at && r.temperatura >= 30 && (!r.ultima_gestion || Date.now() - +new Date(r.ultima_gestion) > 5 * 864e5)).sort((a: any, b: any) => b.temperatura - a.temperatura).slice(0, 10)));
    supabase.from("crm_difusiones").select("contact_id,organizacion_id").eq("motivo", "tanda").gte("created_at", hoyISO())
      .then(({ data }) => setHechos(new Set((data || []).map((d: any) => d.contact_id || d.organizacion_id))));
  }, []);
  // Compradores para reactivar: los de la lista, en orden (primero listos y con capital), hasta 25 por día
  useEffect(() => {
    (async () => {
      const { data: l } = await supabase.from("crm_listas").select("id,filtros").eq("nombre", LISTA_REACTIVACION).maybeSingle();
      if (!l) return;
      setListaId(l.id);
      if (l.filtros?.desde && hoyISO() < l.filtros.desde) { setArranca(l.filtros.desde); return; }
      const [{ count: hoy }, { count: quedan }, { data: inm }] = await Promise.all([
        supabase.from("crm_lista_miembros").select("contact_id", { count: "exact", head: true }).eq("lista_id", l.id).in("estado", ["enviado", "baja"]).gte("updated_at", hoyISO()),
        supabase.from("crm_lista_miembros").select("contact_id", { count: "exact", head: true }).eq("lista_id", l.id).eq("estado", "pendiente"),
        supabase.from("crm_inmuebles_venta").select("slug,nombre,barrio,ambientes,descripcion,m2_totales,precio_usd").eq("estado", "activo").order("orden"),
      ]);
      setComprHoy(hoy || 0); setComprQuedan(quedan || 0); setEnVenta(inm || []);
      const cupo = Math.max(0, POR_DIA - (hoy || 0));
      if (!cupo) return setCompr([]);
      const { data: ms } = await supabase.from("crm_lista_miembros").select("contact_id,orden,crm_contacts(nombre,telefono)").eq("lista_id", l.id).eq("estado", "pendiente").order("orden").limit(cupo);
      const ids = (ms || []).map((m: any) => m.contact_id);
      const { data: meta } = ids.length ? await supabase.from("crm_leads_meta").select("contact_id,inmueble,etapa_compra,capital,creado").in("contact_id", ids).order("creado", { ascending: false }) : { data: [] as any[] };
      const { data: todos } = await supabase.from("crm_inmuebles_venta").select("slug,nombre");
      const nom = (slug: string) => (todos || []).find((x: any) => x.slug === slug)?.nombre || slug;
      setCompr((ms || []).map((m: any) => {
        // El inmueble que se le recuerda es el último que consultó de la zona de la lista (Caballito)
        const origen: string[] = l.filtros?.inmuebles_origen || [];
        const todas = (meta || []).filter((x: any) => x.contact_id === m.contact_id);
        const ls = todas.filter((x: any) => !origen.length || origen.includes(x.inmueble));
        const ref = ls[0] || todas[0];
        return { ...m, nombre: m.crm_contacts?.nombre, telefono: m.crm_contacts?.telefono, antesSlug: ref?.inmueble || null, antes: ref ? nom(ref.inmueble) : null, etapa: ref?.etapa_compra, capital: ref?.capital };
      }));
    })();
  }, []);
  useEffect(() => {
    supabase.from("crm_organizaciones").select("id,nombre,barrio,whatsapp,estado_contacto").eq("barrio", zona).not("whatsapp", "is", null).eq("estado_contacto", "sin_contactar").order("propiedades_venta", { ascending: false, nullsFirst: false }).limit(cuantas)
      .then(({ data }) => setInmos(data || []));
  }, [zona, cuantas]);

  const msgLead = (r: any) => `Hola ${nombre1(r.nombre)}, ¿cómo estás? Soy Matías Larrea, de CIRE. Te escribo por la propiedad${r.inm_direccion ? ` de ${r.inm_direccion}` : ""} que nos dejaste en el formulario. ¿Seguís con ganas de venderla? Si te parece, coordinamos una llamada corta esta semana.`;
  const msgInmo = (o: any) => `Hola, ¿cómo están? Soy Matías Larrea de CIRE. Compramos PH y departamentos para reciclar en ${o.barrio}. Si tienen algo con alguna complicación (sucesión, deudas, mal estado o urgencia), lo analizamos en 48 h y respetamos honorarios. ¿Tienen algo así en cartera?`;

  const marcarLead = async (r: any) => {
    setHechos((s) => new Set(s).add(r.contact_id));
    await Promise.all([
      supabase.from("crm_difusiones").insert({ contact_id: r.contact_id, motivo: "tanda", canal: "whatsapp" }),
      supabase.from("crm_activities").insert({ contact_id: r.contact_id, unidad: r.unidad, tipo: "whatsapp", detalle: { resultado: "Mensaje de tanda enviado", texto: msgLead(r), rutina: "recontacto", relation_id: r.id } }),
    ]);
  };
  const marcarInmo = async (o: any) => {
    setHechos((s) => new Set(s).add(o.id));
    await Promise.all([
      supabase.from("crm_difusiones").insert({ organizacion_id: o.id, motivo: "pedido_producto", canal: "whatsapp" }),
      supabase.from("crm_organizaciones").update({ estado_contacto: "contactada", ultimo_contacto: hoyISO() }).eq("id", o.id),
    ]);
  };
  const fichaCorta = (i: any) => `${i.nombre} (${[i.ambientes || i.descripcion, i.barrio, i.precio_usd ? usd(i.precio_usd) : ""].filter(Boolean).join(", ")})`;
  // Si consultó por algo que sigue en venta (ej. Acoyte), se le ofrece lo otro de la zona; si no hay otra cosa, se le recuerda eso mismo.
  // Si lo que consultó ya no está, todo lo que está en venta (24/12/2026).
  const msgCompr = (c: any) => {
    const sigue = enVenta.some((i) => i.slug === c.antesSlug);
    const ofrecer = enVenta.filter((i) => i.slug !== c.antesSlug);
    if (sigue && !ofrecer.length) return `Hola ${nombre1(c.nombre)}, ¿cómo estás? Soy ${yo.nombre.split(" ")[0]}, de CIRE. Hace un tiempo consultaste por ${fichaCorta(enVenta.find((i) => i.slug === c.antesSlug))}. Sigue en venta. ¿Te paso fotos y video? Si no querés recibir más mensajes nuestros, respondé BAJA y no te escribimos más.`;
    const intro = sigue ? `Hace un tiempo consultaste por ${c.antes}. Te cuento que muy cerca también tenemos` : `Hace un tiempo consultaste por ${c.antes || "una de nuestras propiedades"}, que ya no está disponible. Muy cerca tenemos`;
    return `Hola ${nombre1(c.nombre)}, ¿cómo estás? Soy ${yo.nombre.split(" ")[0]}, de CIRE. ${intro} ${ofrecer.map(fichaCorta).join(" y ")}. ¿Te paso fotos y video? Si no querés recibir más mensajes nuestros, respondé BAJA y no te escribimos más.`;
  };
  const marcarCompr = async (c: any, estado: "enviado" | "baja") => {
    setHechos((s) => new Set(s).add("c" + c.contact_id));
    if (estado === "enviado") setComprHoy((n) => n + 1);
    setComprQuedan((n) => Math.max(0, n - 1));
    await Promise.all([
      supabase.from("crm_lista_miembros").update({ estado, updated_at: new Date().toISOString() }).eq("lista_id", listaId).eq("contact_id", c.contact_id),
      supabase.from("crm_activities").insert({ contact_id: c.contact_id, unidad: "inmobiliaria", tipo: "whatsapp", autor: yo.clave, detalle: estado === "enviado" ? { resultado: "Reactivación: le ofrecimos lo que está en venta", texto: msgCompr(c) } : { resultado: "Pidió no recibir más mensajes (baja)" } }),
      estado === "enviado" ? supabase.from("crm_difusiones").insert({ contact_id: c.contact_id, motivo: "tanda", canal: "whatsapp" }) : Promise.resolve(),
    ]);
  };
  const total = leads.length + inmos.length + compr.length;
  const enviados = useMemo(() => leads.filter((r) => hechos.has(r.contact_id)).length + inmos.filter((o) => hechos.has(o.id)).length + compr.filter((c) => hechos.has("c" + c.contact_id)).length, [hechos, leads, inmos, compr]);
  const opera = puedeOperar(yo, "inmobiliaria");

  return (
    <>
      <div className="cabecera">
        <div><h1>Tanda de WhatsApp</h1><p className="sub">La lista de hoy, con el mensaje listo. Tocás "Enviar", se abre tu WhatsApp con el texto, lo mandás y el CRM lo registra. De a uno, en horario laboral: así no se arriesga el número.</p></div>
      </div>
      <div className="kpis"><Rutina usuario={yo.clave} /></div>
      {opera && <TandaCaptacion />}
      {opera && <TandaListas />}
      <div className="tarjeta kpi" style={{ marginBottom: 16 }}>
        <div className="titulo">Avance de la tanda de hoy</div>
        <div className="valor">{enviados} <small>/ {total}</small></div>
        <div className="barra"><i style={{ width: `${total ? (enviados / total) * 100 : 0}%` }} /></div>
      </div>
      {opera && listaId && (
        <div className="tarjeta" style={{ marginBottom: 16 }}>
          <h2 style={{ marginTop: 0 }}>Compradores para reactivar <small className="sub">{comprHoy}/{POR_DIA} hoy · quedan {comprQuedan}</small></h2>
          <p className="sub chico">Consultaron por Acoyte, Bogotá o Emilio Mitre (Caballito) y estaban listos o buscando activamente, con capital o financiación parcial. Les ofrecemos lo que está en venta cerca. De a {POR_DIA} por día, mensaje a mano y con opción de baja: así cuidamos el número y la normativa. Si alguien responde BAJA, tocá "Pidió la baja".</p>
          {compr.map((c) => {
            const wa = enVenta.length ? waLink(c.telefono, msgCompr(c)) : null; const ya = hechos.has("c" + c.contact_id);
            return (
              <div className="item" key={c.contact_id} style={{ opacity: ya ? 0.5 : 1 }}>
                <div className="item-txt">
                  <Link to={`/contactos/${c.contact_id}`} className="item-nombre">{c.nombre}</Link>
                  <small className="sub">{[c.antes && `consultó por ${c.antes}`, c.etapa, c.capital].filter(Boolean).join(" · ")}</small>
                </div>
                <div className="item-acc">
                  {wa && <a href={wa} target="_blank" rel="noreferrer" onClick={() => !ya && marcarCompr(c, "enviado")}><button className="chico">{ya ? "Listo" : "Enviar"}</button></a>}
                  {!ya && <button className="chico link" onClick={() => marcarCompr(c, "baja")}>Pidió la baja</button>}
                </div>
              </div>
            );
          })}
          {arranca && <p className="sub">Arranca el {new Date(`${arranca}T12:00:00-03:00`).toLocaleDateString("es-AR", { weekday: "long", day: "numeric", month: "numeric" })}: hasta entonces no se manda nada.</p>}
          {!arranca && !compr.length && <p className="sub">{comprQuedan ? `Ya mandaste los ${POR_DIA} de hoy. Mañana siguen los próximos.` : "No quedan compradores para reactivar en esta lista."}</p>}
        </div>
      )}
      <div className="columnas-dia">
        <div className="tarjeta">
          <h2 style={{ marginTop: 0 }}>Vendedores para recontactar <small className="sub">{leads.length}</small></h2>
          <p className="sub chico">Ya hablaron, tibios o calientes, sin gestión hace más de 5 días, ordenados por temperatura. Cuentan como recontactos.</p>
          {leads.map((r) => {
            const wa = waLink(r.telefono, msgLead(r)); const ya = hechos.has(r.contact_id);
            return (
              <div className="item" key={r.id} style={{ opacity: ya ? 0.5 : 1 }}>
                <div className="item-txt">
                  <Link to={`/contactos/${r.contact_id}`} className="item-nombre">{r.nombre}</Link>
                  <small className="sub">{[r.inm_direccion, r.inm_barrio, r.situacion].filter(Boolean).join(" · ")}</small>
                </div>
                <div className="item-acc">
                  <span className={`temp ${nivelTemp(r.temperatura)}`}>{r.temperatura}</span>
                  {wa && opera && <a href={wa} target="_blank" rel="noreferrer" onClick={() => !ya && marcarLead(r)}><button className="chico">{ya ? "Enviado" : "Enviar"}</button></a>}
                  {opera && <Descartar relationId={r.id} embudo="vendedores_motivados" nombre={nombre1(r.nombre)} alCambiar={() => setLeads((l) => l.filter((x) => x.id !== r.id))} />}
                </div>
              </div>
            );
          })}
          {!leads.length && <p className="sub">No hay vendedores tibios pendientes hoy.</p>}
        </div>
        <div className="tarjeta">
          <div className="fila" style={{ justifyContent: "space-between" }}>
            <h2 style={{ margin: 0 }}>Inmobiliarias: pedir producto</h2>
            <div className="fila">
              <select value={zona} onChange={(e) => setZona(e.target.value)} aria-label="Zona">{ZONAS.map((z) => <option key={z}>{z}</option>)}</select>
              <select value={cuantas} onChange={(e) => setCuantas(Number(e.target.value))} aria-label="Cantidad">{[5, 10, 15, 20].map((n) => <option key={n} value={n}>{n}</option>)}</select>
            </div>
          </div>
          <p className="sub chico">Sin contactar, con WhatsApp, las de más cartera primero. La zona rota cada día por el corredor norte y la Comuna 12. Cuentan como contactos en frío.</p>
          {inmos.map((o) => {
            const wa = waLink(o.whatsapp, msgInmo(o)); const ya = hechos.has(o.id);
            return (
              <div className="item" key={o.id} style={{ opacity: ya ? 0.5 : 1 }}>
                <div className="item-txt"><span className="item-nombre">{o.nombre}</span><small className="sub">{o.barrio}</small></div>
                <div className="item-acc">{wa && <a href={wa} target="_blank" rel="noreferrer" onClick={() => !ya && marcarInmo(o)}><button className="chico">{ya ? "Enviado" : "Enviar"}</button></a>}</div>
              </div>
            );
          })}
          {!inmos.length && <p className="sub">No quedan inmobiliarias sin contactar con WhatsApp en {zona}. Elegí otra zona.</p>}
        </div>
      </div>
      <p className="sub chico" style={{ marginTop: 12 }}>Mensajes a bases de terceros: revisar consentimiento y baja según la Ley 25.326, a validar con profesional matriculado.</p>
    </>
  );
}
