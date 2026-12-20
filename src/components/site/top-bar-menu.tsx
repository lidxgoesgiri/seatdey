"use client";

import { useApp } from "@/components/providers";
import { Separator } from "@/components/ui/separator";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";

/** The phone menu sheet, loaded on first use. Its trigger is TopBarNav's Menu button, so focus is handed back to it here. */
export function TopBarMenu({
  id,
  open,
  onOpenChange,
  trigger,
  footer,
  children,
}: {
  id: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  trigger: React.RefObject<HTMLButtonElement | null>;
  footer: React.ReactNode;
  children: React.ReactNode;
}) {
  const { t } = useApp();
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        id={id}
        aria-describedby={undefined}
        closeLabel={t.common.close}
        onCloseAutoFocus={(e) => {
          e.preventDefault();
          trigger.current?.focus();
        }}
      >
        <SheetHeader>
          <SheetTitle>{t.common.header.menu}</SheetTitle>
        </SheetHeader>
        <ul className="-mx-3">{children}</ul>
        <Separator />
        {footer}
      </SheetContent>
    </Sheet>
  );
}
