import type { Metadata } from "next";
import { loadDataset } from "@/data/load";
import { CheckFlow } from "@/features/check/check-flow";

export const metadata: Metadata = { title: "Check my course" };

export default function CheckPage() {
  const { dataVersion, national, fields, institutions } = loadDataset();
  // The flow first paints a short skeleton; a full-height box keeps the footer below the fold so it doesn't jump (CLS).
  return (
    <div className="min-h-screen">
      <CheckFlow data={{ dataVersion, national, fields, institutions }} />
    </div>
  );
}
