import type { Metadata } from "next";
import { DocumentEditor } from "@/features/documents/editor/DocumentEditor";

export const metadata: Metadata = { title: "Edit estimate" };

export default async function EditEstimatePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <DocumentEditor kind="estimate" id={id} />;
}
