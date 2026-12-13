import { INSTAGRAM } from "@/data/inversores";

const Footer = () => (
  <footer className="bg-background-darker py-14">
    <div className="container">
      <div className="flex flex-wrap items-center justify-between gap-6">
        <div className="flex items-center gap-3">
          <img src="/cire-logo.png" alt="CIRE" width={48} height={48} className="h-12 w-12" loading="lazy" />
          <span className="text-sm text-muted-foreground">CIRE · Círculo de Inversión en Real Estate · Ciudad de Buenos Aires</span>
        </div>
        <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
          <a href="/guias/" className="text-foreground/80 hover:text-primary">Guías para inversores</a>
          <a href={INSTAGRAM} target="_blank" rel="noopener noreferrer" className="text-foreground/80 hover:text-primary">@arq_matilarrea</a>
          <a href="https://www.cireinmobiliaria.com" className="text-foreground/80 hover:text-primary">¿Querés vender? cireinmobiliaria.com</a>
        </div>
      </div>
      <div className="brillo mt-10" aria-hidden="true" />
      <p className="mt-8 max-w-4xl text-xs leading-relaxed text-muted-foreground">
        La información de esta página es orientativa y no constituye una oferta pública de valores ni un asesoramiento de inversión.
        Cada operación es privada y se documenta con contrato de desarrollo y mutuo. Las rentabilidades que se comuniquen son estimadas,
        dependen de los supuestos de cada operación y no están garantizadas. Toda inversión inmobiliaria tiene riesgos, incluidos demoras en la obra o la venta y un precio de venta menor al proyectado.
      </p>
      <p className="mt-4 text-xs text-muted-foreground">© {new Date().getFullYear()} CIRE Holding</p>
    </div>
  </footer>
);

export default Footer;
