import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-[680px] px-4 py-16 text-center">
      <h1 className="text-title">We can&apos;t find that page.</h1>
      <p className="mt-2 text-muted-foreground">The link may be old or mistyped.</p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Link href="/check" className="inline-flex min-h-11 items-center rounded-lg bg-primary px-5 font-semibold text-primary-foreground hover:bg-primary-hover">
          Check my course
        </Link>
        <Link href="/" className="inline-flex min-h-11 items-center rounded-lg border border-input bg-card px-5 font-semibold hover:bg-accent">
          Home
        </Link>
      </div>
    </div>
  );
}
