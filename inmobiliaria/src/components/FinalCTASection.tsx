import { mensajeDirecto, urlWhatsApp } from "@/data/formulario";
import { track } from "@/lib/tracking";
import Croquis from "./Croquis";

// Cierre en naranja pleno. El croquis vuelve en negro: la misma propiedad, ahora es tu turno de contarla.
const FinalCTASection = () => {
  return (
    <section className="relative isolate overflow-hidden bg-[#FF551A] py-20 md:py-28">
      <div className="container grid lg:grid-cols-[1.1fr_0.9fr] gap-12 items-center">
        <div>
          <h2 className="titular-hero !text-[clamp(2.6rem,6vw,5.2rem)] text-[#1C1C1C]">
            Contanos tu caso.
          </h2>
          <p className="mt-6 max-w-xl text-lg md:text-xl text-[#1C1C1C] leading-relaxed">
            En tres minutos sabés si podemos comprar. Si no, te lo decimos rápido y claro.
          </p>
          <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-4">
            <a
              href="#formulario"
              className="recorte inline-block bg-[#1C1C1C] text-[#EFEFEF] text-lg font-bold px-9 py-5 hover:bg-[#282828] transition-colors"
            >
              Completar la ficha
            </a>
            <a
              href={urlWhatsApp(mensajeDirecto())}
              target="_blank" rel="noopener noreferrer"
              onClick={() => track("whatsapp_click", { location: "final_cta" })}
              className="text-lg font-bold text-[#1C1C1C] underline underline-offset-4 decoration-[#1C1C1C]/40 hover:decoration-[#1C1C1C]"
            >
              Prefiero escribir por WhatsApp
            </a>
          </div>
        </div>
        <Croquis tono="naranja" className="w-full max-w-[34rem] justify-self-center opacity-90" />
      </div>
    </section>
  );
};

export default FinalCTASection;
