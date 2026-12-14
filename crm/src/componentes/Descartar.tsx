import { useEffect, useState } from "react";
import { MOTIVOS_DESCARTE, supabase } from "../config";
import { A_NUTRICION, A_NUTRICION_INVERSOR, CARRILES, MOTIVOS_DESCARTE_INVERSOR, MOTIVOS_DESCARTE_VENDEDOR, type Carril } from "../captacion";

// Botón único para descartar (o reactivar) una oportunidad desde cualquier pantalla.
// Cierra sus tareas, da de baja las secuencias y deja el motivo en el historial.
// En Vendedores motivados se descarta solo por motivos duros: lo demás va a un carril de nutrición, no a la basura.
export default function Descartar({ relationId, nombre, descartado, alCambiar, chico = true, abrir = 0, embudo }: { relationId: string; nombre?: string; descartado?: boolean; alCambiar: () => void; chico?: boolean; abrir?: number; embudo?: string }) {
  const inversor = embudo === "inversores";
  const vendedor = embudo === "vendedores_motivados" || inversor; // los dos descartan solo por motivos duros y nutren el resto
  const lista = inversor ? MOTIVOS_DESCARTE_INVERSOR : vendedor ? MOTIVOS_DESCARTE_VENDEDOR : MOTIVOS_DESCARTE;
  const aNutricion = inversor ? A_NUTRICION_INVERSOR : A_NUTRICION;
  const [abierto, setAbierto] = useState(false);
  useEffect(() => { if (abrir) setAbierto(true); }, [abrir]); // la ficha lo abre desde "Qué hago ahora"
  const [motivo, setMotivo] = useState(lista[0]);
  const [nutrir, setNutrir] = useState<{ motivo: string; carril: Carril } | null>(null);
  const [otro, setOtro] = useState("");
  const [error, setError] = useState("");

  if (descartado) {
    return <button className={`link ${chico ? "chico" : ""}`} onClick={async (e) => { e.stopPropagation(); const { error } = await supabase.rpc("crm_reactivar", { p_relation: relationId }); if (!error) alCambiar(); }}>Reactivar</button>;
  }
  const confirmar = async () => {
    if (nutrir) {
      const { error } = await supabase.rpc("crm_a_nutricion", { p_relation: relationId, p_carril: nutrir.carril, p_motivo: nutrir.motivo });
      if (error) return setError(error.message.includes("unidad") ? "No operás esa unidad." : error.message);
    } else {
      if (motivo === "Otro" && vendedor && !otro.trim()) return setError("Contá en una línea por qué se descarta.");
      const m = motivo === "Otro" ? otro.trim() || "Otro" : motivo;
      const { error } = await supabase.rpc("crm_descartar", { p_relation: relationId, p_motivo: m });
      if (error) return setError(error.message.includes("unidad") ? "No operás esa unidad." : error.message);
    }
    setAbierto(false); alCambiar();
  };
  return (
    <>
      <button className={`descartar ${chico ? "chico" : ""}`} onClick={(e) => { e.stopPropagation(); setAbierto(true); setError(""); }} title="Descartar este lead">Descartar</button>
      {abierto && (
        <div className="modal-fondo" onClick={(e) => { e.stopPropagation(); setAbierto(false); }}>
          <div className="modal" style={{ maxWidth: 480 }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-cab"><h2>Descartar{nombre ? ` a ${nombre}` : ""}</h2><button className="icono" onClick={() => setAbierto(false)} aria-label="Cerrar">✕</button></div>
            {vendedor ? (
              <>
                <p className="sub chico">Se descarta solo por estos motivos. Se cierran sus tareas y queda en el historial; se puede reactivar.</p>
                <div className="opciones">
                  {lista.map((m) => <button key={m} className={!nutrir && motivo === m ? "activo" : ""} onClick={() => { setMotivo(m); setNutrir(null); }}>{m}</button>)}
                </div>
                <p className="sub chico" style={{ marginTop: 12 }}><b>No se descarta, va a nutrición:</b></p>
                <div className="opciones">
                  {aNutricion.map((n) => <button key={n.motivo} className={nutrir?.motivo === n.motivo ? "activo" : ""} title={CARRILES[n.carril].nombre} onClick={() => setNutrir(n)}>{n.motivo}</button>)}
                </div>
                {nutrir && <p className="aviso-ok chico">Pasa a {CARRILES[nutrir.carril].nombre}. {inversor ? "La ficha te muestra el mensaje y la fecha de cada toque." : "La Tanda te muestra cuándo toca cada mensaje."}</p>}
                <p className="sub chico">{inversor ? "Si es un colega que trae clientes, no lo descartes: cambiale el avatar a I4 en la ficha." : "Si es una inmobiliaria o un colega, no lo descartes: cambiale el avatar a A6 en la ficha."}</p>
              </>
            ) : (
              <>
                <p className="sub chico">Se cierran sus tareas y sus mails automáticos. Queda en el historial y se puede reactivar.</p>
                <div className="opciones">
                  {lista.map((m) => <button key={m} className={motivo === m ? "activo" : ""} onClick={() => setMotivo(m)}>{m}</button>)}
                </div>
              </>
            )}
            {!nutrir && motivo === "Otro" && <label className="campo chico">¿Cuál?<input value={otro} onChange={(e) => setOtro(e.target.value)} autoComplete="off" /></label>}
            {error && <p className="aviso">{error}</p>}
            <div className="fila" style={{ justifyContent: "flex-end", marginTop: 14 }}>
              <button onClick={() => setAbierto(false)}>Cancelar</button>
              <button className="primario" onClick={confirmar}>{nutrir ? "Pasar a nutrición" : "Descartar"}</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
