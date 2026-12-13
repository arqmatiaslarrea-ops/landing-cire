import { useState } from "react";

// Cómo entra tu capital: la estructura de cada operación (Cerebro, ficha 13: mutuo que respalda el capital
// más contrato de desarrollo a equity) y la cascada de pagos cuando se vende.
const PIEZAS = [
  { n: "01", titulo: "Un mutuo a tu nombre", texto: "Respalda el capital que aportás. Queda firmado antes de que transfieras." },
  { n: "02", titulo: "Un contrato de desarrollo", texto: "Deja escrito cómo se reparten las utilidades entre los socios y qué pasa si la operación se estira." },
  { n: "03", titulo: "Rendición mensual", texto: "Cada mes, el avance de la obra con fotos y lo gastado contra lo presupuestado." },
  { n: "04", titulo: "Sin honorarios por adelantado", texto: "CIRE gana si la operación gana. No cobramos por entrar." },
];

// Cascada de pagos al vender (dictada por Mati, 13/12): primero vuelve el capital, después los costos de
// salida y lo que queda se reparte 50-50 entre inversores y el equipo de desarrollo de CIRE.
// Las barras son un esquema: las proporciones son ilustrativas, no números de una operación.
const CASCADA = [
  { paso: "", titulo: "Precio de venta", texto: "Lo que paga el comprador final.", desde: 0, hasta: 100, tono: "venta" },
  { paso: "1", titulo: "Vuelve el capital", texto: "Primero se descuenta todo el capital invertido y vuelve a los inversores.", desde: 0, hasta: 58, tono: "capital" },
  { paso: "2", titulo: "Costos de salida", texto: "Después se pagan la comisión inmobiliaria y los gastos de escrituración.", desde: 58, hasta: 66, tono: "costo" },
  { paso: "3", titulo: "Ganancia, 50-50", texto: "Lo que queda se reparte mitad para los inversores y mitad para el equipo de desarrollo de CIRE.", desde: 66, hasta: 100, tono: "ganancia" },
] as const;

const Barra = ({ desde, hasta, tono }: { desde: number; hasta: number; tono: string }) => (
  <div className="relative h-9 md:h-10 bg-[#232323]">
    {tono === "ganancia" ? (
      <div className="absolute inset-y-0 flex" style={{ left: `${desde}%`, width: `${hasta - desde}%` }}>
        <div className="flex-1 bg-primary flex items-center justify-center text-[0.7rem] md:text-xs font-bold text-primary-foreground">50%</div>
        <div className="flex-1 bg-foreground flex items-center justify-center text-[0.7rem] md:text-xs font-bold text-background">50%</div>
      </div>
    ) : (
      <div
        className={`absolute inset-y-0 ${tono === "venta" ? "bg-[#4A4A4A]" : tono === "capital" ? "border-2 border-primary bg-primary/15" : "bg-[#6A6A6A]"}`}
        style={{ left: `${desde}%`, width: `${hasta - desde}%` }}
      />
    )}
  </div>
);

const Estructura = () => {
  const [abierto, setAbierto] = useState(false);
  return (
  <section className="bg-background py-20 md:py-28" id="estructura">
    <div className="container">
      <div className="grid gap-6 max-w-4xl">
        <div>
          <p className="dato text-primary">Cómo entra tu capital</p>
          <h2 className="mt-4 text-4xl md:text-6xl text-foreground text-balance leading-[0.95]">Todo por escrito, antes de transferir</h2>
        </div>
        <p className="text-lg text-muted-foreground leading-relaxed max-w-xl">
          Cada operación tiene sus propios documentos. Se revisan con escribano y contador, y los podés mostrar a tu abogado antes de firmar.
        </p>
      </div>

      <div className="mt-14 grid sm:grid-cols-2 lg:grid-cols-4 border-t border-l border-border">
        {PIEZAS.map((p) => (
          <div key={p.n} className="border-r border-b border-border p-7 md:p-8">
            <span className="dato text-primary">{p.n}</span>
            <h3 className="mt-5 text-xl md:text-[1.4rem] font-extrabold text-foreground leading-tight">{p.titulo}</h3>
            <p className="mt-3 text-muted-foreground leading-relaxed">{p.texto}</p>
          </div>
        ))}
      </div>

      <div className="mt-16">
        <button
          type="button"
          onClick={() => setAbierto((v) => !v)}
          aria-expanded={abierto}
          aria-controls="cascada-detalle"
          className="group block w-full text-left"
        >
          <span className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
            <span className="text-lg font-bold text-foreground">Cuando se vende, así se reparte</span>
            <span className="dato text-primary group-hover:underline">{abierto ? "Cerrar ↑" : "Tocá para ver el desglose ↓"}</span>
          </span>
          <span className="mt-4 flex h-10 w-full overflow-hidden text-[0.7rem] md:text-xs font-bold" aria-hidden="true">
            <span className="flex w-[58%] items-center border-2 border-primary bg-primary/15 px-3 text-foreground">1 · Vuelve el capital</span>
            <span className="flex w-[8%] items-center justify-center bg-[#6A6A6A] text-foreground">2</span>
            <span className="flex w-[17%] items-center justify-center bg-primary text-primary-foreground">50%</span>
            <span className="flex w-[17%] items-center justify-center bg-foreground text-background">50%</span>
          </span>
          <span className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs md:text-sm text-muted-foreground">
            <span>1. Capital a los inversores</span>
            <span>2. Costos de salida</span>
            <span>3. Ganancia 50-50: <span className="text-primary">inversores</span> y <span className="text-foreground">equipo de CIRE</span></span>
          </span>
        </button>

        {abierto && (
          <div id="cascada-detalle" className="mt-8">
            <ol className="grid gap-5 md:gap-4">
              {CASCADA.map((c) => (
                <li key={c.titulo} className="grid gap-3 md:grid-cols-[minmax(0,19rem)_minmax(0,1fr)] md:gap-10 md:items-center">
                  <div>
                    <p className="flex items-baseline gap-3">
                      {c.paso && <span className="dato text-primary">{c.paso}</span>}
                      <span className="text-lg font-extrabold text-foreground">{c.titulo}</span>
                    </p>
                    <p className="mt-1 text-sm text-muted-foreground leading-relaxed">{c.texto}</p>
                  </div>
                  <Barra desde={c.desde} hasta={c.hasta} tono={c.tono} />
                </li>
              ))}
            </ol>
          </div>
        )}
        <p className="mt-4 text-sm text-muted-foreground max-w-3xl">
          Esquema ilustrativo: muestra el orden, no los montos. Los números de cada operación están en su análisis y en el contrato.
        </p>
      </div>
    </div>
  </section>
  );
};

export default Estructura;
