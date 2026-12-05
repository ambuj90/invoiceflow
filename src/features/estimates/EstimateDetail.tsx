"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import useSWR from "swr";
import { ArrowLeft, Check, Download, FileOutput, Pencil, Printer, Send, Trash2, X } from "lucide-react";
import { api, ClientError, fetcher, openPdf } from "@/lib/client/api";
import type { FullDocument, SettingsResponse } from "@/lib/client/types";
import { buildDocumentView, formatDate } from "@/lib/document-view";
import { formatMoney } from "@/lib/currency";
import { Button, ButtonLink } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/badge";
import { ActionMenu } from "@/components/ui/menu";
import { Panel, Skeleton } from "@/components/ui/misc";
import { useUi } from "@/components/ui/toast";
import { DocumentPreview } from "@/features/documents/DocumentPreview";
import { FitPreview } from "@/features/documents/editor/FitPreview";
import { ActivityList } from "@/features/documents/ActivityList";
import { docToSource } from "@/features/documents/toSource";
import { useState } from "react";

export function EstimateDetail({ id }: { id: string }) {
  const router = useRouter();
  const { toast, confirm } = useUi();
  const { data: est, error, mutate } = useSWR<FullDocument>(`/api/estimates/${id}`, fetcher);
  const { data: settings } = useSWR<SettingsResponse>("/api/settings", fetcher);
  const [converting, setConverting] = useState(false);

  if (error) {
    return (
      <div className="rounded-panel border border-late/30 bg-late-soft p-6 text-sm text-late">
        {error instanceof ClientError && error.status === 404 ? "This estimate doesn't exist or was deleted." : "Couldn't load this estimate."}{" "}
        <Link href="/estimates" className="font-semibold underline">
          Back to estimates
        </Link>
      </div>
    );
  }
  if (!est || !settings) return <Skeleton className="aspect-[1/1.41] w-full max-w-3xl" />;

  const fail = (err: unknown, msg: string) => toast(err instanceof ClientError ? err.message : msg, "error");
  const converted = est.status === "converted";

  async function setStatus(status: "sent" | "accepted" | "rejected" | "draft") {
    try {
      await api(`/api/estimates/${id}/status`, { method: "PATCH", body: { status } });
      toast(`Marked as ${status === "rejected" ? "declined" : status}`);
      mutate();
    } catch (err) {
      fail(err, "Couldn't update the status");
    }
  }

  async function convert() {
    const ok = await confirm({
      title: `Convert ${est!.number} to an invoice?`,
      message: "A draft invoice is created with the same customer, items and totals. The estimate is then locked.",
      confirmLabel: "Create invoice",
    });
    if (!ok) return;
    setConverting(true);
    try {
      const inv = await api<{ id: string; number: string }>(`/api/estimates/${id}/convert`, { method: "POST" });
      toast(`Invoice ${inv.number} created from ${est!.number}`);
      router.push(`/invoices/${inv.id}`);
    } catch (err) {
      fail(err, "Couldn't convert the estimate");
      setConverting(false);
    }
  }

  async function remove() {
    const ok = await confirm({ title: `Delete ${est!.number}?`, message: "The estimate and its items will be removed. This can't be undone.", confirmLabel: "Delete estimate", danger: true });
    if (!ok) return;
    try {
      await api(`/api/estimates/${id}`, { method: "DELETE" });
      toast(`${est!.number} deleted`);
      router.push("/estimates");
    } catch (err) {
      fail(err, "Couldn't delete the estimate");
    }
  }

  const view = buildDocumentView(docToSource(est, "estimate", settings.business.logo));

  return (
    <div>
      <Link href="/estimates" className="mb-2 inline-flex items-center gap-1 text-sm text-ink-soft hover:text-ink">
        <ArrowLeft className="size-4" /> Estimates
      </Link>
      <div className="mb-6 flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-semibold sm:text-[1.75rem]">{est.number}</h1>
            <StatusBadge status={est.status} />
          </div>
          <p className="mt-1 text-sm text-ink-soft">
            <Link href={`/customers/${est.customerId}`} className="font-medium text-ink hover:underline">
              {est.billTo.name}
            </Link>{" "}
            · {formatMoney(est.totals.grandTotal, est.currency)} · valid until {formatDate(est.expiryDate ?? "")}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {converted && est.convertedInvoice ? (
            <ButtonLink href={`/invoices/${est.convertedInvoice}`} icon={<FileOutput className="size-4" />}>
              Open the invoice
            </ButtonLink>
          ) : (
            <Button onClick={convert} loading={converting} icon={<FileOutput className="size-4" />}>
              Convert to invoice
            </Button>
          )}
          {!converted && (
            <ButtonLink variant="secondary" href={`/estimates/${id}/edit`} icon={<Pencil className="size-4" />}>
              Edit
            </ButtonLink>
          )}
          <Button variant="secondary" onClick={() => openPdf(`/api/estimates/${id}/pdf`, "download", `${est.number}.pdf`)} icon={<Download className="size-4" />}>
            PDF
          </Button>
          <ActionMenu
            label="More estimate actions"
            trigger={<span className="inline-flex h-10 items-center rounded-field border border-line-strong bg-white px-3 text-sm font-semibold hover:bg-paper">More</span>}
            items={[
              { label: "Print", icon: Printer, onSelect: () => openPdf(`/api/estimates/${id}/pdf`, "print").catch((e) => fail(e, "Couldn't print")) },
              { label: "Mark as sent", icon: Send, onSelect: () => setStatus("sent"), hidden: converted || est.status === "sent" },
              { label: "Mark as accepted", icon: Check, onSelect: () => setStatus("accepted"), hidden: converted || est.status === "accepted" },
              { label: "Mark as declined", icon: X, onSelect: () => setStatus("rejected"), hidden: converted || est.status === "rejected" },
              { label: "Delete", icon: Trash2, danger: true, onSelect: remove },
            ]}
          />
        </div>
      </div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="rounded-panel bg-[#e9ecf1] p-3 sm:p-6">
          <FitPreview>
            <DocumentPreview view={view} />
          </FitPreview>
        </div>
        <aside>
          <Panel className="p-5">
            <h2 className="mb-3 text-base font-semibold">History</h2>
            <ActivityList entityId={est.id} />
          </Panel>
        </aside>
      </div>
    </div>
  );
}
