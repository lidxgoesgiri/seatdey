import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-[680px] px-4 py-16 text-center">
      <h1 className="text-title">We can&apos;t find that page.</h1>
      <p className="mt-2 text-muted-foreground">The link may be old or mistyped.</p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Button asChild size="touch" className="px-5">
          <Link href="/check">Check my course</Link>
        </Button>
        <Button asChild size="touch" variant="outline" className="px-5">
          <Link href="/">Home</Link>
        </Button>
      </div>
    </div>
  );
}
