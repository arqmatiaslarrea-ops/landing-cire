// Autoridad: notas de prensa verificadas (leídas el 13/12) y el cargo de Mati en la CAFI.
// Los títulos son descripciones nuestras: algunos titulares de los medios hablan de porcentajes de ganancia
// y la landing no promete rentabilidad. Sin logos de medios: solo el nombre, en tipografía.
const NOTAS = [
  { medio: "Ámbito", fecha: "5 may 2026", texto: "Nace la Cámara Argentina de Flipping Inmobiliario, con Matías Larrea entre sus fundadores.", url: "https://www.ambito.com/real-estate/que-es-el-flipping-inmobiliario-y-que-se-creo-una-camara-impulsar-la-renovacion-propiedades-n6274104" },
  { medio: "Revista Mercado", fecha: "11 may 2026", texto: "Se constituye la CAFI y empieza su trámite legal.", url: "https://mercado.com.ar/ladrillos-y-proyectos/se-constituyo-la-camara-argentina-de-flipping-inmobiliario-y-comenzo-el-tramite-legal" },
  { medio: "Ámbito", fecha: "19 jun 2026", texto: "La guía para entrar al flipping sin errores, con Matías Larrea, de CIRE y la CAFI.", url: "https://www.ambito.com/real-estate/propiedades-y-costos-la-guia-ingresar-al-flipping-inmobiliario-cometer-errores-y-no-perder-dinero-n6290352" },
  { medio: "iProfesional", fecha: "13 sep 2026", texto: "Cómo se evalúa un flip: por qué un departamento barato no siempre es una oportunidad.", url: "https://www.iprofesional.com/realestate/464156-flipping-inmobiliario-como-ganar-hasta-30-por-ciento-reciclando-vivienda" },
  { medio: "Ámbito", fecha: "24 sep 2026", texto: "Qué reformar en un departamento y qué dejar como está.", url: "https://www.ambito.com/real-estate/flipping-inmobiliario-cuanto-hay-que-invertir-renovar-un-departamento-y-ganar-30-n6325789" },
  { medio: "Ladrillo.info", fecha: "2026", texto: "Qué es el flipping inmobiliario y por qué en la Argentina ya tiene su propia cámara.", url: "https://ladrillo.info/que-es-el-flipping-inmobiliario-el-negocio-de-reciclar-casas-gana-escala-y-en-argentina-se-armo-su-propia-camara" },
  { medio: "Urgente24", fecha: "2026", texto: "Qué es la CAFI y qué cambia para el mercado inmobiliario.", url: "https://urgente24.com/zona-/monitor/que-es-cafi-y-que-revoluciona-el-mercado-inmobiliario-argentino-n624210" },
  { medio: "Construya", fecha: "oct 2026", texto: "Qué conviene reformar y por qué es un buen momento para el flipping.", url: "https://www.grupoconstruya.com.ar/notas/Informes_Detalles?CCTN=8605&CINF=910" },
  { medio: "Flipping Master, el podcast", fecha: "Episodio 36", texto: "Todo puede salir mal: cómo salvé mi primer flip, conversando con Virgilio Raiden.", url: "https://music.youtube.com/podcast/-GZ8UsCpRPI" },
];

const MEDIOS = ["Ámbito", "Revista Mercado", "iProfesional", "Construya", "Urgente24"];

export const PrensaBarra = () => (
  <div className="bg-background-darker border-y border-[#2A2A2A]">
    <div className="container flex flex-col gap-4 py-6 md:flex-row md:items-center md:justify-between">
      <a href="#prensa" className="dato text-muted-foreground hover:text-foreground">Salimos en</a>
      <ul className="flex flex-wrap items-center gap-x-8 gap-y-2">
        {MEDIOS.map((m) => (
          <li key={m} className="text-lg md:text-xl font-extrabold tracking-tight text-foreground/55">{m}</li>
        ))}
        <li className="recorte-chico bg-[#2A2A2A] px-3 py-1.5 text-sm font-bold text-foreground/85">Comité directivo de la CAFI</li>
      </ul>
    </div>
  </div>
);

const Prensa = () => (
  <section className="bg-background-dark py-20 md:py-28" id="prensa">
    <div className="container">
      <div className="grid lg:grid-cols-[1fr_1fr] gap-12 lg:gap-20 items-start">
        <div>
          <p className="dato text-primary">En los medios</p>
          <h2 className="mt-4 text-4xl md:text-6xl text-foreground text-balance leading-[0.95]">Una voz del flipping en la Argentina</h2>
          <blockquote className="mt-10 border-l-2 border-primary pl-6">
            <p className="text-2xl md:text-[1.85rem] font-extrabold leading-[1.15] tracking-tight text-foreground text-balance">
              “Los flippers cumplimos una función que las ciudades necesitan: tomamos propiedades obsoletas y las devolvemos al mercado renovadas.”
            </p>
            <footer className="dato mt-4 text-muted-foreground">Virgilio Raiden, presidente de la CAFI, en Ámbito</footer>
          </blockquote>

          <figure className="recorte mt-12 overflow-hidden bg-[#262626] shadow-[inset_0_0_0_1px_#3A3A3A]">
            <img src="/cafi/constitucion-cafi.jpg" alt="Matías Larrea con Virgilio, Laura y Lucas el día que se constituyó la CAFI" width={674} height={438} loading="lazy" className="block w-full" />
            <figcaption className="flex items-center gap-5 p-6 md:p-7">
              <img src="/cafi/logo-cafi.png" alt="CAFI, Cámara Argentina de Flipping Inmobiliario" width={305} height={105} loading="lazy" className="h-14 w-auto shrink-0" />
              <span className="text-[0.95rem] text-foreground/80 leading-relaxed">
                Integro el comité directivo de la cámara. La foto es del día que la constituimos, en mayo de 2026.
              </span>
            </figcaption>
          </figure>
        </div>

        <ul className="border-t border-[#3A3A3A]">
          {NOTAS.map((n) => (
            <li key={n.url} className="border-b border-[#3A3A3A]">
              <a href={n.url} target="_blank" rel="noopener noreferrer" className="group grid grid-cols-[1fr_auto] gap-4 py-6">
                <span>
                  <span className="flex flex-wrap items-baseline gap-x-3">
                    <span className="text-xl font-extrabold text-foreground">{n.medio}</span>
                    <span className="dato text-muted-foreground">{n.fecha}</span>
                  </span>
                  <span className="mt-2 block text-foreground/75 leading-relaxed group-hover:text-foreground">{n.texto}</span>
                </span>
                <span aria-hidden="true" className="mt-1 text-xl text-primary transition-transform group-hover:translate-x-1">↗</span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </div>
  </section>
);

export default Prensa;
