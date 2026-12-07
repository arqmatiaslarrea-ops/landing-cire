import { useEffect, useRef, useState } from "react";
import { LLAVE_D } from "@/data/llave";
import { mensajeDirecto, urlWhatsApp } from "@/data/formulario";
import { track } from "@/lib/tracking";

// Cierre de la página: una escena que avanza con el scroll.
// 1) La casa se dibuja y aparecen sus problemas: candado y cadena en la puerta (sucesión), gotera y grieta (humedad),
//    un aviso de embargo pegado en la pared (deudas) y el cartel "Se vende · Urgente" (apuro).
// 2) Entra la llave de CIRE, se mete en el candado y gira. El candado salta y cae con la cadena; los problemas se tachan y caen.
// 3) La puerta se abre, sale luz, se encienden las ventanas, la grieta se cierra, el aviso se vuela, el cartel gira a "Vendida",
//    crece una planta y sale humo de la chimenea. La llave queda en el frente de la casa, como emblema.
// Con "reducir movimiento" se muestra directamente el final.

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const tramo = (p: number, a: number, b: number) => clamp((p - a) / (b - a));
const suave = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const salida = (t: number) => 1 - Math.pow(1 - t, 3);
const rebote = (t: number) => { const c = 1.70158; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

const NEGRO = "#1C1C1C";
const NARANJA = "#FF551A";
const LUZ = "#FFF3E6";

// Etiquetas de los problemas: dónde aparece el texto, a qué apunta y cuándo entra
const ETIQUETAS = [
  { texto: "Apuro por vender", x: 172, y: 392, anchor: "middle" as "middle" | "start" | "end", desde: [172, 398], hasta: [172, 404], entra: 0.16, cae: 0.66, giro: -14 },
  { texto: "Humedad y obra", x: 772, y: 292, anchor: "start" as "middle" | "start" | "end", desde: [766, 287], hasta: [708, 336], entra: 0.21, cae: 0.69, giro: 12 },
  { texto: "Deudas y embargo", x: 772, y: 500, anchor: "start" as "middle" | "start" | "end", desde: [766, 495], hasta: [668, 498], entra: 0.26, cae: 0.72, giro: 18 },
  { texto: "Sucesión trabada", x: 500, y: 606, anchor: "middle" as "middle" | "start" | "end", desde: [500, 586], hasta: [500, 540], entra: 0.31, cae: 0.75, giro: -10 },
];
const ANCHO_ETIQUETA: Record<string, number> = { "Apuro por vender": 158, "Humedad y obra": 144, "Deudas y embargo": 166, "Sucesión trabada": 158 };

const useProgreso = (ref: React.RefObject<HTMLElement>, quieto: boolean) => {
  const [p, setP] = useState(quieto ? 1 : 0);
  useEffect(() => {
    if (quieto) { setP(1); return; }
    let raf = 0;
    const medir = () => {
      raf = 0;
      const el = ref.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const vh = window.innerHeight;
      setP(clamp((vh - r.top) / r.height));
    };
    const pedir = () => { if (!raf) raf = requestAnimationFrame(medir); };
    medir();
    window.addEventListener("scroll", pedir, { passive: true });
    window.addEventListener("resize", pedir);
    return () => { window.removeEventListener("scroll", pedir); window.removeEventListener("resize", pedir); if (raf) cancelAnimationFrame(raf); };
  }, [ref, quieto]);
  return p;
};

const Escena = ({ p }: { p: number }) => {
  // dibujo de la casa
  const trazo = suave(tramo(p, 0.02, 0.24));
  // llave: entra (vuelo), gira, sale y sube al frente de la casa
  const vuelo = suave(tramo(p, 0.4, 0.55));
  const giro = suave(tramo(p, 0.56, 0.62));
  const sube = suave(tramo(p, 0.71, 0.85));
  // candado
  const salto = salida(tramo(p, 0.615, 0.64));
  const caida = tramo(p, 0.64, 0.76);
  const destello = tramo(p, 0.61, 0.69);
  // arreglo de la casa
  const puerta = suave(tramo(p, 0.69, 0.81));
  const luz = suave(tramo(p, 0.71, 0.86));
  const ventanas = suave(tramo(p, 0.76, 0.88));
  const repara = suave(tramo(p, 0.7, 0.84));
  const aviso = suave(tramo(p, 0.7, 0.8));
  const cartel = suave(tramo(p, 0.82, 0.9));
  const planta = salida(tramo(p, 0.84, 0.95));
  const final = p > 0.88;

  // posición de la llave: curva desde arriba a la derecha hasta el candado, después al frontón
  const q = vuelo;
  const bx = (1 - q) * (1 - q) * 1100 + 2 * (1 - q) * q * 860 + q * q * 489;
  const by = (1 - q) * (1 - q) * 70 + 2 * (1 - q) * q * 640 + q * q * 503;
  let kx = bx, ky = by;
  let ks = mix(0.17, 0.075, vuelo);
  let kr = mix(-48, -90, vuelo);
  if (sube > 0) {
    kx = mix(489, 426, sube) + Math.sin(sube * Math.PI) * 30;
    ky = mix(503, 268, sube);
    ks = mix(0.075, 0.11, sube);
    kr = -90;
  }
  const retira = salida(tramo(p, 0.66, 0.71)); // la saca un poco antes de subir
  if (sube === 0) kx += retira * 26;
  const ancho = Math.cos(Math.PI * giro); // giro de la llave: se aplana y vuelve espejada
  const brilloLlave = final ? 1 : sube;

  const puertaAncho = 90 * (1 - 0.8 * puerta);

  return (
    <svg viewBox="60 130 930 500" className="w-full h-auto overflow-visible" aria-hidden="true">
      <defs>
        <radialGradient id="cl-halo" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FFF8F0" stopOpacity="0.95" />
          <stop offset="55%" stopColor="#FFD9BF" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#FFD9BF" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="cl-cono" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={LUZ} stopOpacity="0.9" />
          <stop offset="100%" stopColor={LUZ} stopOpacity="0" />
        </linearGradient>
        <filter id="cl-blur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="14" /></filter>
        <filter id="cl-blur-chico" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="5" /></filter>
      </defs>

      {/* halo de la casa cuando se ilumina */}
      <ellipse cx="500" cy="470" rx="330" ry="170" fill="url(#cl-halo)" opacity={luz * 0.55} />

      {/* suelo */}
      <path d="M90 560 H910" stroke={NEGRO} strokeWidth="4" strokeLinecap="round" pathLength={1} strokeDasharray="1" strokeDashoffset={1 - trazo} />

      {/* cono de luz que sale por la puerta */}
      <polygon points="455,560 545,560 700,640 300,640" fill="url(#cl-cono)" opacity={luz * 0.85} />

      {/* interior iluminado detrás de la puerta y de las ventanas */}
      <rect x="455" y="430" width="90" height="130" fill={LUZ} opacity={luz} />
      <g opacity={ventanas}>
        <rect x="335" y="365" width="95" height="80" fill={LUZ} />
        <rect x="570" y="365" width="95" height="80" fill={LUZ} />
        <rect x="335" y="365" width="95" height="80" fill={LUZ} filter="url(#cl-blur-chico)" />
        <rect x="570" y="365" width="95" height="80" fill={LUZ} filter="url(#cl-blur-chico)" />
      </g>

      {/* casa */}
      <g fill="none" stroke={NEGRO} strokeLinejoin="round" strokeLinecap="round">
        <path d="M300 330 V560 H700 V330" strokeWidth="9" pathLength={1} strokeDasharray="1" strokeDashoffset={1 - trazo} />
        <path d="M262 334 L500 162 L738 334" strokeWidth="9" pathLength={1} strokeDasharray="1" strokeDashoffset={1 - trazo} />
        <path d="M610 239 V188 H652 V269" strokeWidth="8" pathLength={1} strokeDasharray="1" strokeDashoffset={1 - trazo} />
        <g strokeWidth="6" opacity={trazo}>
          <rect x="335" y="365" width="95" height="80" />
          <rect x="570" y="365" width="95" height="80" />
          <path d="M382.5 365 V445 M335 405 H430 M617.5 365 V445 M570 405 H665" strokeWidth="4" />
        </g>
      </g>

      {/* puerta: gira sobre la bisagra izquierda */}
      <polygon
        points={`455,430 ${455 + puertaAncho},${430 + 12 * puerta} ${455 + puertaAncho},${560 - 12 * puerta} 455,560`}
        fill={NARANJA} stroke={NEGRO} strokeWidth="6" strokeLinejoin="round" opacity={trazo}
      />
      <circle cx={455 + puertaAncho - 14 * (1 - puerta)} cy="497" r="4" fill={NEGRO} opacity={trazo * (1 - puerta)} />

      {/* humedad: gotera bajo el alero derecho y grieta en la pared */}
      <g opacity={tramo(p, 0.2, 0.26) * (1 - repara)}>
        <g className="cl-gotas">
          <path d="M722 352 c0 0 -7 9 -7 14 a7 7 0 0 0 14 0 c0 -5 -7 -14 -7 -14Z" fill={NEGRO} />
          <path d="M722 352 c0 0 -7 9 -7 14 a7 7 0 0 0 14 0 c0 -5 -7 -14 -7 -14Z" fill={NEGRO} />
          <path d="M722 352 c0 0 -7 9 -7 14 a7 7 0 0 0 14 0 c0 -5 -7 -14 -7 -14Z" fill={NEGRO} />
        </g>
        <ellipse cx="722" cy="556" rx={14 + 6 * Math.sin(p * 40)} ry="3" fill={NEGRO} opacity="0.5" />
      </g>
      <path d="M700 336 L684 362 L696 380 L676 410 L688 428" fill="none" stroke={NEGRO} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"
        pathLength={1} strokeDasharray="1" strokeDashoffset={1 - tramo(p, 0.21, 0.27) + repara} />
      <ellipse cx="350" cy="342" rx="34" ry="12" fill={NEGRO} opacity={0.18 * tramo(p, 0.2, 0.26) * (1 - repara)} />

      {/* aviso de embargo pegado en la pared: se vuela */}
      <g
        transform={`translate(${600 + aviso * -180} ${462 + aviso * -330}) rotate(${-5 - aviso * 70}) scale(${rebote(tramo(p, 0.25, 0.3)) || 0.001})`}
        opacity={1 - aviso}
      >
        <rect x="0" y="0" width="66" height="80" fill="#F4F1EC" stroke={NEGRO} strokeWidth="3" />
        <rect x="22" y="-6" width="22" height="10" fill={NEGRO} opacity="0.35" />
        <text x="33" y="22" textAnchor="middle" fontFamily="Inter, sans-serif" fontWeight="800" fontSize="11" fill={NEGRO}>EMBARGO</text>
        <path d="M10 34 H56 M10 44 H56 M10 54 H42" stroke={NEGRO} strokeWidth="2.5" />
        <text x="50" y="72" textAnchor="middle" fontFamily="Inter, sans-serif" fontWeight="800" fontSize="16" fill={NARANJA}>$</text>
      </g>

      {/* cartel: "Se vende · Urgente" tiembla; al final gira y queda "Vendida" */}
      <g opacity={tramo(p, 0.15, 0.2)}>
        <path d="M172 560 V462" stroke={NEGRO} strokeWidth="6" strokeLinecap="round" />
        <g className={cartel < 0.5 && p < 0.8 ? "cl-tiembla" : ""} style={{ transformOrigin: "172px 434px", transformBox: "view-box" }}>
          <g transform={`translate(172 434) scale(${Math.abs(Math.cos(Math.PI * cartel)) || 0.001} 1) translate(-172 -434)`}>
            <rect x="112" y="406" width="120" height="56" fill={cartel > 0.5 ? NEGRO : "#F4F1EC"} stroke={NEGRO} strokeWidth="4" />
            {cartel <= 0.5 ? (
              <>
                <text x="172" y="431" textAnchor="middle" fontFamily="Inter, sans-serif" fontWeight="800" fontSize="17" fill={NEGRO}>SE VENDE</text>
                <text x="172" y="451" textAnchor="middle" fontFamily="Inter, sans-serif" fontWeight="800" fontSize="12" fill={NARANJA}>URGENTE</text>
              </>
            ) : (
              <text x="172" y="441" textAnchor="middle" fontFamily="Inter, sans-serif" fontWeight="800" fontSize="18" fill="#F4F1EC">VENDIDA</text>
            )}
          </g>
        </g>
      </g>

      {/* planta que crece junto a la puerta */}
      <g transform={`translate(408 560) scale(${planta || 0.001})`} opacity={planta}>
        <path d="M0 0 C-4 -20 -18 -30 -30 -32 C-24 -20 -14 -8 0 0Z M0 0 C2 -26 14 -40 28 -44 C24 -28 14 -12 0 0Z M0 0 C-1 -16 -2 -30 -1 -48" fill={NEGRO} stroke={NEGRO} strokeWidth="3" strokeLinejoin="round" />
        <rect x="-14" y="-2" width="28" height="4" fill={NEGRO} />
      </g>

      {/* humo de la chimenea, solo con la casa ya arreglada */}
      <g className={final ? "cl-humo cl-humo--vivo" : "cl-humo"}>
        <circle cx="631" cy="176" r="9" fill="#F4F1EC" />
        <circle cx="638" cy="160" r="12" fill="#F4F1EC" />
        <circle cx="628" cy="140" r="15" fill="#F4F1EC" />
      </g>

      {/* destello cuando se abre el candado */}
      <g opacity={destello > 0 && destello < 1 ? 1 - destello : 0} stroke="#FFF8F0" strokeWidth="4" strokeLinecap="round">
        {[0, 60, 120, 180, 240, 300].map((a) => {
          const r1 = 26 + destello * 26, r2 = 40 + destello * 40;
          const rad = (a * Math.PI) / 180;
          return <path key={a} d={`M${500 + r1 * Math.cos(rad)} ${492 + r1 * Math.sin(rad)} L${500 + r2 * Math.cos(rad)} ${492 + r2 * Math.sin(rad)}`} />;
        })}
      </g>

      {/* llave de CIRE (isotipo). La punta de la paleta es el origen. */}
      <g opacity={vuelo > 0 ? 1 : 0}>
        {brilloLlave > 0 && (
          <ellipse cx={kx + 74} cy={ky} rx="90" ry="36" fill="#FFF8F0" opacity={0.55 * brilloLlave} filter="url(#cl-blur)" />
        )}
        <g transform={`translate(${kx} ${ky}) rotate(${kr}) scale(${ks * (Math.abs(ancho) < 0.04 ? 0.04 : ancho)} ${ks}) translate(-250.9 0)`}>
          <path d={LLAVE_D} fill="#FFFFFF" stroke={NEGRO} strokeWidth={34} strokeLinejoin="round" />
        </g>
      </g>

      {/* cadena y candado en la puerta (sucesión trabada): saltan y caen */}
      <g
        opacity={tramo(p, 0.3, 0.34) * (1 - caida)}
        transform={`translate(0 ${caida * caida * 150}) rotate(${caida * 24} 500 500)`}
      >
        <path d="M461 448 L539 536 M539 448 L461 536" stroke={NEGRO} strokeWidth="7" strokeDasharray="11 6" strokeLinecap="round" />
        <path d={`M488 ${488 - salto * 12} v-10 a12 12 0 0 1 24 0 v${10 + salto * 4}`} fill="none" stroke={NEGRO} strokeWidth="6" />
        <rect x="481" y="487" width="38" height="32" rx="3" fill={NEGRO} />
        <circle cx="500" cy="500" r="4.5" fill={NARANJA} />
        <rect x="498.5" y="501" width="3" height="9" fill={NARANJA} />
      </g>

      {/* etiquetas de los problemas: aparecen, se tachan y caen */}
      {ETIQUETAS.map((e) => {
        const entra = rebote(tramo(p, e.entra, e.entra + 0.05));
        const tacha = tramo(p, e.cae - 0.05, e.cae - 0.01);
        const cae = tramo(p, e.cae, e.cae + 0.1);
        if (entra <= 0) return null;
        const w = ANCHO_ETIQUETA[e.texto] * 1.25;
        const x0 = e.anchor === "start" ? e.x : e.anchor === "end" ? e.x - w : e.x - w / 2;
        return (
          <g key={e.texto} opacity={(1 - cae) * Math.min(1, entra)}
            transform={`translate(0 ${cae * cae * 220}) rotate(${cae * e.giro} ${e.x} ${e.y})`}>
            <path d={`M${e.desde[0]} ${e.desde[1]} L${e.hasta[0]} ${e.hasta[1]}`} stroke={NEGRO} strokeWidth="2" strokeDasharray="4 4" opacity={1 - tacha} />
            <circle cx={e.hasta[0]} cy={e.hasta[1]} r="4" fill={NEGRO} opacity={1 - tacha} />
            <g transform={`translate(${e.x} ${e.y}) scale(${entra}) translate(${-e.x} ${-e.y})`}>
              <text x={e.x} y={e.y} textAnchor={e.anchor} fill={NEGRO} fontFamily="Inter, sans-serif" fontWeight="800" fontSize="25">{e.texto}</text>
              <path d={`M${x0 - 4} ${e.y - 7} h${(w + 8) * tacha}`} stroke={NEGRO} strokeWidth="3" />
            </g>
          </g>
        );
      })}
    </svg>
  );
};

const CasaLlave = () => {
  const ref = useRef<HTMLElement>(null);
  const [quieto, setQuieto] = useState(false);
  useEffect(() => { setQuieto(window.matchMedia("(prefers-reduced-motion: reduce)").matches); }, []);
  const p = useProgreso(ref, quieto);
  const resuelto = p > 0.6;

  return (
    <section ref={ref} className={`casa-escena relative bg-[#FF551A] ${quieto ? "" : "h-[260vh] lg:h-[300vh]"}`} aria-labelledby="cierre-titulo">
      <div className={`${quieto ? "" : "sticky top-0 h-[100svh]"} overflow-hidden`}>
        <div className="container h-full grid content-center lg:content-normal lg:grid-cols-[0.68fr_1.32fr] gap-6 lg:gap-8 items-center pt-8 pb-24 md:py-14">
          <div className="relative z-10">
            <h2 id="cierre-titulo" className="titular-hero !text-[clamp(2.1rem,4.4vw,4rem)] !leading-[0.92] text-[#1C1C1C]">
              <span className={`cl-tachable ${resuelto ? "cl-tachado" : ""}`}>Tu casa tiene problemas.</span>
              <span className={`cl-respuesta block ${resuelto ? "cl-respuesta--visible" : ""}`}>Nosotros, la llave.</span>
            </h2>
            <p className="mt-5 max-w-md text-base md:text-lg text-[#1C1C1C] leading-relaxed">
              Contanos tu caso. En una conversación sabés si podemos comprar; si no, te lo decimos rápido y claro.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-x-7 gap-y-3">
              <a href="#formulario" className="recorte inline-block bg-[#1C1C1C] text-[#EFEFEF] text-base md:text-lg font-bold px-7 py-4 hover:bg-[#282828] transition-colors">
                Completar la ficha
              </a>
              <a
                href={urlWhatsApp(mensajeDirecto())} target="_blank" rel="noopener noreferrer"
                onClick={() => track("whatsapp_click", { location: "final_cta" })}
                className="text-base md:text-lg font-bold text-[#1C1C1C] underline underline-offset-4 decoration-[#1C1C1C]/40 hover:decoration-[#1C1C1C]"
              >
                Prefiero escribir por WhatsApp
              </a>
            </div>
          </div>
          <div className="relative -mx-3 lg:mx-0 lg:-mr-10">
            <Escena p={p} />
            <span className="sr-only">
              Ilustración: una casa con problemas (sucesión trabada, humedad, deudas y embargo, apuro por vender). La llave de CIRE abre el candado, la puerta se abre y la casa queda arreglada y vendida.
            </span>
          </div>
        </div>
      </div>
    </section>
  );
};

export default CasaLlave;
