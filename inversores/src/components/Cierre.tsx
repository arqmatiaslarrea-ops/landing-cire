import { urlWhatsApp } from "@/data/inversores";

// Cierre: la idea fuerza del negocio (Cerebro: sobran inversores, faltan propiedades) dicha como invitación.
const Cierre = () => (
  <section className="relative overflow-hidden bg-primary py-20 md:py-28 text-white">
    <img src="/marca/doble-c-naranja.svg" alt="" aria-hidden="true" className="pointer-events-none absolute -right-24 -bottom-24 w-[28rem] opacity-30 mix-blend-multiply" />
    <div className="container relative">
      <h2 className="text-4xl md:text-7xl text-balance leading-[0.92] max-w-4xl">La próxima operación ya se está armando</h2>
      <p className="mt-6 text-lg md:text-xl text-white/90 leading-relaxed max-w-2xl">
        Las operaciones se ofrecen primero a quienes están en la lista de espera. Completá tu ficha y te aviso cuando haya una que encaje con tus plazos.
      </p>
      <div className="mt-10 flex flex-col sm:flex-row gap-3 max-w-xl">
        <a href="#formulario" className="boton recorte-chico bg-[#1C1C1C] text-white hover:bg-black">Completar mi ficha</a>
        <a href={urlWhatsApp("Hola Mati, quiero saber cómo invertir con CIRE.")} target="_blank" rel="noopener noreferrer" className="boton border border-white/70 text-white hover:bg-white hover:text-primary">
          Escribirle a Mati
        </a>
      </div>
    </div>
  </section>
);

export default Cierre;
