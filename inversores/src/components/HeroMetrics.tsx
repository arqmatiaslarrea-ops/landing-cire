const CheckIcon = () => (
  <svg className="w-4 h-4 text-[#25D366] shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M20 6 9 17l-5-5" />
  </svg>
);

// Trayectoria real (Cerebro CIRE, ficha 13). Solo hechos cerrados: sin rentabilidades.
export const HeroMetrics = () => {
  return (
    <section className="relative bg-secondary py-12 md:py-16">
      <div className="w-full max-w-[1440px] mx-auto px-6 md:px-12">
        <div className="flex items-center gap-3 mb-8">
          <span className="w-1.5 h-1.5 bg-cire-orange-light rounded-full animate-pulse" />
          <span className="text-[11px] text-cire-orange-light uppercase tracking-[0.2em] font-medium">
            Trayectoria — Fix & Flip en CABA
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 md:gap-10">
          <div className="flex flex-col gap-1 border-l-2 border-cire-orange-light pl-5">
            <span className="font-display text-4xl md:text-5xl font-semibold text-white tabular-nums">~USD 1M</span>
            <span className="text-sm text-cire-blue-muted">Levantado de inversores en menos de 2 años</span>
          </div>

          <div className="flex flex-col gap-1 border-l-2 border-white/20 pl-5">
            <span className="font-display text-4xl md:text-5xl font-semibold text-white tabular-nums">3</span>
            <span className="text-sm text-cire-blue-muted">Operaciones: Vidal cerrada, Amenábar vendida, Benito Juárez en obra</span>
          </div>

          <div className="flex flex-col gap-1 border-l-2 border-white/20 pl-5">
            <span className="flex items-center gap-2 font-display text-xl md:text-2xl font-medium text-white pt-2">
              <CheckIcon /> Arquitecto al frente
            </span>
            <span className="text-sm text-cire-blue-muted">Compra, estructura y obra dirigidas por el Arq. Matías Larrea</span>
          </div>
        </div>
      </div>
    </section>
  );
};
