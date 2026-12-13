import { INSTAGRAM } from "@/data/inversores";

// Historias reales de Fix & Flip, publicadas en @arq_matilarrea (ex @cire_inversores). Pedido de Mati, 13/12.
// Elegidas sin promesas de rentabilidad ni costos de Amenábar. Se cargan con el embed oficial de Instagram.
const REELS = [
  { id: "Df-tsZIhvU9", lugar: "Vidal · Belgrano", titulo: "Mi primer flip: el PH que muchos hubieran descartado" },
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

      <div className="mt-14 grid md:grid-cols-3 gap-6 lg:gap-8">
        {REELS.map((r, i) => (
          <article key={r.id} className="flex flex-col">
            <div className="flex items-baseline gap-3 border-t-2 border-[#1C1C1C] pt-4">
              <span className="dato text-[#C73D08]">0{i + 1}</span>
              <span className="dato text-[#777]">{r.lugar}</span>
            </div>
            <h3 className="!normal-case mt-3 min-h-[3.6rem] text-xl md:text-[1.4rem] font-extrabold text-[#1C1C1C] leading-tight tracking-tight text-balance">{r.titulo}</h3>
            <div className="recorte mt-5 overflow-hidden bg-white shadow-[0_0_0_1px_#D6D6D6]">
              <iframe
                src={`https://www.instagram.com/reel/${r.id}/embed/`}
                title={`${r.titulo}, en Instagram`}
                loading="lazy"
                scrolling="no"
                allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                allowFullScreen
                className="block h-[640px] w-full border-0"
              />
            </div>
          </article>
        ))}
      </div>
    </div>
  </section>
);

export default Historias;
