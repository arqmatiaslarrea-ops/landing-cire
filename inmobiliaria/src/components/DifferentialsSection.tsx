import Comparador from "./Comparador";
import { INSTAGRAM } from "@/data/formulario";

// Prueba de experiencia: tres obras propias, antes y después, y quién está detrás.
// Fotos: obras propias. La 2 es la cocina de Vidal (Drive, "Antes y después Vidal/Cocina", pedido de Mati 06/12).
// Las otras dos: obras supervisadas por Rocío (Drive, abril 2026); qué obra es cada una: a confirmar por Mati [V].
const CASOS = [
  { n: 1, alt: "Planta baja de un PH", pie: "Planta baja de un PH" },
  { n: 2, alt: "Cocina en Belgrano antes y después de la obra", pie: "Cocina, Belgrano" },
  { n: 3, alt: "Comedor bajo claraboya", pie: "Comedor con claraboya" },
];

// Quién compra: Mati en primera persona del plural de la empresa, con sus credenciales (datos dados por Mati, 06/12).
const credenciales = [
  { titulo: "+USD 1 millón", texto: "levantados en capital de fondeo para comprar propiedades. Por eso podemos ofertar en dólares y cumplir los plazos." },
  { titulo: "Posgrado", texto: "en desarrollo de proyectos inmobiliarios. Cada compra se analiza con números, no a ojo." },
  { titulo: "Arquitecto en cada visita", texto: "Mati recorre la propiedad, presupuesta la obra completa y firma cada oferta." },
  { titulo: "Abogados en el equipo", texto: "Sucesiones, embargos y deudas se resuelven dentro de la operación." },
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

        <div className="mt-24 grid lg:grid-cols-[1fr_1fr] gap-10 lg:gap-20 items-start">
          <div>
            <p className="text-lg font-semibold text-primary">Quién compra tu propiedad</p>
            <h3 className="mt-3 text-[2.4rem] md:text-[3.4rem] font-extrabold text-foreground leading-[0.98] tracking-tight text-balance">
              Arq. Matías Ignacio Larrea
            </h3>
            <div className="brillo mt-7 max-w-[22rem]" aria-hidden="true" />
            <p className="mt-7 text-lg text-foreground/85 leading-relaxed max-w-xl">
              Fundador de CIRE. Arquitecto con posgrado en desarrollo de proyectos inmobiliarios. Compra propiedades con problemas, las remodela y las vuelve a vender. Por eso le conviene comprar rápido y como están, y por eso cada oferta tiene un número detrás.
            </p>
          </div>
          <dl className="border-t border-border">
            {credenciales.map((e) => (
              <div key={e.titulo} className="grid sm:grid-cols-[13rem_1fr] gap-x-6 gap-y-1 border-b border-border py-5">
                <dt className="text-xl font-extrabold text-foreground leading-tight">{e.titulo}</dt>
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
