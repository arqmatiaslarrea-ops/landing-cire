import { useEffect, useRef, useState } from "react";
import { LLAVE_D, OJO_D, OJO, LLAVE_VB } from "@/data/llave";
import { urlWhatsApp } from "@/data/inversores";

const track = (event: string, params: Record<string, string> = {}) => {
  const w = window as any;
  w.dataLayer = w.dataLayer || [];
  w.dataLayer.push({ event, ...params });
};

// Cierre de la página (misma escena que cireinmobiliaria.com, pedido de Mati 13/12), adaptada a inversores.
// 1) La terraza de Amenábar antes de la obra, en blanco y negro, con las dudas del inversor marcadas.
// 2) Entra la llave de CIRE, gira como en una cerradura y en su ojo aparece la misma terraza terminada, en color.
// 3) La cámara entra por el ojo de la llave hasta que la propiedad terminada ocupa toda la pantalla.
// Todo avanza con el scroll y se puede volver atrás. Con "reducir movimiento" se ve el final directo.

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const tramo = (p: number, a: number, b: number) => clamp((p - a) / (b - a));
const suave = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const salida = (t: number) => 1 - Math.pow(1 - t, 3);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

const PROBLEMAS = [
  { texto: "Dólares quietos", x: 12, y: 30, desde: 0.06 },
  { texto: "¿Y si la obra se estira?", x: 30, y: 62, desde: 0.1 },
  { texto: "Contratos que no entendés", x: 8, y: 74, desde: 0.14 },
  { texto: "¿En quién confío?", x: 34, y: 40, desde: 0.18 },
];

