import Comparador from "./Comparador";

// Prueba: una obra nuestra, antes y después, y quién está detrás. Sin números que no podamos respaldar.
// Fotos: obra supervisada por Rocío (Drive, abril 2026). Identificar la propiedad en el pie: a confirmar por Mati [V].
const equipo = [
  { titulo: "Un arquitecto que compra", texto: "Mati visita cada propiedad y presupuesta la obra completa. Por eso puede ofertar aunque esté en mal estado." },
  { titulo: "Abogados en el equipo", texto: "Sucesiones, embargos y deudas se resuelven dentro de la operación. No tenés que llegar con todo ordenado." },
  { titulo: "Una sola persona a cargo", texto: "Tu contacto desde la primera llamada hasta la escritura: te dice qué falta y en qué etapa está tu caso." },
];

const DifferentialsSection = () => {
  return (
    <section className="bg-background py-20 md:py-28">
      <div className="container grid lg:grid-cols-[1fr_1.05fr] gap-12 lg:gap-20 items-center">
        <div className="order-2 lg:order-1">
          <h2 className="text-4xl md:text-6xl text-foreground text-balance leading-[0.95]">Compramos así. La dejamos así.</h2>
          <p className="mt-6 text-lg md:text-xl text-foreground/85 leading-relaxed max-w-xl">
            CIRE es la empresa del arquitecto Matías Larrea. Compramos propiedades con problemas, hacemos la obra y las volvemos a vender. Por eso nos conviene comprar rápido y como están.
          </p>
          <dl className="mt-10 border-t border-border">
            {equipo.map((e) => (
              <div key={e.titulo} className="grid sm:grid-cols-[13rem_1fr] gap-x-6 gap-y-1 border-b border-border py-5">
                <dt className="text-lg font-extrabold text-foreground">{e.titulo}</dt>
                <dd className="text-muted-foreground leading-relaxed">{e.texto}</dd>
              </div>
            ))}
          </dl>
        </div>
        <figure className="order-1 lg:order-2">
          <Comparador antes="/casos/antes.jpg" despues="/casos/despues.jpg" alt="Planta baja de un PH reciclado por CIRE" />
          <figcaption className="mt-3 text-sm text-muted-foreground">
            Planta baja de un PH en CABA, durante la obra y terminada. Deslizá para comparar.
          </figcaption>
        </figure>
      </div>
    </section>
  );
};

export default DifferentialsSection;
