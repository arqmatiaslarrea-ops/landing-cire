import { PERFILES } from "@/data/perfiles";

// Perfiles: la persona se reconoce por el título, ve su dolor dicho con sus palabras, nuestra respuesta
// en una palabra y, al lado, las dos preguntas que más nos hacen en su situación.
const ProblemsSection = ({ onElegir }: { onElegir: (valor: string) => void }) => {
  return (
    <section className="seccion-clara py-20 md:py-28" id="casos">
      <div className="container">
        <div className="max-w-3xl">
          <h2 className="text-4xl md:text-6xl text-[#1C1C1C] text-balance leading-[0.95]">¿Cuál es tu caso?</h2>
          <p className="mt-6 text-lg md:text-xl text-[#444] leading-relaxed">
            Casi todas las personas que nos escriben están en una de estas cinco situaciones. Elegí la tuya.
          </p>
        </div>

        <div className="mt-14 border-t-2 border-[#1C1C1C]">
          {PERFILES.map((p) => (
            <article key={p.id} className="perfil grid lg:grid-cols-[1fr_0.85fr_1.25fr] gap-x-12 gap-y-6 border-b border-[#1C1C1C]/20 py-10">
              <div>
                <h3 className="text-[1.9rem] md:text-[2.3rem] font-extrabold text-[#1C1C1C] leading-[1.02] tracking-tight text-balance">{p.arquetipo}</h3>
                <p className="mt-4 text-[#555] leading-relaxed">{p.dolor}</p>
              </div>

              <div>
                <p className="palabra-solucion text-[#C73D08]">{p.palabra}.</p>
                <p className="mt-3 text-[#1C1C1C] font-medium leading-relaxed">{p.solucion}</p>
                <button
                  type="button"
                  onClick={() => onElegir(p.id)}
                  className="recorte-chico mt-5 bg-[#1C1C1C] px-5 py-3 font-bold text-[#EFEFEF] hover:bg-[#333]"
                >
                  Es mi caso
                </button>
              </div>

              <div className="space-y-2">
                {p.faqs.slice(0, 2).map((f) => (
                  <details key={f.question} className="faq-perfil group bg-white">
                    <summary className="flex cursor-pointer list-none items-start justify-between gap-4 px-5 py-4 font-bold text-[#1C1C1C]">
                      <span>{f.question}</span>
                      <span aria-hidden="true" className="mt-0.5 shrink-0 text-xl leading-none text-[#C73D08] transition-transform group-open:rotate-45">+</span>
                    </summary>
                    <p className="px-5 pb-5 text-[#444] leading-relaxed">{f.answer}</p>
                  </details>
                ))}
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
};

export default ProblemsSection;
