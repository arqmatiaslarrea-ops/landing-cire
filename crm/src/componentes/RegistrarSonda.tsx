import { useEffect, useMemo, useState } from "react";
import { supabase, usd } from "../config";
import { useYo } from "../main";
import { dentroDelRango, rangoSonda, rangosAlDia } from "../captacion";

// Sonda con número: valor de referencia verbal o por WhatsApp, dentro del rango por zona y tipo que Mati carga cada lunes.
// No es la oferta escrita (esa sale después de la visita, con la plantilla y la firma de Mati). Cuenta como oferta del 5+5+5.
const TIPOS = [["departamento", "Departamento"], ["ph", "PH"], ["casa", "Casa"]] as const;
const tipoDe = (t?: string | null) => (/ph/i.test(t || "") ? "ph" : /casa/i.test(t || "") ? "casa" : /depto|departamento/i.test(t || "") ? "departamento" : "");
const numero = (v: unknown) => { const n = Number(String(v ?? "").replace(/[^\d.,]/g, "").replace(/\./g, "").replace(",", ".")); return Number.isFinite(n) && n > 0 ? n : null; };

export default function RegistrarSonda({ contactId, relationId, unidad, barrio, tipo, m2, alCerrar }: { contactId: string; relationId: string; unidad: string; barrio?: string | null; tipo?: string | null; m2?: unknown; alCerrar: (hecho: boolean) => void }) {
  const yo = useYo();
  const [rangos, setRangos] = useState<any[]>([]);
  const [b, setB] = useState(barrio || "");
  const [t, setT] = useState<string>(tipoDe(tipo));
  const [sup, setSup] = useState(String(numero(m2) || ""));
  const [monto, setMonto] = useState("");
  const [canal, setCanal] = useState("whatsapp");
  const [error, setError] = useState("");
  useEffect(() => { supabase.from("crm_sondas_rangos").select("*").order("barrio").then(({ data }) => setRangos(data || [])); }, []);
  const barrios = useMemo(() => [...new Set(rangos.map((r) => r.barrio))], [rangos]);
  const fila = rangos.find((r) => r.barrio.toLowerCase() === b.toLowerCase() && r.tipo === t) || null;
  const rango = rangoSonda(fila, numero(sup));
  const n = numero(monto);
  const ultima = rangos.map((r) => r.updated_at).sort().pop();

  const guardar = async () => {
    if (!fila) return setError("No hay rango cargado para esa zona y tipo. Pedile a Mati que lo cargue en Captación.");
    if (!rango) return setError("Falta la superficie en m².");
    if (!n || !dentroDelRango(n, rango)) return setError(`El número tiene que estar entre ${usd(rango.min)} y ${usd(rango.max)}. Nunca se tira un número fuera del rango.`);
    const { error } = await supabase.from("crm_activities").insert({ contact_id: contactId, unidad, tipo: "sonda", autor: yo.clave,
      detalle: { resultado: `Sonda con número: ${usd(n)} (${canal})`, monto_usd: n, rango, barrio: fila.barrio, tipo: t, m2: numero(sup), canal, rutina: "oferta", relation_id: relationId } });
    if (error) return setError("No tenés permiso para operar esta unidad.");
    alCerrar(true);
  };

  return (
    <div className="modal-fondo" onClick={() => alCerrar(false)}>
      <div className="modal" style={{ maxWidth: 480 }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-cab"><div><small className="sub">Rutina 5+5+5 · oferta</small><h2>Sonda con número</h2></div><button className="icono" onClick={() => alCerrar(false)} aria-label="Cerrar">✕</button></div>
        <p className="sub chico">Es un valor de referencia, no la oferta escrita: esa sale después de la visita, con la plantilla única y la firma de Mati.</p>
        {!rangosAlDia(ultima) && <p className="aviso chico">Los rangos no se actualizaron esta semana{ultima ? ` (último cambio: ${new Date(ultima).toLocaleDateString("es-AR")})` : ""}. Usalos con cuidado y avisale a Mati.</p>}
        <div className="fila">
          <label className="campo chico" style={{ flex: 1 }}>Zona
            <select value={b} onChange={(e) => setB(e.target.value)}><option value="">Elegí…</option>{barrios.map((x) => <option key={x}>{x}</option>)}{b && !barrios.includes(b) && <option>{b}</option>}</select></label>
          <label className="campo chico" style={{ flex: 1 }}>Tipo
            <select value={t} onChange={(e) => setT(e.target.value)}><option value="">Elegí…</option>{TIPOS.map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
          <label className="campo chico" style={{ width: 90 }}>m²<input inputMode="numeric" value={sup} onChange={(e) => setSup(e.target.value)} /></label>
        </div>
        {fila ? (rango ? <p className="aviso-ok">Rango para {fila.barrio}: <b>{usd(rango.min)} a {usd(rango.max)}</b> <small className="sub">(USD {fila.usd_m2_min} a {fila.usd_m2_max} por m²)</small></p> : <p className="sub chico">Cargá los m² para ver el rango.</p>)
          : <p className="aviso chico">{b && t ? "No hay rango cargado para esa zona y tipo: no se puede tirar número." : "Elegí zona y tipo."}</p>}
        <div className="fila">
          <label className="campo" style={{ flex: 1 }}>Número que le diste (USD)<input inputMode="numeric" value={monto} onChange={(e) => setMonto(e.target.value)} placeholder="Ej.: 85000" /></label>
          <label className="campo chico">Cómo<select value={canal} onChange={(e) => setCanal(e.target.value)}><option value="whatsapp">WhatsApp</option><option value="llamada">Llamada</option></select></label>
        </div>
        {error && <p className="aviso">{error}</p>}
        <div className="fila" style={{ justifyContent: "flex-end", marginTop: 12 }}>
          <button onClick={() => alCerrar(false)}>Cancelar</button>
          <button className="primario" disabled={!fila || !rango || !n} onClick={guardar}>Registrar sonda</button>
        </div>
      </div>
    </div>
  );
}
