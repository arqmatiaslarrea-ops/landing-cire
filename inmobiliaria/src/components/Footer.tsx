const Footer = () => {
  return (
    <footer className="bg-background-darker border-t border-border py-12">
      <div className="container flex flex-col md:flex-row md:items-end justify-between gap-8">
        <div className="flex items-center gap-5">
          <img src="/cire-logo.png" alt="CIRE" className="h-14 w-14" />
          <div>
            <p className="font-bold text-foreground">CIRE · Círculo de Inversión en Real Estate</p>
            <p className="mt-1 text-sm text-muted-foreground">Compra directa de propiedades con problemas en la Ciudad de Buenos Aires.</p>
          </div>
        </div>
        <div className="flex flex-col items-start md:items-end gap-4">
          <img src="/marca/firma.png" alt="" aria-hidden="true" className="h-8 w-auto invert opacity-60" />
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            <a href="https://www.instagram.com/cire_ar/" target="_blank" rel="noopener noreferrer" className="text-sm text-muted-foreground hover:text-primary transition-colors">
              Instagram @cire_ar
            </a>
            <a href="/guias/" className="text-sm text-muted-foreground hover:text-primary transition-colors">
              Guías para vender
            </a>
            <a href="/politica-de-privacidad" className="text-sm text-muted-foreground hover:text-primary transition-colors">
              Política de privacidad
            </a>
            <span className="text-sm text-muted-foreground">© {new Date().getFullYear()} CIRE</span>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