const CierreLlave = () => {
  const seccion = useRef<HTMLElement>(null);
  const escenario = useRef<HTMLDivElement>(null);
  const [p, setP] = useState(0);
  const [tam, setTam] = useState({ w: 1440, h: 900 });
  const [quieto, setQuieto] = useState(false);

  useEffect(() => { setQuieto(window.matchMedia("(prefers-reduced-motion: reduce)").matches); }, []);

  useEffect(() => {
    const el = escenario.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setTam({ w: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (quieto) { setP(1); return; }
    let raf = 0;
    const medir = () => {
      raf = 0;
      const el = seccion.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const recorrido = r.height - window.innerHeight; // tramo en el que el escenario queda fijo
      setP(clamp(-r.top / Math.max(1, recorrido)));
    };
    const pedir = () => { if (!raf) raf = requestAnimationFrame(medir); };
    medir();
    window.addEventListener("scroll", pedir, { passive: true });
    window.addEventListener("resize", pedir);
    return () => { window.removeEventListener("scroll", pedir); window.removeEventListener("resize", pedir); if (raf) cancelAnimationFrame(raf); };
  }, [quieto]);

  const { w, h } = tam;
  const movil = w < 768;

  // tramos
  const entra = suave(tramo(p, 0.16, 0.42));     // la llave entra desde abajo
  const gira = suave(tramo(p, 0.44, 0.54));      // gira en la cerradura
  const destello = tramo(p, 0.4, 0.52);          // brillo que recorre la llave
  const abre = tramo(p, 0.5, 0.58);              // aparece la propiedad terminada en el ojo
  const zoom = tramo(p, 0.58, 0.9);              // la cámara entra por el ojo
  const resuelto = p > 0.5;
  const final = p > 0.86;

  // escala de la llave: al entrar ocupa ~72% del alto; al final el ojo cubre toda la pantalla
  const s0 = (h * (movil ? 0.58 : 0.74)) / LLAVE_VB.h;
  const sFin = Math.max(w / (OJO.w * 0.62), h / (OJO.h * 0.62));
  const s = s0 * Math.pow(sFin / s0, suave(zoom));
  // posición del ojo en pantalla
  const cxBase = movil ? w * 0.5 : w * 0.7;
  const cyBase = movil ? h * 0.68 : h * 0.63;
  const cx = mix(cxBase, w / 2, suave(zoom));
  const cy = mix(cyBase, h / 2, suave(zoom)) + (1 - entra) * h * 1.1;
  const giro = Math.cos(Math.PI * gira);          // ancho de la llave mientras gira
  const inclinacion = (1 - entra) * -18;
  const t = `translate(${cx} ${cy}) rotate(${inclinacion}) scale(${s * (Math.abs(giro) < 0.03 ? 0.03 : giro)} ${s}) translate(${-OJO.cx} ${-OJO.cy})`;

  return (
    <section
      ref={seccion}
      className={`relative bg-[#1C1C1C] ${quieto ? "" : "h-[320vh]"}`}
      aria-labelledby="cierre-titulo"
    >
      <div ref={escenario} className={`${quieto ? "relative h-[100svh]" : "sticky top-0 h-[100svh]"} overflow-hidden`}>
        {/* antes: la propiedad como la encontramos, en blanco y negro */}
        <img
          src="/obras/amenabar-1-antes.jpg" alt="" aria-hidden="true"
          className="absolute inset-0 h-full w-full object-cover"
          style={{ filter: "grayscale(1) contrast(1.08) brightness(.48)", transform: `scale(${1.04 + p * 0.08})` }}
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#1C1C1C]/85 via-[#1C1C1C]/40 to-transparent" aria-hidden="true" />

        {/* problemas marcados como en un relevamiento */}
        {PROBLEMAS.map((pr) => {
          const ap = salida(tramo(p, pr.desde, pr.desde + 0.06));
          const cae = tramo(p, 0.5, 0.6);
          return (
            <div
              key={pr.texto}
              aria-hidden="true"
              className="absolute hidden md:flex items-center gap-2"
              style={{ left: `${pr.x}%`, top: `${pr.y}%`, opacity: ap * (1 - cae), transform: `translateY(${(1 - ap) * 14 + cae * 30}px)` }}
            >
              <span className="h-3 w-3 bg-primary" />
              <span className={`cl-tachable cl-tachable--claro bg-[#1C1C1C]/75 px-2.5 py-1.5 font-mono text-[0.92rem] uppercase tracking-[0.16em] text-[#EFEFEF] ${p > 0.47 ? "cl-tachado" : ""}`}>{pr.texto}</span>
            </div>
          );
        })}

        {/* la llave de CIRE y, en su ojo, la propiedad terminada */}
        <svg className="absolute inset-0" width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden="true">
          <defs>
            <clipPath id="cl-ojo"><path d={OJO_D} transform={t} /></clipPath>
            <clipPath id="cl-llave"><path d={LLAVE_D} transform={t} /></clipPath>
            <linearGradient id="cl-brillo" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#fff" stopOpacity="0" />
              <stop offset=".5" stopColor="#fff" stopOpacity=".7" />
              <stop offset="1" stopColor="#fff" stopOpacity="0" />
            </linearGradient>
          </defs>
          {entra > 0 && (
            <>
              <image href="/obras/amenabar-1-despues.jpg" x="0" y="0" width={w} height={h} preserveAspectRatio="xMidYMid slice"
                clipPath="url(#cl-ojo)" opacity={abre} />
              <path d={LLAVE_D} transform={t} fill="#FF551A" fillRule="evenodd" />
              {destello > 0 && destello < 1 && (
                <rect x={mix(-w * 0.6, w, destello)} y={0} width={w * 0.35} height={h} fill="url(#cl-brillo)" clipPath="url(#cl-llave)" />
              )}
            </>
          )}
        </svg>

        {/* velo para leer el texto sobre la propiedad terminada */}
        <div className="absolute inset-0 pointer-events-none" aria-hidden="true"
          style={{ opacity: suave(tramo(p, 0.78, 0.92)), background: "linear-gradient(180deg, rgba(28,28,28,.82) 0%, rgba(28,28,28,.25) 38%, rgba(28,28,28,0) 55%, rgba(28,28,28,.55) 100%)" }} />

        {/* texto */}
        <div className="container relative z-10 h-full flex flex-col justify-between pt-14 pb-28 md:pt-20 md:pb-14 pointer-events-none">
          <h2 id="cierre-titulo" className="titular-hero !text-[clamp(2.2rem,5vw,4.6rem)] !leading-[0.92] text-[#EFEFEF] max-w-[44rem]">
            <span className={`cl-tachable cl-tachable--claro ${resuelto ? "cl-tachado" : ""}`}>Tus dólares, quietos.</span>
            <span className={`cl-respuesta block !text-primary ${resuelto ? "cl-respuesta--visible" : ""}`}>Nosotros, la llave.</span>
          </h2>
          <div
            className="max-w-xl transition-all duration-500"
            style={{ opacity: final ? 1 : 0, transform: final ? "none" : "translateY(16px)", pointerEvents: final ? "auto" : "none" }}
          >
            <div className="bg-[#1C1C1C]/85 p-6 md:p-7 backdrop-blur-sm recorte">
              <p className="font-mono text-[0.7rem] uppercase tracking-[0.18em] text-primary">Terraza en Amenábar · antes y después</p>
              <p className="mt-3 text-lg md:text-xl text-[#EFEFEF] leading-relaxed">
                Así compramos y así dejamos esta propiedad. Sumate a la lista y te muestro la próxima operación con los números a la vista.
              </p>
              <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
                <a href="#formulario" className="recorte inline-block bg-primary text-white text-base md:text-lg font-bold px-7 py-4 hover:bg-[#E8440C] transition-colors">
                  Quiero invertir
                </a>
                <a
                  href={urlWhatsApp("Hola Mati, quiero saber cómo invertir con CIRE.")} target="_blank" rel="noopener noreferrer"
                  onClick={() => track("whatsapp_click", { location: "final_cta" })}
                  className="text-base md:text-lg font-bold text-[#EFEFEF] underline underline-offset-4 decoration-[#EFEFEF]/40 hover:decoration-[#EFEFEF]"
                >
                  Escribirme por WhatsApp
                </a>
              </div>
            </div>
          </div>
        </div>
        <span className="sr-only">
          La terraza de Amenábar antes de la obra, con las dudas de quien quiere invertir: dólares quietos, obras que se estiran, contratos difíciles y en quién confiar. La llave de CIRE gira y, por su ojo, se ve la misma terraza terminada.
        </span>
      </div>
    </section>
  );
};

export default CierreLlave;
