// Datos de la entidad CIRE para JSON-LD y HTML inicial. Solo datos confirmados:
// sin horarios, dirección ni reseñas hasta que Mati los confirme (ver pedidos en el PR).
import { faqs } from "./faqs";

export const SITE = "https://www.cireinmobiliaria.com";

export const hero = {
  h1: "¿Tu propiedad tiene un problema real?",
  lead: "Probablemente nosotros seamos los compradores.",
  sub: "CIRE no es una inmobiliaria: compramos en forma directa propiedades en Capital Federal con problemas legales, técnicos o de gestión que otros no quieren tocar. Sin comisión y como está.",
  summary:
    "CIRE no es una inmobiliaria: compramos en forma directa propiedades en Capital Federal con problemas legales, técnicos o de gestión que otros no quieren tocar. Sin comisión y como está. Te decimos en 48 horas hábiles si tu caso aplica y, tras la visita, tenés una oferta concreta en 48 horas.",
  faqTitle: "Preguntas frecuentes sobre vender una propiedad con problemas en CABA",
};

export const jsonLd = () => ({
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": `${SITE}/#organization`,
      name: "CIRE",
      alternateName: ["CIRE Inmobiliaria", "Círculo de Innovación en Real Estate"],
      url: `${SITE}/`,
      logo: { "@type": "ImageObject", url: `${SITE}/logo-cire.png`, width: 512, height: 512 },
      image: `${SITE}/og-image.jpg`,
      description:
        "CIRE compra en forma directa propiedades con problemas en Capital Federal: herencias y sucesiones, deudas, usufructos o deterioro. Sin comisión inmobiliaria y en el estado en que están.",
      areaServed: { "@type": "City", name: "Ciudad Autónoma de Buenos Aires", containedInPlace: { "@type": "Country", name: "Argentina" } },
      knowsAbout: [
        "Compra de propiedades heredadas",
        "Compra de propiedades con deudas",
        "Compra de propiedades para reciclar",
        "Sucesiones inmobiliarias",
      ],
      contactPoint: {
        "@type": "ContactPoint",
        contactType: "sales",
        telephone: "+54 9 11 5495-0446",
        areaServed: "AR",
        availableLanguage: "es",
      },
    },
    {
      "@type": "WebSite",
      "@id": `${SITE}/#website`,
      url: `${SITE}/`,
      name: "CIRE",
      inLanguage: "es-AR",
      publisher: { "@id": `${SITE}/#organization` },
    },
    {
      "@type": "WebPage",
      "@id": `${SITE}/#webpage`,
      url: `${SITE}/`,
      name: "Compramos propiedades con problemas en CABA | CIRE",
      description: hero.summary,
      inLanguage: "es-AR",
      isPartOf: { "@id": `${SITE}/#website` },
      about: { "@id": `${SITE}/#organization` },
      primaryImageOfPage: { "@type": "ImageObject", url: `${SITE}/og-image.jpg`, width: 1200, height: 630 },
    },
    {
      // Google ya no muestra resultado enriquecido de FAQ (mayo 2026); se emite porque sale gratis
      // del mismo texto visible y lo leen las IAs.
      "@type": "FAQPage",
      "@id": `${SITE}/#faq`,
      isPartOf: { "@id": `${SITE}/#webpage` },
      mainEntity: faqs.map((f) => ({
        "@type": "Question",
        name: f.question,
        acceptedAnswer: { "@type": "Answer", text: f.answer },
      })),
    },
  ],
});
