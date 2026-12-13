import { useMemo, useState } from "react";
import { Area, CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

// Comparativa a 10 años que tenía la landing vieja (InvestmentChart), rehecha sin prometer rentabilidad:
// la tasa es un escenario que elige la persona, los supuestos están a la vista y la comparación es contra
// dólares quietos. Pedido de Mati, 13/12: "no prometas rentabilidad pero mostrá crecimiento geométrico".
const CAPITALES = [20000, 50000, 100000];
const TASAS = [10, 15, 20];
const ANIOS = 10;

const usd = (n: number) => "USD " + Math.round(n).toLocaleString("es-AR");
const miles = (n: number) => Math.round(n).toLocaleString("es-AR");
// Escala prolija para el eje: 4 o 5 marcas redondas.
const marcas = (max: number) => {
  const paso = [10000, 25000, 50000, 100000, 250000, 500000].find((p) => max / p <= 5) ?? 1000000;
  return Array.from({ length: Math.ceil(max / paso) + 1 }, (_, i) => i * paso);
};
const corto = (n: number) => (n >= 1000000 ? `${(n / 1000000).toFixed(1).replace(".", ",")} M` : `${Math.round(n / 1000)} k`);

const Chip = ({ activo, onClick, children }: { activo: boolean; onClick: () => void; children: React.ReactNode }) => (
  <button
    type="button" onClick={onClick} aria-pressed={activo}
    className={`recorte-chico w-full px-2 py-2.5 text-sm font-bold tabular-nums transition-colors ${activo ? "bg-primary text-white" : "bg-[#2A2A2A] text-[#EFEFEF]/80 hover:bg-[#333] hover:text-white"}`}
  >
    {children}
  </button>
);

const Etiqueta = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload;
  return (
    <div className="bg-[#111] px-4 py-3 shadow-[0_0_0_1px_#3A3A3A]">
      <p className="dato text-[#8A8A8A]">{label === 0 ? "Hoy" : `Año ${label}`}</p>
      <p className="mt-1 font-extrabold text-primary">{usd(d.reinvertido)}</p>
      <p className="text-sm text-[#8A8A8A]">Quietos: {usd(d.quieto)}</p>
    </div>
  );
};

