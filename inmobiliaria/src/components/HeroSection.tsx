import LeadForm from "./LeadForm";
import { INSTAGRAM, mensajeDirecto, urlWhatsApp } from "@/data/formulario";
import { track } from "@/lib/tracking";

// Hero: H1 corto y grande, la oferta en el H2, quiénes somos en el H3 y los tres diferenciales.
const DIFERENCIALES = [
  { titulo: "Ofertas en 48 h", sub: "Después de visitar la propiedad" },
  { titulo: "Visitas sin cargo", sub: "Y sin compromiso" },
  { titulo: "Sin comisiones inmobiliarias", sub: "Compramos en forma directa" },
];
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
            <h1 className="titular-hero text-foreground">Vendé tu propiedad</h1>
            <h2 className="mt-6 !normal-case !tracking-tight text-[1.6rem] sm:text-3xl lg:text-[2.35rem] font-extrabold leading-[1.1] text-primary text-balance max-w-[36rem]">
              Hacemos ofertas de compra en 48 h, sin comisiones inmobiliarias.
            </h2>
          </div>

          <div className="lg:col-start-1 lg:row-start-2 order-last lg:order-none">
            <h3 className="text-lg md:text-xl font-normal text-foreground/85 leading-relaxed max-w-[36rem]">
              <strong className="font-bold text-foreground">CIRE (Círculo de Inversión en Real Estate)</strong> es una empresa de flipping en CABA. Compramos propiedades y les damos nueva vida. Contamos con un equipo inversor que nos acompaña para comprar propiedades con problemas y con historia. Queremos conocer la tuya.
            </h3>
            <ul className="mt-10 grid sm:grid-cols-3 gap-px bg-border max-w-[40rem]">
              {DIFERENCIALES.map((d) => (
                <li key={d.titulo} className="bg-background p-5 sm:first:pl-0">
                  <p className="text-xl font-extrabold leading-tight text-foreground">{d.titulo}</p>
                  <p className="mt-1.5 text-sm text-muted-foreground">{d.sub}</p>
                </li>
              ))}
            </ul>
            <a
              href={INSTAGRAM} target="_blank" rel="noopener noreferrer"
              onClick={() => track("instagram_click", { location: "hero" })}
              className="mt-8 inline-flex items-center gap-2 text-sm font-semibold text-foreground/80 hover:text-primary"
            >
              <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.5" r="1" fill="currentColor" /></svg>
              Mirá nuestras obras en @cire_ar
            </a>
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
