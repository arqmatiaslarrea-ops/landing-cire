// Croquis de relevamiento: la planta de un PH con los problemas marcados en rojo, como los marca un arquitecto
// en la primera visita. Es la pieza gráfica de la página: dice "compramos con todo esto" sin explicarlo.
// Se dibuja una sola vez al cargar (respeta prefers-reduced-motion).

type Marca = { x: number; y: number; n: string; texto: string; lado: "izq" | "der" };

const MARCAS: Marca[] = [
  { x: 170, y: 110, n: "1", texto: "Humedad en muro", lado: "der" },
  { x: 375, y: 175, n: "2", texto: "Sucesión sin terminar", lado: "der" },
  { x: 205, y: 312, n: "3", texto: "Deuda de expensas", lado: "der" },
  { x: 336, y: 338, n: "4", texto: "Instalación vieja", lado: "der" },
];

const Croquis = ({ tono = "oscuro", className = "" }: { tono?: "oscuro" | "naranja"; className?: string }) => {
  const linea = tono === "oscuro" ? "#EFEFEF" : "#1C1C1C";
  const marca = tono === "oscuro" ? "#FF551A" : "#1C1C1C";
  const fondoMarca = tono === "oscuro" ? "#1C1C1C" : "#FF551A";
  return (
    <svg viewBox="0 0 620 420" className={`croquis ${className}`} role="img"
      aria-label="Croquis de una planta con problemas marcados: humedad, sucesión sin terminar, deuda de expensas e instalación vieja">
      {/* muros */}
      <g fill="none" stroke={linea} strokeLinecap="round" strokeLinejoin="round" className="croquis-trazo">
        <path d="M40 40 H580 V380 H40 Z" strokeWidth="7" />
        <path d="M300 40 V150 M300 200 V380" strokeWidth="5" />
        <path d="M40 220 H120 M170 220 H300" strokeWidth="5" />
        <path d="M300 250 H440 M490 250 H580" strokeWidth="5" />
        <path d="M440 40 V120" strokeWidth="5" />
        {/* puertas con barrido */}
        <path d="M120 220 A50 50 0 0 1 170 170" strokeWidth="1.6" strokeDasharray="4 4" />
        <path d="M300 150 A50 50 0 0 1 350 200" strokeWidth="1.6" strokeDasharray="4 4" />
        <path d="M440 250 A50 50 0 0 0 490 300" strokeWidth="1.6" strokeDasharray="4 4" />
        {/* escalera */}
        <path d="M60 250 H140 V360 H60 Z" strokeWidth="2" />
        {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => <path key={i} d={`M60 ${262 + i * 11} H140`} strokeWidth="1.2" />)}
        <path d="M100 350 V262 M92 272 L100 262 L108 272" strokeWidth="1.4" />
        {/* patio con rayado */}
        <path d="M460 60 H560 V120 H460 Z" strokeWidth="1.6" />
        {[0, 1, 2, 3, 4, 5, 6].map((i) => <path key={i} d={`M${460 + i * 16} 120 L${476 + i * 16} 60`} strokeWidth="1" opacity="0.6" />)}
        {/* mesada y baño */}
        <path d="M320 260 H420 V282 H320" strokeWidth="1.6" />
        <circle cx="530" cy="330" r="18" strokeWidth="1.6" />
        <path d="M512 290 H556 V310 H512 Z" strokeWidth="1.6" />
      </g>
      {/* cota general */}
      <g stroke={linea} strokeWidth="1" opacity="0.55" className="croquis-trazo">
        <path d="M40 405 H580 M34 411 L46 399 M574 411 L586 399" />
      </g>
      <text x="310" y="418" textAnchor="middle" fill={linea} opacity="0.55" fontFamily="Space Mono, monospace" fontSize="11">8,60</text>
      {/* marcas de relevamiento */}
      {MARCAS.map((m, i) => (
        <g key={m.n} className="croquis-marca" style={{ animationDelay: `${1.1 + i * 0.25}s` }}>
          <circle cx={m.x} cy={m.y} r="26" fill="none" stroke={marca} strokeWidth="2.5" strokeDasharray="5 3" />
          <circle cx={m.x} cy={m.y} r="11" fill={marca} />
          <text x={m.x} y={m.y + 4} textAnchor="middle" fill={fondoMarca} fontFamily="Inter, sans-serif" fontWeight="800" fontSize="12">{m.n}</text>
          <path d={m.lado === "der" ? `M${m.x + 26} ${m.y} H${m.x + 52}` : `M${m.x - 26} ${m.y} H${m.x - 52}`} stroke={marca} strokeWidth="2" />
          <text x={m.lado === "der" ? m.x + 58 : m.x - 58} y={m.y + 5} textAnchor={m.lado === "der" ? "start" : "end"}
            fill={marca} stroke={fondoMarca} strokeWidth="6" paintOrder="stroke" strokeLinejoin="round"
            fontFamily="Inter, sans-serif" fontWeight="700" fontSize="15">{m.texto}</text>
        </g>
      ))}
    </svg>
  );
};

export default Croquis;
