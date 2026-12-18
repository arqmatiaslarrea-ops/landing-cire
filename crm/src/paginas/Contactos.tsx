import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { EMBUDOS, PERFILES, UNIDADES, etiqueta, fecha, supabase, type Perfil, type Unidad } from "../config";
import { puedeOperar, useYo } from "../main";
import { coincideTelefono, colasTelefono } from "../telefono";

export type FilaContacto = {
  id: string; nombre: string; email: string | null; telefono: string | null; barrio: string | null; created_at: string;
  perfiles: Perfil[]; relaciones: { unidad: Unidad; embudo: string; etapa: string; estado: string; responsable: string | null; proximo_paso: string | null }[];
  ultima_actividad: string | null;
  origen_canal?: string | null;
};

export type Filtro = { q: string; perfil: string; unidad: string; embudo: string; etapa: string; estado: string; barrio: string; desde: string; hasta: string; fechaCampo: "alta" | "actividad" };
export const filtroVacio: Filtro = { q: "", perfil: "", unidad: "", embudo: "", etapa: "", estado: "", barrio: "", desde: "", hasta: "", fechaCampo: "alta" };
const relacionDe = (c: FilaContacto, f: Partial<Filtro>) => c.relaciones.find((r) => (!f.unidad || r.unidad === f.unidad) && (!f.embudo || r.embudo === f.embudo) && (!f.etapa || r.etapa === f.etapa) && (!f.estado || r.estado === f.estado));

export function aplicarFiltro(filas: FilaContacto[], f: Filtro) {
  const q = f.q.trim().toLowerCase();
  const colas = colasTelefono(f.q);
  return filas.filter((c) => {
    // Chats viejos que entraron con el historial de WhatsApp Business: no son leads, van aparte (se ven con su opción o buscándolos).
    const historialWa = c.origen_canal === "whatsapp_historial" && !c.relaciones.length;
    if (f.unidad === "historial_wa" && !historialWa) return false;
    if (historialWa && f.unidad !== "historial_wa" && !q) return false;
    if (q && ![c.nombre, c.email, c.telefono, c.barrio].some((v) => v?.toLowerCase().includes(q)) && !coincideTelefono(c.telefono, colas)) return false;
    if (f.perfil && !c.perfiles.includes(f.perfil as Perfil)) return false;
    if (f.barrio && !c.barrio?.toLowerCase().includes(f.barrio.toLowerCase())) return false;
    if (f.desde || f.hasta) {
      const d = (f.fechaCampo === "actividad" ? c.ultima_actividad : c.created_at)?.slice(0, 10);
      if (!d || (f.desde && d < f.desde) || (f.hasta && d > f.hasta)) return false;
    }
    if (f.unidad === "historial_wa") return true;
    if (f.unidad === "sin_unidad") return !c.relaciones.length;
    const rels = c.relaciones.filter((r) => (!f.unidad || r.unidad === f.unidad) && (!f.embudo || r.embudo === f.embudo) && (!f.etapa || r.etapa === f.etapa) && (!f.estado || r.estado === f.estado));
    if ((f.unidad || f.embudo || f.etapa || f.estado) && !rels.length) return false;
    return true;
  });
}

export function useContactos() {
  const [filas, setFilas] = useState<FilaContacto[]>([]);
  const [cargando, setCargando] = useState(true);
  const recargar = async () => {
    setCargando(true);
    const todas: FilaContacto[] = [];
    for (let desde = 0; ; desde += 1000) {
      const { data } = await supabase.from("crm_vista_contactos").select("*").order("created_at", { ascending: false }).range(desde, desde + 999);
      todas.push(...((data as FilaContacto[]) || []));
      if (!data || data.length < 1000) break;
    }
    setFilas(todas); setCargando(false);
  };
  useEffect(() => { recargar(); }, []);
  return { filas, cargando, recargar };
}

export function exportarCSV(filas: FilaContacto[], nombre: string, f: Partial<Filtro> = {}) {
  const cab = ["nombre", "telefono", "email", "barrio", "perfiles", "unidad", "embudo", "etapa", "estado", "responsable", "alta", "ultima_actividad"];
  // Evita que Excel interprete un valor como fórmula (=, +, -, @).
  const esc = (v: unknown) => { let t = String(v ?? ""); if (/^[=+\-@\t\r]/.test(t)) t = "'" + t; return `"${t.replace(/"/g, '""')}"`; };
  const lineas = filas.map((c) => {
    const r = relacionDe(c, f) || c.relaciones[0];
    return [c.nombre, c.telefono, c.email, c.barrio, c.perfiles.join(" | "), r ? UNIDADES[r.unidad] : "", r?.embudo, r?.etapa, r ? etiqueta(r.estado) : "", r?.responsable, c.created_at?.slice(0, 10), c.ultima_actividad?.slice(0, 10)].map(esc).join(",");
  });
  const blob = new Blob(["﻿" + [cab.join(","), ...lineas].join("\n")], { type: "text/csv;charset=utf-8" });
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `${nombre}.csv`; a.click();
}

