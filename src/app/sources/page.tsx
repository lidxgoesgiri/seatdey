import type { Metadata } from "next";
import type { Source } from "@/contracts";
import { Badge } from "@/components/ui/badge";
import { loadDataset } from "@/data/load";
import { subjectName } from "@/lib/catalog";

export const metadata: Metadata = { title: "Sources and coverage" };

const verified = (s: Source) => s.kind === "official" && s.secondCheck?.agrees === true;

function SourceItem({ source }: { source: Source }) {
  return (
    <li className="py-3">
      <a href={source.url} target="_blank" rel="noreferrer" className="break-words font-semibold text-primary underline-offset-4 hover:underline">
        {source.edition}
        <span className="sr-only"> (opens in new tab)</span>
      </a>
      <p className="mt-1 text-sm text-muted-foreground">
        {source.kind === "official" ? "Official" : "Secondary"} · read {source.accessed}
        {source.secondCheck && ` · second check: ${source.secondCheck.edition} (${source.secondCheck.agrees ? "agrees" : "disagrees"})`}
      </p>
      <blockquote className="mt-2 border-l-2 border-input pl-3 text-sm italic">“{source.quote}”</blockquote>
    </li>
  );
}

export default function SourcesPage() {
  const data = loadDataset();
  const national = [...data.national].sort((a, b) => b.cycle - a.cycle)[0];
  const programmes = data.institutions.flatMap((i) => i.programmes);

  return (
    <div className="mx-auto max-w-[1120px] px-4 py-10 sm:px-6 lg:grid lg:grid-cols-12 lg:gap-10 lg:px-8">
      <nav aria-label="On this page" className="hidden lg:col-span-3 lg:block">
        <ul className="sticky top-6 space-y-1 text-sm">
          <li><a href="#method" className="inline-flex min-h-11 items-center font-semibold text-muted-foreground hover:text-foreground">How we check</a></li>
          <li><a href="#national" className="inline-flex min-h-11 items-center font-semibold text-muted-foreground hover:text-foreground">National minimum</a></li>
          {data.institutions.map((i) => (
            <li key={i.id}>
              <a href={`#${i.id}`} className="inline-flex min-h-11 items-center font-semibold text-muted-foreground hover:text-foreground">
                {i.shortName}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <div className="lg:col-span-9">
        <h1 className="text-title">Sources and coverage</h1>
        <p className="mt-3 max-w-[65ch] text-lead text-muted-foreground">
          We hold requirements for {programmes.filter((p) => p.requirement).length} courses at {data.institutions.length} institutions. Everything else gets
          “Can&apos;t tell” and a link to JAMB IBASS.
        </p>

        <section id="method" aria-labelledby="method-title" className="mt-10 scroll-mt-6">
          <h2 id="method-title" className="text-heading">How we check</h2>
          <ul className="mt-3 max-w-[65ch] list-disc space-y-2 pl-5">
            <li>Every requirement comes from an official publication (JAMB IBASS or the institution) and is checked against a second source.</li>
            <li>The live IBASS brochure wins over older PDF editions; when two official sources of the same edition disagree, we say “Can&apos;t tell”.</li>
            <li>We never guess a cut-off or turn an aggregate cut-off into a UTME score.</li>
            <li>Each source shows the date we read it. Data version <span className="font-mono">{data.dataVersion}</span>.</li>
          </ul>
        </section>

        {national && (
          <section id="national" aria-labelledby="national-title" className="mt-10 scroll-mt-6">
            <h2 id="national-title" className="text-heading">National minimum ({national.cycle})</h2>
            <p className="mt-3">
              Degree courses: <span className="font-mono font-semibold">{national.minUtme.degree}</span> · Colleges of Nursing:{" "}
              <span className="font-mono font-semibold">{national.minUtme.nursingCollege}</span> · National Diploma:{" "}
              <span className="font-mono font-semibold">{national.minUtme.nd}</span> · Minimum age: {national.minAge}
            </p>
            <ul className="mt-2 divide-y divide-border">
              <SourceItem source={national.source} />
            </ul>
          </section>
        )}

        {data.institutions.map((inst) => (
          <section key={inst.id} id={inst.id} aria-labelledby={`${inst.id}-title`} className="mt-10 scroll-mt-6">
            <h2 id={`${inst.id}-title`} className="text-heading">{inst.name}</h2>
            <ul className="mt-3 divide-y divide-border rounded-xl border border-border bg-card">
              {inst.programmes.map((p) => {
                const r = p.requirement;
                const status = !r ? "Can't tell" : verified(r.utme.source) && verified(r.olevel.source) ? "Verified" : "Verify";
                return (
                  <li key={p.id} className="p-4">
                    <details>
                      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3">
                        <span className="font-semibold">{p.name}</span>
                        <Badge variant={status === "Verified" ? "outline" : "secondary"}>{status}</Badge>
                      </summary>
                      {r ? (
                        <div className="mt-3 space-y-2 text-[0.9375rem]">
                          <p>
                            <span className="text-muted-foreground">UTME: </span>English Language, {r.utme.required.filter((s) => s !== "english").map(subjectName).join(", ")}
                            {r.utme.oneOf.map((g) => `; ${g.pick} of ${g.from.map(subjectName).join(", ")}`).join("")}
                          </p>
                          <p>
                            <span className="text-muted-foreground">O&apos;level: </span>
                            {r.olevel.sittingOptions.map((o) => `${o.minCredits} credits in ${o.maxSittings === 1 ? "one sitting" : "up to two sittings"}`).join(" or ")}
                            {r.olevel.required.length > 0 && `, including ${r.olevel.required.map((x) => subjectName(x.subject)).join(", ")}`}
                          </p>
                          {r.postUtme && (
                            <p>
                              <span className="text-muted-foreground">Post-UTME minimum: </span>
                              <span className="font-mono">{r.postUtme.minUtme}</span> ({r.postUtme.cycle}){r.postUtme.firstChoiceOnly && ", first choice only"}
                            </p>
                          )}
                          <ul className="divide-y divide-border">
                            <SourceItem source={r.utme.source} />
                            {r.olevel.source.url !== r.utme.source.url && <SourceItem source={r.olevel.source} />}
                          </ul>
                        </div>
                      ) : (
                        <p className="mt-3 text-muted-foreground">No verified requirement yet. Check JAMB IBASS.</p>
                      )}
                    </details>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
