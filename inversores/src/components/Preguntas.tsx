import { useState } from "react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { FAQS_GENERALES, PERFILES } from "@/data/inversores";

// Preguntas frecuentes, generales y por perfil de inversor.
const GRUPOS = [
  { id: "generales", nombre: "Sobre invertir con CIRE", faqs: FAQS_GENERALES },
  ...PERFILES.map((p) => ({ id: p.id, nombre: p.arquetipo, faqs: p.faqs })),
];

const Preguntas = () => {
  const [grupo, setGrupo] = useState(GRUPOS[0].id);
  const actual = GRUPOS.find((g) => g.id === grupo) || GRUPOS[0];
  return (
    <section className="bg-background-dark py-20 md:py-28" id="preguntas">
      <div className="container grid lg:grid-cols-[0.8fr_1.2fr] gap-10 lg:gap-20 items-start">
        <div className="lg:sticky lg:top-10">
          <h2 className="text-4xl md:text-5xl text-foreground text-balance">Preguntas frecuentes</h2>
          <p className="mt-6 text-lg text-muted-foreground leading-relaxed max-w-md">
            Lo que más nos preguntan antes de invertir. Elegí tu caso.
          </p>
          <div className="mt-8 flex flex-wrap gap-2" role="tablist" aria-label="Caso">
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

export default Preguntas;
