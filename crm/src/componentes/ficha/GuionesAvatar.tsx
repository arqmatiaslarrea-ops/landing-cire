import { useEffect, useState } from "react";
import { supabase, waLink } from "../../config";
import { useYo } from "../../main";
import { calleSinAltura, llenarGuion, nombreAvatar, type Guion } from "../../captacion";

// Mensajes modelo del avatar (aprobados por Mati el 13/12): se ajustan al caso, sin promesas de precio ni de plazo nuevas.
// grupos: qué guiones mostrar además del avatar (vendedores: post-visita; inversores: objeciones, lista de espera y carril NI)
export default function GuionesAvatar({ avatar, contacto, barrio, direccion, grupos = ["postvisita"], sinAvatar = "GEN" }: { avatar: string | null; contacto: any; barrio?: string | null; direccion?: string | null; grupos?: string[]; sinAvatar?: string }) {
  const yo = useYo();
  const [g, setG] = useState<Guion[]>([]);
  const [mat, setMat] = useState<Record<string, string | null>>({});
  const [copiado, setCopiado] = useState("");
  useEffect(() => {
    supabase.from("crm_guiones_wa").select("*").in("grupo", [avatar || sinAvatar, ...grupos]).order("paso").then(({ data }) => setG((data as Guion[]) || []));
    supabase.from("crm_material").select("clave,url").then(({ data }) => setMat(Object.fromEntries((data || []).map((m: any) => [m.clave, m.url]))));
  }, [avatar, sinAvatar, grupos.join(",")]);
  if (!g.length) return null;
  const vars = { nombre: contacto.nombre, captador: yo.nombre, barrio, calle: calleSinAltura(direccion) };
  const titulo = (x: Guion) => x.tipo === "secuencia" ? `Día ${x.dia}${x.llamada ? " + llamada" : ""}` : x.tipo === "postvisita" ? `Post-visita ${x.paso + 1}` : x.nota || (x.tipo === "charla" ? "En la charla" : x.tipo === "nutricion" ? `Nutrición · toque ${x.paso}` : "Objeción");
  const orden = ["secuencia", "charla", "objecion", "postvisita", "nutricion"];
  return (
    <details className="tarjeta">
      <summary><b>Mensajes de su avatar</b> <small className="sub">{avatar ? `${avatar} · ${nombreAvatar(avatar) || ""}` : `sin avatar: texto de ${sinAvatar}`}</small></summary>
      {[...g].sort((a, b) => orden.indexOf(a.tipo) - orden.indexOf(b.tipo) || a.paso - b.paso).map((x) => {
        const { texto, faltan } = llenarGuion(x.texto, vars, mat);
        const wa = waLink(contacto.telefono, texto);
        return (
          <div key={x.id} className="nota">
            <small className="sub"><b>{titulo(x)}</b>{faltan.length ? <span className="alerta"> · completar: {faltan.join(", ")}</span> : ""}</small>
            <p style={{ margin: "4px 0" }}>{texto}</p>
            <div className="fila">
              {wa && <a href={wa} target="_blank" rel="noreferrer"><button className="chico">Abrir en WhatsApp</button></a>}
              <button className="chico" onClick={() => { navigator.clipboard?.writeText(texto); setCopiado(x.id); setTimeout(() => setCopiado(""), 1500); }}>{copiado === x.id ? "Copiado" : "Copiar"}</button>
            </div>
          </div>
        );
      })}
      <p className="sub chico">Abrir el chat desde acá no registra nada: registrá la gestión o mandalo desde la Tanda, que lo cuenta solo.</p>
    </details>
  );
}
