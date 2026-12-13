import Comparador from "./Comparador";

// Trayectoria real (Cerebro, ficha 13). Sin costos ni rentabilidades de Amenábar, y sin la historia de su venta: está en venta (pedido de Mati, 13/12).
// Fotos: Amenábar 2790, carpeta "FOTOS ANTES/DESPUES" de Rocío en Drive; Benito Juárez 4546, fotos de obra de Drive.
const OPERACIONES = [
  { nombre: "Vidal", barrio: "Belgrano", estado: "Cerrada", texto: "Mi primer flip. Compra, obra y venta en unos 7 meses." },
  { nombre: "Amenábar", barrio: "Belgrano", estado: "En venta", texto: "PH reciclado completo, con terraza, quincho y doble cochera." },
  { nombre: "Benito Juárez", barrio: "Villa Devoto", estado: "En obra", texto: "Un PH que se convierte en tríplex de unos 169 m². Rendición mensual a sus inversores." },
];

// Track record (pedido de Mati, 13/12: "consultá el Cerebro por cuánto dio cada negocio").
// Fuentes: Cerebro compilado 12/12 (fichas 13 y 14) y sus propias palabras en las llamadas de Fathom (rescate 13/12),
// con su corrección del 13/12 (Vidal obra 18 mil). Morón es la calle, en Vélez Sarsfield. Amenábar no va con números.
const RESULTADOS = [
  {
    nombre: "Vidal",
    barrio: "Belgrano",
    tipo: "Fix & Flip",
    cifra: "10%",
    bajada: "para el inversor en 7 meses",
    datos: ["Compra USD 63.000", "Obra USD 18.000", "Venta USD 113.000", "Vendida en una semana de publicada"],
  },
  {
    nombre: "Vélez Sarsfield",
    barrio: "PH sobre calle Morón",
    tipo: "Arbitraje, sin obra",
    cifra: "+USD 23.000",
    bajada: "en 45 días, ~51% sobre el capital",
    datos: ["Capital USD 45.000 con gastos", "Validamos la demanda antes de comprar", "Sin obra: limpieza y venta"],
  },
  {
    nombre: "Gaona",
    barrio: "Caballito",
    tipo: "Arbitraje, arreglos mínimos",
    cifra: "+USD 13.000",
    bajada: "limpios en ~4 meses, ~19% sobre el capital",
    datos: ["Compra USD 67.000 con gastos", "Arreglos USD 3.000", "Venta USD 86.000"],
  },
];

const AMENABAR = [
  { n: 1, alt: "Terraza de Amenábar", pie: "Terraza: de la estructura al cerramiento vidriado" },
  { n: 2, alt: "Toilet de Amenábar", pie: "Toilet" },
  { n: 3, alt: "Dormitorio principal de Amenábar", pie: "Dormitorio principal" },
];

const BENITO = [
  { n: 1, alt: "Demolición en Benito Juárez: losa abierta y escombro", pie: "Demolición" },
  { n: 2, alt: "Patio de doble altura con las aberturas nuevas en Benito Juárez", pie: "Aberturas nuevas" },
  { n: 3, alt: "Revoque y cañerías nuevas en Benito Juárez", pie: "Instalaciones" },
];

