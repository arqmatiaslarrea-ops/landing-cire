import Comparador from "./Comparador";
import { INSTAGRAM, urlWhatsApp } from "@/data/formulario";
import { track } from "@/lib/tracking";

// Prueba de experiencia: tres obras propias, antes y después, y quién está detrás.
// Fotos: obras propias. La 2 es la cocina de Vidal (Drive, "Antes y después Vidal/Cocina", pedido de Mati 06/12).
// Las otras dos: obras supervisadas por Rocío (Drive, abril 2026); qué obra es cada una: a confirmar por Mati [V].
const CASOS = [
  { n: 1, alt: "Planta baja de un PH", pie: "Planta baja de un PH" },
  { n: 2, alt: "Cocina en Belgrano antes y después de la obra", pie: "Cocina, Belgrano" },
  { n: 3, alt: "Comedor bajo claraboya", pie: "Comedor con claraboya" },
];

// Quién compra: Mati en primera persona, cercano, con hitos verificados (cerebro/36 y datos dados por Mati, 06/12).
const hitos = [
  { titulo: "Nieto de un capataz", texto: "Soy el primer arquitecto de mi familia." },
  { titulo: "Posgrado en desarrollo inmobiliario", texto: "Cada compra la analizo con números: valor de venta, obra, plazos y riesgo." },
  { titulo: "Mi primer flip, en Belgrano", texto: "Lo compré, lo remodelé y se vendió en una semana. Con ese negocio dejé la relación de dependencia." },
  { titulo: "Una pensión que volvió a ser casa", texto: "En Belgrano compramos una pensión con 4 baños y 5 cocinas y la convertimos en un PH dúplex para una familia." },
  { titulo: "+USD 1 millón de fondeo", texto: "Levanté más de un millón de dólares con inversores para comprar propiedades. Por eso puedo ofertar en dólares y cumplir los plazos." },
  { titulo: "Hoy, en Villa Devoto", texto: "Estoy convirtiendo un PH en un tríplex. Y busco la próxima propiedad: puede ser la tuya." },
];

// Foto de Mati: banco de fotos (cnt_banco_fotos, "mati-estudio-saco-camel-sonriendo", pedido de Mati 10/12).
const FotoMati = ({ className = "" }: { className?: string }) => (
  <figure className={className}>
    <div className="recorte relative bg-[#2A2A2A]">
      <img
        src="/mati-larrea.jpg"
        alt="Matías Larrea, arquitecto y desarrollador inmobiliario, fundador de CIRE"
        width={880} height={1100} loading="lazy" decoding="async"
        className="block w-full h-auto aspect-[4/5] object-cover"
      />
      <span aria-hidden="true" className="absolute bottom-0 left-0 h-1.5 w-1/3 bg-primary" />
    </div>
    <figcaption className="etiqueta mt-3 text-muted-foreground">Arq. Matías Larrea · CIRE</figcaption>
  </figure>
);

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

        <div className="mt-24 grid lg:grid-cols-[1fr_1.05fr] gap-12 lg:gap-20 items-start">
          <div className="lg:sticky lg:top-10">
            <p className="text-lg font-semibold text-primary">Quién compra tu propiedad</p>
            <h3 className="mt-3 text-[2.3rem] md:text-[3.2rem] font-extrabold text-foreground leading-[0.98] tracking-tight text-balance">
              Soy Mati Larrea. Tu propiedad la compro yo.
            </h3>
            <FotoMati className="mt-8 max-w-[19rem] lg:hidden" />
            <div className="brillo mt-7 max-w-[22rem]" aria-hidden="true" />
            <div className="mt-7 space-y-4 text-lg text-foreground/85 leading-relaxed max-w-xl">
              <p>Soy arquitecto y desarrollador inmobiliario. Compro propiedades con problemas en la Ciudad de Buenos Aires, las pongo en valor y las vuelvo a vender.</p>
              <p>No vas a hablar con un call center: voy yo a cada visita, hago los números con vos y firmo cada oferta. Si no te puedo comprar, te lo digo y te cuento qué haría yo en tu lugar.</p>
              <p>Para las sucesiones, los embargos y las deudas trabajo con abogados, así no tenés que llegar con todo resuelto.</p>
            </div>
            <a
              href={urlWhatsApp("Hola Mati, quiero contarte el caso de mi propiedad.")} target="_blank" rel="noopener noreferrer"
              onClick={() => track("whatsapp_click", { location: "quien_compra" })}
              className="boton boton-wa mt-8 max-w-xs"
            >
              Escribime por WhatsApp
            </a>
          </div>
          <div>
          <FotoMati className="hidden lg:block mb-14 max-w-[24rem]" />
          <ol className="relative border-l border-[#3A3A3A] ml-2">
            {hitos.map((h, i) => (
              <li key={h.titulo} className="relative pl-8 pb-9 last:pb-0">
                <span aria-hidden="true" className={`absolute -left-[7px] top-1.5 h-3.5 w-3.5 ${i === hitos.length - 1 ? "bg-primary" : "bg-[#1C1C1C] border-2 border-primary"}`} />
                <p className="text-xl md:text-2xl font-extrabold text-foreground leading-tight">{h.titulo}</p>
                <p className="mt-2 text-muted-foreground leading-relaxed max-w-lg">{h.texto}</p>
              </li>
            ))}
          </ol>
          </div>
        </div>
      </div>
    </section>
  );
};

export default DifferentialsSection;
