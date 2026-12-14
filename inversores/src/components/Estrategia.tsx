// Estrategia de negocio (pedido de Mati, 13/12): CIRE capta propiedades en distress, tiene un embudo propio para
// encontrarlas (Ranka Agency hace el marketing, siempre escrito "Ranka Agency") y hace ofertas agresivas de forma
// sistemática. Sin cifras: el embudo se dibuja, no se cuantifica.
const PROBLEMAS = ["Sucesiones y herencias", "Embargos y deudas", "Ocupantes", "Deterioro y obra parada", "Urgencia de venta"];

const PILARES = [
  {
    n: "01",
    titulo: "Buscamos propiedades con problemas",
    texto: "Resolvemos lo legal y lo técnico que frena a otros compradores. Eso nos deja comprar por debajo del valor de mercado.",
  },
  {
    n: "02",
    titulo: "Las encontramos con un embudo propio",
    texto: "Ranka Agency, la agencia de marketing de nuestro holding, hace las campañas y el contenido para cada tipo de caso. Los propietarios llegan a cireinmobiliaria.com, entran a nuestro CRM y los calificamos. Sumamos una red de inmobiliarias.",
  },
  {
    n: "03",
    titulo: "Ofertamos con método, todas las semanas",
    texto: "Ofertamos agresivo y muchas veces nos dicen que no. Compramos solo si el número deja margen para la obra, la venta y los imprevistos.",
  },
];

const EMBUDO = [
  { etapa: "Campañas por caso", detalle: "Ranka Agency" },
  { etapa: "Calificación en el CRM", detalle: "cireinmobiliaria.com" },
  { etapa: "Visita y oferta agresiva", detalle: "todas las semanas" },
  { etapa: "Compras que cierran", detalle: "las que dejan margen" },
];

const Estrategia = () => (
  <section className="bg-background py-20 md:py-28" id="estrategia">
    <div className="container">
      <div className="grid lg:grid-cols-[1.05fr_0.95fr] gap-12 lg:gap-20 items-end">
        <div>
          <p className="dato text-primary">De dónde salen las oportunidades</p>
          <h2 className="mt-4 text-4xl md:text-6xl text-foreground text-balance leading-[0.95]">El negocio se gana en la compra</h2>
          <p className="mt-6 text-lg text-muted-foreground leading-relaxed max-w-xl">
            La rentabilidad de un flip se define el día que comprás. Por eso salimos a buscar las oportunidades, con un sistema.
          </p>
        </div>
        <blockquote className="border-l-2 border-primary pl-6">
          <p className="text-2xl md:text-[2rem] font-extrabold leading-[1.1] tracking-tight text-foreground">“No hay obra que te salve de una mala compra.”</p>
          <footer className="dato mt-4 text-muted-foreground">Matías Larrea en iProfesional</footer>
        </blockquote>
      </div>

      <div className="mt-16 grid lg:grid-cols-[1fr_0.9fr] gap-12 lg:gap-16 items-start">
        <ol className="border-t border-border">
          {PILARES.map((p) => (
            <li key={p.n} className="grid grid-cols-[3rem_1fr] gap-4 border-b border-border py-8">
              <span className="dato text-primary pt-1.5">{p.n}</span>
              <div>
                <h3 className="!normal-case text-2xl md:text-[1.75rem] font-extrabold text-foreground leading-tight tracking-tight">{p.titulo}</h3>
                <p className="mt-3 text-muted-foreground leading-relaxed max-w-xl">{p.texto}</p>
                {p.n === "01" && (
                  <ul className="mt-5 flex flex-wrap gap-2" aria-label="Problemas que sabemos resolver">
                    {PROBLEMAS.map((t) => <li key={t} className="etiqueta border border-[#3A3A3A] px-3 py-1.5 text-foreground/85">{t}</li>)}
                  </ul>
                )}
              </div>
            </li>
          ))}
        </ol>

        <figure className="recorte bg-[#242424] p-6 md:p-9 shadow-[inset_0_0_0_1px_#383838] lg:sticky lg:top-10">
          <p className="dato text-muted-foreground">El embudo de CIRE</p>
          <div className="mt-7" aria-hidden="true">
            {EMBUDO.map((e, i) => {
              const arriba = i * 8, abajo = (i + 1) * 8;
              const ultimo = i === EMBUDO.length - 1;
              return (
                <div key={e.etapa} className="mt-1.5 first:mt-0">
                  <div
                    className="flex h-[4.6rem] items-center justify-center text-center"
                    style={{
                      clipPath: `polygon(${arriba}% 0, ${100 - arriba}% 0, ${100 - abajo}% 100%, ${abajo}% 100%)`,
                      background: ultimo ? "#FF551A" : ["#3A3A3A", "#444", "#4F4F4F"][i],
                    }}
                  >
                    <span style={{ paddingInline: `${arriba + 6}%` }} className={`leading-tight ${ultimo ? "text-white" : "text-foreground/90"}`}>
                      <span className="block text-sm md:text-base font-bold">{e.etapa}</span>
                      <span className={`dato block text-[0.68rem] ${ultimo ? "text-white/80" : "text-foreground/55"}`}>{e.detalle}</span>
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
          <figcaption className="mt-7 text-sm text-muted-foreground leading-relaxed">
            Miramos muchas para comprar pocas. Lo que llega a los inversores ya pasó el análisis y la negociación.
          </figcaption>
          <p className="sr-only">Etapas: campañas por caso hechas por Ranka Agency, calificación en el CRM, visita y oferta agresiva, y compras que cierran.</p>
        </figure>
      </div>
    </div>
  </section>
);

export default Estrategia;
