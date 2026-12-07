import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "../../config";

// Buscador de inmobiliarias por nombre (hay más de 3.000 cargadas): se tipea y aparecen las 8 que coinciden.
export default function BuscarInmobiliaria({ contactId, orgId, puede, alCambiar }: { contactId: string; orgId: string | null; puede: boolean; alCambiar: () => void }) {
  const [actual, setActual] = useState<any>(null);
  const [q, setQ] = useState("");
  const [res, setRes] = useState<any[]>([]);
  const [abierto, setAbierto] = useState(false);
  const t = useRef<number>();

  useEffect(() => {
    if (!orgId) return setActual(null);
    supabase.from("crm_organizaciones").select("id,nombre,barrio,telefono,whatsapp,matricula").eq("id", orgId).single().then(({ data }) => setActual(data));
  }, [orgId]);
  useEffect(() => {
    window.clearTimeout(t.current);
    if (q.trim().length < 2) return setRes([]);
    t.current = window.setTimeout(async () => {
      const { data } = await supabase.from("crm_organizaciones").select("id,nombre,barrio").ilike("nombre", `%${q.trim()}%`).order("nombre").limit(8);
      setRes(data || []);
    }, 200);
  }, [q]);

  const elegir = async (id: string | null) => {
    await supabase.from("crm_contacts").update({ organizacion_id: id }).eq("id", contactId);
    setQ(""); setRes([]); setAbierto(false); alCambiar();
  };

  return (
    <div className="buscar-inmo">
      <span className="sub">Inmobiliaria</span>
      {actual && !abierto ? (
        <div className="fila">
          <Link to={`/inmobiliarias?id=${actual.id}`}><strong>{actual.nombre}</strong></Link>
          {actual.barrio && <small className="sub">{actual.barrio}</small>}
          {puede && <button className="enlace chico" onClick={() => setAbierto(true)}>Cambiar</button>}
          {puede && <button className="enlace chico" onClick={() => elegir(null)}>Quitar</button>}
        </div>
      ) : puede ? (
        <div className="combo">
          <input type="search" placeholder="🔍 Buscá por nombre (ej. Remax, Toribio…)" value={q} onChange={(e) => setQ(e.target.value)} onFocus={() => setAbierto(true)} />
          {res.length > 0 && (
            <ul className="combo-lista">
              {res.map((o) => <li key={o.id}><button onClick={() => elegir(o.id)}>{o.nombre} {o.barrio && <small className="sub">· {o.barrio}</small>}</button></li>)}
            </ul>
          )}
          {q.trim().length >= 2 && !res.length && <small className="sub">No hay inmobiliarias con ese nombre.</small>}
        </div>
      ) : <span>—</span>}
    </div>
  );
}
