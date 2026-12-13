import { useEffect, useState } from "react";
import { hoyBA, supabase } from "../config";
import { RUTINA_META } from "../captacion";

// Contadores del 5+5+5 de hoy: ofertas (sondas con número y ofertas escritas), recontactos y contactos en frío.
export default function Rutina({ usuario, equipo }: { usuario: string; equipo?: boolean }) {
  const [filas, setFilas] = useState<{ usuario: string; ofertas: number; recontactos: number; frio: number }[]>([]);
  useEffect(() => {
    const hoy = hoyBA();
    supabase.rpc("crm_rutina", { p_desde: hoy, p_hasta: hoy }).then(({ data }) => setFilas((data as any[]) || []));
  }, [usuario, equipo]);
  const mias = equipo ? filas : filas.filter((f) => f.usuario === usuario);
  const suma = (k: "ofertas" | "recontactos" | "frio") => mias.reduce((s, f) => s + Number(f[k] || 0), 0);
  const meta = (n: number) => (equipo ? n * Math.max(1, mias.length) : n);
  const kpi = (titulo: string, k: "ofertas" | "recontactos" | "frio") => {
    const v = suma(k), m = meta(RUTINA_META[k]);
    return <div className={`kpi-mini ${v >= m ? "" : "naranja"}`}><b>{v}<small style={{ fontSize: 14 }}> / {m}</small></b><span>{titulo}</span></div>;
  };
  return (
    <>
      {kpi("ofertas (sondas con número)", "ofertas")}
      {kpi("recontactos", "recontactos")}
      {kpi("contactos en frío", "frio")}
    </>
  );
}
