import Comparador from "./Comparador";

// Trayectoria real (Cerebro, ficha 13). Sin costos ni rentabilidades de Amenábar (pedido de Mati, 13/12).
// Fotos: Amenábar 2790, carpeta "FOTOS ANTES/DESPUES" de Rocío en Drive; Benito Juárez 4546, fotos de obra de Drive.
const OPERACIONES = [
  { nombre: "Vidal", barrio: "Belgrano", estado: "Cerrada", texto: "Mi primer flip. Compra, obra y venta en unos 7 meses." },
  { nombre: "Amenábar", barrio: "Belgrano", estado: "Vendida", texto: "Tardamos 8 meses en venderla. La pérdida la absorbimos los socios: el capital de los inversores vuelve completo." },
  { nombre: "Benito Juárez", barrio: "Villa Devoto", estado: "En obra", texto: "Un PH que se convierte en tríplex de unos 169 m². Rendición mensual a sus inversores." },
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

      <div className="mt-20 grid lg:grid-cols-[0.8fr_1.2fr] gap-10 lg:gap-16 items-start">
        <div className="lg:sticky lg:top-10">
          <h3 className="text-3xl md:text-[2.6rem] font-extrabold text-foreground leading-[1] tracking-tight text-balance">Amenábar: la que no salió como planeamos</h3>
          <div className="mt-6 space-y-4 text-lg text-foreground/85 leading-relaxed">
            <p>La reformamos completa y estuvo 8 meses publicada antes de venderse. Tuvimos errores en la estrategia de venta y en el diseño del producto.</p>
            <p>Decidimos vender. La pérdida la absorbimos los socios y el capital de los inversores vuelve completo.</p>
            <p className="text-foreground font-semibold">Te lo cuento porque es lo primero que tenés que saber de alguien a quien le vas a confiar tus dólares: qué hace cuando algo sale mal.</p>
          </div>
          <p className="mt-6 text-sm text-muted-foreground">Deslizá cada foto para comparar antes y después.</p>
        </div>
        <div className="grid sm:grid-cols-3 gap-4">
          {AMENABAR.map((c) => (
            <figure key={c.n}>
              <Comparador antes={`/obras/amenabar-${c.n}-antes.jpg`} despues={`/obras/amenabar-${c.n}-despues.jpg`} alt={c.alt} />
              <figcaption className="mt-3 text-sm text-muted-foreground">{c.pie}</figcaption>
            </figure>
          ))}
        </div>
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
