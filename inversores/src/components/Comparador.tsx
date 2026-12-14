import { useState } from "react";

// Antes y después de una obra nuestra. El divisor se arrastra con el dedo, el mouse o las flechas del teclado.
const Comparador = ({ antes, despues, alt }: { antes: string; despues: string; alt: string }) => {
  const [pos, setPos] = useState(50);
  return (
    <div className="comparador aspect-[4/5] bg-[#111]">
      <img src={despues} alt={`${alt}: terminado`} loading="lazy" />
      <div className="absolute inset-0" style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}>
        <img src={antes} alt={`${alt}: durante la obra`} loading="lazy" />
      </div>
      <span className="absolute left-3 top-3 bg-[#1C1C1C] px-2.5 py-1 text-sm font-bold text-[#EFEFEF]">Antes</span>
      <span className="absolute right-3 top-3 bg-primary px-2.5 py-1 text-sm font-bold text-white">Después</span>
      <input
        type="range" min={0} max={100} value={pos}
        onChange={(e) => setPos(Number(e.target.value))}
        aria-label="Deslizá para comparar antes y después"
        className="comparador-rango"
      />
      <div className="comparador-asa pointer-events-none absolute top-0 bottom-0 w-[3px] bg-white" style={{ left: `calc(${pos}% - 1.5px)` }}>
        <span className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 flex h-11 w-11 items-center justify-center bg-white text-[#1C1C1C] font-extrabold shadow-[0_2px_12px_rgba(0,0,0,.35)]">
          ↔
        </span>
      </div>
    </div>
  );
};

export default Comparador;
