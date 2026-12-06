// Proceso: es una secuencia real, por eso va numerado. Cada tramo se dibuja como una cota de plano con su plazo.
const pasos = [
  { plazo: "3 min", titulo: "Completás la ficha", texto: "Datos de la propiedad, quién vende y tus tiempos. Sin compromiso." },
  { plazo: "En el momento", titulo: "Seguimos por WhatsApp", texto: "Te respondemos al instante y coordinamos una llamada corta con quien toma tu caso." },
  { plazo: "A coordinar", titulo: "Visitamos la propiedad", texto: "Si el caso encaja, la vemos con criterio de arquitecto: estado, obra y documentación." },
  { plazo: "48 h", titulo: "Recibís la oferta", texto: "Si cumple nuestro criterio de compra, por escrito y en dólares, dentro de las 48 horas posteriores a la visita." },
  { plazo: "90 días o menos*", titulo: "Escrituramos", texto: "Nos ocupamos de la documentación. Vos no tenés que arreglar ni ordenar nada." },
];

const ProcessSection = () => {
  return (
    <section className="bg-background-darker py-20 md:py-28">
      <div className="container">
        <h2 className="text-4xl md:text-5xl text-foreground text-balance max-w-3xl">Cinco pasos, plazos por escrito</h2>

        <ol className="mt-14 grid lg:grid-cols-5 gap-x-6 gap-y-10">
          {pasos.map((p, i) => (
            <li key={p.titulo} className="grid grid-cols-[2.5rem_1fr] lg:block gap-x-4">
              <span className="dato text-2xl text-primary lg:block">{i + 1}</span>
              <div>
                <div className="hidden lg:block text-primary mt-4">
                  <div className="cota" aria-hidden="true" />
                  <p className="dato mt-2 text-center">{p.plazo}</p>
                </div>
                <p className="lg:hidden dato text-primary">{p.plazo}</p>
                <h3 className="mt-1 lg:mt-6 text-xl font-extrabold text-foreground">{p.titulo}</h3>
                <p className="mt-2 text-muted-foreground leading-relaxed">{p.texto}</p>
              </div>
            </li>
          ))}
        </ol>
        <p className="mt-12 text-xs text-muted-foreground">
          * Desde que aceptás la oferta, con la documentación en regla.
        </p>
      </div>
    </section>
  );
};

export default ProcessSection;
