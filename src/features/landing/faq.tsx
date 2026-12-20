"use client";

import { useApp } from "@/components/providers";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { formatTemplate } from "@/i18n";

// Copy from PRD §5.7. The privacy answer names the AI provider only when one is configured for this build (`llm`).
export function Faq({ llm }: { llm: string | null }) {
  const { t } = useApp();
  const f = t.landing.faq;
  const items = [f.official, f.fits, f.data, { q: f.privacy.q, a: llm ? formatTemplate(f.privacy.withAi, { llm }) : f.privacy.withoutAi }, f.missing];
  return (
    <Accordion type="single" collapsible className="w-full">
      {/* Keyed by position, so an open answer stays open when the language changes. */}
      {items.map(({ q, a }, i) => (
        <AccordionItem key={i} value={`faq-${i}`}>
          <AccordionTrigger className="min-h-11 text-base font-medium">{q}</AccordionTrigger>
          <AccordionContent className="max-w-2xl text-base text-muted-foreground">{a}</AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  );
}
