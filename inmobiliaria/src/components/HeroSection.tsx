import LeadForm from "./LeadForm";
import { INSTAGRAM, mensajeDirecto, urlWhatsApp } from "@/data/formulario";
import { track } from "@/lib/tracking";

// Hero: H1 corto, la oferta en el H2, quiénes somos en el H3 y la oferta presentada como un ticket.
const OFERTA = [
  { item: "Oferta de compra", valor: "48 h" },
  { item: "Visita a tu propiedad", valor: "Sin cargo" },
  { item: "Comisión inmobiliaria", valor: "0 %" },
];
const IconoInstagram = () => (
  <svg aria-hidden="true" viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="1.9"><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" /></svg>
);
const HeroSection = ({ situacion = "" }: { situacion?: string }) => {
  return (
    <section className="hero relative overflow-hidden bg-background">
      <div className="container relative">
        <header className="flex items-center justify-between gap-4 py-6 md:py-8">
          <a href="/" aria-label="CIRE, inicio">
            <img src="/cire-logo.png" alt="CIRE" width={64} height={64} className="h-14 w-14 md:h-16 md:w-16" />
          </a>
          <nav className="flex items-center gap-4 sm:gap-6 text-sm font-semibold">
            <a
              href={INSTAGRAM} target="_blank" rel="noopener noreferrer" aria-label="Instagram de CIRE: @cire_ar (se abre en otra pestaña)" title="@cire_ar"
              onClick={() => track("instagram_click", { location: "header" })}
              className="grid h-10 w-10 place-items-center border border-[#3A3A3A] text-foreground/60 hover:border-primary hover:text-primary transition-colors"
            >
              <IconoInstagram />
            </a>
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

        <div className="grid lg:grid-cols-[1fr_30rem] lg:grid-rows-[auto_1fr] gap-x-14 gap-y-9 items-start pt-2 pb-16 md:pt-6 md:pb-20">
          <div className="lg:col-start-1 lg:row-start-1">
            <h1 className="titular-hero titular-hero--compacto text-foreground">Vendé tu propiedad</h1>
            <h2 className="mt-5 !normal-case !tracking-tight text-[1.35rem] sm:text-2xl lg:text-[1.75rem] font-extrabold leading-[1.15] text-primary text-balance max-w-[34rem]">
              Hacemos ofertas de compra en 48&nbsp;h, sin comisiones inmobiliarias.
            </h2>
          </div>

          <div className="lg:col-start-1 lg:row-start-2 order-last lg:order-none">
            <h3 className="text-base md:text-lg font-normal text-foreground/85 leading-relaxed max-w-[36rem]">
              <strong className="font-bold text-foreground">CIRE (Círculo de Inversión en Real Estate)</strong> es una empresa de flipping en CABA. Compramos propiedades y les damos nueva vida. Contamos con un equipo inversor que nos acompaña para comprar propiedades con problemas y con historia. Queremos conocer la tuya.
            </h3>
            <div className="ticket mt-9 max-w-[30rem]" aria-label="Nuestra oferta">
              <div className="brillo" aria-hidden="true" />
              <p className="px-6 pt-5 pb-4 text-sm font-semibold text-foreground/70">Nuestra oferta, sin letra chica</p>
              <div className="ticket-corte" aria-hidden="true" />
              <dl className="px-6 pt-3 pb-5">
                {OFERTA.map((o) => (
                  <div key={o.item} className="ticket-fila">
                    <dt className="text-base text-foreground/90">{o.item}</dt>
                    <span className="ticket-puntos" aria-hidden="true" />
                    <dd className="text-2xl md:text-[1.7rem] font-extrabold text-primary leading-none whitespace-nowrap">{o.valor}</dd>
                  </div>
                ))}
              </dl>
            </div>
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
      <div className="brillo brillo--largo" aria-hidden="true" />
    </section>
  );
};

export default HeroSection;
