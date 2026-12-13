import { useEffect, useRef, useState } from "react";

// VSL de la página anterior (YouTube 6FUt8RTYCeI, "Como Invertir en Fix&Flip", 4:39), pedido de Mati 13/12.
// En la página se ve solo un póster propio, sin la interfaz de YouTube. Al tocar play se abre un visor a
// pantalla completa, con el video vertical lo más grande posible, y recién ahí se carga el reproductor.
const VIDEO_ID = "6FUt8RTYCeI";
const PARAMS = "autoplay=1&rel=0&modestbranding=1&playsinline=1&iv_load_policy=3&fs=1";

const IconoPlay = ({ className = "" }: { className?: string }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" className={className}><path d="M7 4.5v15l12-7.5z" /></svg>
);

const VideoVSL = () => {
  const [abierto, setAbierto] = useState(false);
  const cerrarRef = useRef<HTMLButtonElement>(null);
  const disparadorRef = useRef<HTMLButtonElement>(null);

  const abrir = () => {
    setAbierto(true);
    const w = window as any;
    w.dataLayer = w.dataLayer || [];
    w.dataLayer.push({ event: "video_play", event_label: "vsl_hero" });
  };

  useEffect(() => {
    if (!abierto) return;
    const previo = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    cerrarRef.current?.focus();
    const alTeclear = (e: KeyboardEvent) => { if (e.key === "Escape") setAbierto(false); };
    window.addEventListener("keydown", alTeclear);
    return () => {
      document.body.style.overflow = previo;
      window.removeEventListener("keydown", alTeclear);
      disparadorRef.current?.focus();
    };
  }, [abierto]);

  return (
    <figure>
      <button
        ref={disparadorRef}
        type="button"
        onClick={abrir}
        className="recorte group relative block aspect-[9/16] w-full overflow-hidden bg-[#111] ring-1 ring-[#3A3A3A] text-left"
        aria-label="Ver el video: cómo invertir en Fix & Flip, 4 minutos 39 segundos"
      >
        <img
          src={`https://i.ytimg.com/vi/${VIDEO_ID}/maxresdefault.jpg`}
          alt="" width={1280} height={720} decoding="async"
          className="absolute inset-0 h-full w-full object-cover object-center transition-transform duration-500 group-hover:scale-[1.03]"
        />
        <span aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/15 to-black/20" />
        <span className="dato absolute left-4 top-4 bg-black/55 px-2 py-1 text-[0.7rem] text-white/85 backdrop-blur-sm">VIDEO · 4:39</span>
        <span aria-hidden="true" className="absolute left-1/2 top-[17%] -translate-x-1/2 -translate-y-1/2">
          <span className="relative flex h-[4.5rem] w-[4.5rem] items-center justify-center rounded-full bg-primary shadow-[0_10px_40px_rgba(255,85,26,0.45)] transition-transform duration-300 group-hover:scale-110">
            <span className="absolute inset-0 rounded-full bg-primary/40 animate-ping [animation-duration:2.4s]" />
            <IconoPlay className="relative ml-1 h-7 w-7 fill-white" />
          </span>
        </span>
        <span className="absolute inset-x-5 bottom-5">
          <span className="block text-[1.05rem] font-extrabold leading-tight text-white">Cómo invertir en Fix&nbsp;&amp;&nbsp;Flip</span>
          <span className="mt-1 block text-sm text-white/70">La cocina de una operación, contada por mí.</span>
        </span>
      </button>
      <figcaption className="mt-3 text-sm text-muted-foreground">Miralo antes de completar la ficha.</figcaption>

      {abierto && (
        <div
          role="dialog" aria-modal="true" aria-label="Video: cómo invertir en Fix & Flip"
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 p-4 backdrop-blur-md"
          onClick={() => setAbierto(false)}
        >
          <div className="relative aspect-[9/16] h-[min(88vh,calc((100vw-2rem)*16/9))]" onClick={(e) => e.stopPropagation()}>
            <iframe
              src={`https://www.youtube-nocookie.com/embed/${VIDEO_ID}?${PARAMS}`}
              title="Cómo invertir en Fix & Flip, por Matías Larrea"
              allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
              allowFullScreen
              className="absolute inset-0 h-full w-full bg-black"
            />
          </div>
          <button
            ref={cerrarRef}
            type="button"
            onClick={() => setAbierto(false)}
            className="absolute right-4 top-4 flex h-11 w-11 items-center justify-center bg-white/10 text-2xl text-white hover:bg-white/20"
            aria-label="Cerrar el video"
          >
            ×
          </button>
        </div>
      )}
    </figure>
  );
};

export default VideoVSL;
