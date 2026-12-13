import { Target, Clock, DollarSign, TrendingUp } from "lucide-react";

const strategies = [
  {
    icon: Target,
    title: "Empezamos por el final",
    description: "Definimos el precio de venta antes de comprar. Si los números no cierran a ese valor, no compramos.",
    iconGradient: "from-cire-blue to-cire-blue-light",
  },
  {
    icon: Clock,
    title: "Plazo estimado por escrito",
    description: "Cada operación tiene un plazo de venta estimado. Si se estira, el contrato ya dice qué pasa.",
    iconGradient: "from-cire-blue-light to-cire-yellow",
  },
  {
    icon: DollarSign,
    title: "Producto vendible",
    description: "Reformamos para vender a ese precio, no para dejarlo impecable. El arquitecto cuida que la obra no se coma el margen.",
    iconGradient: "from-cire-yellow to-cire-orange",
  },
  {
    icon: TrendingUp,
    title: "Múltiples canales",
    description: "Publicamos en portales, redes inmobiliarias y base de compradores directos.",
    iconGradient: "from-cire-orange to-cire-orange-light",
  },
];

export const ExitStrategy = () => {
  return (
    <section className="py-24 bg-background">
      <div className="container">
        {/* Section header */}
        <div className="text-center mb-16">
          <span className="inline-block text-sm font-semibold text-cire-blue-light uppercase tracking-wider mb-4">
            Estrategia de salida
          </span>
          <h2 className="font-display text-3xl md:text-4xl lg:text-5xl font-bold text-cire-blue-deep mb-6">
            La salida se piensa{" "}
            <span className="bg-gradient-to-r from-cire-orange to-cire-yellow bg-clip-text text-transparent">antes de comprar</span>
          </h2>
          <p className="text-lg text-warm-400 max-w-2xl mx-auto">
            El valor está en la compra y en la venta, más que en la obra. Por eso la venta se planifica desde el primer día.
          </p>
        </div>

        {/* Strategy grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 max-w-5xl mx-auto">
          {strategies.map((strategy, index) => (
            <div
              key={index}
              className="group p-6 bg-white rounded-2xl border border-warm-100 hover:border-cire-blue/20 hover:shadow-lg transition-all duration-300 text-center"
            >
              <div className={`flex items-center justify-center w-14 h-14 mx-auto mb-5 rounded-xl bg-gradient-to-br ${strategy.iconGradient} group-hover:scale-105 transition-transform`}>
                <strategy.icon className="w-7 h-7 text-white" />
              </div>
              <h3 className="font-display text-lg font-semibold text-cire-blue-deep mb-2">
                {strategy.title}
              </h3>
              <p className="text-sm text-warm-400 leading-relaxed">
                {strategy.description}
              </p>
            </div>
          ))}
        </div>

        {/* Riesgo dicho de frente */}
        <div className="max-w-3xl mx-auto mt-12 p-6 bg-gradient-to-br from-cire-blue/8 to-cire-blue-light/5 border border-cire-blue/15 rounded-2xl">
          <p className="font-display text-xl font-bold text-cire-blue-deep mb-2">Lo que puede salir mal</p>
          <p className="text-warm-400">
            La obra se puede atrasar y la venta también puede tardar más de lo estimado. Por eso cada operación tiene
            contrato de desarrollo y mutuo, y te contamos el avance cada mes, también cuando algo se atrasa.
          </p>
        </div>
      </div>
    </section>
  );
};
