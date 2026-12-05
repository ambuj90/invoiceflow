import type { Metadata } from "next";
import { DocumentEditor } from "@/features/documents/editor/DocumentEditor";

export const metadata: Metadata = { title: "Edit invoice" };

export default async function EditInvoicePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <DocumentEditor kind="invoice" id={id} />;
}
