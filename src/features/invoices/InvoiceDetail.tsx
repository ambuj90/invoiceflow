"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import useSWR from "swr";
import { ArrowLeft, Ban, Copy, Download, Link2, Pencil, Printer, MessageCircle, RotateCcw, Send, Trash2, Wallet } from "lucide-react";
import { api, ClientError, fetcher } from "@/lib/client/api";
import type { FullDocument, PaymentRow, SettingsResponse } from "@/lib/client/types";
import { buildDocumentView, formatDate } from "@/lib/document-view";
import { formatMoney } from "@/lib/currency";
import { PAYMENT_METHOD_LABELS } from "@/lib/status";
import { relativeDays } from "@/lib/dates";
import { Button, ButtonLink } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/badge";
import { ActionMenu } from "@/components/ui/menu";
import { Modal } from "@/components/ui/overlay";
import { Panel, Skeleton } from "@/components/ui/misc";
import { useUi } from "@/components/ui/toast";
import { DocumentPreview } from "@/features/documents/DocumentPreview";
import { FitPreview } from "@/features/documents/editor/FitPreview";
import { ActivityList } from "@/features/documents/ActivityList";
import { docToSource } from "@/features/documents/toSource";
import { PaymentForm } from "@/features/payments/PaymentForm";
import { useInvoiceActions } from "./useInvoiceActions";
import { KeepDemoBill } from "./KeepDemoBill";

