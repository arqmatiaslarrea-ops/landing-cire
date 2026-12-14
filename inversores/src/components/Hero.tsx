import FichaInversor from "./FichaInversor";
import VideoVSL from "./VideoVSL";
import { INSTAGRAM, urlWhatsApp } from "@/data/inversores";

// Hero: H1 corto, la propuesta en el H2, quién opera en el H3 y las condiciones como un ticket.
// Sin rentabilidades: el número se ve en el análisis de cada operación (regla dura del Cerebro, ficha 02).
const CONDICIONES = [
  { item: "Ticket desde", valor: "USD 20.000" },
  { item: "Plazo estimado", valor: "6 a 12 meses" },
  { item: "Rendición de cuentas", valor: "Mensual" },
  { item: "Honorarios por adelantado", valor: "0" },
];

const IconoInstagram = () => (
  <svg aria-hidden="true" viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="1.9"><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" /></svg>
);

const Hero = ({ perfil }: { perfil: string }) => (
  <section className="hero relative overflow-clip bg-background">
    <div className="container relative">
      <header className="flex items-center justify-between gap-4 py-6 md:py-8">
        <a href="/" aria-label="CIRE Inversores, inicio" className="flex items-center gap-3">
          <img src="/cire-logo.png" alt="CIRE" width={64} height={64} className="h-14 w-14 md:h-16 md:w-16" />
          <span className="dato hidden sm:block text-muted-foreground">Inversores</span>
        </a>
        <nav className="flex items-center gap-4 sm:gap-6 text-sm font-semibold">
          <a
            href={INSTAGRAM} target="_blank" rel="noopener noreferrer" aria-label="Instagram de Mati Larrea (se abre en otra pestaña)" title="@arq_matilarrea"
            className="grid h-10 w-10 place-items-center border border-[#3A3A3A] text-foreground/60 hover:border-primary hover:text-primary transition-colors"
          >
            <IconoInstagram />
          </a>
          <a
            href={urlWhatsApp("Hola Mati, quiero saber cómo invertir con CIRE.")}
            target="_blank" rel="noopener noreferrer"
            className="hidden sm:inline text-foreground/80 hover:text-foreground underline-offset-4 hover:underline"
          >
            Escribime por WhatsApp
          </a>
          <a href="#formulario" className="recorte-chico bg-primary px-4 py-2.5 text-primary-foreground hover:bg-[#E8440C]">
            Quiero invertir
          </a>
        </nav>
      </header>

      {/* Héroe en dos columnas: a la izquierda el mensaje y la prueba (video, quién soy, condiciones);
          a la derecha la ficha, fija mientras se scrollea el héroe para que nunca quede un vacío al costado. */}
      <div className="grid lg:grid-cols-[minmax(0,1fr)_27rem] xl:grid-cols-[minmax(0,1fr)_28rem] gap-x-12 xl:gap-x-16 gap-y-10 items-start pt-2 pb-16 md:pt-6 md:pb-24">
        <div className="contents lg:col-start-1 lg:row-start-1 lg:block lg:min-w-0">
          <div className="order-1">
          <p className="dato text-primary">Fix &amp; Flip en CABA</p>
          <h1 className="mt-4 titular-hero titular-hero--compacto lg:!text-[4.1rem] text-foreground">Tu capital, con un arquitecto al frente</h1>
          <h2 className="mt-5 !normal-case !tracking-tight text-[1.3rem] sm:text-2xl lg:text-[1.5rem] font-extrabold leading-[1.15] text-primary text-balance max-w-[36rem]">
            Compramos propiedades con problemas, las reformamos y las vendemos. Vos participás con contrato y un mutuo a tu nombre.
          </h2>
          <p className="mt-6 max-w-[36rem] text-[1.05rem] text-foreground/75 leading-relaxed">
            Soy <strong className="font-bold text-foreground">Matías Larrea</strong>, arquitecto y fundador de <strong className="font-bold text-foreground">CIRE</strong>. En menos de dos años levantamos cerca de USD 1 millón de inversores. Te muestro los números de cada operación antes de que pongas un dólar, y cada mes te rindo cuentas de la obra.
          </p>
          </div>

          <div className="contents lg:mt-10 lg:grid lg:grid-cols-[15rem_minmax(0,1fr)] xl:grid-cols-[16.5rem_minmax(0,1fr)] lg:gap-8 xl:gap-10 lg:items-stretch">
            <div className="order-2 mx-auto w-full max-w-[20rem] lg:mx-0 lg:max-w-none">
              <VideoVSL />
            </div>

            <div className="order-4 flex h-full flex-col justify-between gap-7">
              <div className="ticket w-full" aria-label="Cómo participás">
                <div className="brillo" aria-hidden="true" />
                <p className="px-6 pt-5 pb-4 text-sm font-semibold text-foreground/70">Cómo participás, sin letra chica</p>
                <div className="ticket-corte" aria-hidden="true" />
                <dl className="px-6 pt-3 pb-5">
                  {CONDICIONES.map((o) => (
                    <div key={o.item} className="ticket-fila">
                      <dt className="text-[0.95rem] text-foreground/90">{o.item}</dt>
                      <span className="ticket-puntos" aria-hidden="true" />
                      <dd className="text-lg md:text-[1.2rem] font-extrabold text-primary leading-none whitespace-nowrap">{o.valor}</dd>
                    </div>
                  ))}
                </dl>
              </div>

              <figure className="flex items-center gap-4 border-t border-[#2E2E2E] pt-6">
                <img src="/mati-larrea.jpg" alt="Matías Larrea, arquitecto y fundador de CIRE" width={56} height={64} className="h-16 w-14 shrink-0 object-cover object-top ring-1 ring-[#3A3A3A]" />
                <figcaption className="text-sm leading-snug">
                  <span className="block font-bold text-foreground">Arq. Matías Larrea</span>
                  <span className="text-muted-foreground">Fundador de CIRE · Comité directivo de la CAFI</span>
                </figcaption>
              </figure>
            </div>
          </div>
        </div>

        <div id="formulario" className="scroll-mt-4 w-full max-w-[34rem] mx-auto lg:mx-0 order-3 lg:order-none lg:col-start-2 lg:row-start-1 lg:sticky lg:top-6">
          <div className="ficha recorte">
            <div className="flex items-baseline justify-between gap-4 border-b border-border px-5 md:px-7 py-4">
              <h2 className="!normal-case !tracking-normal text-lg font-extrabold">Sumate a la lista de inversores</h2>
              <span className="text-sm text-muted-foreground whitespace-nowrap">2 minutos</span>
            </div>
            <div className="px-5 md:px-7 pt-5 pb-6 md:pb-7">
              <FichaInversor perfilInicial={perfil} />
            </div>
          </div>
        </div>
      </div>
    </div>
    <div className="brillo brillo--largo" aria-hidden="true" />
  </section>
);

export default Hero;
