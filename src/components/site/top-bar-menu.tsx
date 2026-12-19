"use client";

import { Separator } from "@/components/ui/separator";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";

/** The phone menu sheet, loaded on first use. Its trigger is TopBarNav's Menu button, so focus is handed back to it here. */
export function TopBarMenu({
  id,
  open,
  onOpenChange,
  trigger,
  note,
  children,
}: {
  id: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  trigger: React.RefObject<HTMLButtonElement | null>;
  note: string;
  children: React.ReactNode;
}) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        id={id}
        aria-describedby={undefined}
        onCloseAutoFocus={(e) => {
          e.preventDefault();
          trigger.current?.focus();
        }}
      >
        <SheetHeader>
          <SheetTitle>Menu</SheetTitle>
        </SheetHeader>
        <ul className="-mx-3">{children}</ul>
        <Separator />
        <p className="text-sm text-muted-foreground">{note}</p>
      </SheetContent>
    </Sheet>
  );
}
