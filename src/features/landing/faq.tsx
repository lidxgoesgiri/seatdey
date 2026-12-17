import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";

// Copy from PRD §5.7. The AI provider line must name the providers actually configured at submission.
const FAQ = [
  ["Is SeatDey official?", "No. We read JAMB and university publications and link to each one. Always confirm on JAMB IBASS before you register."],
  ["Does “Fits” mean I'm admitted?", "No. It means you meet the published minimums. Post-UTME screening, catchment and quotas still apply."],
  ["Where does the data come from?", "Official publications first, each checked against a second source, with the date we read it. See Sources."],
  [
    "Do you keep my details?",
    "Step by step: your answers stay on your phone. If you type a message, it is sent once to an AI service to fill the form, with names and phone numbers removed first. SeatDey does not store it. The AI provider's free tier may use submitted text to improve its products, so leave out personal details.",
  ],
  ["My course isn't listed. What now?", "We only cover courses we could check against official sources. For others we say “Can't tell” and link to JAMB IBASS."],
] as const;

export function Faq() {
  return (
    <Accordion type="single" collapsible className="w-full">
      {FAQ.map(([q, a]) => (
        <AccordionItem key={q} value={q}>
          <AccordionTrigger className="min-h-11 text-left text-base font-semibold">{q}</AccordionTrigger>
          <AccordionContent className="max-w-[65ch] text-base text-muted-foreground">{a}</AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  );
}
