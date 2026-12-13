import { FileText, Handshake, Wallet, CalendarCheck } from "lucide-react";

// Cómo entra el capital del inversor (reemplaza la proyección de interés compuesto, que era una promesa de rendimiento).
const puntos = [
  {
    icon: FileText,
    title: "Contrato de desarrollo",
    description: "Define roles, plazos, reparto y qué pasa si algo se desvía. Se firma antes de poner un dólar.",
  },
  {
    icon: Wallet,
    title: "Mutuo que respalda el capital",
    description: "Tu capital queda documentado a tu nombre durante toda la operación.",
  },
  {
    icon: Handshake,
    title: "Ganamos si vos ganás",
    description: "El reparto de utilidades queda escrito y no cobramos honorarios por adelantado.",
  },
  {
    icon: CalendarCheck,
    title: "Rendición mensual",
    description: "Avance de obra, gastos y estado de la venta, todos los meses hasta el cierre.",
  },
];

export const Estructura = () => {
  return (
    <section className="py-24 bg-secondary">
      <div className="container">
        <div className="text-center mb-14">
          <span className="inline-block text-sm font-semibold text-cire-orange-light uppercase tracking-wider mb-4">
            Cómo entra tu capital
          </span>
          <h2 className="font-display text-3xl md:text-4xl lg:text-5xl font-bold text-white mb-6">
            Respaldo por escrito, no promesas
          </h2>
          <p className="text-lg text-cire-blue-muted max-w-2xl mx-auto">
            Participás en una operación concreta, con un ticket que se ajusta a tu capital. Operaciones desde USD 20.000.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 max-w-5xl mx-auto">
          {puntos.map((p) => (
            <div key={p.title} className="p-6 rounded-2xl border border-white/10 bg-white/5">
              <div className="flex items-center justify-center w-12 h-12 mb-5 rounded-xl bg-gradient-to-br from-cire-orange to-cire-orange-light">
                <p.icon className="w-6 h-6 text-white" />
              </div>
              <h3 className="font-display text-lg font-semibold text-white mb-2">{p.title}</h3>
              <p className="text-sm text-cire-blue-muted leading-relaxed">{p.description}</p>
            </div>
          ))}
        </div>

        <p className="text-xs text-white/40 text-center max-w-2xl mx-auto mt-10">
          Cada operación tiene su propio análisis, con rentabilidad estimada, supuestos y riesgos. No constituye oferta pública ni asesoramiento de inversión.
        </p>
      </div>
    </section>
  );
};
