import type { Metadata } from "next";
import { loadDataset } from "@/data/load";
import { CheckFlow } from "@/features/check/check-flow";

export const metadata: Metadata = { title: "Check my course" };

export default function CheckPage() {
  const { dataVersion, national, fields, institutions } = loadDataset();
  return <CheckFlow data={{ dataVersion, national, fields, institutions }} />;
}
