import LeadForm from "./LeadForm";
import Croquis from "./Croquis";
import { mensajeDirecto, urlWhatsApp } from "@/data/formulario";
import { track } from "@/lib/tracking";

// Hero: una promesa en grande, tres datos y el croquis de relevamiento. El formulario es la acción.
const HeroSection = ({ situacion = "" }: { situacion?: string }) => {
  return (
    <section className="hero relative overflow-hidden bg-background">
      <div className="container relative">
        <header className="flex items-center justify-between gap-4 py-6 md:py-8">
          <a href="/" aria-label="CIRE, inicio">
            <img src="/cire-logo.png" alt="CIRE" width={64} height={64} className="h-14 w-14 md:h-16 md:w-16" />
          </a>
          <nav className="flex items-center gap-6 text-sm font-semibold">
            <a
              href={urlWhatsApp(mensajeDirecto())}
              target="_blank" rel="noopener noreferrer"
              onClick={() => track("whatsapp_click", { location: "header" })}
              className="hidden sm:inline text-foreground/80 hover:text-foreground underline-offset-4 hover:underline"
            >
              Escribinos por WhatsApp
            </a>
            <a href="#formulario" className="recorte-chico bg-primary px-4 py-2.5 text-primary-foreground hover:bg-[#E8440C]">
              Pedir mi oferta
            </a>
          </nav>
        </header>

        <div className="grid lg:grid-cols-[1fr_30rem] lg:grid-rows-[auto_1fr] gap-x-14 gap-y-10 items-start pt-4 pb-20 md:pt-8 md:pb-24">
          <div className="lg:col-start-1 lg:row-start-1">
            <h1 className="titular-hero text-foreground">
              <span className="block">Vendé tu</span>
              <span className="block">propiedad</span>
              <span className="block text-primary">como está.</span>
            </h1>
            <ul className="mt-8 flex flex-wrap gap-x-8 gap-y-3 text-lg md:text-xl font-semibold text-foreground">
              <li className="flex items-center gap-2.5"><span aria-hidden="true" className="h-2 w-2 bg-primary" />Sin comisiones</li>
              <li className="flex items-center gap-2.5"><span aria-hidden="true" className="h-2 w-2 bg-primary" />Oferta en 48 h tras la visita</li>
              <li className="flex items-center gap-2.5"><span aria-hidden="true" className="h-2 w-2 bg-primary" />Solo CABA</li>
            </ul>
          </div>

          <div className="lg:col-start-1 lg:row-start-2 order-last lg:order-none">
            <Croquis className="w-full max-w-[40rem]" />
            <p className="mt-2 text-sm text-muted-foreground max-w-[34rem]">
              Así relevamos una propiedad en la primera visita. Lo que para otro comprador es un motivo para bajar la oferta o irse, para nosotros es obra y trámites que ya sabemos resolver.
            </p>
          </div>

          <div id="formulario" className="scroll-mt-4 w-full max-w-[34rem] mx-auto lg:mx-0 lg:col-start-2 lg:row-start-1 lg:row-span-2">
            <div className="ficha recorte">
              <div className="flex items-baseline justify-between gap-4 border-b border-border px-5 md:px-7 py-4">
                <h2 className="!normal-case !tracking-normal text-lg font-extrabold">Pedí tu oferta</h2>
                <span className="text-sm text-muted-foreground">Sin cargo, 3 minutos</span>
              </div>
              <div className="px-5 md:px-7 pt-5 pb-6 md:pb-7">
                <LeadForm situacion={situacion} />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default HeroSection;