export function BarraFiltros({ f, setF }: { f: Filtro; setF: (f: Filtro) => void }) {
  // Un solo selector de embudo (agrupado por unidad): la unidad sale del embudo. El barrio se busca en el buscador.
  const yo = useYo();
  const unidades = (Object.keys(UNIDADES) as Unidad[]).filter((u) => puedeOperar(yo, u) && EMBUDOS.some((e) => e.unidad === u));
  const etapas = EMBUDOS.find((e) => e.id === f.embudo)?.etapas || [];
  const valorEmbudo = f.unidad === "sin_unidad" || f.unidad === "historial_wa" ? f.unidad : f.embudo || (f.unidad ? `u:${f.unidad}` : "");
  const elegirEmbudo = (v: string) => {
    if (v === "sin_unidad" || v === "historial_wa") return setF({ ...f, unidad: v, embudo: "", etapa: "" });
    if (v.startsWith("u:")) return setF({ ...f, unidad: v.slice(2), embudo: "", etapa: "" });
    const e = EMBUDOS.find((x) => x.id === v);
    setF({ ...f, unidad: e?.unidad || "", embudo: v, etapa: "" });
  };
  return (
    <div className="filtros">
      <input type="search" placeholder="Buscar nombre, teléfono, email o barrio" value={f.q} onChange={(e) => setF({ ...f, q: e.target.value })} />
      <select value={valorEmbudo} onChange={(e) => elegirEmbudo(e.target.value)} aria-label="Embudo">
        <option value="">Todos mis embudos</option>
        {unidades.map((u) => (
          <optgroup key={u} label={UNIDADES[u]}>
            <option value={`u:${u}`}>Toda {UNIDADES[u]}</option>
            {EMBUDOS.filter((e) => e.unidad === u).map((e) => <option key={e.id} value={e.id}>{e.nombre}</option>)}
          </optgroup>
        ))}
        {yo.admin && <option value="sin_unidad">Sin embudo (bases importadas)</option>}
        {yo.admin && <option value="historial_wa">Historial de WhatsApp (chats viejos)</option>}
      </select>
      {f.embudo && (
        <select value={f.etapa} onChange={(e) => setF({ ...f, etapa: e.target.value })} aria-label="Etapa">
          <option value="">Todas las etapas</option>
          {etapas.map((e) => <option key={e.id} value={e.id}>{e.nombre}</option>)}
        </select>
      )}
      <select value={f.perfil} onChange={(e) => setF({ ...f, perfil: e.target.value })} aria-label="Perfil">
        <option value="">Todos los perfiles</option>
        {Object.entries(PERFILES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
      </select>
      <select value={f.estado} onChange={(e) => setF({ ...f, estado: e.target.value })}>
        <option value="">Cualquier estado</option>
        {["prospecto", "cliente_activo", "ex_cliente", "aliado", "descartado"].map((s) => <option key={s} value={s}>{etiqueta(s)}</option>)}
      </select>
      <span className="fila" style={{ gap: 6 }}>
        <select value={f.fechaCampo} onChange={(e) => setF({ ...f, fechaCampo: e.target.value as Filtro["fechaCampo"] })} aria-label="Fecha a filtrar">
          <option value="alta">Alta entre</option>
          <option value="actividad">Última gestión entre</option>
        </select>
        <input type="date" value={f.desde} onChange={(e) => setF({ ...f, desde: e.target.value })} aria-label="Desde" />
        <input type="date" value={f.hasta} onChange={(e) => setF({ ...f, hasta: e.target.value })} aria-label="Hasta" />
      </span>
      {JSON.stringify(f) !== JSON.stringify(filtroVacio) && <button className="link" onClick={() => setF(filtroVacio)}>Limpiar filtros</button>}
    </div>
  );
}

function NuevoContacto({ alCrear }: { alCrear: (id: string) => void }) {
  const yo = useYo();
  const [abierto, setAbierto] = useState(false);
  const [d, setD] = useState({ nombre: "", telefono: "", email: "", barrio: "", perfil: "vendedor_motivado", unidad: (yo.unidades[0] || "inmobiliaria") as Unidad, embudo: "" });
  const embudos = EMBUDOS.filter((e) => e.unidad === d.unidad);
  const guardar = async () => {
    const norm = d.telefono.replace(/\D/g, "").slice(-10) || null;
    const { data: c, error } = await supabase.from("crm_contacts").insert({ nombre: d.nombre, telefono: d.telefono || null, telefono_norm: norm, email: d.email || null, barrio: d.barrio || null }).select("id").single();
    if (error) { alert(error.message.includes("duplicate") ? "Ya existe un contacto con ese teléfono. Buscalo en la lista." : error.message); return; }
    await supabase.from("crm_contact_profiles").insert({ contact_id: c.id, perfil: d.perfil });
    const emb = d.embudo || embudos[0]?.id;
    if (emb) await supabase.from("crm_relations").insert({ contact_id: c.id, unidad: d.unidad, embudo: emb, responsable: yo.clave, origen: "carga manual" });
    await supabase.from("crm_activities").insert({ contact_id: c.id, unidad: d.unidad, tipo: "alta_manual", autor: yo.clave });
    alCrear(c.id);
  };
  if (!abierto) return <button className="primario" onClick={() => setAbierto(true)}>+ Nuevo contacto</button>;
  return (
    <div className="tarjeta" style={{ marginBottom: 14 }}>
      <div className="filtros">
        <input placeholder="Nombre *" value={d.nombre} onChange={(e) => setD({ ...d, nombre: e.target.value })} />
        <input placeholder="Teléfono" value={d.telefono} onChange={(e) => setD({ ...d, telefono: e.target.value })} />
        <input placeholder="Email" value={d.email} onChange={(e) => setD({ ...d, email: e.target.value })} />
        <input placeholder="Barrio" value={d.barrio} onChange={(e) => setD({ ...d, barrio: e.target.value })} />
        <select value={d.perfil} onChange={(e) => setD({ ...d, perfil: e.target.value })}>
          {Object.entries(PERFILES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <select value={d.unidad} onChange={(e) => setD({ ...d, unidad: e.target.value as Unidad, embudo: "" })}>
          {(Object.keys(UNIDADES) as Unidad[]).filter((u) => puedeOperar(yo, u)).map((u) => <option key={u} value={u}>{UNIDADES[u]}</option>)}
        </select>
        <select value={d.embudo} onChange={(e) => setD({ ...d, embudo: e.target.value })}>
          {embudos.map((e) => <option key={e.id} value={e.id}>{e.nombre}</option>)}
        </select>
        <button className="primario" disabled={!d.nombre} onClick={guardar}>Guardar</button>
        <button onClick={() => setAbierto(false)}>Cancelar</button>
      </div>
    </div>
  );
}

export default function Contactos() {
  const yo = useYo();
  const { filas, cargando } = useContactos();
  const [params] = useSearchParams();
  const [f, setF] = useState<Filtro>({ ...filtroVacio, q: params.get("q") || "" });
  useEffect(() => { setF((x) => ({ ...x, q: params.get("q") || "" })); }, [params]);
  const nav = useNavigate();
  const vis = useMemo(() => aplicarFiltro(filas, f), [filas, f]);
  const [pag, setPag] = useState(0);
  useEffect(() => setPag(0), [f]);
  const POR = 50, paginas = Math.ceil(vis.length / POR);
  return (
    <>
      <div className="fila" style={{ justifyContent: "space-between" }}>
        <div><h1>Contactos</h1><p className="sub">Una ficha por persona en todo el holding. {cargando ? "Cargando…" : `${vis.length} de ${filas.length}`}</p></div>
        <div className="fila">
          {yo.admin && <button onClick={() => exportarCSV(vis, `contactos-${[f.unidad, f.estado, f.desde, f.hasta].filter(Boolean).join("-") || "todos"}`, f)}>Exportar {vis.length} a CSV</button>}
          <NuevoContacto alCrear={(id) => nav(`/contactos/${id}`)} />
        </div>
      </div>
      <BarraFiltros f={f} setF={setF} />
      <div className="tabla-scroll">
        <table className="tabla-contactos">
          <thead><tr><th>Nombre</th><th>Perfil</th><th>Unidades y etapa</th><th>Teléfono</th><th>Barrio</th><th>Alta</th><th>Próximo paso</th></tr></thead>
          <tbody>
            {vis.slice(pag * POR, pag * POR + POR).map((c) => (
              <tr key={c.id} className="clic" onClick={() => nav(`/contactos/${c.id}`)}>
                <td><Link to={`/contactos/${c.id}`} className="celda-nombre" onClick={(e) => e.stopPropagation()}>{c.nombre}</Link><small className="sub">{c.email}</small></td>
                <td>{c.perfiles.map((p) => <span key={p} className={`chip ${p}`}>{PERFILES[p]}</span>)}</td>
                <td>{c.relaciones.map((r, i) => <span key={i} className={`chip ${r.etapa}`}>{UNIDADES[r.unidad]}: {etiqueta(r.etapa)}</span>)}</td>
                <td>{c.telefono}</td>
                <td>{c.barrio}</td>
                <td>{fecha(c.created_at)}</td>
                <td>{c.relaciones.find((r) => r.proximo_paso)?.proximo_paso || (c.relaciones.some((r) => r.estado !== "descartado" && r.estado !== "cerrado") ? <span className="sin-paso">Sin próximo paso</span> : <span className="sub">—</span>)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!cargando && !vis.length && <p className="vacio-lista">Ningún contacto coincide con estos filtros.</p>}
      </div>
      {paginas > 1 && (
        <div className="paginador">
          <button className="chico" disabled={!pag} onClick={() => { setPag(pag - 1); window.scrollTo(0, 0); }}>Anterior</button>
          <span className="sub">{pag * POR + 1}–{Math.min(vis.length, pag * POR + POR)} de {vis.length.toLocaleString("es-AR")}</span>
          <button className="chico" disabled={pag >= paginas - 1} onClick={() => { setPag(pag + 1); window.scrollTo(0, 0); }}>Siguiente</button>
        </div>
      )}
    </>
  );
}
