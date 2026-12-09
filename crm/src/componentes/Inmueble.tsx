import { useState } from "react";
import { supabase } from "../config";

// Resumen del inmueble del vendedor motivado: lo primero que se ve en la ficha.
// Los datos viven en el perfil "vendedor_motivado" (vienen del formulario) y se pueden corregir acá mismo.
const CAMPOS: { k: string; label: string; ancho?: boolean }[] = [
  { k: "direccion", label: "Calle y altura", ancho: true },
  { k: "barrio", label: "Barrio" },
  { k: "tamanio_m2", label: "Metros" },
  { k: "precio_pretendido", label: "Valor pretendido" },
  { k: "tipo_propiedad", label: "Tipo" },
  { k: "ambientes", label: "Ambientes" },
  { k: "situacion", label: "Situación" },
  { k: "urgencia", label: "Urgencia" },
  // Formulario v2 (06/12/2026): lo que el bot ya no pregunta
  { k: "titularidad", label: "Quién vende" },
  { k: "cantidad_duenos", label: "Cantidad de dueños" },
  { k: "acuerdo_duenos", label: "¿Todos de acuerdo?" },
  { k: "avanza_30_45", label: "¿Avanza en 30-45 días?" },
  { k: "restriccion_tiempo", label: "Restricción de tiempo", ancho: true },
  { k: "afectaciones", label: "Afectaciones", ancho: true },
  { k: "publicada", label: "¿Publicada?" },
  { k: "link_publicacion", label: "Link de la publicación" },
];
const SEMAFORO: Record<string, { texto: string; color: string }> = {
  califica: { texto: "Califica", color: "#1f7a3e" },
  revisar: { texto: "Revisar", color: "#a86b00" },
  no_califica: { texto: "No califica", color: "#b3261e" },
};
const vacio = (v: unknown) => v == null || v === "" || /^no especificad/i.test(String(v));

export default function Inmueble({ contactId, datos, puede, alGuardar }: { contactId: string; datos: Record<string, any>; puede: boolean; alGuardar: () => void }) {
  const [editando, setEditando] = useState<string | null>(null);
  const [valor, setValor] = useState("");

  const guardar = async (k: string) => {
    const nuevos = { ...datos, [k]: valor.trim() || null };
    const { error } = await supabase.from("crm_contact_profiles").update({ datos: nuevos, updated_at: new Date().toISOString() }).eq("contact_id", contactId).eq("perfil", "vendedor_motivado");
    setEditando(null);
    if (!error) alGuardar();
  };
  const lugar = datos.direccion ? `${datos.direccion}${datos.barrio ? `, ${datos.barrio}` : ""}, Ciudad Autónoma de Buenos Aires, Argentina` : null;
  const mapa = lugar ? `https://www.google.com/maps/search/${encodeURIComponent(lugar)}` : null;

  return (
    <div className="tarjeta inmueble">
      <div className="fila" style={{ justifyContent: "space-between" }}>
        <h2 style={{ margin: 0 }}>Inmueble</h2>
        {mapa && <a href={mapa} target="_blank" rel="noreferrer" className="chico">Ver en el mapa</a>}
      </div>
      {datos.calificacion && SEMAFORO[datos.calificacion] && (
        <p className="chico" style={{ margin: "8px 0 0" }}>
          <strong style={{ color: SEMAFORO[datos.calificacion].color }}>{SEMAFORO[datos.calificacion].texto}</strong>
          {datos.calificacion_motivos ? ` · ${datos.calificacion_motivos}` : ""}
          {datos.codigo_ref ? ` · Ficha ${datos.codigo_ref}` : ""}
          {datos.angulo ? ` · Ángulo ${datos.angulo}` : ""}
        </p>
      )}
      <div className="inmueble-grilla">
        {CAMPOS.map(({ k, label, ancho }) => (
          <div key={k} className={`inmueble-dato ${ancho ? "ancho" : ""}`}>
            <span className="sub">{label}</span>
            {editando === k ? (
              <input autoFocus value={valor} onChange={(e) => setValor(e.target.value)} onBlur={() => guardar(k)} onKeyDown={(e) => { if (e.key === "Enter") guardar(k); if (e.key === "Escape") setEditando(null); }} />
            ) : k === "link_publicacion" && !vacio(datos[k]) && /^https?:/.test(String(datos[k])) ? (
              <a href={String(datos[k])} target="_blank" rel="noreferrer" className="inmueble-valor">Abrir publicación</a>
            ) : (
              <button className={`inmueble-valor ${vacio(datos[k]) ? "falta" : ""}`} disabled={!puede} onClick={() => { setEditando(k); setValor(vacio(datos[k]) ? "" : String(datos[k])); }}>
                {vacio(datos[k]) ? (puede ? "Completar" : "—") : String(datos[k])}
              </button>
            )}
          </div>
        ))}
      </div>
      {lugar && (
        <iframe className="mapa" title={`Mapa de ${datos.direccion}`} loading="lazy" referrerPolicy="no-referrer-when-downgrade"
          src={`https://maps.google.com/maps?q=${encodeURIComponent(lugar)}&z=16&output=embed`} />
      )}
    </div>
  );
}
