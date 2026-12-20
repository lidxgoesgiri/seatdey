"use client";

import { useApp } from "@/components/providers";
import { Drawer, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle } from "@/components/ui/drawer";

/** The phone bottom sheet for GradePicker, in its own chunk: vaul only loads on /check, on phones (PRD §6.8). */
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
  const { t } = useApp();
  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle className="text-title font-normal">{name}</DrawerTitle>
          <DrawerDescription>{t.check.grade.sheetHint}</DrawerDescription>
        </DrawerHeader>
        <div className="px-4 pb-[max(1.25rem,env(safe-area-inset-bottom))]">{children}</div>
      </DrawerContent>
    </Drawer>
  );
}
