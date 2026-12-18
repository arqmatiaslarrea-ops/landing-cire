import Descartar from "../componentes/Descartar";
import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { loaccDe, NOMBRE_LOACC } from "../componentes/ficha/acciones";
import { EMBUDOS, PROXIMO_HITO, UNIDADES, supabase, traerTodo } from "../config";
import { puedeOperar, useMarca, useYo } from "../main";
import Temperatura, { hace, nivelTemp } from "../componentes/Temperatura";
import Registro, { type ContextoRegistro } from "../componentes/Registro";
import ProximoPaso from "../componentes/ProximoPaso";
import { AVATARES, CARRILES, exigeProximoPaso, type Avatar, type Carril } from "../captacion";
import { coincideTelefono, colasTelefono } from "../telefono";

export default function Embudos() {
  const yo = useYo();
  const navegar = useNavigate();
  const [limite, setLimite] = useState<Record<string, number>>({});
  const [params] = useSearchParams();
  // Solo los embudos de las unidades que opera (Juan no ve los de Ranka; Sofi no ve los de CIRE)
  const mios = EMBUDOS.filter((e) => puedeOperar(yo, e.unidad));
  const inicial = (params.get("embudo") && mios.some((e) => e.id === params.get("embudo")) ? params.get("embudo")! : null) || mios[0]?.id || EMBUDOS[0].id;
  const [embudoId, setEmbudoId] = useState(inicial);
  useMarca(EMBUDOS.find((e) => e.id === embudoId)?.unidad.startsWith("ranka") ? "ranka" : null);
  const [verCerradas, setVerCerradas] = useState(false);
  const [soloMios, setSoloMios] = useState(false);
  const [temp, setTemp] = useState("");
  const [q, setQ] = useState("");
  const [rels, setRels] = useState<any[]>([]);
  const [arrastrando, setArrastrando] = useState<string | null>(null);
  const [sobre, setSobre] = useState<string | null>(null);
  const [abiertas, setAbiertas] = useState<Record<string, boolean>>({}); // columnas vacías que se desplegaron a mano
  const [cargado, setCargado] = useState(false);
  const [registro, setRegistro] = useState<ContextoRegistro | null>(null);
  const [pedir, setPedir] = useState<{ id: string; etapa: string } | null>(null); // movida que espera próximo paso o carril
  const [carril, setCarril] = useState<Carril>("N2");
  const emb = EMBUDOS.find((e) => e.id === embudoId)!;
  const puede = puedeOperar(yo, emb.unidad);

  // Compradores: lo que importa es el inmueble que consultaron y si están listos, no los datos de vendedor
  const [meta, setMeta] = useState<Record<string, any>>({});
  const cargar = async () => {
    const { data } = await traerTodo(() => supabase.from("crm_vista_relaciones").select("*").order("id").eq("embudo", embudoId));
    setRels((data || []).filter((r: any) => !r.interno)); // los contactos internos (pruebas propias) no son leads
    setCargado(true);
    if (embudoId === "compradores") {
      const filas: any[] = [];
      for (let d = 0; ; d += 1000) {
        const { data: m } = await supabase.from("crm_leads_meta").select("relation_id,inmueble,etapa_compra,capital,interes_visita,creado").order("creado").range(d, d + 999);
        filas.push(...(m || [])); if (!m || m.length < 1000) break;
      }
      setMeta(Object.fromEntries(filas.map((m) => [m.relation_id, m])));
    } else setMeta({});
  };
  const esComprador = embudoId === "compradores";
  const puntaje = (r: any) => {
    if (!esComprador) return r.temperatura;
    const m = meta[r.id]; if (!m) return 0;
    return (/listo/i.test(m.etapa_compra || "") ? 2 : 0) + (/capital|contado|listo/i.test(m.capital || "") ? 2 : /financ/i.test(m.capital || "") ? 1 : 0) + (/visit|asesor/i.test(m.interes_visita || "") ? 1 : 0);
  };
  const INM: Record<string, string> = { amenabar: "Amenábar", mitre: "Mitre", bogota: "Bogotá", acoyte: "Acoyte", honorio: "Honorio Pueyrredón", gaona: "Gaona" };
  const oracion = (t?: string) => (t ? t.charAt(0).toUpperCase() + t.slice(1) : "");
  useEffect(() => { setCargado(false); setAbiertas({}); cargar(); setTemp(""); }, [embudoId]);

  const mover = async (id: string, etapa: string, proximo?: { texto: string; fecha: string }) => {
    const r = rels.find((x) => x.id === id);
    if (!r || r.etapa === etapa) return;
    // Vendedores: nutrición se elige con su carril, el descarte con su motivo, y toda etapa abierta exige próximo paso con fecha
    if (embudoId === "vendedores_motivados" && !proximo) {
      if (etapa === "descartado") return alert("Para descartar usá el botón Descartar de la tarjeta: pide el motivo.");
      if (etapa === "nutricion" || exigeProximoPaso(etapa)) return setPedir({ id, etapa });
    }
    setRels((prev) => prev.map((x) => (x.id === id ? { ...x, etapa, etapa_desde: new Date().toISOString() } : x)));
    const { error } = await supabase.from("crm_relations").update({ etapa, estado: ["descartado", "perdido"].includes(etapa) ? "descartado" : ["cliente", "invirtio", "cerrado"].includes(etapa) ? "cliente_activo" : "prospecto", updated_at: new Date().toISOString(), ...(proximo ? { proximo_paso: proximo.texto, proximo_paso_fecha: proximo.fecha } : {}) }).eq("id", id);
    if (error) { alert("No tenés permiso para operar esta unidad."); return cargar(); }
    await supabase.from("crm_activities").insert({ contact_id: r.contact_id, unidad: r.unidad, tipo: "cambio_etapa", autor: yo.clave, detalle: { de: r.etapa, a: etapa, embudo: embudoId } });
  };

  const etapas = emb.etapas.filter((e) => verCerradas || !e.cierre);
  const colas = useMemo(() => colasTelefono(q), [q]);
  const vis = useMemo(() => rels.filter((r) =>
    (!soloMios || r.responsable === yo.clave) && (!temp || nivelTemp(r.temperatura) === temp) && (!q || [r.nombre, r.barrio, r.inm_barrio, r.inm_direccion].some((t) => t?.toLowerCase().includes(q.toLowerCase())) || coincideTelefono(r.telefono, colas))
  ), [rels, soloMios, temp, q, colas]);
  // Si se busca un teléfono, también se muestra a quien lo tenga aunque no esté en este embudo (o en ninguno)
  const [afuera, setAfuera] = useState<{ id: string; nombre: string; telefono: string | null; donde: string }[]>([]);
  useEffect(() => {
    if (!colas.length) { setAfuera([]); return; }
    const h = setTimeout(async () => {
      const { data } = await supabase.from("crm_contacts").select("id,nombre,telefono,telefono_norm").or(colas.map((c) => `telefono_norm.like.%${c}%`).join(",")).limit(10);
      const enTablero = new Set(vis.map((r) => r.contact_id));
      const otros = (data || []).filter((c: any) => !enTablero.has(c.id) && (coincideTelefono(c.telefono_norm, colas) || coincideTelefono(c.telefono, colas)));
      const ids = otros.map((c: any) => c.id);
      const { data: rs } = ids.length ? await supabase.from("crm_vista_relaciones").select("contact_id,embudo,etapa").in("contact_id", ids) : { data: [] as any[] };
      const nombreEmbudo = (id: string) => EMBUDOS.find((e) => e.id === id)?.nombre || id;
      const nombreEtapa = (emb: string, et: string) => EMBUDOS.find((e) => e.id === emb)?.etapas.find((x) => x.id === et)?.nombre || et;
      setAfuera(otros.map((c: any) => {
        const suyas = (rs || []).filter((r: any) => r.contact_id === c.id);
        return { id: c.id, nombre: c.nombre, telefono: c.telefono, donde: suyas.length ? suyas.map((r: any) => `${nombreEmbudo(r.embudo)} · ${nombreEtapa(r.embudo, r.etapa)}`).join(" / ") : "Sin embudo" };
      }));
    }, 250);
    return () => clearTimeout(h);
  }, [colas, vis]);
  const dias = (iso: string) => Math.floor((Date.now() - new Date(iso).getTime()) / 864e5);

  return (
    <>
      <div className="cabecera">
        <div><h1>Embudos</h1><p className="sub">{puede ? "Arrastrá las tarjetas entre etapas." : "Solo lectura: no operás esta unidad."} {esComprador ? " Primero los listos para comprar y con capital." : " Ordenadas por temperatura."}</p>{esComprador && <p className="embudo-aviso">Para escribirles por inmueble con el mensaje y la secuencia armados, usá <Link to="/compradores">Compradores</Link>.</p>}</div>
      </div>
      <div className="filtros">
        <select value={embudoId} onChange={(e) => setEmbudoId(e.target.value)}>
          {mios.map((e) => <option key={e.id} value={e.id}>{UNIDADES[e.unidad]} · {e.nombre}</option>)}
        </select>
        <input type="search" placeholder="Buscar nombre, teléfono, barrio o dirección" value={q} onChange={(e) => setQ(e.target.value)} />
        {!esComprador && <div className="segmentos">
          {[["", "Todas"], ["caliente", "🔥 Calientes"], ["tibia", "Tibias"], ["fria", "Frías"]].map(([k, v]) => <button key={k} className={temp === k ? "activo" : ""} onClick={() => setTemp(k)}>{v}</button>)}
        </div>}
        <label className="fila chico"><input type="checkbox" checked={soloMios} onChange={(e) => setSoloMios(e.target.checked)} /> Solo míos</label>
        <label className="fila chico"><input type="checkbox" checked={verCerradas} onChange={(e) => setVerCerradas(e.target.checked)} /> Ver cierres</label>
      </div>
      {afuera.length > 0 && (
        <div className="embudo-afuera">
          <p className="chico"><b>Con ese teléfono, fuera de este tablero:</b></p>
          <ul>{afuera.map((c) => <li key={c.id}><Link to={`/contactos/${c.id}`}>{c.nombre}</Link> <span className="sub">{c.telefono} · {c.donde}</span></li>)}</ul>
        </div>
      )}
      <div className="kanban kanban-embudos">
        {etapas.map((et) => {
          const cartas = vis.filter((r) => r.etapa === et.id).sort((a, b) => puntaje(b) - puntaje(a) || +new Date(b.created_at) - +new Date(a.created_at));
          // Una etapa sin tarjetas se pliega a una franja angosta: el tablero entra en pantalla y sigue aceptando tarjetas arrastradas
          const plegada = cargado && cartas.length === 0 && !abiertas[et.id] && sobre !== et.id;
          const hito = !et.cierre ? PROXIMO_HITO[embudoId]?.[et.id] : undefined;
          return (
            <div key={et.id} className={`columna ${sobre === et.id ? "sobre" : ""} ${et.cierre ? "cierre" : ""} ${plegada ? "plegada" : ""}`}
              title={plegada ? `${et.nombre}: sin tarjetas${hito ? `. ${hito}` : ""}` : undefined}
              onDragOver={(e) => { if (puede) { e.preventDefault(); setSobre(et.id); } }}
              onDragLeave={() => setSobre(null)}
              onDrop={(e) => { e.preventDefault(); setSobre(null); if (arrastrando) mover(arrastrando, et.id); setArrastrando(null); }}>
              {plegada ? (
                <button type="button" className="columna-plegada" onClick={() => setAbiertas({ ...abiertas, [et.id]: true })} aria-label={`Desplegar ${et.nombre}, sin tarjetas`}>
                  <span className="contador">0</span><span className="columna-plegada-nombre">{et.nombre}</span>
                </button>
              ) : (
                <>
                  <h3><span>{et.nombre}</span><span className="columna-cab-der">{cartas.length === 0 && abiertas[et.id] && <button type="button" className="icono columna-plegar" onClick={() => setAbiertas({ ...abiertas, [et.id]: false })} aria-label={`Plegar ${et.nombre}`} title="Plegar">‹</button>}<span className="contador">{cartas.length}</span></span></h3>
                  {hito && <p className="columna-hito">{hito}</p>}
                </>
              )}
              {cartas.slice(0, limite[et.id] || 20).map((r) => {
                const d = dias(r.etapa_desde || r.created_at);
                const estanc = !et.cierre && et.id !== "nuevo" && (!r.ultima_gestion || Date.now() - +new Date(r.ultima_gestion) > 7 * 864e5);
                const corto = (t?: string) => (t || "").replace(/\s*\(.*\)\s*$/, "");
                const inm = esComprador ? "" : [r.inm_direccion, r.inm_m2 && !/no especif/i.test(String(r.inm_m2)) && `${String(r.inm_m2).replace(/\s*m2|\s*m²/i, "")} m²`, r.inm_precio && !/no especif/i.test(r.inm_precio) && r.inm_precio].filter(Boolean).join(" · ");
                const siguiente = r.proximo_paso;
                const m = esComprador ? meta[r.id] : null;
                return (
                  <div key={r.id} className={`carta ${nivelTemp(r.temperatura)} ${estanc ? "estancada" : ""}`} draggable={puede}
                    onDragStart={() => setArrastrando(r.id)} onDragEnd={() => setArrastrando(null)}
                    onClick={(e) => { if (!(e.target as HTMLElement).closest("button,select,a,input")) navegar(`/contactos/${r.contact_id}?rel=${r.id}`); }}
                  >
                    <div className="carta-cab">
                      <Link to={`/contactos/${r.contact_id}?rel=${r.id}`} className="carta-nombre" title={`Abrir la ficha de ${r.nombre}`}>{r.nombre}</Link>
                      {esComprador ? (puntaje(r) >= 4 ? <span className="chip listo">Listo</span> : null) : <Temperatura t={r.temperatura} />}
                    </div>
                    {(() => {
                      const l = loaccDe(embudoId, r.etapa, r.loacc_registrado);
                      if (!l) return null;
                      const orden = ["L", "O", "A", "C1", "C2"];
                      return <div className="carta-loacc" title={`LOACC: ${NOMBRE_LOACC[l]}`}>{orden.map((k) => <span key={k} className={k === l ? "actual" : orden.indexOf(k) < orden.indexOf(l) ? "hecho" : ""}>{k}</span>)}</div>;
                    })()}
                    {esComprador ? (
                      <>
                        {m && <div className="carta-inm">Consultó por {INM[m.inmueble] || m.inmueble}</div>}
                        {m && (m.etapa_compra || m.capital || m.interes_visita) && (
                          <div className="carta-meta">
                            {[...new Set([m.etapa_compra, m.capital, m.interes_visita].filter(Boolean))].map((t: any) => <span key={t} className="chip" title={oracion(t)}>{oracion(corto(t))}</span>)}
                          </div>
                        )}
                      </>
                    ) : (
                      <>
                        {inm && <div className="carta-inm" title={inm}>{inm}</div>}
                        {(r.situacion || r.urgencia_form || r.capital || r.semaforo_desc || r.avatar || r.carril) && (
                          <div className="carta-meta">
                            {r.avatar && <span className="chip" title={AVATARES[r.avatar as Avatar]?.nombre}>{r.avatar} · {AVATARES[r.avatar as Avatar]?.corto}</span>}
                            {r.carril && <span className="chip" title="Carril de nutrición">{CARRILES[r.carril as Carril]?.nombre || r.carril}</span>}
                            {r.semaforo_desc && <span className={`chip sem-${r.semaforo_desc}`}>{r.semaforo_desc}</span>}
                            {r.situacion && <span className="chip">{corto(r.situacion)}</span>}
                            {r.urgencia_form && /urgente/i.test(r.urgencia_form) && <span className="chip urgente">Urgente</span>}
                            {r.capital && <span className="chip">{corto(r.capital)}</span>}
                          </div>
                        )}
                      </>
                    )}
                    {siguiente && <div className="carta-prox" title={siguiente}>{siguiente}</div>}
                    <div className="carta-pie">
                      <span>{esComprador ? `Entró ${m?.creado ? new Date(m.creado).toLocaleDateString("es-AR", { day: "numeric", month: "short" }) : ""}` : r.inm_barrio || r.barrio || "Sin barrio"}</span>
                      <span className={estanc ? "alerta" : d > 14 && !et.cierre ? "alerta" : ""}>{estanc ? `Sin gestión ${hace(r.ultima_gestion)}` : `${d} d en etapa`}</span>
                    </div>
                    {puede && (
                      <div className="carta-acc">
                        <button className="chico" onClick={() => setRegistro({ contactId: r.contact_id, nombre: r.nombre, telefono: r.telefono, relaciones: [{ id: r.id, unidad: r.unidad, embudo: r.embudo }] })}>Registrar</button>
                        <Link to={`/contactos/${r.contact_id}?rel=${r.id}`} className="boton chico">Ficha</Link>
                        <select className="chico" aria-label="Mover a otra etapa" value={r.etapa} onChange={(e) => mover(r.id, e.target.value)}>
                          {etapas.map((x) => <option key={x.id} value={x.id}>{x.id === r.etapa ? "Mover a…" : x.nombre}</option>)}
                        </select>
                        {!et.cierre && <Descartar relationId={r.id} embudo={r.embudo} nombre={r.nombre.split(" ")[0]} alCambiar={cargar} />}
                      </div>
                    )}
                  </div>
                );
              })}
              {cartas.length > (limite[et.id] || 20) && <button className="chico ver-mas" onClick={() => setLimite({ ...limite, [et.id]: (limite[et.id] || 20) + 30 })}>Ver {Math.min(30, cartas.length - (limite[et.id] || 20))} más de {cartas.length}</button>}
            </div>
          );
        })}
      </div>
      {registro && <Registro ctx={registro} alCerrar={(c) => { setRegistro(null); if (c) cargar(); }} />}
      {pedir && pedir.etapa !== "nutricion" && (
        <ProximoPaso etapa={emb.etapas.find((x) => x.id === pedir.etapa)?.nombre || pedir.etapa} sugerido={PROXIMO_HITO[embudoId]?.[pedir.etapa]} alCancelar={() => setPedir(null)}
          alConfirmar={(texto, fecha) => { const p = pedir; setPedir(null); mover(p.id, p.etapa, { texto, fecha }); }} />
      )}
      {pedir && pedir.etapa === "nutricion" && (
        <div className="modal-fondo" onClick={() => setPedir(null)}>
          <div className="modal" style={{ maxWidth: 440 }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-cab"><h2>¿A qué carril de nutrición?</h2><button className="icono" onClick={() => setPedir(null)} aria-label="Cerrar">✕</button></div>
            <div className="opciones">{(["N1", "N2", "N3", "N4", "N5", "R"] as Carril[]).map((c) => <button key={c} className={carril === c ? "activo" : ""} title={CARRILES[c].quien} onClick={() => setCarril(c)}>{CARRILES[c].nombre}</button>)}</div>
            <p className="sub chico">{CARRILES[carril].quien}</p>
            <div className="fila" style={{ justifyContent: "flex-end", marginTop: 12 }}>
              <button onClick={() => setPedir(null)}>Cancelar</button>
              <button className="primario" onClick={async () => { const p = pedir; setPedir(null); const { error } = await supabase.rpc("crm_a_nutricion", { p_relation: p.id, p_carril: carril, p_motivo: "Movido desde el kanban" }); if (error) alert(error.message); cargar(); }}>Pasar a nutrición</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
