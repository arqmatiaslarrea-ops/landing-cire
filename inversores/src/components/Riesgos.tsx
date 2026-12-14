// Lo que puede salir mal y para quién no es. Es la sección que más confianza genera en la llamada (Doc del proceso, 13/12).
const RIESGOS = [
  { titulo: "La obra se puede estirar", texto: "Gremios, permisos o materiales. Por eso el plazo es estimado y te pedimos margen." },
  { titulo: "La venta se puede estirar", texto: "El mercado decide cuándo aparece el comprador. Por eso el plazo es estimado." },
  { titulo: "El precio de venta puede ser menor", texto: "El análisis muestra un escenario proyectado, no un resultado asegurado." },
  { titulo: "Tu capital queda inmovilizado", texto: "No se puede retirar a mitad de obra. Solo invertí lo que no vas a necesitar." },
];

// Gráfico de profundidad (pedido de Mati, 13/12): precio en un eje, volumen de oportunidades en el otro.
// Volumen ilustrativo: muestra la forma del embudo, no cantidades del CRM.
const PROFUNDIDAD = [
  { nivel: "Valor de mercado", sub: "todo lo publicado", ancho: 100, tono: "bg-[#1C1C1C]" },
  { nivel: "Embudo Ranka 1", sub: "leads de las campañas", ancho: 60, tono: "bg-[#3F3F3F]" },
  { nivel: "Embudo Ranka 2", sub: "calificados en el CRM", ancho: 34, tono: "bg-[#5F5F5F]" },
  { nivel: "Embudo Ranka 3", sub: "visita y oferta", ancho: 16, tono: "bg-[#808080]" },
  { nivel: "Precio de compra de CIRE", sub: "las que cierran", ancho: 6, tono: "bg-primary" },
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
          <p className="dato text-[#1C1C1C]">Profundidad del mercado</p>
          <div className="mt-5 grid grid-cols-[3.2rem_1fr] gap-x-3">
            {/* eje Y: precio, del valor de mercado al precio de compra */}
            <div className="flex flex-col items-center text-center" aria-hidden="true">
              <span className="text-[0.7rem] font-bold uppercase tracking-wide text-[#555]">Precio</span>
              <span className="mt-2 text-sm font-extrabold text-[#1C1C1C] tabular-nums">100%</span>
              <span className="relative my-1 w-[3px] flex-1 bg-primary">
                <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 border-x-[6px] border-t-[8px] border-x-transparent border-t-primary" />
              </span>
              <span className="mt-1 text-sm font-extrabold text-[#C73D08] tabular-nums">~70%</span>
            </div>
            {/* eje X: volumen de oportunidades en cada nivel de precio */}
            <ol className="space-y-3.5">
              {PROFUNDIDAD.map((n) => (
                <li key={n.nivel}>
                  <p className="text-sm leading-tight">
                    <span className="font-extrabold text-[#1C1C1C]">{n.nivel}</span>
                    <span className="text-[#555]"> · {n.sub}</span>
                  </p>
                  <div className="mt-1.5 h-6 bg-[#1C1C1C]/[0.06]">
                    <div className={`h-full ${n.tono}`} style={{ width: `${n.ancho}%` }} />
                  </div>
                </li>
              ))}
            </ol>
          </div>
          <div className="mt-3 grid grid-cols-[3.2rem_1fr] gap-x-3" aria-hidden="true">
            <span />
            <p className="flex items-center gap-2 border-t border-[#1C1C1C]/40 pt-2 text-[0.7rem] font-bold uppercase tracking-wide text-[#555]">
              Volumen de oportunidades <span className="text-base leading-none">→</span>
            </p>
          </div>
          <p className="sr-only">
            Gráfico de profundidad: a valor de mercado hay muchas propiedades; el embudo de Ranka Agency baja el precio en tres niveles y deja cada vez menos; al precio de compra de CIRE, cerca de un 30% abajo, cierran pocas.
          </p>
          <ul className="mt-6 grid gap-2 sm:grid-cols-3">
            {["Obra que se estira", "Venta que se estira", "Precio de venta menor"].map((r) => (
              <li key={r} className="flex items-center gap-2 border border-[#1C1C1C]/15 bg-[#EFEFEF] px-3 py-2 text-sm text-[#1C1C1C]">
                <span className="h-2 w-2 shrink-0 bg-primary" aria-hidden="true" />{r}
              </li>
            ))}
          </ul>
          <figcaption className="mt-5 text-sm text-[#555] leading-relaxed">
            Cuanto más abajo del valor de mercado, menos oportunidades: por eso el embudo trae volumen. Los desvíos salen primero de ese margen. Es un colchón, no una garantía. Volumen ilustrativo.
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
