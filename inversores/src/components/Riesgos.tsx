// Lo que puede salir mal y para quién no es. Es la sección que más confianza genera en la llamada (Doc del proceso, 13/12).
const RIESGOS = [
  { titulo: "La obra se puede estirar", texto: "Gremios, permisos o materiales. Por eso el plazo es estimado y te pedimos margen." },
  { titulo: "La venta se puede estirar", texto: "El mercado decide cuándo aparece el comprador. Por eso el plazo es estimado." },
  { titulo: "El precio de venta puede ser menor", texto: "El análisis muestra un escenario proyectado, no un resultado asegurado." },
  { titulo: "Tu capital queda inmovilizado", texto: "No se puede retirar a mitad de obra. Solo invertí lo que no vas a necesitar." },
];

const NO_ES = [
  "Necesitás el capital antes de 6 meses",
  "Buscás una renta mensual: lo tuyo es comprar para alquilar",
  "Querés una rentabilidad garantizada",
  "Tenés menos de USD 20.000 para invertir",
];

const Riesgos = () => (
  <section className="seccion-clara py-20 md:py-28" id="riesgos">
    <div className="container">
      <div className="grid lg:grid-cols-[0.8fr_1.2fr] gap-10 lg:gap-20 items-start">
        <div>
          <p className="dato text-[#C73D08]">Antes de invertir</p>
          <h2 className="mt-4 text-4xl md:text-5xl text-[#1C1C1C] text-balance">Lo que puede salir mal</h2>
          <p className="mt-6 text-lg text-[#444] leading-relaxed max-w-md">
            Toda inversión tiene riesgos. Prefiero que los leas acá y no que te enteres después.
          </p>
        </div>
        <div className="grid sm:grid-cols-2 gap-px bg-[#1C1C1C]/15 border border-[#1C1C1C]/15">
          {RIESGOS.map((r) => (
            <div key={r.titulo} className="bg-[#EFEFEF] p-7">
              <p className="text-xl font-extrabold text-[#1C1C1C] leading-tight">{r.titulo}</p>
              <p className="mt-3 text-[#444] leading-relaxed">{r.texto}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Cómo se cubren (dictado por Mati, 13/12): comprar ~30% bajo el valor de mercado. Se presenta como colchón, no como garantía. */}
      <div className="mt-16 grid lg:grid-cols-[0.8fr_1.2fr] gap-10 lg:gap-20 items-start">
        <div>
          <p className="dato text-[#C73D08]">Cómo nos cubrimos</p>
          <h3 className="mt-4 text-3xl md:text-4xl font-extrabold text-[#1C1C1C] text-balance leading-[1.02]">El margen se gana el día que compramos</h3>
          <p className="mt-6 text-lg text-[#444] leading-relaxed max-w-md">
            Compramos cerca de un 30% por debajo del valor de mercado. Esa diferencia la construimos en la negociación de entrada y es el colchón que absorbe los desvíos de la obra, de la venta o del precio.
          </p>
        </div>
        <figure className="border border-[#1C1C1C]/15 bg-[#E6E6E6] p-6 md:p-8">
          <div className="space-y-5" aria-hidden="true">
            <div>
              <p className="text-sm font-bold text-[#1C1C1C]">Valor de mercado</p>
              <div className="mt-2 h-11 bg-[#1C1C1C]" />
            </div>
            <div>
              <p className="text-sm font-bold text-[#1C1C1C]">Precio de compra de CIRE</p>
              <div className="mt-2 flex h-11">
                <div className="w-[70%] bg-[#6A6A6A]" />
                <div className="w-[30%] flex items-center justify-center bg-primary text-xs md:text-sm font-extrabold text-primary-foreground">~30%</div>
              </div>
              <div className="mt-2 flex">
                <div className="w-[70%]" />
                <p className="w-[30%] text-center text-xs md:text-sm font-bold text-[#C73D08] leading-tight">Margen de seguridad</p>
              </div>
            </div>
          </div>
          <ul className="mt-6 grid gap-2 sm:grid-cols-3">
            {["Obra que se estira", "Venta que se estira", "Precio de venta menor"].map((r) => (
              <li key={r} className="flex items-center gap-2 border border-[#1C1C1C]/15 bg-[#EFEFEF] px-3 py-2 text-sm text-[#1C1C1C]">
                <span className="h-2 w-2 shrink-0 bg-primary" aria-hidden="true" />{r}
              </li>
            ))}
          </ul>
          <figcaption className="mt-5 text-sm text-[#555] leading-relaxed">
            Los desvíos salen primero de ese margen. Es un colchón, no una garantía: cada operación tiene su análisis y un desvío muy grande lo puede superar.
          </figcaption>
        </figure>
      </div>

    </div>
  </section>
);

// "Esto no es para vos si…" va en su propia sección, justo después de la CAFI (pedido de Mati, 13/12).
export const NoEsParaVos = () => (
  <section className="seccion-clara py-20 md:py-28 border-b border-[#1C1C1C]/15" id="no-es-para-vos">
    <div className="container">
      <div className="grid lg:grid-cols-[0.8fr_1.2fr] gap-10 lg:gap-20 items-start">
        <div>
          <h2 className="text-4xl md:text-5xl text-[#1C1C1C] text-balance">Esto no es para vos si…</h2>
          <p className="mt-6 text-lg text-[#444] leading-relaxed max-w-md">
            Preferimos decírtelo ahora. Un inversor que no está cómodo es un mal negocio para los dos.
          </p>
        </div>
        <ul className="border-t border-[#1C1C1C]">
          {NO_ES.map((item) => (
            <li key={item} className="flex items-baseline gap-5 border-b border-[#1C1C1C]/20 py-5 text-lg md:text-xl text-[#1C1C1C]">
              <span aria-hidden="true" className="block h-px w-6 shrink-0 bg-[#C73D08] translate-y-[-0.3em]" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  </section>
);

export default Riesgos;
