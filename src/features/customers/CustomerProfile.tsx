"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import useSWR from "swr";
import { ArrowLeft, FileSignature, FileText, Mail, MapPin, Pencil, Phone, Plus, Receipt, Trash2 } from "lucide-react";
import { api, ClientError, fetcher } from "@/lib/client/api";
import type { CustomerRow, InvoiceListRow, EstimateListRow, PaymentRow, SettingsResponse } from "@/lib/client/types";
import { formatMoney } from "@/lib/currency";
import { formatDate, taxIdLine } from "@/lib/document-view";
import { PAYMENT_METHOD_LABELS } from "@/lib/status";
import { Button, ButtonLink } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/badge";
import { Drawer } from "@/components/ui/overlay";
import { Panel, Segmented, Skeleton } from "@/components/ui/misc";
import { useUi } from "@/components/ui/toast";
import { CustomerForm } from "./CustomerForm";

interface Profile {
  customer: CustomerRow;
  stats: { invoices: number; billed: number; paid: number; outstanding: number; lastInvoice: string | null };
  invoices: InvoiceListRow[];
  estimates: EstimateListRow[];
  payments: PaymentRow[];
}

export function CustomerProfile({ id }: { id: string }) {
  const router = useRouter();
  const { toast, confirm } = useUi();
  const { data, error, mutate } = useSWR<Profile>(`/api/customers/${id}`, fetcher);
  const { data: settings } = useSWR<SettingsResponse>("/api/settings", fetcher);
  const [editing, setEditing] = useState(false);
  const [tab, setTab] = useState<"invoices" | "payments" | "estimates">("invoices");

  if (error) {
    return (
      <div className="rounded-panel border border-late/30 bg-late-soft p-6 text-sm text-late">
        This customer doesn&apos;t exist or was deleted.{" "}
        <Link href="/customers" className="font-semibold underline">
          Back to customers
        </Link>
      </div>
    );
  }
  if (!data) return <Skeleton className="h-72 w-full" />;
  const { customer: c, stats } = data;
  const currency = settings?.settings.defaultCurrency ?? "INR";

  async function remove() {
    const ok = await confirm({ title: `Delete ${c.name}?`, message: "Their contact details will be removed. Customers with invoices or estimates can't be deleted.", confirmLabel: "Delete customer", danger: true });
    if (!ok) return;
    try {
      await api(`/api/customers/${id}`, { method: "DELETE" });
      toast(`${c.name} deleted`);
      router.push("/customers");
    } catch (err) {
      toast(err instanceof ClientError ? err.message : "Couldn't delete the customer", "error");
    }
  }

  return (
    <div>
      <Link href="/customers" className="mb-2 inline-flex items-center gap-1 text-sm text-ink-soft hover:text-ink">
        <ArrowLeft className="size-4" /> Customers
      </Link>
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold sm:text-[1.75rem]">{c.name}</h1>
          {c.company && <p className="text-sm text-ink-soft">{c.company}</p>}
        </div>
        <div className="flex flex-wrap gap-2">
          <ButtonLink href={`/invoices/new?customer=${id}`} icon={<Plus className="size-4" />}>
            New invoice
          </ButtonLink>
          <ButtonLink variant="secondary" href={`/estimates/new?customer=${id}`} icon={<FileSignature className="size-4" />}>
            New estimate
          </ButtonLink>
          <Button variant="secondary" onClick={() => setEditing(true)} icon={<Pencil className="size-4" />}>
            Edit
          </Button>
          <Button variant="danger-ghost" onClick={remove} icon={<Trash2 className="size-4" />}>
            Delete
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[320px_minmax(0,1fr)]">
        <div className="space-y-4">
          <Panel className="p-5">
            <p className="text-sm text-ink-soft">Owed to you</p>
            <p className={`num font-display text-3xl font-semibold ${stats.outstanding > 0 ? "text-due" : ""}`}>{formatMoney(stats.outstanding, currency)}</p>
            <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
              <div>
                <dt className="text-xs text-ink-faint">Total billed</dt>
                <dd className="num font-semibold">{formatMoney(stats.billed, currency)}</dd>
              </div>
              <div>
                <dt className="text-xs text-ink-faint">Received</dt>
                <dd className="num font-semibold text-brand-600">{formatMoney(stats.paid, currency)}</dd>
              </div>
              <div>
                <dt className="text-xs text-ink-faint">Invoices</dt>
                <dd className="num font-semibold">{stats.invoices}</dd>
              </div>
              <div>
                <dt className="text-xs text-ink-faint">Last invoice</dt>
                <dd className="num font-semibold">{stats.lastInvoice ? formatDate(stats.lastInvoice) : "—"}</dd>
              </div>
            </dl>
          </Panel>
          <Panel className="space-y-3 p-5 text-sm">
            {c.email && (
              <p className="flex gap-2.5">
                <Mail className="mt-0.5 size-4 shrink-0 text-ink-faint" />
                <a href={`mailto:${c.email}`} className="break-all hover:underline">
                  {c.email}
                </a>
              </p>
            )}
            {c.phone && (
              <p className="flex gap-2.5">
                <Phone className="mt-0.5 size-4 shrink-0 text-ink-faint" />
                <a href={`tel:${c.phone}`} className="hover:underline">
                  {c.phone}
                </a>
              </p>
            )}
            {c.billingAddress && (
              <p className="flex gap-2.5 whitespace-pre-line">
                <MapPin className="mt-0.5 size-4 shrink-0 text-ink-faint" />
                {c.billingAddress}
              </p>
            )}
            {c.shippingAddress && c.shippingAddress !== c.billingAddress && (
              <p className="flex gap-2.5 whitespace-pre-line text-ink-soft">
                <MapPin className="mt-0.5 size-4 shrink-0 text-ink-faint" />
                Ships to: {c.shippingAddress}
              </p>
            )}
            {c.taxId && <p className="text-ink-soft">{taxIdLine(c.taxId)}</p>}
            {c.notes && <p className="rounded-field bg-paper p-2.5 text-xs text-ink-soft">{c.notes}</p>}
            {!c.email && !c.phone && !c.billingAddress && <p className="text-ink-faint">No contact details yet.</p>}
          </Panel>
        </div>

        <Panel>
          <div className="border-b border-line p-3">
            <Segmented
              label="History"
              value={tab}
              onChange={setTab}
              options={[
                { value: "invoices", label: "Invoices", count: data.invoices.length },
                { value: "payments", label: "Payments", count: data.payments.length },
                { value: "estimates", label: "Estimates", count: data.estimates.length },
              ]}
            />
          </div>
          {tab === "invoices" &&
            (data.invoices.length ? (
              <ul className="divide-y divide-line">
                {data.invoices.map((i) => (
                  <li key={i.id}>
                    <Link href={`/invoices/${i.id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-paper/70">
                      <FileText className="size-4 shrink-0 text-ink-faint" />
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold">{i.number}</p>
                        <p className="text-xs text-ink-faint">
                          {formatDate(i.issueDate)} · due {formatDate(i.dueDate)}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="num text-sm font-semibold">{formatMoney(i.totals.grandTotal, i.currency)}</p>
                        <StatusBadge status={i.status} className="mt-0.5" />
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="p-6 text-sm text-ink-faint">No invoices for this customer yet.</p>
            ))}
          {tab === "payments" &&
            (data.payments.length ? (
              <ul className="divide-y divide-line">
                {data.payments.map((p) => (
                  <li key={p.id} className="flex items-center gap-3 px-4 py-3">
                    <Receipt className="size-4 shrink-0 text-brand-500" />
                    <div className="min-w-0 flex-1">
                      <p className="num font-semibold">{formatMoney(p.amount, p.currency)}</p>
                      <p className="text-xs text-ink-faint">
                        {formatDate(p.date)} · {PAYMENT_METHOD_LABELS[p.method]}
                        {p.reference ? ` · ${p.reference}` : ""}
                      </p>
                    </div>
                    {p.invoiceId && (
                      <Link href={`/invoices/${p.invoiceId}`} className="text-sm font-semibold text-brand-600 hover:underline">
                        {p.invoiceNumber}
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="p-6 text-sm text-ink-faint">No payments received yet.</p>
            ))}
          {tab === "estimates" &&
            (data.estimates.length ? (
              <ul className="divide-y divide-line">
                {data.estimates.map((e) => (
                  <li key={e.id}>
                    <Link href={`/estimates/${e.id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-paper/70">
                      <FileSignature className="size-4 shrink-0 text-ink-faint" />
                      <div className="flex-1">
                        <p className="font-semibold">{e.number}</p>
                        <p className="text-xs text-ink-faint">{formatDate(e.issueDate)}</p>
                      </div>
                      <p className="num text-sm font-semibold">{formatMoney(e.totals.grandTotal, e.currency)}</p>
                      <StatusBadge status={e.status} />
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="p-6 text-sm text-ink-faint">No estimates for this customer.</p>
            ))}
        </Panel>
      </div>

      <Drawer open={editing} onClose={() => setEditing(false)} title={`Edit ${c.name}`}>
        <CustomerForm customer={c} onCancel={() => setEditing(false)} onSaved={() => (setEditing(false), mutate())} />
      </Drawer>
    </div>
  );
}
