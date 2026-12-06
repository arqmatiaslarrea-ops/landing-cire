// Quién está detrás: una persona con nombre, un equipo y un caso real (sin datos identificables).
// Caso de Belgrano: banco de historias verificadas (cerebro/36). Usarlo en público: a confirmar por Mati.
const equipo = [
  { titulo: "Un arquitecto que compra", texto: "Mati visita cada propiedad y presupuesta la obra completa. Por eso puede ofertar aunque la propiedad esté en mal estado." },
  { titulo: "Un equipo de abogados", texto: "Se ocupa de sucesiones, embargos y deudas para que la venta pueda salir. No tenés que resolverlo antes." },
  { titulo: "Un comercial que te acompaña", texto: "Es tu contacto desde la primera llamada hasta la escritura: te dice qué falta y en qué etapa está tu caso." },
];

const DifferentialsSection = () => {
  return (
    <section className="bg-background py-20 md:py-28">
      <div className="container">
        <div>
          <div>
            <h2 className="text-4xl md:text-5xl text-foreground text-balance">Quién compra tu propiedad</h2>
            <p className="mt-6 text-lg md:text-xl text-foreground/85 leading-relaxed max-w-2xl">
              CIRE es la empresa de Matías Larrea, arquitecto y desarrollador inmobiliario. Compramos propiedades con problemas, las reciclamos y las volvemos a vender. Por eso nos conviene comprar rápido y sin vueltas.
            </p>
          </div>
        </div>

        <div className="mt-14 grid md:grid-cols-3 border-t border-border">
          {equipo.map((e, i) => (
            <div key={e.titulo} className={`pt-8 pb-2 md:pr-8 ${i > 0 ? "md:pl-8 md:border-l border-border" : ""}`}>
              <h3 className="text-xl font-extrabold text-foreground">{e.titulo}</h3>
              <p className="mt-3 text-muted-foreground leading-relaxed">{e.texto}</p>
            </div>
          ))}
        </div>

        {/* Caso real */}
        <figure className="mt-16 recorte bg-background-dark p-7 md:p-10 grid md:grid-cols-[auto_1fr] gap-6 md:gap-10 items-start">
          <p className="dato text-primary whitespace-nowrap">Caso real en Belgrano</p>
          <blockquote>
            <p className="text-xl md:text-2xl font-bold text-foreground leading-snug text-balance">
              Había sido una pensión: cuatro baños, cinco cocinas y una columna cortada escondida detrás de una pared. La compramos como estaba y la reciclamos entera.
            </p>
            <figcaption className="mt-4 text-sm text-muted-foreground">
              Lo que para otro comprador es un problema, para nosotros es una obra que sabemos presupuestar.
            </figcaption>
          </blockquote>
        </figure>
      </div>
    </section>
  );
};

export default DifferentialsSection;
