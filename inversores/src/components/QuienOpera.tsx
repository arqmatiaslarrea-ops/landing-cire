import { urlWhatsApp } from "@/data/inversores";

// Quién opera tu capital: Mati en primera persona, con hitos verificados (Cerebro y web de cireinmobiliaria.com, 06/12).
const HITOS = [
  { titulo: "Arquitecto, nieto de un capataz", texto: "Soy el primer arquitecto de mi familia. La obra la conozco desde adentro." },
  { titulo: "Posgrado en desarrollo inmobiliario", texto: "Cada compra la analizo con números: valor de venta, costo de obra, plazos y riesgo." },
  { titulo: "Mi primer flip, en Belgrano", texto: "Lo compré, lo remodelé y se vendió en una semana. Con ese negocio dejé la relación de dependencia." },
  { titulo: "Cerca de USD 1 millón de inversores", texto: "Levantado en menos de dos años para comprar, reformar y vender propiedades en CABA." },
  { titulo: "Comité directivo de la CAFI", texto: "Integro el comité directivo de la Cámara Argentina de Flipping Inmobiliario, fundada en mayo de 2026." },
  { titulo: "Hoy, en Villa Devoto", texto: "Estoy convirtiendo un PH en un tríplex, y armando la próxima operación." },
];

const QuienOpera = () => (
  <section className="bg-background py-20 md:py-28" id="quien">
    <div className="container grid lg:grid-cols-[1fr_1.05fr] gap-12 lg:gap-20 items-start">
      <div className="lg:sticky lg:top-10">
        <p className="text-lg font-semibold text-primary">Quién opera tu capital</p>
        <h2 className="mt-3 !normal-case text-[2.3rem] md:text-[3.2rem] font-extrabold text-foreground leading-[0.98] tracking-tight text-balance">
          Soy Mati Larrea. Cada operación la dirijo yo.
        </h2>
        <figure className="mt-8 max-w-[22rem]">
          <div className="recorte relative bg-[#2A2A2A]">
            <img src="/mati-larrea.jpg" alt="Matías Larrea, arquitecto y fundador de CIRE" width={880} height={1100} loading="lazy" decoding="async" className="block w-full h-auto aspect-[4/5] object-cover" />
            <span aria-hidden="true" className="absolute bottom-0 left-0 h-1.5 w-1/3 bg-primary" />
          </div>
          <figcaption className="dato mt-3 text-muted-foreground">Arq. Matías Larrea · CIRE</figcaption>
        </figure>
      </div>
      <div>
        <div className="space-y-4 text-lg text-foreground/85 leading-relaxed max-w-xl">
          <p>Negocio la compra, armo la estructura con los inversores y dirijo el proyecto. Rocío supervisa la obra todos los días.</p>
          <p>No vas a hablar con un call center ni con un asesor comercial: la primera llamada la hacemos vos y yo, y te cuento también lo que puede salir mal.</p>
        </div>
        <ol className="mt-12 relative border-l border-[#3A3A3A] ml-2">
          {HITOS.map((h, i) => (
            <li key={h.titulo} className="relative pl-8 pb-9 last:pb-0">
              <span aria-hidden="true" className={`absolute -left-[7px] top-1.5 h-3.5 w-3.5 ${i === HITOS.length - 1 ? "bg-primary" : "bg-[#1C1C1C] border-2 border-primary"}`} />
              <p className="text-xl md:text-2xl font-extrabold text-foreground leading-tight">{h.titulo}</p>
              <p className="mt-2 text-muted-foreground leading-relaxed max-w-lg">{h.texto}</p>
            </li>
          ))}
        </ol>
        <a
          href={urlWhatsApp("Hola Mati, quiero saber cómo invertir con CIRE.")} target="_blank" rel="noopener noreferrer"
          className="boton boton-wa mt-10 max-w-xs"
        >
          Escribime por WhatsApp
        </a>
      </div>
    </div>
  </section>
);

export default QuienOpera;
