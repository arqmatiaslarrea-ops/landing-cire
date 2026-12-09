import { useState } from "react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { faqsGenerales } from "@/data/faqs";
import { PERFILES } from "@/data/perfiles";

// Preguntas frecuentes agrupadas por perfil de vendedor. Todas (generales y por perfil) van además al HTML
// inicial y al JSON-LD desde src/data/faqs.ts, así que no se pierden para buscadores aunque estén en otra pestaña.
const GRUPOS = [
  { id: "generales", nombre: "Sobre CIRE", faqs: faqsGenerales },
  ...PERFILES.map((p) => ({ id: p.id, nombre: p.arquetipo, faqs: p.faqs })),
];

const FAQSection = () => {
  const [grupo, setGrupo] = useState(GRUPOS[0].id);
  const actual = GRUPOS.find((g) => g.id === grupo) || GRUPOS[0];
  return (
    <section className="bg-background-dark py-20 md:py-28">
      <div className="container grid lg:grid-cols-[0.8fr_1.2fr] gap-10 lg:gap-20 items-start">
        <div className="lg:sticky lg:top-10">
          <h2 className="text-4xl md:text-5xl text-foreground text-balance">Preguntas frecuentes</h2>
          <p className="mt-6 text-lg text-muted-foreground leading-relaxed max-w-md">
            Sobre vender una propiedad con problemas en CABA. Elegí tu situación.
          </p>
          <div className="mt-8 flex flex-wrap gap-2" role="tablist" aria-label="Situación">
            {GRUPOS.map((g) => (
              <button
                key={g.id} type="button" role="tab" aria-selected={g.id === grupo}
                onClick={() => setGrupo(g.id)}
                className={`border px-3.5 py-2 text-sm font-semibold transition-colors ${g.id === grupo ? "border-primary bg-primary text-white" : "border-[#4A4A4A] text-foreground hover:border-[#8A8A8A]"}`}
              >
                {g.nombre}
              </button>
            ))}
          </div>
        </div>
        <Accordion type="single" collapsible className="border-t border-border" key={actual.id}>
          {actual.faqs.map((f, i) => (
            <AccordionItem key={f.question} value={`f${i}`} className="border-b border-border">
              <AccordionTrigger className="py-5 text-left text-lg font-bold text-foreground hover:no-underline hover:text-primary">
                {f.question}
              </AccordionTrigger>
              <AccordionContent className="pb-6 text-base text-muted-foreground leading-relaxed max-w-2xl">
                {f.answer}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </section>
  );
};

export default FAQSection;