const Operaciones = () => (
  <section className="bg-background-dark py-20 md:py-28" id="operaciones">
    <div className="container">
      <p className="dato text-primary">Trayectoria</p>
      <h2 className="mt-4 text-4xl md:text-6xl text-foreground text-balance leading-[0.95] max-w-4xl">Operaciones reales, contadas enteras</h2>

      <div className="mt-12 grid md:grid-cols-[1fr_2fr] gap-px bg-border border border-border">
        <div className="bg-background-dark p-7 md:p-9">
          <p className="text-[3.4rem] md:text-[4.4rem] font-extrabold leading-none text-primary">~USD 1M</p>
          <p className="mt-3 text-foreground/85 leading-relaxed">levantado de inversores en menos de dos años.</p>
        </div>
        <ul className="grid sm:grid-cols-3 gap-px bg-border">
          {OPERACIONES.map((o) => (
            <li key={o.nombre} className="bg-background-dark p-7">
              <span className={`dato ${o.estado === "En obra" ? "text-primary" : "text-muted-foreground"}`}>{o.estado}</span>
              <p className="mt-3 text-2xl font-extrabold text-foreground">{o.nombre}</p>
              <p className="text-sm text-muted-foreground">{o.barrio}</p>
              <p className="mt-4 text-foreground/80 leading-relaxed">{o.texto}</p>
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-20">
        <div className="max-w-3xl">
          <h3 className="text-3xl md:text-[2.8rem] font-extrabold text-foreground leading-[1] tracking-tight text-balance">Cuánto dio cada negocio cerrado</h3>
          <p className="mt-4 text-lg text-foreground/85 leading-relaxed">Compra, venta, plazo y resultado. Con números, no con adjetivos.</p>
        </div>
        <ul className="mt-10 grid md:grid-cols-3 gap-px bg-border border border-border">
          {RESULTADOS.map((r) => (
            <li key={r.nombre} className="bg-background-dark p-7 md:p-8 flex flex-col">
              <div className="flex items-baseline justify-between gap-3">
                <p className="text-2xl font-extrabold text-foreground">{r.nombre}</p>
                <span className="dato text-muted-foreground text-right">{r.tipo}</span>
              </div>
              <p className="text-sm text-muted-foreground">{r.barrio}</p>
              <p className="mt-6 text-[2.6rem] md:text-[2.9rem] font-extrabold leading-none tracking-tight text-primary tabular-nums whitespace-nowrap">{r.cifra}</p>
              <p className="mt-2 text-foreground/85">{r.bajada}</p>
              <ul className="mt-6 space-y-2 border-t border-border pt-5 text-[0.95rem] text-foreground/75 tabular-nums">
                {r.datos.map((d) => (
                  <li key={d} className="flex gap-2"><span aria-hidden="true" className="text-primary">·</span>{d}</li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
        <p className="mt-5 max-w-3xl text-sm text-muted-foreground leading-relaxed">
          Resultados de operaciones ya cerradas, en dólares y redondeados. Son resultados pasados: no garantizan los de una operación futura.
        </p>
      </div>

      <div className="mt-24">
        <div className="grid lg:grid-cols-[0.9fr_1.1fr] gap-8 lg:gap-16 items-start">
          <h3 className="text-3xl md:text-[2.8rem] font-extrabold text-foreground leading-[1] tracking-tight text-balance">Amenábar, antes y después</h3>
          <div className="space-y-4 text-lg text-foreground/85 leading-relaxed">
            <p>Un PH en Belgrano que reformamos completo, de la estructura a las terminaciones.</p>
          </div>
        </div>
        <div className="mt-12 grid sm:grid-cols-3 gap-4 md:gap-5">
          {AMENABAR.map((c) => (
            <figure key={c.n}>
              <Comparador antes={`/obras/amenabar-${c.n}-antes.jpg`} despues={`/obras/amenabar-${c.n}-despues.jpg`} alt={c.alt} />
              <figcaption className="mt-3 text-sm text-muted-foreground">{c.pie}</figcaption>
            </figure>
          ))}
        </div>
        <p className="mt-5 text-sm text-muted-foreground">Deslizá cada foto para comparar antes y después.</p>
      </div>

      <div className="mt-24">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div className="max-w-2xl">
            <h3 className="text-3xl md:text-[2.6rem] font-extrabold text-foreground leading-[1] tracking-tight text-balance">Benito Juárez, hoy</h3>
            <p className="mt-4 text-lg text-foreground/85 leading-relaxed">
              Esto es lo que ve un inversor en su rendición mensual: la obra como está, no un render.
            </p>
          </div>
          <span className="dato text-primary">En obra</span>
        </div>
        <div className="mt-10 grid grid-cols-3 gap-3 md:gap-5">
          {BENITO.map((b) => (
            <figure key={b.n}>
              <div className="relative aspect-[3/4] overflow-hidden bg-[#111]">
                <img src={`/obras/benito-${b.n}.jpg`} alt={b.alt} loading="lazy" decoding="async" className="h-full w-full object-cover" />
              </div>
              <figcaption className="mt-3 text-sm text-muted-foreground">{b.pie}</figcaption>
            </figure>
          ))}
        </div>
      </div>
    </div>
  </section>
);

export default Operaciones;
