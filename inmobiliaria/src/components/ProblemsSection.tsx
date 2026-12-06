// Situaciones: cada fila lleva a la ficha con la situación ya marcada.
const casos = [
  {
    valor: "herencia",
    titulo: "Heredaste y no sabés por dónde empezar",
    pasa: "Una sucesión que no avanza, herederos que no se ponen de acuerdo, trámites que se acumulan.",
    hacemos: "Compramos en el estado actual. Nuestro equipo de abogados se ocupa de los trámites para que la venta salga.",
  },
  {
    valor: "familia",
    titulo: "Es la casa de tus viejos",
    pasa: "Ya no la pueden mantener, necesita obra o tiene deudas, y sos vos quien se está ocupando.",
    hacemos: "Podés hacer la consulta vos. Vemos el caso, te decimos si podemos comprar y cómo sumar a tus padres cuando haga falta.",
  },
  {
    valor: "deterioro",
    titulo: "Necesita mucha obra",
    pasa: "Humedades, instalaciones viejas, deterioro general. Te piden arreglar antes de vender o bajar el precio.",
    hacemos: "La compramos como está. Somos arquitectos: presupuestamos la obra completa y no descontamos defecto por defecto.",
  },
  {
    valor: "legal",
    titulo: "Hay deudas o un embargo",
    pasa: "Expensas, ABL o servicios atrasados, o un embargo que traba la venta.",
    hacemos: "Nuestros abogados analizan el caso y arman la operación para resolverlo. Compramos embargadas; no compramos ocupadas.",
  },
  {
    valor: "urgencia",
    titulo: "Tenés que vender en poco tiempo",
    pasa: "Necesitás el dinero o cerrar el tema ya, y una venta tradicional puede llevar meses sin fecha cierta.",
    hacemos: "Visitamos, y si cumple nuestro criterio, la oferta llega por escrito en 48 horas, con cierre en 90 días o menos desde que la aceptás.",
  },
];

const ProblemsSection = ({ onElegir }: { onElegir: (valor: string) => void }) => {
  return (
    <section className="seccion-clara py-20 md:py-28">
      <div className="container grid lg:grid-cols-[0.8fr_1.2fr] gap-12 lg:gap-20 items-start">
        <div className="lg:sticky lg:top-10">
          <h2 className="text-4xl md:text-5xl text-[#1C1C1C] text-balance">Cada problema tiene una salida</h2>
          <p className="mt-6 text-lg text-[#444] leading-relaxed max-w-md">
            Trabajamos como en una obra: primero relevamos la situación, después proponemos. Estos son los casos que más vemos.
          </p>
        </div>

        <ul className="border-t border-[#1C1C1C]">
          {casos.map((c) => (
            <li key={c.valor} className="border-b border-[#1C1C1C]/20 py-8">
              <div className="flex items-start justify-between gap-6">
                <h3 className="text-2xl md:text-[1.7rem] font-extrabold text-[#1C1C1C] leading-tight text-balance">{c.titulo}</h3>
                <button
                  type="button"
                  onClick={() => onElegir(c.valor)}
                  className="shrink-0 mt-1 text-sm font-bold text-[#C73D08] underline underline-offset-4 decoration-[#C73D08]/40 hover:decoration-[#C73D08]"
                >
                  Es mi caso
                </button>
              </div>
              <div className="mt-5 grid sm:grid-cols-2 gap-x-10 gap-y-4">
                <p className="text-[#555] leading-relaxed">{c.pasa}</p>
                <p className="text-[#1C1C1C] font-medium leading-relaxed">{c.hacemos}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
};

export default ProblemsSection;
