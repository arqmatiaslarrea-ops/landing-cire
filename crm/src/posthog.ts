// PostHog en el CRM (13/12/2026): solo cuántas veces y qué pantallas se usan (pageviews).
// El CRM muestra datos de contactos, así que: sin grabación de sesiones, sin autocaptura de clics ni textos,
// y cada evento sale sin título de página, sin parámetros de búsqueda (?q=...) y sin #. No se identifica a nadie.
// Sin VITE_POSTHOG_PROJECT_TOKEN el CRM funciona igual y PostHog queda apagado.
// La librería se baja aparte, después de cargar la página, para no agrandar el paquete principal.
import type { CaptureResult } from "posthog-js";

const env = import.meta.env as unknown as Record<string, string | boolean | undefined>;
const TOKEN = env.VITE_POSTHOG_PROJECT_TOKEN as string | undefined;
const HOST = (env.VITE_POSTHOG_HOST as string | undefined) || "https://us.i.posthog.com";

const sinBusqueda = (url: unknown) => {
  if (typeof url !== "string" || !url) return url;
  try {
    const u = new URL(url);
    return u.origin + u.pathname;
  } catch {
    return url.split(/[?#]/)[0];
  }
};

const limpiarEvento = (ev: CaptureResult | null) => {
  if (!ev) return ev;
  const p = (ev.properties || {}) as Record<string, unknown>;
  ["$current_url", "$referrer", "$initial_referrer"].forEach((k) => {
    if (k in p) p[k] = sinBusqueda(p[k]);
  });
  delete p.$title;
  return ev;
};

export const iniciarPostHog = () => {
  if (typeof window === "undefined") return;
  const token = TOKEN;
  if (!token) {
    if (env.DEV) {
      console.error(new Error("VITE_POSTHOG_PROJECT_TOKEN variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once VITE_POSTHOG_PROJECT_TOKEN is configured"));
    }
    return;
  }
  const cargar = () =>
    import("posthog-js")
      .then(({ default: posthog }) => {
        posthog.init(token, {
          api_host: HOST,
          defaults: "2026-08-30",
          capture_pageview: "history_change",
          capture_pageleave: true,
          person_profiles: "never",
          autocapture: false,
          capture_dead_clicks: false,
          capture_heatmaps: false,
          disable_session_recording: true,
          disable_surveys: true,
          mask_all_text: true,
          mask_all_element_attributes: true,
          before_send: limpiarEvento,
        });
        posthog.register({ sitio: "crm" });
      })
      .catch(() => undefined);
  if (document.readyState === "complete") cargar();
  else window.addEventListener("load", () => { cargar(); }, { once: true });
};
