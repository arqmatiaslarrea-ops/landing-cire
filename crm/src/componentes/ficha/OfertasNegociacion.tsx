import { forwardRef, useEffect, useImperativeHandle, useState } from "react";
import { hoyBA, supabase, usd } from "../../config";
import { useYo } from "../../main";
import GenerarOferta from "../GenerarOferta";

const ESTADO: Record<string, string> = {
  borrador: "Borrador", enviada: "Esperando respuesta", contraoferta: "Contraoferta", negociando: "Negociando",
  aceptada: "Aceptada", rechazada: "Rechazada", sin_respuesta: "Sin respuesta", vencida: "Vencida", cerrada: "Comprada",
};
const MOV: Record<string, string> = { oferta: "Oferta de CIRE", contraoferta: "Contraoferta del vendedor", respuesta: "Respuesta", nota: "Nota" };
const ETAPAS_PREVIAS = ["nuevo", "contactado", "descubrimiento", "calificado", "visita"];

type Props = { contactId: string; rel: any | null; puede: boolean; direccion?: string; barrio?: string; propiedades: any[]; alCambiar: () => void };
export type OfertasRef = { nueva: () => void };

// Ofertas al vendedor y el historial de la negociación, número por número.
const OfertasNegociacion = forwardRef<OfertasRef, Props>(({ contactId, rel, puede, direccion, barrio, propiedades, alCambiar }, ref) => {
  const yo = useYo();
  const [ofertas, setOfertas] = useState<any[]>([]);
  const [movs, setMovs] = useState<Record<string, any[]>>({});
  const [nueva, setNueva] = useState<any | null>(null);
  const [mov, setMov] = useState<{ oferta: any; tipo: string; monto: string; nota: string } | null>(null);

  const cargar = async () => {
    const ids = propiedades.map((p) => p.id);
    const filtro = ids.length ? `contact_id.eq.${contactId},propiedad_id.in.(${ids.join(",")})` : `contact_id.eq.${contactId}`;
    const { data } = await supabase.from("crm_ofertas").select("*").or(filtro).order("fecha", { ascending: false });
    setOfertas(data || []);
    if (data?.length) {
      const { data: m } = await supabase.from("crm_oferta_movimientos").select("*").in("oferta_id", data.map((o) => o.id)).order("created_at");
      const porOferta: Record<string, any[]> = {};
      (m || []).forEach((x) => (porOferta[x.oferta_id] ||= []).push(x));
      setMovs(porOferta);
    }
  };
  useEffect(() => { cargar(); }, [contactId, propiedades.length]);

  const abrirNueva = () => setNueva({ fecha: hoyBA(), monto: "", validez: 3, direccion: direccion || propiedades[0]?.direccion || "", propiedad_id: propiedades[0]?.id || "", observaciones: "" });
  useImperativeHandle(ref, () => ({ nueva: abrirNueva }));

  const moverRel = async (etapa: string) => {
    if (!rel || rel.etapa === etapa) return;
    await supabase.from("crm_relations").update({ etapa, updated_at: new Date().toISOString() }).eq("id", rel.id);
    await supabase.from("crm_activities").insert({ contact_id: contactId, unidad: rel.unidad, tipo: "cambio_etapa", autor: yo.clave, detalle: { de: rel.etapa, a: etapa, embudo: rel.embudo } });
  };

  const guardarNueva = async () => {
    const monto = Number(nueva.monto);
    if (!monto) return;
    const { data, error } = await supabase.from("crm_ofertas").insert({
      fecha: nueva.fecha, direccion: nueva.direccion || null, barrio: barrio || null, monto_usd: monto, validez_dias_habiles: Number(nueva.validez) || 3,
      contact_id: contactId, propiedad_id: nueva.propiedad_id || null, responsable: yo.clave, estado: "enviada", visitada: !nueva.para_filtrar, para_filtrar: !!nueva.para_filtrar, observaciones: nueva.observaciones || null,
    }).select("id").single();
    if (error) return alert("No se pudo guardar la oferta: " + error.message);
    await supabase.from("crm_oferta_movimientos").insert({ oferta_id: data.id, tipo: "oferta", de: "cire", monto_usd: monto, nota: nueva.observaciones || null, autor: yo.clave });
    if (rel && ETAPAS_PREVIAS.includes(rel.etapa)) await moverRel("oferta_enviada");
    setNueva(null); cargar(); alCambiar();
  };

  const guardarMov = async () => {
    if (!mov) return;
    const monto = mov.monto ? Number(mov.monto) : null;
    const o = mov.oferta;
    const cambios: any = { updated_at: new Date().toISOString() };
    let etapaRel: string | null = null;
    if (mov.tipo === "contraoferta") { cambios.contraoferta_usd = monto; cambios.estado = "contraoferta"; etapaRel = "negociacion"; }
    if (mov.tipo === "oferta") { cambios.monto_usd = monto; cambios.estado = "negociando"; etapaRel = "negociacion"; }
    if (mov.tipo === "aceptada") { cambios.estado = "aceptada"; etapaRel = "reserva"; }
    if (mov.tipo === "rechazada") { cambios.estado = "rechazada"; }
    const tipoMov = ["aceptada", "rechazada"].includes(mov.tipo) ? "respuesta" : mov.tipo;
    const nota = mov.tipo === "aceptada" ? `Aceptó. ${mov.nota}`.trim() : mov.tipo === "rechazada" ? `Rechazó. ${mov.nota}`.trim() : mov.nota || null;
    await supabase.from("crm_oferta_movimientos").insert({ oferta_id: o.id, tipo: tipoMov, de: mov.tipo === "oferta" ? "cire" : "vendedor", monto_usd: monto, nota, autor: yo.clave });
    if (Object.keys(cambios).length > 1) await supabase.from("crm_ofertas").update(cambios).eq("id", o.id);
    if (etapaRel) await moverRel(etapaRel);
    setMov(null); cargar(); alCambiar();
  };

  return (
    <div className="tarjeta" id="ofertas">
      <div className="fila" style={{ justifyContent: "space-between" }}>
        <h2 style={{ margin: 0 }}>Ofertas y negociación</h2>
        {puede && <button className="chico primario" onClick={abrirNueva}>+ Cargar oferta</button>}
      </div>
      {!ofertas.length && !nueva && <p className="sub">Todavía no hay ofertas. Oferta escrita, en USD, dentro de las 48 h de la visita; o una oferta para filtrar, sin visita.</p>}

      {nueva && (
        <div className="form-oferta">
          <div className="grilla-campos">
            <label className="campo chico">Monto ofertado (USD)<input type="number" autoFocus value={nueva.monto} onChange={(e) => setNueva({ ...nueva, monto: e.target.value })} /></label>
            <label className="campo chico">Fecha<input type="date" value={nueva.fecha} onChange={(e) => setNueva({ ...nueva, fecha: e.target.value })} /></label>
            <label className="campo chico">Validez (días hábiles)<input type="number" value={nueva.validez} onChange={(e) => setNueva({ ...nueva, validez: e.target.value })} /></label>
            {propiedades.length > 0 ? (
              <label className="campo chico">Propiedad<select value={nueva.propiedad_id} onChange={(e) => setNueva({ ...nueva, propiedad_id: e.target.value, direccion: propiedades.find((p) => p.id === e.target.value)?.direccion || nueva.direccion })}>
                {propiedades.map((p) => <option key={p.id} value={p.id}>{p.direccion}</option>)}
              </select></label>
            ) : (
              <label className="campo chico">Dirección<input value={nueva.direccion} onChange={(e) => setNueva({ ...nueva, direccion: e.target.value })} /></label>
            )}
          </div>
          <label className="fila chico" title="Oferta sin visita, para sacar del medio un lead mal nutrido o cruzado"><input type="checkbox" checked={!!nueva.para_filtrar} onChange={(e) => setNueva({ ...nueva, para_filtrar: e.target.checked })} /> Oferta para filtrar (sin visita)</label>
          <label className="campo chico">Condiciones o comentario<textarea rows={2} value={nueva.observaciones} onChange={(e) => setNueva({ ...nueva, observaciones: e.target.value })} /></label>
          <div className="fila" style={{ justifyContent: "flex-end" }}>
            <button className="enlace" onClick={() => setNueva(null)}>Cancelar</button>
            <button className="primario" disabled={!nueva.monto} onClick={guardarNueva}>Guardar oferta</button>
          </div>
        </div>
      )}

      {ofertas.map((o) => (
        <div key={o.id} className="oferta-bloque">
          <div className="fila" style={{ justifyContent: "space-between" }}>
            <div><strong>{usd(o.monto_usd)}</strong> <span className={`chip ${o.estado}`}>{ESTADO[o.estado] || o.estado}</span>{o.para_filtrar && <span className="chip" title="Sin visita">Para filtrar</span>}
              <small className="sub"> {o.direccion || ""} · {new Date(o.fecha + "T12:00").toLocaleDateString("es-AR")}{o.vence ? ` · vence ${new Date(o.vence + "T12:00").toLocaleDateString("es-AR")}` : ""}</small></div>
            <div className="fila">
              {o.doc_url && <a className="chico" href={o.doc_url} target="_blank" rel="noreferrer">Documento</a>}
              {puede && o.propiedad_id && !o.doc_url && <GenerarOferta propiedadId={o.propiedad_id} montoSugerido={o.monto_usd} alCrear={cargar} />}
            </div>
          </div>
          <ol className="negociacion">
            {(movs[o.id] || []).map((m) => (
              <li key={m.id} className={m.de === "vendedor" ? "vendedor" : "cire"}>
                <span className="neg-quien">{MOV[m.tipo]}</span>
                {m.monto_usd != null && <strong> {usd(m.monto_usd)}</strong>}
                {m.nota && <span> — {m.nota}</span>}
                <small className="sub"> · {new Date(m.created_at).toLocaleDateString("es-AR", { day: "numeric", month: "short" })}</small>
              </li>
            ))}
          </ol>
          {puede && !["rechazada", "cerrada", "vencida", "sin_respuesta"].includes(o.estado) && (
            mov?.oferta.id === o.id ? (
              <div className="form-oferta">
                <div className="segmentos" style={{ marginBottom: 8 }}>
                  {[["contraoferta", "Contraoferta del vendedor"], ["oferta", "Nuevo número de CIRE"], ["aceptada", "Aceptó"], ["rechazada", "Rechazó"], ["nota", "Nota"]].map(([k, v]) => (
                    <button key={k} className={mov!.tipo === k ? "activo" : ""} onClick={() => setMov((v) => v && { ...v, tipo: k })}>{v}</button>
                  ))}
                </div>
                <div className="fila">
                  {["contraoferta", "oferta"].includes(mov!.tipo) && <input type="number" placeholder="Monto USD" value={mov!.monto} onChange={(e) => setMov((v) => v && { ...v, monto: e.target.value })} />}
                  <input style={{ flex: 1 }} placeholder="Comentario (qué dijo, condiciones…)" value={mov!.nota} onChange={(e) => setMov((v) => v && { ...v, nota: e.target.value })} />
                  <button className="primario" disabled={["contraoferta", "oferta"].includes(mov!.tipo) && !mov!.monto} onClick={guardarMov}>Guardar</button>
                  <button className="enlace" onClick={() => setMov(null)}>Cancelar</button>
                </div>
              </div>
            ) : (
              <button className="chico" onClick={() => setMov({ oferta: o, tipo: "contraoferta", monto: "", nota: "" })}>Registrar respuesta o contraoferta</button>
            )
          )}
        </div>
      ))}
    </div>
  );
});
export default OfertasNegociacion;
