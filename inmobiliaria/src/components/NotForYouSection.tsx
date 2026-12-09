const noEsParaVos = [
  "Buscás el precio máximo de mercado sin importar el tiempo",
  "Podés esperar meses o años para vender",
  "La propiedad está fuera de CABA",
  "La propiedad está ocupada",
  "Los dueños no quieren vender",
];

const NotForYouSection = () => {
  return (
    <section className="seccion-clara py-20 md:py-28">
      <div className="container grid lg:grid-cols-[0.8fr_1.2fr] gap-10 lg:gap-20 items-start">
        <div>
          <h2 className="text-4xl md:text-5xl text-[#1C1C1C] text-balance">Esto no es para vos si…</h2>
          <p className="mt-6 text-lg text-[#444] leading-relaxed max-w-md">
            Preferimos decírtelo ahora antes que hacerte perder el tiempo. Compramos con descuento porque asumimos el riesgo y la gestión: no somos la opción para todos.
          </p>
        </div>
        <ul className="border-t border-[#1C1C1C]">
          {noEsParaVos.map((item) => (
            <li key={item} className="flex items-baseline gap-5 border-b border-[#1C1C1C]/20 py-5 text-lg md:text-xl text-[#1C1C1C]">
              <span aria-hidden="true" className="block h-px w-6 shrink-0 bg-[#C73D08] translate-y-[-0.3em]" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
};

export default NotForYouSection;
