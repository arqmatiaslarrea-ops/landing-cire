// Fuente única de las preguntas frecuentes de cireinmobiliaria.com.
// Generales acá; las de cada perfil de vendedor viven en src/data/perfiles.ts.
// La usan FAQSection (lo que se ve) y vite.config.ts (HTML inicial y JSON-LD para buscadores e IAs).
// Respuestas con contenido legal o de plazos: a validar con profesional matriculado antes de publicar.
import { PERFILES } from "./perfiles";

export type Faq = { question: string; answer: string };

export const faqsGenerales: Faq[] = [
  {
    question: "¿Qué es CIRE y cómo compra propiedades?",
    answer:
      "CIRE (Círculo de Inversión en Real Estate) es una empresa de flipping en la Ciudad de Buenos Aires. Compramos departamentos, PH y casas con problemas, hacemos la obra y los volvemos a vender. Compramos con un equipo de inversores que nos acompaña, por eso podemos ofertar en dólares.",
  },
  {
    question: "¿CIRE cobra comisión inmobiliaria?",
    answer:
      "No. CIRE es comprador directo, no intermediario: no hay comisión inmobiliaria de nuestra parte. El precio que acordamos es el que se paga. Los gastos de escritura y los impuestos de la operación se reparten según lo que establece la ley y se detallan en la oferta.",
  },
  {
    question: "¿Por qué venderle a CIRE y no publicar con una inmobiliaria?",
    answer:
      "Si tu propiedad está en buen estado, con los papeles en orden, y podés esperar, publicar probablemente te convenga. Pero una propiedad con problemas (una herencia, deudas, mucha obra) el mercado la rechaza: el que busca para vivir la descarta y los que terminan ofertando son inversores como nosotros. La diferencia es que, por inmobiliaria, a esa misma oferta le descontás la comisión del intermediario. Comprándonos directo recibís la oferta de un inversor sin comisión, por escrito en 48 horas después de la visita y con fecha de escritura.",
  },
  {
    question: "¿La visita tiene costo?",
    answer:
      "No. La visita es sin cargo y sin compromiso. La coordinamos solo para los casos que aplican, después de una primera conversación por WhatsApp o por teléfono.",
  },
  {
    question: "¿En qué barrios de CABA compra CIRE?",
    answer:
      "CIRE compra en la mayoría de los barrios de la Ciudad de Buenos Aires, pero no en todos: los barrios con muy bajo potencial de reventa pueden quedar afuera. No compramos fuera de CABA. Completá la ficha con la dirección y te confirmamos si tu zona aplica.",
  },
];

const vistas = new Set<string>();
export const faqs: Faq[] = [...faqsGenerales, ...PERFILES.flatMap((p) => p.faqs)].filter((f) => {
  if (vistas.has(f.question)) return false;
  vistas.add(f.question);
  return true;
});
