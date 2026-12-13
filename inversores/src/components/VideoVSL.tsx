import { useState } from "react";

// VSL de la página anterior (YouTube 6FUt8RTYCeI, "Como Invertir en Fix&Flip", 4:39), pedido de Mati 13/12.
// Carga liviana: muestra la miniatura y monta el reproductor recién cuando la persona toca play.
// El video es vertical (9:16): el reproductor también, para que ocupe todo el cuadro y los subtítulos se lean.
const VIDEO_ID = "6FUt8RTYCeI";

const VideoVSL = () => {
  const [play, setPlay] = useState(false);
  const iniciar = () => {
    setPlay(true);
    const w = window as any;
    w.dataLayer = w.dataLayer || [];
    w.dataLayer.push({ event: "video_play", event_label: "vsl_hero" });
  };
  return (
    <figure>
      <div className="recorte relative aspect-[9/16] w-full overflow-hidden bg-[#111] ring-1 ring-[#3A3A3A]">
        {play ? (
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${VIDEO_ID}?autoplay=1&rel=0&modestbranding=1&playsinline=1`}
            title="Cómo invertir en Fix & Flip, por Matías Larrea"
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            allowFullScreen
            className="absolute inset-0 h-full w-full"
          />
        ) : (
          <button type="button" onClick={iniciar} className="group absolute inset-0 w-full" aria-label="Ver el video: cómo invertir en Fix & Flip">
            <img
              src={`https://i.ytimg.com/vi/${VIDEO_ID}/maxresdefault.jpg`}
              alt="" width={1280} height={720} decoding="async"
              className="h-full w-full object-cover object-center opacity-85 transition-opacity group-hover:opacity-100"
            />
            <span aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
            <span aria-hidden="true" className="recorte-chico absolute left-1/2 top-1/2 flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center bg-primary transition-transform group-hover:scale-105 md:h-20 md:w-20">
              <svg viewBox="0 0 24 24" className="ml-1 h-7 w-7 fill-white md:h-8 md:w-8"><path d="M7 4.5v15l12-7.5z" /></svg>
            </span>
            <span className="absolute bottom-5 left-5 right-5 flex items-end justify-between gap-4 text-left">
              <span className="font-extrabold text-white text-xl leading-tight">Cómo invertir<br />en Fix &amp; Flip</span>
              <span className="dato text-white/80">4:39</span>
            </span>
          </button>
        )}
      </div>
      <figcaption className="mt-3 text-sm text-muted-foreground">Mirá esto antes de completar la ficha: te cuento la cocina de una operación.</figcaption>
    </figure>
  );
};

export default VideoVSL;