export function InvoiceDetail({ id }: { id: string }) {
  const router = useRouter();
  const { toast, confirm } = useUi();
  const { data: inv, error, mutate } = useSWR<FullDocument>(`/api/invoices/${id}`, fetcher);
  const { data: settings } = useSWR<SettingsResponse>("/api/settings", fetcher);
  const actions = useInvoiceActions(() => mutate());
  const [paymentOpen, setPaymentOpen] = useState(false);
  const [editingPayment, setEditingPayment] = useState<PaymentRow | null>(null);

  if (error) {
    return (
      <div className="rounded-panel border border-late/30 bg-late-soft p-6 text-sm text-late">
        {error instanceof ClientError && error.status === 404 ? "This invoice doesn't exist or was deleted." : "Couldn't load this invoice."}{" "}
        <Link href="/invoices" className="font-semibold underline">
          Back to invoices
        </Link>
      </div>
    );
  }
  if (!inv || !settings) {
    return (
      <div className="space-y-4" role="status" aria-label="Loading invoice">
        <Skeleton className="h-9 w-64" />
        <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
          <Skeleton className="aspect-[1/1.41] w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      </div>
    );
  }

  const view = buildDocumentView(docToSource(inv, "invoice", settings.business.logo));
  const total = inv.totals.grandTotal;
  const paid = inv.amountPaid ?? 0;
  const due = inv.amountDue ?? 0;
  const pct = total > 0 ? Math.min(100, (paid / total) * 100) : 0;
  const canPay = inv.status !== "draft" && inv.status !== "cancelled" && due > 0;
  const shareUrl = inv.shareToken ? `${typeof window !== "undefined" ? window.location.origin : ""}/i/${inv.shareToken}` : "";

  async function removePayment(p: PaymentRow) {
    const ok = await confirm({
      title: "Remove this payment?",
      message: `${formatMoney(p.amount, inv!.currency)} received on ${formatDate(p.date)} will be removed and the balance updated.`,
      confirmLabel: "Remove payment",
      danger: true,
    });
    if (!ok) return;
    try {
      await api(`/api/payments/${p.id}`, { method: "DELETE" });
      toast("Payment removed");
      mutate();
    } catch (err) {
      toast(err instanceof ClientError ? err.message : "Couldn't remove the payment", "error");
    }
  }

  return (
    <div>
      <Link href="/invoices" className="mb-2 inline-flex items-center gap-1 text-sm text-ink-soft hover:text-ink">
        <ArrowLeft className="size-4" /> Invoices
      </Link>
      <div className="mb-6 flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-semibold sm:text-[1.75rem]">{inv.number}</h1>
            <StatusBadge status={inv.status} />
          </div>
          <p className="mt-1 text-sm text-ink-soft">
            <Link href={`/customers/${inv.customerId}`} className="font-medium text-ink hover:underline">
              {inv.billTo.name}
            </Link>{" "}
            · issued {formatDate(inv.issueDate)} · due {formatDate(inv.dueDate ?? "")}
            {due > 0 && inv.status !== "draft" && inv.status !== "cancelled" && ` (${relativeDays(inv.dueDate ?? "")})`}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {canPay && (
            <Button onClick={() => setPaymentOpen(true)} icon={<Wallet className="size-4" />}>
              Record payment
            </Button>
          )}
          {inv.status !== "cancelled" && (
            <Button variant={canPay ? "secondary" : "primary"} onClick={() => actions.send(inv)} icon={<Send className="size-4" />}>
              {inv.status === "draft" ? "Send" : "Send again"}
            </Button>
          )}
          {inv.status !== "cancelled" && (
            <Button variant="secondary" onClick={() => actions.whatsapp(inv)} icon={<MessageCircle className="size-4" />}>
              WhatsApp
            </Button>
          )}
          <ButtonLink variant="secondary" href={`/invoices/${inv.id}/edit`} icon={<Pencil className="size-4" />}>
            Edit
          </ButtonLink>
          <Button variant="secondary" onClick={() => actions.download(inv)} icon={<Download className="size-4" />}>
            PDF
          </Button>
          <ActionMenu
            label="More invoice actions"
            trigger={<span className="inline-flex h-10 items-center rounded-field border border-line-strong bg-white px-3 text-sm font-semibold hover:bg-paper">More</span>}
            items={[
              { label: "Print", icon: Printer, onSelect: () => actions.print(inv) },
              { label: "Copy share link", icon: Link2, onSelect: () => actions.copyLink(inv), hidden: inv.status === "draft" || inv.status === "cancelled" },
              { label: "Duplicate", icon: Copy, onSelect: () => actions.duplicate(inv) },
              { label: "Mark as sent", icon: Send, onSelect: () => actions.setStatus(inv, "sent"), hidden: inv.status !== "draft" },
              { label: "Move back to draft", icon: RotateCcw, onSelect: () => actions.setStatus(inv, "draft"), hidden: inv.status === "draft" || paid > 0 },
              { label: "Reopen invoice", icon: RotateCcw, onSelect: () => actions.setStatus(inv, "sent"), hidden: inv.status !== "cancelled" },
              { label: "Cancel invoice", icon: Ban, onSelect: () => actions.setStatus(inv, "cancelled"), hidden: inv.status === "cancelled" || inv.status === "paid" },
              { label: "Delete", icon: Trash2, danger: true, onSelect: () => actions.remove(inv, () => router.push("/invoices")) },
            ]}
          />
        </div>
      </div>

      <KeepDemoBill inv={inv} />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="rounded-panel bg-[#e9ecf1] p-3 sm:p-6">
          <FitPreview>
            <DocumentPreview view={view} />
          </FitPreview>
        </div>

        <aside className="space-y-4">
          <Panel className="p-5">
            <p className="text-sm text-ink-soft">Balance due</p>
            <p className="num font-display text-3xl font-semibold">{formatMoney(due, inv.currency)}</p>
            <div className="mt-4 h-2 overflow-hidden rounded-full bg-paper" role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100} aria-label="Amount paid">
              <div className="h-full rounded-full bg-brand-500" style={{ width: `${pct}%` }} />
            </div>
            <dl className="mt-3 grid grid-cols-2 gap-2 text-sm">
              <div>
                <dt className="text-xs text-ink-faint">Invoice total</dt>
                <dd className="num font-semibold">{formatMoney(total, inv.currency)}</dd>
              </div>
              <div>
                <dt className="text-xs text-ink-faint">Paid so far</dt>
                <dd className="num font-semibold text-brand-600">{formatMoney(paid, inv.currency)}</dd>
              </div>
            </dl>
            {inv.status === "draft" && <p className="mt-4 rounded-field bg-paper px-3 py-2 text-xs text-ink-soft">This is a draft. Send it or mark it as sent before recording payments.</p>}
          </Panel>

          <Panel className="p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-base font-semibold">Payments</h2>
              {canPay && (
                <button onClick={() => setPaymentOpen(true)} className="text-sm font-semibold text-brand-600 hover:underline">
                  Add
                </button>
              )}
            </div>
            {!inv.payments?.length ? (
              <p className="text-sm text-ink-faint">No payments recorded.</p>
            ) : (
              <ul className="divide-y divide-line">
                {inv.payments.map((p) => (
                  <li key={p.id} className="flex items-center gap-3 py-2.5">
                    <div className="min-w-0 flex-1">
                      <p className="num text-sm font-semibold">{formatMoney(p.amount, inv.currency)}</p>
                      <p className="truncate text-xs text-ink-faint">
                        {formatDate(p.date)} · {PAYMENT_METHOD_LABELS[p.method]}
                        {p.reference ? ` · ${p.reference}` : ""}
                      </p>
                    </div>
                    <ActionMenu
                      label="Payment actions"
                      items={[
                        { label: "Edit payment", icon: Pencil, onSelect: () => setEditingPayment(p) },
                        { label: "Remove", icon: Trash2, danger: true, onSelect: () => removePayment(p) },
                      ]}
                    />
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          {shareUrl && (
            <Panel className="p-5">
              <h2 className="text-base font-semibold">Share link</h2>
              <p className="mt-1 text-xs text-ink-soft">Anyone with this link can view and download the invoice.</p>
              <div className="mt-3 flex gap-2">
                <input readOnly value={shareUrl} aria-label="Share link" className="h-9 min-w-0 flex-1 rounded-field border border-line bg-paper px-2.5 text-xs text-ink-soft" onFocus={(e) => e.target.select()} />
                <Button size="sm" variant="secondary" className="h-9" onClick={() => actions.copyLink(inv)}>
                  Copy
                </Button>
              </div>
              {inv.viewedAt && <p className="mt-2 text-xs text-ink-faint">Customer opened it on {formatDate(inv.viewedAt)}</p>}
            </Panel>
          )}

          <Panel className="p-5">
            <h2 className="mb-3 text-base font-semibold">History</h2>
            <ActivityList entityId={inv.id} />
          </Panel>
        </aside>
      </div>

      <Modal open={paymentOpen || !!editingPayment} onClose={() => (setPaymentOpen(false), setEditingPayment(null))} title={editingPayment ? "Edit payment" : "Record a payment"}>
        <PaymentForm
          invoiceId={inv.id}
          invoiceNumber={inv.number}
          currency={inv.currency}
          amountDue={editingPayment ? due + editingPayment.amount : due}
          payment={editingPayment}
          onCancel={() => (setPaymentOpen(false), setEditingPayment(null))}
          onDone={() => {
            setPaymentOpen(false);
            setEditingPayment(null);
            mutate();
          }}
        />
      </Modal>
    </div>
  );
}
