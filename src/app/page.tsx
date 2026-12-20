import { loadDataset } from "@/data/load";
import { formatDay } from "@/features/result/copy";
import { HeroIntro, SampleCandidates, type SampleDemo } from "@/features/landing/hero";
import { HowSection } from "@/features/landing/how-it-works";
import { PidginBox } from "@/features/landing/pidgin-box";
import { SeatsSection } from "@/features/landing/seat-map";
import { CoverSection, FaqSection, JambSection, LimitsSection } from "@/features/landing/sections";
import { requirementStatus, sourcesRead } from "@/lib/catalog";
import { EVAL_EVIDENCE } from "@/lib/evidence";
import { encodeShare } from "@/lib/share";

// Sample candidates lead with what JAMB's combination tool can't catch: a Post-UTME minimum, an awaited result, sittings.
const LEAD_DEMOS = ["demo-unilag-medicine-195", "demo-ui-law-pending-literature", "demo-ui-law-two-sittings", "demo-ui-computer-science-250"];
const DEMO_NAMES: Record<string, string> = {
  "demo-unilag-medicine-195": "Tunde",
  "demo-ui-law-pending-literature": "Funmi",
  "demo-ui-law-two-sittings": "Musa",
  "demo-ui-computer-science-250": "Ngozi",
  "demo-unilag-nursing-no-physics": "Ada",
  "demo-unilag-computer-science-no-further-maths": "Emeka",
  "demo-ui-medicine-no-physics": "Zainab",
};

// The page is static: data, counts and evidence are read here at build time; the sections render them in the reader's language.
export default function Home() {
  const data = loadDataset();
  // One example per outcome first (PRD §5.5.1), then more "Fits" ones, so the examples are not mostly bad news.
  const firstPerOutcome = data.demos.filter((d, i, all) => all.findIndex((x) => x.expectedOutcome === d.expectedOutcome) === i);
  const rest = data.demos.filter((d) => !firstPerOutcome.includes(d)).sort((a, b) => Number(b.expectedOutcome === "FITS") - Number(a.expectedOutcome === "FITS"));
  const lead = LEAD_DEMOS.flatMap((id) => data.demos.filter((d) => d.id === id));
  // A lead demo missing from the data leaves its slot to the selection above.
  const demos: SampleDemo[] = [...lead, ...firstPerOutcome, ...rest]
    .filter((d, i, all) => all.indexOf(d) === i)
    .slice(0, 4)
    .map((d) => ({
      id: d.id,
      name: DEMO_NAMES[d.id],
      label: d.label,
      outcome: d.expectedOutcome,
      href: `/r#${encodeShare({ v: 1, dataVersion: data.dataVersion, profile: d.profile, demoId: d.id })}`,
    }));
  const covered = data.institutions.flatMap((i) => i.programmes).filter((p) => p.requirement);
  const verified = covered.filter((p) => requirementStatus(p.requirement) === "Verified").length;
  const { checks, parse } = EVAL_EVIDENCE;
  // The privacy answer names the AI provider only when one is configured for this build.
  const llm = process.env.GEMINI_API_KEY ? "Google Gemini" : process.env.GROQ_API_KEY ? "Groq" : null;

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6">
      <div className="reading-progress" aria-hidden />

      {/* Phones get promise, CTA, the Pidgin box, then examples; desktop gives the headline the width and the box a full row. */}
      <section className="pt-8 pb-12 sm:pt-12 sm:pb-20">
        <HeroIntro courses={covered.length} universities={data.institutions.length} readOn={sourcesRead(data)} />
        <div className="mt-10 sm:mt-12">
          <PidginBox />
        </div>
        {demos.length > 0 && <SampleCandidates demos={demos} />}
      </section>

      <div className="divide-y divide-border">
        <SeatsSection />
        <JambSection />
        <HowSection />
        <LimitsSection />
        <CoverSection
          facts={{
            courses: covered.length,
            institutions: data.institutions.length,
            verified,
            checks: checks.total,
            parse: parse.total,
            ranOn: formatDay(EVAL_EVIDENCE.asOf),
            passed: checks.passed + parse.passed,
            total: checks.total + parse.total,
            reportUrl: EVAL_EVIDENCE.reportUrl,
          }}
        />
        <FaqSection llm={llm} />
      </div>
    </div>
  );
}
