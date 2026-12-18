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
                  {subjectName(g.subject)} <span className="font-mono font-semibold">{g.grade}</span>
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
      value: profile.utme.status === "written" ? <span className="font-mono font-semibold">{profile.utme.score}</span> : "Not written yet",
    },
  ];

  return (
    <section aria-labelledby="profile-title" className="rounded-xl border border-border bg-card p-4">
      <h2 id="profile-title" className="text-subheading">
        Your answers
      </h2>
      <dl className="mt-2 divide-y divide-border">
        {rows.map((r) => (
          // A <dl> row may only hold <dt>/<dd>, so the Change link sits in a second <dd> placed by the grid.
          <div key={r.label} className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 py-3">
            <dt className="text-sm text-muted-foreground">{r.label}</dt>
            <dd className="col-start-1 mt-0.5 break-words text-[0.9375rem]">{r.value}</dd>
            <dd className="col-start-2 row-span-2 row-start-1">
              <Link href={`/check?step=${r.step}${hash}`} className="inline-flex min-h-11 items-center rounded-md px-1 text-sm font-semibold text-primary underline-offset-4 hover:underline">
                Change<span className="sr-only"> {r.label.toLowerCase()}</span>
              </Link>
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
