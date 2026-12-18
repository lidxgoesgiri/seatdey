"use client";

import { Drawer, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle } from "@/components/ui/drawer";

/** The phone bottom sheet for GradePicker, in its own chunk: vaul only loads once grades are being entered (PRD §6.8). */
export function GradeSheet({
  open,
  onOpenChange,
  name,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  name: string;
  children: React.ReactNode;
}) {
  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent>
        <DrawerHeader className="text-left">
          <DrawerTitle className="text-subheading">{name}</DrawerTitle>
          <DrawerDescription>Pick your grade, or &ldquo;Awaiting result&rdquo; if it isn&apos;t out yet.</DrawerDescription>
        </DrawerHeader>
        <div className="px-4 pb-[max(1.25rem,env(safe-area-inset-bottom))]">{children}</div>
      </DrawerContent>
    </Drawer>
  );
}
