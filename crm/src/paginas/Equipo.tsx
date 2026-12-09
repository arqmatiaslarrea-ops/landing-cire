import { useEffect, useState } from "react";
import { supabase, UNIDADES, type Unidad } from "../config";
import { useYo } from "../main";

// Equipo: dar y sacar accesos al CRM sin entrar a Supabase. Solo admin.
// "Dar acceso" manda un mail con el link, el mail y una contraseña provisoria; en el primer ingreso
// la persona elige la suya y recién ahí queda activa (antes no recibe leads ni tareas).
type Usuario = { clave: string; nombre: string; email: string; unidades: Unidad[]; admin: boolean; activo: boolean; whatsapp: string | null; invitado_at: string | null };
const estado = (u: Usuario) => (u.email.endsWith("@pendiente") ? { t: "Sin mail", c: "" } : u.activo ? { t: u.invitado_at ? "Activo · cambiando contraseña" : "Activo", c: "cerrado" } : u.invitado_at ? { t: "Invitado: todavía no entró", c: "sem-amarillo" } : { t: "Sin acceso", c: "descartado" });

export default function Equipo() {
  const yo = useYo();
  const [us, setUs] = useState<Usuario[]>([]);
  const [form, setForm] = useState<Partial<Usuario> | null>(null);
  const [msg, setMsg] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const cargar = () => supabase.from("crm_usuarios").select("clave,nombre,email,unidades,admin,activo,whatsapp,invitado_at").order("nombre").then(({ data }) => setUs((data as Usuario[]) || []));
  useEffect(() => { cargar(); }, []);
  if (!yo.admin) return <div className="tarjeta"><h1>Equipo</h1><p className="sub">Solo un admin puede dar accesos.</p></div>;

  const llamar = async (cuerpo: Record<string, unknown>) => {
    setOcupado(true); setMsg("");
    const { data, error } = await supabase.functions.invoke("crm-equipo", { body: cuerpo });
    setOcupado(false);
    if (error || data?.error) {
      let detalle = data?.error || error?.message || "Error";
      try { detalle = (await (error as any)?.context?.json())?.error || detalle; } catch { /* sin detalle */ }
      setMsg("No se pudo: " + detalle); return false;
    }
    setMsg(data.mail ? `Listo: le llegó un mail a ${cuerpo.email} con el link y su contraseña provisoria.` : `El acceso quedó creado pero el mail no salió. Pasale vos: ${cuerpo.email} / ${data.provisoria}`);
    cargar(); return true;
  };
  const enviar = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const ok = await llamar({ accion: "invitar", clave: form?.clave || "", nombre: String(f.get("nombre") || ""), email: String(f.get("email") || ""), whatsapp: String(f.get("whatsapp") || ""), unidades: f.getAll("unidades") });
    if (ok) setForm(null);
  };
  const quitar = async (u: Usuario) => {
    if (!confirm(`¿Sacarle el acceso a ${u.nombre}? Sus leads y tareas nuevas pasan a Mati.`)) return;
    const { error } = await supabase.from("crm_usuarios").update({ activo: false, invitado_at: null }).eq("clave", u.clave);
    setMsg(error ? "No se pudo: " + error.message : `${u.nombre} ya no entra al CRM.`); cargar();
  };

  return (
    <>
      <div className="fila" style={{ justifyContent: "space-between" }}>
        <div><h1>Equipo</h1><p className="sub">Quién entra al CRM y qué unidades opera. Para sumar a alguien: "Dar acceso" y le llega un mail.</p></div>
        <button className="primario" onClick={() => setForm({ unidades: ["inmobiliaria"] })}>Dar acceso a alguien nuevo</button>
      </div>
      {msg && <div className="aviso">{msg}</div>}
      <div className="tarjeta">
        {us.map((u) => {
          const e = estado(u);
          return (
            <div key={u.clave} className="item">
              <div className="item-txt">
                <span className="item-nombre">{u.nombre} {u.admin && <span className="chip">admin</span>} <span className={`chip ${e.c}`}>{e.t}</span></span>
                <small>{u.email.endsWith("@pendiente") ? "Falta el mail" : u.email} · {u.admin ? "Todas las unidades" : u.unidades.map((x) => UNIDADES[x]).join(" · ")}{u.whatsapp ? ` · WhatsApp ${u.whatsapp}` : ""}</small>
              </div>
              {!u.admin && (
                <div className="item-acc">
                  <button className="chico" onClick={() => setForm(u)}>{u.activo || u.invitado_at ? "Editar" : "Dar acceso"}</button>
                  {(u.activo || u.invitado_at) && !u.email.endsWith("@pendiente") && <button className="chico" disabled={ocupado} onClick={() => llamar({ accion: "reenviar", email: u.email })}>Reenviar acceso</button>}
                  {(u.activo || u.invitado_at) && <button className="chico" onClick={() => quitar(u)}>Sacar acceso</button>}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {form && (
        <div className="modal-fondo" onClick={() => setForm(null)}>
          <form className="modal" onClick={(e) => e.stopPropagation()} onSubmit={enviar}>
            <div className="modal-cab"><h2>{form.clave ? `Acceso de ${form.nombre}` : "Dar acceso al CRM"}</h2><button type="button" className="icono" onClick={() => setForm(null)} aria-label="Cerrar">✕</button></div>
            <label className="campo chico">Nombre y apellido<input name="nombre" required defaultValue={form.nombre || ""} /></label>
            <label className="campo chico">Mail (con este entra)<input name="email" type="email" required defaultValue={form.email?.endsWith("@pendiente") ? "" : form.email || ""} /></label>
            <label className="campo chico">WhatsApp (opcional)<input name="whatsapp" inputMode="tel" defaultValue={form.whatsapp || ""} placeholder="+54 9 11 1234 5678" /></label>
            <fieldset className="campo chico"><legend>Unidades que opera</legend>
              {(Object.keys(UNIDADES) as Unidad[]).map((k) => <label key={k} className="fila chico"><input type="checkbox" name="unidades" value={k} defaultChecked={(form.unidades || []).includes(k)} /> {UNIDADES[k]}</label>)}
            </fieldset>
            <p className="sub chico">Le llega un mail con el link, su mail y una contraseña provisoria. Cuando entra por primera vez elige la suya y queda activo.</p>
            <div className="fila" style={{ justifyContent: "flex-end" }}><button type="button" onClick={() => setForm(null)}>Cancelar</button><button className="primario" disabled={ocupado}>{ocupado ? "Enviando…" : "Guardar y mandar el acceso"}</button></div>
          </form>
        </div>
      )}
    </>
  );
}