const Crecimiento = () => {
  const [capital, setCapital] = useState(50000);
  const [tasa, setTasa] = useState(15);

  const datos = useMemo(
    () => Array.from({ length: ANIOS + 1 }, (_, a) => ({ anio: a, reinvertido: capital * Math.pow(1 + tasa / 100, a), quieto: capital })),
    [capital, tasa],
  );
  const final = datos[ANIOS].reinvertido;
  const veces = final / capital;
  const duplica = Math.log(2) / Math.log(1 + tasa / 100);

  return (
    <section className="seccion-clara py-20 md:py-28" id="crecimiento">
      <div className="container">
        <div className="grid lg:grid-cols-[1fr_1fr] gap-10 lg:gap-20 items-end">
          <div>
            <p className="dato text-[#C73D08]">El efecto de reinvertir</p>
            <h2 className="mt-4 text-4xl md:text-6xl text-[#1C1C1C] text-balance leading-[0.95]">Quietos no crecen. Reinvertidos, se multiplican.</h2>
          </div>
          <p className="text-lg text-[#444] leading-relaxed max-w-xl">
            Una operación es un buen negocio. Lo que cambia un patrimonio es encadenar varias y reinvertir lo que vuelve. Elegí un capital y un escenario, y mirá cómo crece en 10 años.
          </p>
        </div>

        <div className="recorte mt-14 bg-[#1C1C1C] text-[#EFEFEF]">
          <div className="grid lg:grid-cols-[20rem_1fr]">
            <div className="border-b border-[#333] p-6 md:p-8 lg:border-b-0 lg:border-r">
              <p className="dato text-[#8A8A8A]">Capital inicial, en USD</p>
              <div className="mt-3 grid grid-cols-3 gap-2">
                {CAPITALES.map((c) => <Chip key={c} activo={capital === c} onClick={() => setCapital(c)}>{miles(c)}</Chip>)}
              </div>
              <p className="dato mt-7 text-[#8A8A8A]">Escenario anual</p>
              <div className="mt-3 grid grid-cols-3 gap-2">
                {TASAS.map((t) => <Chip key={t} activo={tasa === t} onClick={() => setTasa(t)}>{t}%</Chip>)}
              </div>

              <div className="mt-9 border-t border-[#333] pt-7">
                <p className="text-sm text-[#8A8A8A]">En el año 10, reinvirtiendo</p>
                <p className="mt-2 whitespace-nowrap text-[2.1rem] font-extrabold leading-none tracking-tight text-primary tabular-nums"><span className="mr-1.5 text-[1.1rem] align-top">USD</span>{miles(final)}</p>
                <p className="mt-3 text-[#EFEFEF]/85"><span className="font-extrabold text-white">{veces.toFixed(1).replace(".", ",")} veces</span> el capital inicial.</p>
                <p className="mt-1 text-[#EFEFEF]/85">Se duplica cada <span className="font-extrabold text-white">{duplica.toFixed(1).replace(".", ",")} años</span>.</p>
                <p className="mt-5 text-sm text-[#8A8A8A]">Quietos, siguen siendo {usd(capital)}.</p>
              </div>
            </div>

            <div className="flex flex-col p-4 pt-8 md:p-8">
              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 px-2 text-sm">
                <span className="flex items-center gap-2"><span className="h-[3px] w-6 bg-primary" />Reinvertido, escenario {tasa}%</span>
                <span className="flex items-center gap-2 text-[#8A8A8A]"><span className="h-0 w-6 border-t-2 border-dashed border-[#8A8A8A]" />Dólares quietos</span>
              </div>
              <div className="mt-4 h-[300px] md:h-[400px] lg:h-auto lg:min-h-[400px] lg:flex-1" role="img" aria-label={`Escenario ilustrativo: ${usd(capital)} reinvertidos al ${tasa}% anual llegan a ${usd(final)} en 10 años; quietos siguen en ${usd(capital)}.`}>
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={datos} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                    <defs>
                      <linearGradient id="relleno" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#FF551A" stopOpacity={0.45} />
                        <stop offset="100%" stopColor="#FF551A" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid stroke="#2E2E2E" vertical={false} />
                    <XAxis dataKey="anio" tickLine={false} axisLine={{ stroke: "#3A3A3A" }} tick={{ fill: "#8A8A8A", fontSize: 12, fontFamily: "Space Mono" }} tickFormatter={(a) => (a === 0 ? "Hoy" : `${a}`)} />
                    <YAxis ticks={marcas(final)} domain={[0, marcas(final).at(-1) ?? final]} tickLine={false} axisLine={false} width={56} tick={{ fill: "#8A8A8A", fontSize: 12, fontFamily: "Space Mono" }} tickFormatter={corto} />
                    <Tooltip content={<Etiqueta />} cursor={{ stroke: "#555", strokeDasharray: "3 3" }} />
                    <Area type="monotone" dataKey="reinvertido" stroke="#FF551A" strokeWidth={3} fill="url(#relleno)" dot={{ r: 3, fill: "#FF551A", strokeWidth: 0 }} activeDot={{ r: 6, fill: "#FF551A", stroke: "#1C1C1C", strokeWidth: 2 }} isAnimationActive animationDuration={700} />
                    <Line type="monotone" dataKey="quieto" stroke="#8A8A8A" strokeWidth={2} strokeDasharray="6 6" dot={false} activeDot={false} />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-6 grid md:grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm text-[#555] leading-relaxed">
          <p className="dato text-[#1C1C1C]">Supuestos</p>
          <p className="max-w-4xl">
            Escenario ilustrativo, no una promesa ni una rentabilidad garantizada. Supone que cada año se reinvierte todo el capital y lo ganado, sin retiros, impuestos ni demoras.
            Cada operación tiene su propio análisis, con su escenario proyectado y sus riesgos, y puede rendir menos o dar pérdida.
          </p>
        </div>
      </div>
    </section>
  );
};

export default Crecimiento;
