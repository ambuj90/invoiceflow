"use client";

import { use } from "react";
import useSWR from "swr";
import { Download, Printer } from "lucide-react";
import { fetcher, openPdf } from "@/lib/client/api";
import type { FullDocument } from "@/lib/client/types";
import { buildDocumentView } from "@/lib/document-view";
import { formatMoney } from "@/lib/currency";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/misc";
import { StatusBadge } from "@/components/ui/badge";
import { LogoMark } from "@/components/brand/Logo";
import { DocumentPreview } from "@/features/documents/DocumentPreview";
import { FitPreview } from "@/features/documents/editor/FitPreview";
import { docToSource } from "@/features/documents/toSource";

/** Public, read-only invoice page reached through a share link. */
export default function SharedInvoicePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params);
  const { data, error } = useSWR<FullDocument & { logo: string }>(`/api/public/invoices/${token}`, fetcher, { revalidateOnFocus: false });

  if (error) {
    return (
      <main className="grid min-h-dvh place-items-center px-6 text-center">
        <div>
          <h1 className="text-2xl font-semibold">This invoice link isn&apos;t available</h1>
          <p className="mt-2 text-ink-soft">It may have been withdrawn. Ask the sender for a new link.</p>
        </div>
      </main>
    );
  }

  const pdf = `/api/public/invoices/${token}/pdf`;
  return (
    <main className="min-h-dvh bg-[#e9ecf1] pb-16">
      <div className="sticky top-0 z-10 border-b border-line bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-[860px] flex-wrap items-center justify-between gap-3 px-4 py-3">
          {data ? (
            <div className="flex items-center gap-3">
              <div>
                <p className="text-sm font-semibold">
                  {data.number} from {data.from.name}
                </p>
                <p className="num text-xs text-ink-soft">
                  {(data.amountDue ?? 0) > 0 ? `${formatMoney(data.amountDue ?? 0, data.currency)} due` : "Paid in full"}
                </p>
              </div>
              <StatusBadge status={data.status} />
            </div>
          ) : (
            <Skeleton className="h-9 w-48" />
          )}
          <div className="flex gap-2">
            <Button variant="secondary" size="sm" icon={<Printer className="size-4" />} onClick={() => openPdf(pdf, "print")} disabled={!data}>
              Print
            </Button>
            <Button size="sm" icon={<Download className="size-4" />} onClick={() => openPdf(pdf, "download", `${data?.number ?? "invoice"}.pdf`)} disabled={!data}>
              Download PDF
            </Button>
          </div>
        </div>
      </div>
      <div className="mx-auto max-w-[860px] px-3 pt-6 sm:px-6">
        {data ? (
          <FitPreview>
            <DocumentPreview view={buildDocumentView(docToSource(data, "invoice", data.logo))} />
          </FitPreview>
        ) : (
          <Skeleton className="aspect-[1/1.41] w-full" />
        )}
        <p className="mt-6 flex items-center justify-center gap-2 text-xs text-ink-faint">
          <LogoMark className="size-4" /> Sent with InvoiceFlow
        </p>
      </div>
    </main>
  );
}
