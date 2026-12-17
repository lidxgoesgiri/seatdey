import type { Metadata } from "next";
import { loadDataset } from "@/data/load";
import { ResultView } from "@/features/result/result-view";

export const metadata: Metadata = { title: "Your check" };

export default function ResultPage() {
  const { dataVersion, national, fields, institutions } = loadDataset();
  return <ResultView data={{ dataVersion, national, fields, institutions }} />;
}
