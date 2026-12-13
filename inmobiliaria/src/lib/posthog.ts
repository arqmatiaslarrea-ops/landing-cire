// PostHog en cireinmobiliaria.com (13/12/2026).
// Mide visitas (pageviews), eventos del embudo (los mismos de track() en tracking.ts) y de dónde viene cada lead:
// UTMs, ?a= (ángulo del anuncio), primer toque y avatar sugerido.
//
// Privacidad: nunca se mandan datos personales. Sin grabación de sesiones, sin autocaptura de clics ni de textos,
// y un filtro final que descarta cualquier propiedad con nombre, teléfono, mail o dirección.
// Sin VITE_POSTHOG_PROJECT_TOKEN la web funciona igual y PostHog queda apagado.
// La librería se baja recién cuando la página terminó de cargar, para no frenar la web de los anuncios:
// los eventos de antes quedan en cola y salen apenas está lista.
import type { PostHog } from "posthog-js";

type Params = Record<string, unknown>;

const TOKEN = import.meta.env.VITE_POSTHOG_PROJECT_TOKEN as string | undefined;
const HOST = (import.meta.env.VITE_POSTHOG_HOST as string | undefined) || "https://us.i.posthog.com";

let ph: PostHog | null = null;
let iniciado = false;
const cola: [string, Params][] = [];

// Red de seguridad: nombres de propiedad que nunca deben salir de la web
// (form_name, el nombre del formulario, sí puede salir).
const PROHIBIDAS = /(^|_)(name|nombre|email|mail|phone|telefono|tel|celular|whatsapp_number|address|direccion|domicilio)$/;
const limpiar = (p: Params): Params => {
  const out: Params = {};
  Object.entries(p).forEach(([k, v]) => {
    const clave = k.replace(/([a-z])([A-Z])/g, "$1_$2").toLowerCase();
    if (clave === "form_name" || !PROHIBIDAS.test(clave)) out[k] = v;
  });
  return out;
};

// Espejo de crm_avatar_sugerido (migración 20261213203645): el CRM puede corregirlo a mano, esto es solo la sugerencia.
export const avatarSugerido = (problemType?: unknown, quienCarga?: unknown, angulo?: unknown): string | null => {
  const s = String(problemType || "");
  if (quienCarga === "inmobiliaria") return "A6";
  if (s === "familia") return "A2";
  if (s === "herencia") return "A1";
  if (s === "legal" || s === "urgencia" || /48 ?h/i.test(String(angulo || ""))) return "A3";
  if (s === "deterioro") return "A4";
  if (s === "frustrado" || s === "inversion") return "A5";
  return null;
};

type Touch = Record<string, string | undefined>;
type Origen = { angulo?: string; attribution?: { first?: Touch; last?: Touch } };

/** Llamar una vez al cargar la app, después de captureAttribution(). */
export const iniciarPostHog = ({ angulo, attribution }: Origen = {}) => {
  if (typeof window === "undefined" || iniciado) return;
  if (!TOKEN) {
    if (import.meta.env.DEV) {
      console.error(new Error("VITE_POSTHOG_PROJECT_TOKEN variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once VITE_POSTHOG_PROJECT_TOKEN is configured"));
    }
    return;
  }
  const token = TOKEN;
  iniciado = true;
  const cargar = () =>
    import("posthog-js")
      .then(({ default: posthog }) => {
        posthog.init(token, {
          api_host: HOST,
          defaults: "2026-08-30",
          capture_pageview: "history_change",
          capture_pageleave: true,
          person_profiles: "identified_only",
          autocapture: false,
          capture_dead_clicks: false,
          capture_heatmaps: false,
          disable_session_recording: true,
          disable_surveys: true,
          mask_all_text: true,
          mask_all_element_attributes: true,
        });
        // Viajan en todos los eventos de la visita
        posthog.register({ sitio: "cireinmobiliaria", ...(angulo ? { angulo } : {}) });
        // Primer toque: se guarda una sola vez por navegador (UTMs, click ids, referrer, primera página)
        const primer: Params = {};
        Object.entries(attribution?.first || {}).forEach(([k, v]) => { if (v && k !== "ts") primer[`primer_${k}`] = v; });
        if (angulo) primer.primer_angulo = angulo;
        if (Object.keys(primer).length) posthog.register_once(primer);
        ph = posthog;
        cola.splice(0).forEach(([e, p]) => enviarAPostHog(e, p));
      })
      .catch(() => undefined);
  if (document.readyState === "complete") cargar();
  else window.addEventListener("load", () => { cargar(); }, { once: true });
};

/** Lo llama track(): reenvía a PostHog el mismo evento que va a GTM. */
export const enviarAPostHog = (event: string, params: Params) => {
  if (!iniciado) return;
  if (!ph) { if (cola.length < 100) cola.push([event, params]); return; }
  try {
    const props = limpiar(params);
    if (event === "lead_form_submit" && props.form_id === "lead_form") {
      props.avatar_sugerido = avatarSugerido(props.problem_type, props.quien_carga, props.angulo);
      // El lead pasa a tener identidad en PostHog = su id en la base, para cruzar el recorrido con la ficha del CRM.
      if (props.lead_id) ph.identify(String(props.lead_id));
    }
    ph.capture(event, props);
  } catch {
    // PostHog nunca frena la web
  }
};
