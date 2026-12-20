import { ChevronDown } from "lucide-react";
import type { Metadata } from "next";
import type { Source } from "@/contracts";
import { loadDataset } from "@/data/load";
import { formatDay } from "@/features/result/copy";
import { StatusBadge } from "@/features/result/status-badge";
import { StatusLegend } from "@/features/result/status-legend";
import { CourseFinder } from "@/features/sources/course-finder";
import {
  MethodList,
  NewTabNote,
  OnThisPage,
  Say,
  SectionHeading,
  SourceMeta,
  SourcesHeader,
  type TextKey,
} from "@/features/sources/sources-text";
import { olevelText, requirementStatus, utmeParts, type RequirementStatus } from "@/lib/catalog";

export const metadata: Metadata = { title: "Sources and coverage" };

function SourceItem({ source }: { source: Source }) {
  return (
    <li className="py-3 first:pt-0 last:pb-0">
      <a href={source.url} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center break-words font-semibold text-primary underline-offset-4 hover:underline">
        {source.edition}
        <NewTabNote />
      </a>
      <SourceMeta
        official={source.kind === "official"}
        read={formatDay(source.accessed)}
        check={source.secondCheck && { edition: source.secondCheck.edition, agrees: source.secondCheck.agrees }}
      />
      <blockquote className="mt-2 rounded-inset bg-background p-3 text-sm italic">“{source.quote}”</blockquote>
    </li>
  );
}

export default function SourcesPage() {
  const data = loadDataset();
  const national = [...data.national].sort((a, b) => b.cycle - a.cycle)[0];
  const courses = data.institutions.flatMap((i) =>
    i.programmes.map((p) => ({ id: p.id, name: p.name, institution: i.shortName, institutionName: i.name, status: requirementStatus(p.requirement) })),
  );
  const count = (status: RequirementStatus) => courses.filter((c) => c.status === status).length;
  const withRequirements = courses.length - count("Can't tell");
  const nationalScores: [TextKey, number][] = national
    ? [
        ["degree", national.minUtme.degree],
        ["nursingCollege", national.minUtme.nursingCollege],
        ["nationalDiploma", national.minUtme.nd],
      ]
    : [];

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:py-16">
      <SourcesHeader courses={withRequirements} institutions={data.institutions.length} />

      <div className="mt-10 lg:mt-14 lg:grid lg:grid-cols-12 lg:gap-x-10">
        <OnThisPage institutions={data.institutions.map((i) => ({ id: i.id, shortName: i.shortName }))} />

        <div className="min-w-0 lg:col-span-9">
          <CourseFinder courses={courses} />

          <section id="method" aria-labelledby="method-title" className="mt-12 scroll-mt-24">
            <SectionHeading id="method-title" k="methodTitle" className="text-title" />
            {/* The method on the left, the label legend beside it from md, so neither runs a long line or leaves the right empty. */}
            <div className="mt-4 grid gap-8 md:grid-cols-5 md:gap-10">
              <div className="max-w-[65ch] md:col-span-3">
                <MethodList
                  verified={count("Verified")}
                  total={withRequirements}
                  oneSource={count("One source")}
                  disagree={count("Sources disagree")}
                  dataVersion={data.dataVersion}
                />
              </div>
              <div className="md:col-span-2">
                <h3 className="text-subheading">
                  <Say k="labelsTitle" />
                </h3>
                <StatusLegend className="mt-3 md:grid-cols-1" />
              </div>
            </div>
          </section>

          {national && (
            <section id="national" aria-labelledby="national-title" className="mt-12 scroll-mt-24 rounded-card border bg-card p-5 sm:p-6">
              <SectionHeading id="national-title" k="nationalTitle" vars={{ cycle: national.cycle }} className="text-title" />
              <div className="mt-4 grid gap-6 md:grid-cols-2 md:gap-8">
                {/* Phones: one row per score, label beside the number; from sm the three scores sit side by side. */}
                <dl className="grid content-start gap-3 sm:grid-cols-3">
                  {nationalScores.map(([k, value]) => (
                    <div key={k} className="flex items-baseline justify-between gap-3 rounded-inset bg-background p-3 sm:block">
                      <dt className="text-sm text-muted-foreground">
                        <Say k={k} />
                      </dt>
                      <dd className="font-mono text-2xl tabular-nums sm:mt-1">{value}</dd>
                    </div>
                  ))}
                  <div className="rounded-inset bg-background p-3 sm:col-span-3">
                    <dt className="text-sm text-muted-foreground">
                      <Say k="minAge" />
                    </dt>
                    <dd className="mt-1">{national.minAge}</dd>
                  </div>
                </dl>
                <ul>
                  <SourceItem source={national.source} />
                </ul>
              </div>
            </section>
          )}

          {data.institutions.map((inst) => (
            <section key={inst.id} id={inst.id} aria-labelledby={`${inst.id}-title`} className="mt-6 scroll-mt-24 rounded-card border bg-card p-5 sm:p-6">
              <SectionHeading id={`${inst.id}-title`} text={inst.name} className="text-title" />
              <ul className="mt-4 divide-y divide-border">
                {inst.programmes.map((p) => {
                  const r = p.requirement;
                  const status = requirementStatus(r);
                  return (
                    // Focusable so a "Find a course" link moves focus here, not only the scroll position; the finder opens its <details>.
                    <li key={p.id} id={p.id} tabIndex={-1} className="scroll-mt-24 py-2 first:pt-0 last:pb-0">
                      <details className="group">
                        <summary className="flex min-h-11 cursor-pointer list-none items-center gap-3 [&::-webkit-details-marker]:hidden">
                          <h3 className="min-w-0 flex-1 font-semibold">{p.name}</h3>
                          <StatusBadge status={status} />
                          <ChevronDown aria-hidden className="size-4 shrink-0 text-muted-foreground transition-transform duration-(--dur-fast) ease-out group-open:rotate-180" />
                        </summary>
                        {r ? (
                          // What the course asks for on the left, where it is written on the right (from md), each at a readable width.
                          <div className="mt-2 grid gap-x-8 gap-y-4 pb-3 text-[0.9375rem] md:grid-cols-2">
                            <dl className="space-y-3">
                              <div>
                                <dt className="text-sm text-muted-foreground">
                                  <Say k="utme" vars={{ cycle: r.cycle }} />
                                </dt>
                                <dd>{utmeParts(r.utme).join(" + ")}</dd>
                              </div>
                              <div>
                                <dt className="text-sm text-muted-foreground">
                                  <Say k="olevel" />
                                </dt>
                                <dd>{olevelText(r.olevel)}</dd>
                              </div>
                              {r.postUtme && (
                                <div>
                                  <dt className="text-sm text-muted-foreground">
                                    <Say k="postUtme" />
                                  </dt>
                                  <dd>
                                    <Say
                                      k={r.postUtme.firstChoiceOnly ? "postUtmeFirstChoice" : "postUtmeScore"}
                                      vars={{ score: <span className="font-mono">{r.postUtme.minUtme}</span>, cycle: r.postUtme.cycle }}
                                    />
                                  </dd>
                                </div>
                              )}
                            </dl>
                            <ul className="divide-y divide-border">
                              <SourceItem source={r.utme.source} />
                              {r.olevel.source.url !== r.utme.source.url && <SourceItem source={r.olevel.source} />}
                            </ul>
                          </div>
                        ) : (
                          <p className="mt-2 pb-3 text-muted-foreground">
                            <Say k="noRequirement" />
                          </p>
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
    </div>
  );
}
