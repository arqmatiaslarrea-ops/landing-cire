import { useEffect, useRef, useState } from "react";
import { LLAVE_D } from "@/data/llave";

// Una casa con los problemas de nuestros vendedores (sucesión, deudas, humedad, apuro) y la puerta con candado.
// Cuando la sección entra en pantalla, la llave de CIRE entra en la cerradura, el candado se abre
// y cada problema queda tachado. Mensaje: toda propiedad con problemas tiene una llave.

// Coordenadas en el lienzo de 760 de ancho; la casa va corrida 70 a la derecha.
const PROBLEMAS = [
  { x: 178, y: 140, texto: "Sucesión trabada", lado: "izq" as const, ax: 230, ay: 190, ancho: 150 },
  { x: 178, y: 300, texto: "Deudas y embargo", lado: "izq" as const, ax: 255, ay: 360, ancho: 152 },
  { x: 582, y: 140, texto: "Humedad y obra", lado: "der" as const, ax: 520, ay: 250, ancho: 138 },
  { x: 582, y: 300, texto: "Apuro por vender", lado: "der" as const, ax: 545, ay: 300, ancho: 150 },
];

const CasaLlave = ({ className = "" }: { className?: string }) => {
  const ref = useRef<SVGSVGElement>(null);
  const [abierta, setAbierta] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setAbierta(true); return; }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setTimeout(() => setAbierta(true), 350); io.disconnect(); } }, { threshold: 0.55 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const negro = "#1C1C1C";
  return (
    <svg ref={ref} viewBox="0 0 760 470" className={`casa-llave ${abierta ? "abierta" : ""} ${className}`} role="img"
      aria-label="Una casa con problemas (sucesión trabada, deudas y embargo, humedad y obra, apuro por vender) y la llave de CIRE que abre la puerta">
      <g transform="translate(70 0)">
      {/* suelo */}
      <path d="M40 430 H580" stroke={negro} strokeWidth="4" strokeLinecap="round" />
      {/* casa */}
      <g fill="none" stroke={negro} strokeWidth="9" strokeLinejoin="round" strokeLinecap="round">
        <path d="M150 210 V430 H470 V210" />
        <path d="M120 228 L310 80 L500 228" />
        <path d="M410 128 V90 H448 V160" />
        <rect x="180" y="255" width="70" height="60" strokeWidth="7" />
        <rect x="370" y="255" width="70" height="60" strokeWidth="7" />
        <rect x="268" y="320" width="84" height="110" strokeWidth="7" />
      </g>
      {/* grieta y gota (humedad) */}
      <path d="M455 232 L440 262 L452 284 L436 318" fill="none" stroke={negro} strokeWidth="4" strokeLinecap="round" className="problema-marca" />
      <path d="M205 345 C205 345 192 362 192 371 a13 13 0 0 0 26 0 c0-9-13-26-13-26Z" fill={negro} className="problema-marca" />
      {/* cerradura */}
      <circle cx="335" cy="378" r="7" fill={negro} />
      {/* candado: se abre cuando entra la llave */}
      <g className="candado" style={{ transformOrigin: "335px 392px" }}>
        <path d="M322 378 v-12 a13 13 0 0 1 26 0 v12" fill="none" stroke={negro} strokeWidth="5" className="candado-arco" />
        <rect x="316" y="378" width="38" height="30" fill={negro} />
      </g>
      {/* llave de CIRE: entra desde la derecha, con la paleta hacia la cerradura */}
      <g className="llave">
        <g transform="translate(565 392) rotate(-90) scale(0.058)">
          <path d={LLAVE_D} fill="#FFFFFF" stroke={negro} strokeWidth="40" />
        </g>
      </g>
      </g>
      {/* problemas con etiqueta: se tachan cuando la puerta se abre */}
      {PROBLEMAS.map((p, i) => (
        <g key={p.texto} className="problema" style={{ transitionDelay: `${0.9 + i * 0.15}s` }}>
          <path d={`M${p.ax} ${p.ay} L${p.lado === "izq" ? p.x + 6 : p.x - 6} ${p.y - 6}`} stroke={negro} strokeWidth="2" strokeDasharray="4 4" />
          <text x={p.x} y={p.y} textAnchor={p.lado === "izq" ? "end" : "start"} fill={negro}
            fontFamily="Inter, sans-serif" fontWeight="800" fontSize="17" className="problema-texto">{p.texto}</text>
          <path d={`M${p.lado === "izq" ? p.x - p.ancho : p.x} ${p.y - 6} h${p.ancho}`} stroke={negro} strokeWidth="2.5" pathLength={1} className="tachado" />
        </g>
      ))}
    </svg>
  );
};

export default CasaLlave;
