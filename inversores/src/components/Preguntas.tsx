import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { FAQS_GENERALES } from "@/data/inversores";

// Preguntas frecuentes: una sola lista corta, sin pestañas por perfil.
const Preguntas = () => (
  <section className="bg-background-dark py-20 md:py-28" id="preguntas">
    <div className="container grid lg:grid-cols-[0.8fr_1.2fr] gap-10 lg:gap-20 items-start">
      <div className="lg:sticky lg:top-10">
        <h2 className="text-4xl md:text-5xl text-foreground text-balance">Preguntas frecuentes</h2>
        <p className="mt-6 text-lg text-muted-foreground leading-relaxed max-w-md">
          Lo que más nos preguntan antes de invertir.
        </p>
      </div>
      <Accordion type="single" collapsible className="border-t border-border">
        {FAQS_GENERALES.map((f, i) => (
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

export default Preguntas;
