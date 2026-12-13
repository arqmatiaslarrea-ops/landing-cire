import { INSTAGRAM } from "@/data/inversores";

// Historias reales de Fix & Flip, publicadas en @arq_matilarrea (ex @cire_inversores). Pedido de Mati, 13/12.
// Elegidas sin promesas de rentabilidad ni costos de Amenábar. Se cargan con el embed oficial de Instagram,
// recortado al video: el embed muestra el reel en una caja 4:5 con encabezado de 54 px; ensanchándolo 142,2 %
// y corriéndolo, queda solo el video 9:16, sin barras, sin encabezado y sin el pie con likes.
const REELS = [
  { id: "DbUC-qSppxz", lugar: "Propiedad ocupada", titulo: "Sergio: un departamento ocupado y un conflicto familiar" },
  { id: "DbJwmM0p_Hn", lugar: "Villa General Mitre", titulo: "La oferta más baja que hice en mi vida" },
  { id: "DfayyeQpLPF", lugar: "Benito Juárez · Villa Devoto", titulo: "Semana 14 de obra: estructura nueva y otra distribución" },
];

const Historias = () => (
  <section className="seccion-clara py-20 md:py-28" id="historias">
    <div className="container">
      <div className="grid lg:grid-cols-[1fr_auto] gap-8 items-end">
        <div className="max-w-3xl">
          <p className="dato text-[#C73D08]">Contadas en Instagram</p>
          <h2 className="mt-4 text-4xl md:text-6xl text-[#1C1C1C] text-balance leading-[0.95]">Historias reales de Fix &amp; Flip</h2>
          <p className="mt-6 text-lg text-[#444] leading-relaxed">
            Cómo encontramos cada propiedad, cómo negociamos y cómo avanza la obra. Sin renders y sin guion de vendedor.
          </p>
        </div>
        <a href={INSTAGRAM} target="_blank" rel="noopener noreferrer" className="recorte-chico inline-flex w-fit items-center gap-2 bg-[#1C1C1C] px-5 py-3 font-bold text-[#EFEFEF] hover:bg-[#333]">
          Seguir a @arq_matilarrea
        </a>
      </div>

      <div className="-mx-6 mt-14 flex snap-x snap-mandatory scroll-px-6 gap-5 overflow-x-auto px-6 pb-4 md:mx-0 md:grid md:grid-cols-3 md:gap-8 md:overflow-visible md:px-0 md:pb-0">
        {REELS.map((r, i) => (
          <article key={r.id} className="flex w-[80%] shrink-0 snap-start flex-col sm:w-[55%] md:w-auto">
            <div className="flex items-baseline gap-3 border-t-2 border-[#1C1C1C] pt-4">
              <span className="dato text-[#C73D08]">0{i + 1}</span>
              <span className="dato text-[#777]">{r.lugar}</span>
            </div>
            <h3 className="!normal-case mt-3 min-h-[3.6rem] text-xl md:text-[1.4rem] font-extrabold text-[#1C1C1C] leading-tight tracking-tight text-balance">{r.titulo}</h3>
            <div className="recorte relative mt-5 aspect-[9/16] overflow-hidden bg-[#111]">
              <iframe
                src={`https://www.instagram.com/reel/${r.id}/embed/`}
                title={`${r.titulo}, en Instagram`}
                loading="lazy"
                scrolling="no"
                allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                allowFullScreen
                className="absolute border-0"
                style={{ width: "142.2%", left: "-21.1%", top: "-54px", height: "200%" }}
              />
            </div>
            <a href={`https://www.instagram.com/reel/${r.id}/`} target="_blank" rel="noopener noreferrer" className="dato mt-3 text-[#555] hover:text-[#1C1C1C]">Ver en Instagram ↗</a>
          </article>
        ))}
      </div>
    </div>
  </section>
);

export default Historias;
