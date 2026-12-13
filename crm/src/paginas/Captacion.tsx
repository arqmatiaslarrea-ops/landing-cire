import { useEffect, useState } from "react";
import { supabase, usd } from "../config";
import { useYo } from "../main";
import { CARRILES, rangoSonda, rangosAlDia, type Carril } from "../captacion";

// Lo que el captador necesita para trabajar sin improvisar: rangos de sonda (Mati los carga cada lunes),
// el material que va en los mensajes y los guiones de WhatsApp por avatar y carril.
const TIPOS: Record<string, string> = { departamento: "Departamento", ph: "PH", casa: "Casa" };
const GRUPO: Record<string, string> = { GEN: "Sin avatar", postvisita: "Después de la visita", barrido: "Barrido" };

export default function Captacion() {
  const yo = useYo();
  const [pestana, setPestana] = useState<"rangos" | "material" | "guiones">("rangos");
  const [rangos, setRangos] = useState<any[]>([]);
  const [material, setMaterial] = useState<any[]>([]);
  const [guiones, setGuiones] = useState<any[]>([]);
  const [nuevo, setNuevo] = useState({ barrio: "", tipo: "departamento", usd_m2_min: "", usd_m2_max: "", nota: "" });
  const [m2, setM2] = useState("70");
  const [aviso, setAviso] = useState("");
  const cargar = () => {
    supabase.from("crm_sondas_rangos").select("*").order("barrio").order("tipo").then(({ data }) => setRangos(data || []));
    supabase.from("crm_material").select("*").order("clave").then(({ data }) => setMaterial(data || []));
    supabase.from("crm_guiones_wa").select("*").order("grupo").order("paso").then(({ data }) => setGuiones(data || []));
  };
  useEffect(cargar, []);
  const avisar = (t: string) => { setAviso(t); setTimeout(() => setAviso(""), 2500); };
  const ultima = rangos.map((r) => r.updated_at).sort().pop();

  const guardarRango = async () => {
    const min = Number(nuevo.usd_m2_min), max = Number(nuevo.usd_m2_max);
    if (!nuevo.barrio.trim() || !min || !max || max < min) return avisar("Completá zona, tipo y un mínimo menor o igual al máximo.");
    const { error } = await supabase.from("crm_sondas_rangos").upsert({ barrio: nuevo.barrio.trim(), tipo: nuevo.tipo, usd_m2_min: min, usd_m2_max: max, nota: nuevo.nota || null, semana: new Date().toISOString().slice(0, 10), cargado_por: yo.clave, updated_at: new Date().toISOString() }, { onConflict: "barrio,tipo" });
    if (error) return avisar("Solo un administrador puede cargar rangos.");
    setNuevo({ ...nuevo, barrio: "", usd_m2_min: "", usd_m2_max: "", nota: "" }); cargar(); avisar("Rango guardado.");
  };
  const actualizarRango = async (r: any, campo: string, valor: string) => {
    const v = campo === "nota" ? valor || null : Number(valor);
    if (campo !== "nota" && (!v || Number(v) <= 0)) return;
    const { error } = await supabase.from("crm_sondas_rangos").update({ [campo]: v, semana: new Date().toISOString().slice(0, 10), cargado_por: yo.clave, updated_at: new Date().toISOString() }).eq("id", r.id);
    if (error) return avisar(error.message.includes("check") ? "El mínimo tiene que ser menor o igual al máximo." : "Solo un administrador puede editar rangos.");
    cargar();
  };
  const confirmarSemana = async () => {
    const { error } = await supabase.from("crm_sondas_rangos").update({ semana: new Date().toISOString().slice(0, 10), cargado_por: yo.clave, updated_at: new Date().toISOString() }).not("id", "is", null);
    if (!error) { cargar(); avisar("Rangos confirmados para esta semana."); }
  };
  const guardarMaterial = async (m: any, url: string) => {
    const { error } = await supabase.from("crm_material").update({ url: url.trim() || null, updated_at: new Date().toISOString() }).eq("clave", m.clave);
    avisar(error ? "Solo un administrador puede editar el material." : "Link guardado."); cargar();
  };
  const guardarGuion = async (g: any, texto: string) => {
    if (texto.trim() === g.texto) return;
    const { error } = await supabase.from("crm_guiones_wa").update({ texto: texto.trim(), actualizado: new Date().toISOString() }).eq("id", g.id);
    avisar(error ? "Solo un administrador puede editar los guiones." : "Guion guardado."); cargar();
  };
  const grupos = [...new Set(guiones.map((g) => g.grupo))];

  return (
    <>
      <div className="cabecera">
        <div><h1>Captación</h1><p className="sub">Rangos de sonda, material y guiones de WhatsApp. Lo carga Mati; el captador lo usa desde la Tanda y la ficha.</p></div>
      </div>
      {aviso && <p className="aviso-ok" role="status">{aviso}</p>}
      <div className="segmentos" style={{ marginBottom: 14 }}>
        {([["rangos", "Rangos de sonda"], ["material", "Material"], ["guiones", "Guiones de WhatsApp"]] as const).map(([k, t]) => <button key={k} className={pestana === k ? "activo" : ""} onClick={() => setPestana(k)}>{t}</button>)}
      </div>

      {pestana === "rangos" && (
        <div className="tarjeta">
          <h2 style={{ marginTop: 0 }}>Rangos de sonda por zona y tipo</h2>
          <p className="sub chico">USD por m², calculados con la oferta máxima (ARV × 0,70 − obra − gastos). El captador nunca tira un número fuera del rango. Se revisan cada lunes.</p>
          {!rangosAlDia(ultima) && <p className="aviso">{rangos.length ? `Los rangos no se revisaron esta semana (último cambio: ${new Date(ultima).toLocaleDateString("es-AR")}).` : "Todavía no hay rangos cargados: sin rango, el captador no puede tirar números."} {yo.admin && rangos.length > 0 && <button className="chico" onClick={confirmarSemana}>Siguen igual esta semana</button>}</p>}
          <label className="campo chico" style={{ maxWidth: 220 }}>Ver el rango para (m²)<input inputMode="numeric" value={m2} onChange={(e) => setM2(e.target.value)} /></label>
          <table className="tabla">
            <thead><tr><th>Zona</th><th>Tipo</th><th>USD/m² mín.</th><th>USD/m² máx.</th><th>Para {m2 || "?"} m²</th><th>Nota</th><th>Revisado</th></tr></thead>
            <tbody>
              {rangos.map((r) => {
                const rg = rangoSonda(r, Number(m2));
                return (
                  <tr key={r.id}>
                    <td>{r.barrio}</td><td>{TIPOS[r.tipo] || r.tipo}</td>
                    <td>{yo.admin ? <input style={{ width: 80 }} defaultValue={r.usd_m2_min} onBlur={(e) => e.target.value !== String(r.usd_m2_min) && actualizarRango(r, "usd_m2_min", e.target.value)} /> : r.usd_m2_min}</td>
                    <td>{yo.admin ? <input style={{ width: 80 }} defaultValue={r.usd_m2_max} onBlur={(e) => e.target.value !== String(r.usd_m2_max) && actualizarRango(r, "usd_m2_max", e.target.value)} /> : r.usd_m2_max}</td>
                    <td>{rg ? `${usd(rg.min)} a ${usd(rg.max)}` : "—"}</td>
                    <td>{yo.admin ? <input defaultValue={r.nota || ""} onBlur={(e) => e.target.value !== (r.nota || "") && actualizarRango(r, "nota", e.target.value)} /> : r.nota}</td>
                    <td><small className="sub">{new Date(r.updated_at).toLocaleDateString("es-AR")}</small></td>
                  </tr>
                );
              })}
              {!rangos.length && <tr><td colSpan={7} className="sub">Sin rangos.</td></tr>}
            </tbody>
          </table>
          {yo.admin && (
            <div className="fila" style={{ marginTop: 12, flexWrap: "wrap" }}>
              <input placeholder="Zona (ej. Coghlan)" value={nuevo.barrio} onChange={(e) => setNuevo({ ...nuevo, barrio: e.target.value })} />
              <select value={nuevo.tipo} onChange={(e) => setNuevo({ ...nuevo, tipo: e.target.value })}>{Object.entries(TIPOS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
              <input style={{ width: 110 }} inputMode="numeric" placeholder="USD/m² mín." value={nuevo.usd_m2_min} onChange={(e) => setNuevo({ ...nuevo, usd_m2_min: e.target.value })} />
              <input style={{ width: 110 }} inputMode="numeric" placeholder="USD/m² máx." value={nuevo.usd_m2_max} onChange={(e) => setNuevo({ ...nuevo, usd_m2_max: e.target.value })} />
              <input placeholder="Nota (opcional)" value={nuevo.nota} onChange={(e) => setNuevo({ ...nuevo, nota: e.target.value })} />
              <button className="primario" onClick={guardarRango}>Agregar rango</button>
            </div>
          )}
        </div>
      )}

      {pestana === "material" && (
        <div className="tarjeta">
          <h2 style={{ marginTop: 0 }}>Material de los mensajes</h2>
          <p className="sub chico">Cada link reemplaza su marca en los guiones. Mientras falte, la Tanda avisa "completá antes de mandar".</p>
          {material.map((m) => (
            <div key={m.clave} className="item">
              <div className="item-txt"><span className="item-nombre">{m.titulo}</span><small className="sub">{m.nota}{!m.url ? " · falta el link" : ""}</small></div>
              <div className="item-acc" style={{ flex: 1 }}>
                {yo.admin ? <input style={{ width: "100%" }} placeholder="https://…" defaultValue={m.url || ""} onBlur={(e) => e.target.value !== (m.url || "") && guardarMaterial(m, e.target.value)} />
                  : m.url ? <a href={m.url} target="_blank" rel="noreferrer">Abrir</a> : <span className="sub">—</span>}
              </div>
            </div>
          ))}
        </div>
      )}

      {pestana === "guiones" && grupos.map((gr) => (
        <details key={gr} className="tarjeta">
          <summary><b>{GRUPO[gr] || CARRILES[gr as Carril]?.nombre || gr}</b> <small className="sub">{guiones.filter((g) => g.grupo === gr).length} mensajes</small></summary>
          {guiones.filter((g) => g.grupo === gr).map((g) => (
            <div key={g.id} className="nota">
              <small className="sub"><b>{g.tipo === "secuencia" ? `Día ${g.dia}${g.llamada ? " + llamada" : ""}` : g.tipo === "nutricion" ? `Toque ${g.paso + 1}` : g.nota || g.tipo}</b>{g.nota && g.tipo !== "charla" && g.tipo !== "objecion" ? ` · ${g.nota}` : ""}</small>
              {yo.admin ? <textarea rows={3} style={{ width: "100%" }} defaultValue={g.texto} onBlur={(e) => guardarGuion(g, e.target.value)} /> : <p>{g.texto}</p>}
            </div>
          ))}
        </details>
      ))}
      {pestana === "guiones" && <p className="sub chico">Marcas: {"{nombre}"}, {"{captador}"}, {"{barrio}"}, {"{en_barrio}"}, {"{calle}"} y {"{link:clave}"} se completan solas; {"{día}"}, {"{hora}"} y {"{fecha}"} se completan a mano antes de mandar.</p>}
    </>
  );
}
