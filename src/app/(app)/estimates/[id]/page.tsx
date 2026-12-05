import type { Metadata } from "next";
import { EstimateDetail } from "@/features/estimates/EstimateDetail";

export const metadata: Metadata = { title: "Estimate" };

export default async function EstimatePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <EstimateDetail id={id} />;
}
