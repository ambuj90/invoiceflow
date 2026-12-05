import type { Metadata } from "next";
import { EstimateList } from "@/features/estimates/EstimateList";

export const metadata: Metadata = { title: "Estimates" };

export default function EstimatesPage() {
  return <EstimateList />;
}
