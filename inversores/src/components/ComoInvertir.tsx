// Cómo es el proceso para invertir (reemplaza los testimonios, que no se podían respaldar).
const pasos = [
  { n: "01", title: "Llamada de 15 minutos", description: "Entendemos tu capital, tu plazo y qué pasa si la operación se estira. Si no encaja, te lo decimos." },
  { n: "02", title: "Lista de espera", description: "Sobran inversores y faltan buenas propiedades. Te anotamos y te avisamos cuando hay una operación que encaja con vos." },
  { n: "03", title: "Análisis de la operación", description: "Te mandamos el escenario proyectado con sus supuestos y riesgos. Podés visitar la propiedad antes de decidir." },
  { n: "04", title: "Contrato, obra y venta", description: "Firmamos contrato de desarrollo y mutuo, y te rendimos cuentas cada mes hasta el cierre." },
];

export const ComoInvertir = ({ onCtaClick }: { onCtaClick: () => void }) => {
  return (
    <section className="py-24 bg-gradient-to-b from-warm-50 to-background">
      <div className="container">
        <div className="text-center mb-14">
          <span className="inline-block text-sm font-semibold text-cire-blue-light uppercase tracking-wider mb-4">
            Cómo invertir
          </span>
          <h2 className="font-display text-3xl md:text-4xl lg:text-5xl font-bold text-cire-blue-deep mb-6">
            Cuatro pasos, sin apuro
          </h2>
          <p className="text-lg text-warm-400 max-w-2xl mx-auto">
            No te vamos a apurar. Una buena inversión se decide con los números arriba de la mesa.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 max-w-5xl mx-auto">
          {pasos.map((p) => (
            <div key={p.n} className="p-6 bg-white rounded-2xl border border-warm-100">
              <span className="font-display text-3xl font-bold text-cire-orange">{p.n}</span>
              <h3 className="font-display text-lg font-semibold text-cire-blue-deep mt-3 mb-2">{p.title}</h3>
              <p className="text-sm text-warm-400 leading-relaxed">{p.description}</p>
            </div>
          ))}
        </div>

        <div className="text-center mt-10">
          <button
            onClick={onCtaClick}
            className="inline-flex items-center gap-2 px-6 h-12 rounded-xl bg-primary text-primary-foreground font-display font-medium hover:bg-primary/90 transition-colors"
            data-gtm="click_cta_como_invertir"
          >
            Quiero la llamada de 15 minutos
          </button>
        </div>
      </div>
    </section>
  );
};
