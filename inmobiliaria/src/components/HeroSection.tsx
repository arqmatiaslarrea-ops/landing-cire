import LeadForm from "./LeadForm";
import { hero } from "@/data/seo";
import { mensajeDirecto, urlWhatsApp } from "@/data/formulario";
import { track } from "@/lib/tracking";

// Hero: el formulario es la pieza principal. A la izquierda, la promesa y los plazos dibujados como cotas de plano.
const tramos = [
  { desde: "Visita", medida: "48 h", hasta: "Oferta por escrito y en dólares" },
  { desde: "Aceptás", medida: "90 días o menos*", hasta: "Escritura y cobro" },
];

const HeroSection = ({ situacion = "" }: { situacion?: string }) => {
  return (
    <section className="bg-background">
      <div className="container">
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

        <div className="grid lg:grid-cols-[1fr_31rem] lg:grid-rows-[auto_1fr] gap-x-16 gap-y-10 items-start pt-6 pb-20 md:pt-10 md:pb-28">
          <div className="lg:pt-6 lg:col-start-1 lg:row-start-1">
            <h1 className="text-foreground">
              <span className="block text-[3rem] leading-[0.95] sm:text-7xl lg:text-[5.6rem]">Vendé tu propiedad</span>
              <span className="mt-5 block normal-case tracking-tight font-semibold text-[1.35rem] sm:text-3xl lg:text-[2.1rem] leading-tight text-foreground/70">
                Rápido, sin comisiones y sin vueltas.
              </span>
            </h1>
          </div>

          <div className="lg:col-start-1 lg:row-start-2 order-last lg:order-none">

            <p className="max-w-[34rem] text-lg md:text-xl text-foreground/85 leading-relaxed text-pretty">
              {hero.sub}
            </p>

            {/* Plazos dibujados como cotas: el elemento firma de la página */}
            <div className="mt-12 max-w-[34rem] space-y-7 text-primary" aria-label="Plazos">
              {tramos.map((t) => (
                <div key={t.medida}>
                  <div className="flex items-baseline justify-between gap-4">
                    <span className="text-sm text-foreground/70">{t.desde}</span>
                    <span className="dato text-[0.95rem] text-primary">{t.medida}</span>
                    <span className="text-sm text-foreground text-right">{t.hasta}</span>
                  </div>
                  <div className="cota mt-2.5" aria-hidden="true" />
                </div>
              ))}
            </div>
            <p className="mt-5 max-w-[34rem] text-xs text-muted-foreground">
              * Desde que aceptás la oferta, con la documentación en regla. Solo propiedades en CABA, como están.
            </p>

            <div className="mt-12 flex items-center gap-4 border-t border-border pt-6 max-w-[34rem]">
              <img src="/marca/firma.png" alt="" aria-hidden="true" className="h-9 w-auto invert opacity-80" />
              <p className="text-sm text-foreground/75 leading-snug">
                Arq. Matías Larrea. Compra directa: hablás con quien compra y mira la propiedad como arquitecto.
              </p>
            </div>
          </div>

          <div id="formulario" className="scroll-mt-4 w-full max-w-[34rem] mx-auto lg:mx-0 lg:col-start-2 lg:row-start-1 lg:row-span-2">
            <div className="recorte bg-background-dark">
              <div className="flex items-baseline justify-between gap-4 border-b border-border px-5 md:px-7 py-4">
                <h2 className="!normal-case !tracking-normal text-lg font-extrabold">Pedí tu oferta</h2>
                <span className="dato text-muted-foreground">Sin cargo · 3 min</span>
              </div>
              <div className="px-5 md:px-7 pt-5 pb-6 md:pb-7">
                <p className="mb-6 text-sm text-muted-foreground leading-relaxed">
                  Cinco pasos cortos. Lo que contestás acá no te lo volvemos a preguntar: nos sirve para decirte rápido si podemos comprar.
                </p>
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
