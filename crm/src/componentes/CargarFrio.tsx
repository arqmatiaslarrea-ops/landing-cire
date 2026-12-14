import { useState } from "react";
import { supabase } from "../config";
import { useYo } from "../main";

// Contactos en frío (cambio 12): avisos con 6 meses o más en portales. Se cargan a mano y entran a la secuencia del avatar A5
// (vendedor frustrado). El primer mensaje cuenta como contacto en frío del 5+5+5.
const vacio = { nombre: "", telefono: "", direccion: "", barrio: "", tipo: "Departamento", link: "", meses: "6" };
export default function CargarFrio({ alCargar }: { alCargar: () => void }) {
  const yo = useYo();
  const [abierto, setAbierto] = useState(false);
  const [d, setD] = useState(vacio);
  const [msg, setMsg] = useState("");
  const guardar = async () => {
    const norm = d.telefono.replace(/\D/g, "").slice(-10);
    if (norm.length < 10) return setMsg("Falta un teléfono válido (10 dígitos con característica).");
    if (!d.direccion.trim() || !d.barrio.trim()) return setMsg("Falta la dirección o el barrio del aviso.");
    let { data: c } = await supabase.from("crm_contacts").select("id,baja_at").eq("telefono_norm", norm).maybeSingle();
    if (c?.baja_at) return setMsg("Ese teléfono pidió la baja: no se le escribe más.");
    if (!c) {
      const r = await supabase.from("crm_contacts").insert({ nombre: d.nombre.trim() || `Aviso ${d.direccion.trim()}`, telefono: d.telefono.trim(), telefono_norm: norm, barrio: d.barrio.trim() }).select("id,baja_at").single();
      if (r.error) return setMsg(r.error.message);
      c = r.data;
    }
    const datos = { direccion: d.direccion.trim(), barrio: d.barrio.trim(), tipo_propiedad: d.tipo, link_publicacion: d.link.trim() || null, meses_publicada: d.meses, situacion: "Está publicada y no se vende", fuente_datos: "Aviso en portal (contacto en frío)" };
    const { data: perf } = await supabase.from("crm_contact_profiles").select("datos").eq("contact_id", c!.id).eq("perfil", "vendedor_motivado").maybeSingle();
    if (!perf) await supabase.from("crm_contact_profiles").insert({ contact_id: c!.id, perfil: "vendedor_motivado", datos });
    const { data: ya } = await supabase.from("crm_relations").select("id").eq("contact_id", c!.id).eq("embudo", "vendedores_motivados").maybeSingle();
    if (ya) { setMsg("Ese contacto ya está en Vendedores motivados: buscalo en el kanban."); return; }
    const { error } = await supabase.from("crm_relations").insert({ contact_id: c!.id, unidad: "inmobiliaria", embudo: "vendedores_motivados", responsable: yo.clave, origen: "Frío · aviso en portal" });
    if (error) return setMsg(error.message.includes("row-level") ? "No operás la inmobiliaria." : error.message);
    await supabase.from("crm_activities").insert({ contact_id: c!.id, unidad: "inmobiliaria", tipo: "alta_manual", autor: yo.clave, detalle: { fuente: "aviso en portal", link: d.link.trim() || null } });
    setD(vacio); setMsg("Cargado: aparece arriba, en la secuencia por avatar (A5), con el primer mensaje armado."); alCargar();
  };
  if (!abierto) return <button className="chico" onClick={() => setAbierto(true)}>+ Cargar aviso en frío</button>;
  return (
    <div className="tarjeta" style={{ marginBottom: 12 }}>
      <h3 style={{ marginTop: 0 }}>Aviso en frío <small className="sub">publicado hace 6 meses o más</small></h3>
      <div className="filtros">
        <input placeholder="Teléfono *" value={d.telefono} onChange={(e) => setD({ ...d, telefono: e.target.value })} />
        <input placeholder="Nombre (si figura)" value={d.nombre} onChange={(e) => setD({ ...d, nombre: e.target.value })} />
        <input placeholder="Dirección del aviso *" value={d.direccion} onChange={(e) => setD({ ...d, direccion: e.target.value })} />
        <input placeholder="Barrio *" value={d.barrio} onChange={(e) => setD({ ...d, barrio: e.target.value })} />
        <select value={d.tipo} onChange={(e) => setD({ ...d, tipo: e.target.value })}>{["Departamento", "PH", "Casa"].map((t) => <option key={t}>{t}</option>)}</select>
        <input placeholder="Link del aviso" value={d.link} onChange={(e) => setD({ ...d, link: e.target.value })} />
        <select value={d.meses} onChange={(e) => setD({ ...d, meses: e.target.value })} aria-label="Meses publicado">{["6", "9", "12", "18+"].map((m) => <option key={m} value={m}>{m} meses</option>)}</select>
      </div>
      {msg && <p className="aviso-ok chico">{msg}</p>}
      <div className="fila" style={{ justifyContent: "flex-end" }}><button onClick={() => { setAbierto(false); setMsg(""); }}>Cerrar</button><button className="primario" onClick={guardar}>Cargar</button></div>
    </div>
  );
}
