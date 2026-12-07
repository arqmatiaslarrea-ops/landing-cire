import { mensajeDirecto, urlWhatsApp } from "@/data/formulario";
import { track } from "@/lib/tracking";

// Proceso en el orden real: primero una conversación (obligatoria), después descubrimiento, visita si aplica,
// oferta 48 h después de la visita y escritura en 90 días o menos.
const pasos = [
  {
    plazo: "Hoy",
    titulo: "Empezamos a hablar",
    texto: "Escribinos por WhatsApp o agendá una llamada. Es el único camino: sin una primera conversación no podemos avanzar.",
  },
  {
    plazo: "30 min",
    titulo: "Primer contacto de descubrimiento",
    texto: "Te hacemos preguntas para entender la propiedad, los papeles, quiénes deciden y tus tiempos.",
  },
  {
    plazo: "A coordinar",
    titulo: "Visitamos la propiedad",
    texto: "Solo en los casos que aplican. La visita es sin cargo y la miramos con criterio de arquitecto.",
  },
  {
    plazo: "48 h",
    titulo: "Te hacemos la oferta",
    texto: "48 horas después de la visita, por escrito y en dólares, con nuestro criterio de compra.",
  },
  {
    plazo: "≤ 90 días*",
    titulo: "Escrituramos",
    texto: "El plazo estándar es de 90 días, lo que lleva fondear la compra. Con los papeles en orden y si el caso lo amerita, en menos de 30.",
  },
];

const ProcessSection = () => {
  return (
    <section className="bg-background-darker py-20 md:py-28">
      <div className="container">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <h2 className="text-4xl md:text-6xl text-foreground text-balance max-w-3xl leading-[0.95]">Cómo es el proceso</h2>
          <div className="flex flex-wrap gap-3">
            <a
              href={urlWhatsApp(mensajeDirecto())} target="_blank" rel="noopener noreferrer"
              onClick={() => track("whatsapp_click", { location: "proceso" })}
              className="recorte-chico bg-primary px-5 py-3 font-bold text-white hover:bg-[#E8440C]"
            >
              Escribir por WhatsApp
            </a>
            <a href="#formulario" className="border border-[#5A5A5A] px-5 py-3 font-bold text-foreground hover:border-foreground">
              Completar la ficha y agendar
            </a>
          </div>
        </div>

        <ol className="relative mt-16 grid lg:grid-cols-5 gap-y-10 lg:gap-x-0">
          <span aria-hidden="true" className="hidden lg:block absolute left-0 right-0 top-[1.15rem] h-[3px] bg-primary" />
          <span aria-hidden="true" className="lg:hidden absolute left-[1.15rem] top-2 bottom-2 w-[3px] bg-primary" />
          {pasos.map((p, i) => (
            <li key={p.titulo} className="relative grid grid-cols-[2.3rem_1fr] gap-x-5 lg:block lg:pr-8">
              <span className={`relative z-10 flex h-[2.3rem] w-[2.3rem] items-center justify-center text-lg font-extrabold ${i === 0 ? "bg-white text-[#1C1C1C]" : "bg-primary text-white"}`}>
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
