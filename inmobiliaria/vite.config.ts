import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { faqs } from "./src/data/faqs";
import { hero, jsonLd } from "./src/data/seo";

const esc = (t: string) =>
  t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// Escribe en el HTML inicial el JSON-LD y el mismo contenido que se ve (H1, resumen y preguntas),
// para que Google y las IAs lo lean sin ejecutar JavaScript. React lo reemplaza al montar.
const seoHtml = (): Plugin => ({
  name: "cire-seo-html",
  transformIndexHtml(html) {
    const ld = JSON.stringify(jsonLd()).replace(/</g, "\\u003c");
    const faqHtml = faqs
      .map((f) => `<details><summary>${esc(f.question)}</summary><p>${esc(f.answer)}</p></details>`)
      .join("");
    const shell =
      `<main style="font-family:system-ui,sans-serif;background:#1C1C1C;color:#EFEFEF;min-height:100vh;padding:48px 24px;max-width:860px;margin:0 auto">` +
      `<h1>${esc(hero.h1)}</h1><p>${esc(hero.sub)}</p><p>${esc(hero.summary)}</p>` +
      `<h2>${esc(hero.faqTitle)}</h2>${faqHtml}` +
      `<p><a href="/guias/" style="color:#FF551A">Guías para vender una propiedad con problemas en CABA</a></p></main>`;
    return html
      .replace("</head>", `<script type="application/ld+json">${ld}</script>\n  </head>`)
      .replace('<div id="root"></div>', `<div id="root">${shell}</div>`);
  },
});

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  server: {
    host: "::",
    port: 8080,
  },
  plugins: [react(), seoHtml()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
}));
