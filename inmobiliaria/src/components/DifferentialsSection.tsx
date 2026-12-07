import Comparador from "./Comparador";
import { INSTAGRAM } from "@/data/formulario";

// Prueba de experiencia: tres obras propias, antes y después, y quién está detrás.
// Fotos: obras supervisadas por Rocío (Drive, abril 2026). Qué obra es cada una y si se puede nombrar: a confirmar por Mati [V].
const CASOS = [
  { n: 1, alt: "Planta baja de un PH", pie: "Planta baja de un PH" },
  { n: 2, alt: "Dormitorio de un PH", pie: "Dormitorio" },
  { n: 3, alt: "Comedor bajo claraboya", pie: "Comedor con claraboya" },
];

const equipo = [
  { titulo: "Un arquitecto que compra", texto: "Mati visita cada propiedad y presupuesta la obra completa. Por eso puede ofertar aunque esté en mal estado." },
  { titulo: "Inversores que nos acompañan", texto: "Compramos con un equipo inversor propio, por eso podemos ofertar en dólares." },
  { titulo: "Abogados en el equipo", texto: "Sucesiones, embargos y deudas se resuelven dentro de la operación. No tenés que llegar con todo ordenado." },
];

const DifferentialsSection = () => {
  return (
    <section className="bg-background py-20 md:py-28">
      <div className="container">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <h2 className="text-4xl md:text-6xl text-foreground text-balance leading-[0.95] max-w-3xl">Así la compramos. Así la dejamos.</h2>
          <a href={INSTAGRAM} target="_blank" rel="noopener noreferrer" className="font-bold text-foreground underline underline-offset-4 decoration-primary hover:text-primary">
            Más obras en @cire_ar
          </a>
        </div>
        <p className="mt-5 text-muted-foreground">Deslizá cada foto para comparar.</p>

        <div className="mt-10 grid md:grid-cols-3 gap-5">
          {CASOS.map((c) => (
            <figure key={c.n}>
              <Comparador antes={`/casos/${c.n}-antes.jpg`} despues={`/casos/${c.n}-despues.jpg`} alt={c.alt} />
              <figcaption className="mt-3 text-sm text-muted-foreground">{c.pie}</figcaption>
            </figure>
          ))}
        </div>

        <div className="mt-20 grid lg:grid-cols-[0.9fr_1.1fr] gap-10 lg:gap-20">
          <div>
            <h3 className="text-3xl md:text-4xl font-extrabold text-foreground leading-tight">Quién compra tu propiedad</h3>
            <p className="mt-5 text-lg text-foreground/85 leading-relaxed">
              CIRE es la empresa del arquitecto Matías Larrea. Compramos propiedades con problemas, hacemos la obra y las volvemos a vender. Por eso nos conviene comprar rápido y como están.
            </p>
          </div>
          <dl className="border-t border-border">
            {equipo.map((e) => (
              <div key={e.titulo} className="grid sm:grid-cols-[14rem_1fr] gap-x-6 gap-y-1 border-b border-border py-5">
                <dt className="text-lg font-extrabold text-foreground">{e.titulo}</dt>
                <dd className="text-muted-foreground leading-relaxed">{e.texto}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
};

export default DifferentialsSection;
