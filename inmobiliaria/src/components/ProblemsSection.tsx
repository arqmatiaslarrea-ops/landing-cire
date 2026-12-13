import { PERFILES } from "@/data/perfiles";

// Perfiles: la persona se reconoce por el título, ve su dolor dicho con sus palabras, nuestra respuesta
// en una palabra y, al lado, las dos preguntas que más nos hacen en su situación.
// "Es mi caso" precarga la ficha: la situación, o que carga una inmobiliaria (perfil "inmobiliaria").
const ProblemsSection = ({ onElegir }: { onElegir: (valor: string) => void }) => {
  return (
    <section className="seccion-clara py-20 md:py-28" id="casos">
      <div className="container">
        <div className="max-w-3xl">
          <h2 className="text-4xl md:text-6xl text-[#1C1C1C] text-balance leading-[0.95]">¿Cuál es tu caso?</h2>
          <p className="mt-6 text-lg md:text-xl text-[#444] leading-relaxed">
            Casi todas las personas que nos escriben están en una de estas situaciones. Elegí la tuya.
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
                  onClick={() => onElegir(p.documentos ? "otro" : p.id)}
                  className="recorte-chico mt-5 bg-[#1C1C1C] px-5 py-3 font-bold text-[#EFEFEF] hover:bg-[#333]"
                >
                  {p.boton || (p.documentos ? "Quiero que los revisen" : "Es mi caso")}
                </button>
              </div>

              {p.documentos ? (
                <div className="bg-white px-5 py-5">
                  <p className="font-bold text-[#1C1C1C]">Lo que conviene tener a mano</p>
                  <ul className="mt-3 space-y-2.5">
                    {p.documentos.map((doc) => (
                      <li key={doc} className="flex gap-3 text-[#333] leading-snug">
                        <svg aria-hidden="true" viewBox="0 0 20 20" className="mt-0.5 h-4 w-4 shrink-0 text-[#C73D08]" fill="none" stroke="currentColor" strokeWidth="2.4"><path d="M4 10.5l4 4 8-9" /></svg>
                        {doc}
                      </li>
                    ))}
                  </ul>
                  <p className="mt-4 text-sm text-[#666]">Si te falta algo, no frena la primera conversación.</p>
                </div>
              ) : (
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
              )}
            </article>
          ))}
        </div>
      </div>
    </section>
  );
};

export default ProblemsSection;
