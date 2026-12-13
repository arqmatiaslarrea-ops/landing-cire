// Cómo entra tu capital: la estructura de cada operación (Cerebro, ficha 13: mutuo que respalda el capital
// más contrato de desarrollo a equity) y el recorrido de una operación, dibujado como una cota de plano.
const PIEZAS = [
  { n: "01", titulo: "Un mutuo a tu nombre", texto: "Respalda el capital que aportás. Queda firmado antes de que transfieras." },
  { n: "02", titulo: "Un contrato de desarrollo", texto: "Deja escrito cómo se reparten las utilidades entre los socios y qué pasa si la operación se estira." },
  { n: "03", titulo: "Rendición mensual", texto: "Cada mes, el avance de la obra con fotos y lo gastado contra lo presupuestado." },
  { n: "04", titulo: "Sin honorarios por adelantado", texto: "CIRE gana si la operación gana. No cobramos por entrar." },
];

const ETAPAS = [
  { titulo: "Compra", texto: "Propiedad con problemas, por debajo del valor de mercado. Hago el análisis y lo ves antes de decidir." },
  { titulo: "Obra", texto: "Proyecto y dirección de obra propios. Rocío supervisa el día a día y yo cada decisión." },
  { titulo: "Venta", texto: "Producto terminado con criterio de arquitecto, para vender a un comprador final." },
  { titulo: "Reparto", texto: "Se devuelve el capital y se reparten las utilidades como dice el contrato." },
];

const Estructura = () => (
  <section className="bg-background py-20 md:py-28" id="estructura">
    <div className="container">
      <div className="grid lg:grid-cols-[0.9fr_1.1fr] gap-10 lg:gap-20 items-end">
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

      <div className="mt-20">
        <div className="flex items-baseline justify-between gap-6">
          <p className="text-lg font-bold text-foreground">Una operación, de punta a punta</p>
          <span className="dato text-muted-foreground">6 a 12 meses estimados</span>
        </div>
        <div className="cota mt-6 text-[#5A5A5A]" aria-hidden="true" />
        <ol className="mt-8 grid md:grid-cols-4 gap-8 md:gap-6">
          {ETAPAS.map((e, i) => (
            <li key={e.titulo}>
              <div className="flex items-center gap-3">
                <span className={`h-3 w-3 ${i === ETAPAS.length - 1 ? "bg-primary" : "border-2 border-primary"}`} aria-hidden="true" />
                <span className="text-2xl font-extrabold uppercase tracking-tight text-foreground">{e.titulo}</span>
              </div>
              <p className="mt-3 text-muted-foreground leading-relaxed">{e.texto}</p>
            </li>
          ))}
        </ol>
      </div>
    </div>
  </section>
);

export default Estructura;
