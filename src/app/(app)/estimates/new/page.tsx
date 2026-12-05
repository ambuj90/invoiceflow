import type { Metadata } from "next";
import { DocumentEditor } from "@/features/documents/editor/DocumentEditor";

export const metadata: Metadata = { title: "New estimate" };

export default async function NewEstimatePage({ searchParams }: { searchParams: Promise<{ customer?: string }> }) {
  const { customer } = await searchParams;
  return <DocumentEditor kind="estimate" initialCustomerId={customer} />;
}
