import { useEffect, useState } from "react";
import { EMBUDOS, UNIDADES, supabase, type Unidad } from "../../config";
import { useYo } from "../../main";

// Categorías: son las subcarpetas fijas de cada operación (en el CRM y en Drive).
export const CATEGORIAS: Record<string, string> = {
  legal: "01 Documentación legal", fotos: "02 Fotos y videos", ofertas: "03 Ofertas y negociación", tecnico: "04 Planos y técnico", otros: "05 Otros",
};
const AYUDA: Record<string, string> = { legal: "Escritura, reglamento, declaratoria, deudas", fotos: "Fotos y videos de la propiedad", ofertas: "Ofertas firmadas, reservas", tecnico: "Planos, informes, presupuestos", otros: "Lo que no entra en lo anterior" };
const slug = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-zA-Z0-9]+/g, "-").replace(/^-|-$/g, "").toLowerCase().slice(0, 60);

// Ruta replicable: unidad / embudo / año / operación / categoría / archivo. La misma estructura se copia en Drive.
export const carpetaOperacion = (contacto: any, direccion?: string) => `${slug(direccion || contacto.nombre)}-${String(contacto.id).slice(0, 6)}`;
export function rutaArchivo(rel: any, contacto: any, direccion: string | undefined, categoria: string, nombre: string) {
  const anio = new Date(rel?.created_at || contacto.created_at).getFullYear();
  const partes = nombre.split(".");
  const ext = partes.length > 1 ? "." + partes.pop()!.toLowerCase() : "";
  return [slug(rel?.unidad || "sin-unidad"), slug(rel?.embudo || "general"), anio, carpetaOperacion(contacto, direccion), categoria, `${Date.now()}-${slug(partes.join(".")) || "archivo"}${ext}`].join("/");
}

export default function Archivos({ contacto, rel, direccion, puede }: { contacto: any; rel: any | null; direccion?: string; puede: boolean }) {
  const yo = useYo();
  const [archivos, setArchivos] = useState<any[]>([]);
  const [categoria, setCategoria] = useState("legal");
  const [subiendo, setSubiendo] = useState("");

  const cargar = () => supabase.from("crm_archivos").select("*").eq("contact_id", contacto.id).order("created_at", { ascending: false }).then(({ data }) => setArchivos(data || []));
  useEffect(() => { cargar(); }, [contacto.id]);

  const subir = async (files: FileList | null) => {
    if (!files?.length) return;
    for (const f of Array.from(files)) {
      setSubiendo(`Subiendo ${f.name}…`);
      const ruta = rutaArchivo(rel, contacto, direccion, categoria, f.name);
      const { error } = await supabase.storage.from("crm-archivos").upload(ruta, f, { contentType: f.type || undefined });
      if (error) { setSubiendo(`No se pudo subir ${f.name}: ${error.message}`); return; }
      const { data: a } = await supabase.from("crm_archivos").insert({ contact_id: contacto.id, relation_id: rel?.id || null, unidad: rel?.unidad || null, categoria, nombre: f.name, ruta, mime: f.type || null, tamano: f.size, origen: "manual", subido_por: yo.clave }).select("id").single();
      if (a) supabase.functions.invoke("crm-drive-espejo", { body: { archivo_id: a.id } }).then(() => cargar());
    }
    setSubiendo(""); cargar();
  };
  const abrir = async (a: any) => {
    if (a.drive_url) return window.open(a.drive_url, "_blank", "noopener");
    const { data } = await supabase.storage.from("crm-archivos").createSignedUrl(a.ruta, 600);
    if (data?.signedUrl) window.open(data.signedUrl, "_blank", "noopener");
  };

  const porCat = Object.keys(CATEGORIAS).map((k) => [k, archivos.filter((a) => a.categoria === k)] as const).filter(([, l]) => l.length);
  const embudo = EMBUDOS.find((e) => e.id === rel?.embudo);
  return (
    <div className="tarjeta" id="archivos">
      <h2 style={{ marginTop: 0 }}>Archivos</h2>
      <p className="sub chico">Carpeta: {rel ? UNIDADES[rel.unidad as Unidad] : "Sin unidad"} › {embudo?.nombre || "General"} › {new Date(rel?.created_at || contacto.created_at).getFullYear()} › {carpetaOperacion(contacto, direccion)}</p>
      {porCat.map(([k, lista]) => (
        <div key={k} className="archivos-cat">
          <h3>{CATEGORIAS[k]}</h3>
          {lista.map((a) => (
            <button key={a.id} className="archivo" onClick={() => abrir(a)}>
              <span>{a.nombre}</span>
              <small className="sub">{a.origen === "whatsapp" ? "WhatsApp" : a.subido_por} · {new Date(a.created_at).toLocaleDateString("es-AR")}{a.drive_url ? " · en Drive" : ""}</small>
            </button>
          ))}
        </div>
      ))}
      {!archivos.length && <p className="sub">Sin archivos. Lo que mande por WhatsApp (fotos, escritura, reglamento) va a aparecer acá solo.</p>}
      {puede && (
        <div className="fila" style={{ marginTop: 10 }}>
          <select value={categoria} onChange={(e) => setCategoria(e.target.value)} title={AYUDA[categoria]}>
            {Object.entries(CATEGORIAS).map(([k, v]) => <option key={k} value={k}>{v.slice(3)}</option>)}
          </select>
          <label className="boton-archivo">Subir archivos<input type="file" multiple hidden onChange={(e) => subir(e.target.files)} /></label>
          {subiendo && <small className="sub">{subiendo}</small>}
        </div>
      )}
    </div>
  );
}
