import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { faqs } from "@/data/faqs";
import { hero } from "@/data/seo";

// Mismo texto que el HTML inicial y el JSON-LD (src/data/faqs.ts): una sola fuente.
const FAQSection = () => {
  return (
    <section className="bg-background-dark py-20 md:py-28">
      <div className="container grid lg:grid-cols-[0.8fr_1.2fr] gap-10 lg:gap-20 items-start">
        <div className="lg:sticky lg:top-10">
          <h2 className="text-4xl md:text-5xl text-foreground text-balance">Preguntas frecuentes</h2>
          <p className="mt-6 text-lg text-muted-foreground leading-relaxed max-w-md">
            {hero.faqTitle}. Si tu pregunta no está, escribila en la ficha y la respondemos en la llamada.
          </p>
        </div>
        <Accordion type="single" collapsible className="border-t border-border">
          {faqs.map((f, i) => (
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
