import type { Metadata } from "next";
import { loadDataset } from "@/data/load";
import { ResultView } from "@/features/result/result-view";

export const metadata: Metadata = { title: "Your check" };

export default function ResultPage() {
  const { dataVersion, national, fields, institutions } = loadDataset();
  // Same as /check: the skeleton is short, so reserve a screen of height and the footer doesn't jump (CLS).
  return (
    <div className="min-h-screen">
      <ResultView data={{ dataVersion, national, fields, institutions }} />
    </div>
  );
}
