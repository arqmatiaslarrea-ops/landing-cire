// Medición y atribución de cireinmobiliaria.com
// - track(): empuja eventos al dataLayer de GTM (GTM-M4KFVJ67). Nunca enviar datos personales.
// - captureAttribution(): guarda primer y último toque (UTMs, click ids, referrer) en localStorage.
// - Cada evento de track() también va a PostHog (lib/posthog.ts), con el mismo nombre y las mismas propiedades.

import { enviarAPostHog } from "./posthog";

type Params = Record<string, string | number | boolean | null | undefined>;

export const track = (event: string, params: Params = {}) => {
  if (typeof window === "undefined") return;
  const w = window as any;
  w.dataLayer = w.dataLayer || [];
  w.dataLayer.push({ event, page: window.location.pathname, ...params });
  enviarAPostHog(event, { page: window.location.pathname, ...params });
};

const KEY = "cire_attribution";
const PARAMS = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "gclid", "fbclid"] as const;

type Touch = Partial<Record<(typeof PARAMS)[number] | "referrer" | "landing_page" | "ts", string>>;
export type Attribution = { first?: Touch; last?: Touch };

const read = (): Attribution => {
  try {
    return JSON.parse(localStorage.getItem(KEY) || "{}") || {};
  } catch {
    return {};
  }
};

const externalReferrer = () => {
  try {
    if (!document.referrer) return "";
    const ref = new URL(document.referrer);
    return ref.hostname.replace(/^www\./, "") === window.location.hostname.replace(/^www\./, "") ? "" : document.referrer;
  } catch {
    return "";
  }
};

/** Llamar una vez al cargar la app. Primer toque se guarda una sola vez; último toque se pisa si la visita trae UTMs o click id. */
export const captureAttribution = () => {
  if (typeof window === "undefined") return;
  try {
    const qs = new URLSearchParams(window.location.search);
    const touch: Touch = {};
    PARAMS.forEach((p) => {
      const v = qs.get(p);
      if (v) touch[p] = v.slice(0, 300);
    });
    const hasCampaign = Object.keys(touch).length > 0;
    const referrer = externalReferrer();
    if (referrer) touch.referrer = referrer.slice(0, 500);
    touch.landing_page = (window.location.pathname + window.location.search).slice(0, 500);
    touch.ts = new Date().toISOString();

    const data = read();
    if (!data.first) data.first = touch;
    if (hasCampaign || (referrer && data.first !== touch)) data.last = touch;
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    // localStorage bloqueado (modo privado / in-app browser): no frena el formulario
  }
};

export const getAttribution = (): Attribution => read();
