import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";

// Copy from PRD §5.7. The privacy answer names the AI provider only when one is configured for this build.
const LLM = process.env.GEMINI_API_KEY ? "Google Gemini" : process.env.GROQ_API_KEY ? "Groq" : null;
const PRIVACY = LLM
  ? `Step by step: your answers stay in your browser. If you type a message, it is sent once to ${LLM} to fill the form, with names and phone numbers removed first. SeatDey does not store it. The AI provider's free tier may use submitted text to improve its products, so leave out personal details.`
  : "Step by step: your answers stay in your browser. If you type a message, SeatDey's server reads it once with its own rules to fill the form and does not store it. Leave out personal details anyway.";

const FAQ = [
  ["Is SeatDey official?", "No. We read JAMB and university publications and link to each one. Always confirm on JAMB IBASS before you register."],
  ["Does “Fits” mean I'm admitted?", "No. It means you meet the published minimums. Post-UTME screening, catchment and quotas still apply."],
  [
    "Where does the data come from?",
    "Official publications from JAMB IBASS and each university, with the date we read them. Where a second official source exists we compare the two, and every result shows whether a rule is “Verified” or rests on “One source”. See Sources.",
  ],
  ["Do you keep my details?", PRIVACY],
  ["My course isn't listed. What now?", "We only cover courses we could check against official sources. For others we say “Can't tell” and link to JAMB IBASS."],
] as const;

export function Faq() {
  return (
    <Accordion type="single" collapsible className="w-full">
      {FAQ.map(([q, a]) => (
        <AccordionItem key={q} value={q}>
          <AccordionTrigger className="min-h-11 text-base font-medium">{q}</AccordionTrigger>
          <AccordionContent className="max-w-2xl text-base text-muted-foreground">{a}</AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  );
}
