import type { Metadata } from "next";
import { DocumentEditor } from "@/features/documents/editor/DocumentEditor";

export const metadata: Metadata = { title: "New invoice" };

export default async function NewInvoicePage({ searchParams }: { searchParams: Promise<{ customer?: string }> }) {
  const { customer } = await searchParams;
  return <DocumentEditor kind="invoice" initialCustomerId={customer} />;
}
