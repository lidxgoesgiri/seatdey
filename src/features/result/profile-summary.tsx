import Link from "next/link";
import type { Profile } from "@/contracts";
import { subjectName } from "@/lib/catalog";

type Row = { label: string; value: React.ReactNode; step: number };

/** "Check your answers"-style summary with Change links back into /check (PRD §5.5.6, GOV.UK pattern). */
export function ProfileSummary({ profile, course, hash }: { profile: Profile; course: string; hash: string }) {
  const rows: Row[] = [
    { label: "Course", value: course, step: 1 },
    { label: "UTME subjects", value: ["English Language", ...profile.utme.combination.map(subjectName)].join(", "), step: 2 },
    {
      label: "O'level",
      step: 3,
      value: (
        <>
          {profile.olevel.sittings.map((s, i) => (
            <span key={i} className="block">
              {s.exam}:{" "}
              {s.grades.map((g) => (
                <span key={g.subject} className="mr-2 inline-block whitespace-nowrap">
                  {subjectName(g.subject)} <span className="font-mono font-medium">{g.grade}</span>
                </span>
              ))}
            </span>
          ))}
          {profile.olevel.awaiting.length > 0 && <span className="block">Awaiting: {profile.olevel.awaiting.map(subjectName).join(", ")}</span>}
          {!profile.olevel.sittings.length && !profile.olevel.awaiting.length && "Not provided"}
        </>
      ),
    },
    {
      label: "UTME score",
      step: 4,
      value: profile.utme.status === "written" ? <span className="font-mono font-medium tabular-nums">{profile.utme.score}</span> : "Not written yet",
    },
  ];

  return (
    <section aria-labelledby="profile-title" className="rounded-card border bg-card p-5">
      <h2 id="profile-title" className="text-title">
        Your answers
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">What you told us. Change any answer to check again.</p>
      <dl className="mt-3 divide-y divide-border">
        {rows.map((r) => (
          // A <dl> row may only hold <dt>/<dd>, so the Change link sits in a second <dd> placed by the grid.
          <div key={r.label} className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 py-3">
            <dt className="text-xs text-muted-foreground">{r.label}</dt>
            <dd className="col-start-1 mt-1 break-words text-[0.9375rem]">{r.value}</dd>
            <dd className="col-start-2 row-span-2 row-start-1">
              <Link href={`/check?step=${r.step}${hash}`} className="inline-flex min-h-11 items-center rounded-control px-1 text-sm font-medium text-primary underline-offset-4 hover:underline">
                Change<span className="sr-only"> {r.label.toLowerCase()}</span>
              </Link>
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
