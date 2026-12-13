// Cómo se invierte, en 4 pasos (recorrido del CRM: Nuevo, Contactado, Lista de espera, Interesado, Comprometido).
const PASOS = [
  { titulo: "Completás la ficha", texto: "2 minutos. Me cuenta tu capital, tus plazos y cómo decidís." },
  { titulo: "Hablamos 15 minutos", texto: "Te escucho, te explico cómo trabajamos y te cuento los riesgos." },
  { titulo: "Entrás a la lista de espera", texto: "Cuando hay una operación, te mando el análisis con el escenario proyectado, sus supuestos y sus riesgos." },
  { titulo: "Decidís con todo a la vista", texto: "Visitás la propiedad, leés el contrato y el mutuo, y recién ahí firmás y transferís." },
];

const ComoInvertir = () => (
  <section className="bg-background py-20 md:py-28" id="como">
    <div className="container">
      <p className="dato text-primary">Cómo invertir</p>
      <h2 className="mt-4 text-4xl md:text-6xl text-foreground text-balance leading-[0.95] max-w-3xl">Cuatro pasos, sin apuro</h2>
      <ol className="mt-14 grid md:grid-cols-4 gap-px bg-border border border-border">
        {PASOS.map((p, i) => (
          <li key={p.titulo} className="bg-background p-7 md:p-8">
            <span className="block text-[3.2rem] font-extrabold leading-none text-primary">{i + 1}</span>
            <p className="mt-6 text-xl font-extrabold text-foreground leading-tight">{p.titulo}</p>
            <p className="mt-3 text-muted-foreground leading-relaxed">{p.texto}</p>
          </li>
        ))}
      </ol>
      <a href="#formulario" className="boton boton-primario mt-10 max-w-xs">Completar mi ficha</a>
    </div>
  </section>
);

export default ComoInvertir;
