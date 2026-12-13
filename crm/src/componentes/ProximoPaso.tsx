import { useState } from "react";

// Al mover una oportunidad a una etapa abierta, el próximo paso con fecha es obligatorio (manual de procesos, cambio 3).
const aLocal = (d: Date) => new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 16);
const manana10 = () => { const d = new Date(); d.setDate(d.getDate() + 1); d.setHours(10, 0, 0, 0); return d; };

export default function ProximoPaso({ etapa, sugerido, alConfirmar, alCancelar }: { etapa: string; sugerido?: string; alConfirmar: (texto: string, fecha: string) => void; alCancelar: () => void }) {
  const [texto, setTexto] = useState(sugerido || "");
  const [cuando, setCuando] = useState(aLocal(manana10()));
  const listo = texto.trim().length > 2 && !!cuando;
  return (
    <div className="modal-fondo" onClick={alCancelar}>
      <div className="modal" style={{ maxWidth: 460 }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-cab"><div><small className="sub">Pasa a {etapa}</small><h2>¿Cuál es el próximo paso?</h2></div><button className="icono" onClick={alCancelar} aria-label="Cerrar">✕</button></div>
        <p className="sub chico">Ningún lead abierto queda sin próximo paso con fecha.</p>
        <label className="campo">Qué hay que hacer<input autoFocus value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Ej.: llamar para coordinar la visita" /></label>
        <label className="campo">Cuándo<input type="datetime-local" value={cuando} onChange={(e) => setCuando(e.target.value)} /></label>
        <div className="fila" style={{ justifyContent: "flex-end", marginTop: 12 }}>
          <button onClick={alCancelar}>Cancelar</button>
          <button className="primario" disabled={!listo} onClick={() => alConfirmar(texto.trim(), new Date(cuando).toISOString())}>Mover</button>
        </div>
      </div>
    </div>
  );
}
