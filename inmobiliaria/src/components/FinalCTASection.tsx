import { mensajeDirecto, urlWhatsApp } from "@/data/formulario";
import { track } from "@/lib/tracking";

// Cierre en naranja pleno con foto en duotono y textura de hormigón negra:
// el Design System lo reserva para los momentos de entrega.
const FinalCTASection = () => {
  return (
    <section className="relative isolate overflow-hidden bg-[#FF551A] py-20 md:py-28">
      <img
        src="/marca/papeles.jpg"
        alt=""
        aria-hidden="true"
        className="absolute inset-y-0 right-0 -z-10 h-full w-full md:w-[55%] object-cover object-[50%_75%] mix-blend-multiply opacity-25 md:opacity-70"
        style={{ WebkitMaskImage: "linear-gradient(to right, transparent, #000 45%)", maskImage: "linear-gradient(to right, transparent, #000 45%)" }}
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 opacity-10 bg-[url('/marca/textura-hormigon-negra.svg')] bg-[length:900px]"
      />
      <div className="container">
        <div className="max-w-2xl">
          <h2 className=" text-4xl md:text-6xl text-[#1C1C1C] text-balance">
            Contanos tu caso. Te decimos si podemos comprar.
          </h2>
          <p className="mt-6 text-lg md:text-xl text-[#1C1C1C] leading-relaxed">
            Si la propiedad cumple nuestro criterio de compra, la visitamos y te damos la oferta en 48 horas. Si no, te lo decimos rápido y claro.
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
      </div>
    </section>
  );
};

export default FinalCTASection;
