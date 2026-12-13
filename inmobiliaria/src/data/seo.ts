// Datos de la entidad CIRE para JSON-LD y HTML inicial. Solo datos confirmados:
// sin horarios, dirección ni reseñas hasta que Mati los confirme (ver pedidos en el PR).
import { faqs } from "./faqs";

export const SITE = "https://www.cireinmobiliaria.com";

export const hero = {
  h1: "Vendé tu propiedad. Rápido, sin comisiones y sin vueltas.",
  sub: "Herencia, deudas, embargos, mucha obra o urgencia: compramos departamentos, PH y casas en CABA, como están. Si la propiedad cumple nuestro criterio de compra, te damos una oferta por escrito y en dólares 48 horas después de visitarla.",
  summary:
    "CIRE compra en forma directa departamentos, PH y casas en la Ciudad de Buenos Aires con herencias, deudas, embargos, mucha obra o urgencia de venta, en el estado en que están y sin comisión. Después de visitar la propiedad, si cumple el criterio de compra, la oferta llega por escrito y en dólares en 48 horas; el cierre es en 90 días o menos desde que se acepta, con la documentación en regla.",
  faqTitle: "Preguntas frecuentes sobre vender una propiedad con problemas en CABA",
};

export const jsonLd = () => ({
  "@context": "https://schema.org",
  "@graph": [
    {
      // RealEstateAgent: mismo tipo que usan las guías estáticas de /guias/ (scripts/guias/build.mjs).
      "@type": ["Organization", "RealEstateAgent"],
      "@id": `${SITE}/#organization`,
      name: "CIRE",
      alternateName: ["CIRE Inmobiliaria", "Círculo de Inversión en Real Estate"],
      sameAs: ["https://www.instagram.com/cire_ar/"],
      url: `${SITE}/`,
      logo: { "@type": "ImageObject", url: `${SITE}/logo-cire.png`, width: 512, height: 512 },
      founder: { "@type": "Person", "@id": `${SITE}/#matias-larrea`, name: "Matías Larrea", jobTitle: "Arquitecto y desarrollador inmobiliario" },
      telephone: "+54 9 11 5495-0446",
      image: `${SITE}/og-image.jpg`,
      description:
        "CIRE compra en forma directa propiedades con problemas en Capital Federal: herencias y sucesiones, deudas, embargos, deterioro o urgencia de venta. Sin comisión inmobiliaria y en el estado en que están.",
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
      name: "Vendé tu propiedad en CABA: rápido, sin comisiones y sin vueltas | CIRE",
      description: hero.summary,
      inLanguage: "es-AR",
      isPartOf: { "@id": `${SITE}/#website` },
      about: { "@id": `${SITE}/#organization` },
      primaryImageOfPage: { "@type": "ImageObject", url: `${SITE}/og-image.jpg`, width: 1200, height: 630 },
      // Guías estáticas con los caminos posibles para cada situación (public/guias/)
      relatedLink: [`${SITE}/guias/`],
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
