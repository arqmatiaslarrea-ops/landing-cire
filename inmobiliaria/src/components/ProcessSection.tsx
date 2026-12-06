// Proceso: es una secuencia real, por eso va numerado. Una regla naranja recorre los pasos y el plazo va en grande.
const pasos = [
  { plazo: "3 min", titulo: "Completás la ficha", texto: "Datos de la propiedad, quién vende y tus tiempos." },
  { plazo: "Al instante", titulo: "Seguimos por WhatsApp", texto: "Te respondemos y coordinamos una llamada corta." },
  { plazo: "A coordinar", titulo: "Visitamos la propiedad", texto: "La vemos con criterio de arquitecto: estado, obra y papeles." },
  { plazo: "48 h", titulo: "Recibís la oferta", texto: "Si cumple nuestro criterio, por escrito y en dólares." },
  { plazo: "≤ 90 días*", titulo: "Escrituramos", texto: "Nos ocupamos de la documentación. Vos no arreglás nada." },
];

const ProcessSection = () => {
  return (
    <section className="bg-background-darker py-20 md:py-28">
      <div className="container">
        <h2 className="text-4xl md:text-6xl text-foreground text-balance max-w-3xl leading-[0.95]">De la ficha a la escritura</h2>

        <ol className="relative mt-16 grid lg:grid-cols-5 gap-y-10 lg:gap-x-0">
          {/* regla continua en escritorio */}
          <span aria-hidden="true" className="hidden lg:block absolute left-0 right-0 top-[1.15rem] h-[3px] bg-primary" />
          {/* regla vertical en celular */}
          <span aria-hidden="true" className="lg:hidden absolute left-[1.15rem] top-2 bottom-2 w-[3px] bg-primary" />
          {pasos.map((p, i) => (
            <li key={p.titulo} className="relative grid grid-cols-[2.3rem_1fr] gap-x-5 lg:block lg:pr-8">
              <span className="relative z-10 flex h-[2.3rem] w-[2.3rem] items-center justify-center bg-primary text-lg font-extrabold text-white">
                {i + 1}
              </span>
              <div className="lg:mt-7">
                <p className="text-3xl md:text-4xl font-extrabold text-foreground leading-none tracking-tight">{p.plazo}</p>
                <h3 className="mt-3 text-lg font-bold text-foreground">{p.titulo}</h3>
                <p className="mt-1.5 text-muted-foreground leading-relaxed">{p.texto}</p>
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
