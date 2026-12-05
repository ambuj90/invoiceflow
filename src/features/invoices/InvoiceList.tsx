"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import useSWR from "swr";
import { Ban, Copy, Download, Eye, FileText, Link2, Pencil, Plus, Printer, Search, Send, Trash2, X } from "lucide-react";
import { fetcher } from "@/lib/client/api";
import { qs, useDebounced } from "@/lib/client/hooks";
import type { CustomerRow, InvoiceListRow, Paged } from "@/lib/client/types";
import { formatMoney } from "@/lib/currency";
import { formatDate } from "@/lib/document-view";
import { relativeDays } from "@/lib/dates";
import { Button, ButtonLink } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/field";
import { StatusBadge } from "@/components/ui/badge";
import { ActionMenu } from "@/components/ui/menu";
import { EmptyState, ErrorState, PageHeader, Pagination, Panel, Segmented, TableSkeleton } from "@/components/ui/misc";
import { useInvoiceActions } from "./useInvoiceActions";
import { cn } from "@/lib/cn";

const TABS = [
  { value: "", label: "All" },
  { value: "draft", label: "Draft" },
  { value: "sent,viewed", label: "Sent" },
  { value: "partially_paid", label: "Partly paid" },
  { value: "overdue", label: "Overdue" },
  { value: "paid", label: "Paid" },
  { value: "cancelled", label: "Cancelled" },
];

function payLabel(i: InvoiceListRow) {
  if (i.status === "draft" || i.status === "cancelled") return { text: "—", cls: "text-ink-faint" };
  if (i.amountDue <= 0) return { text: "Paid in full", cls: "text-brand-600" };
  if (i.amountPaid > 0) return { text: `${formatMoney(i.amountDue, i.currency)} left`, cls: "text-due" };
  return { text: "Unpaid", cls: i.status === "overdue" ? "text-late" : "text-ink-soft" };
}

export function InvoiceList() {
  const router = useRouter();
  const [status, setStatus] = useState("");
  const [q, setQ] = useState("");
  const [customer, setCustomer] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [sort, setSort] = useState("date");
  const [page, setPage] = useState(1);
  const search = useDebounced(q);

  const key = `/api/invoices${qs({ q: search, status, customer, from, to, sort, page })}`;
  const { data, error, isLoading, mutate } = useSWR<Paged<InvoiceListRow> & { counts: Record<string, number> }>(key, fetcher, { keepPreviousData: true });
  const customers = useSWR<Paged<CustomerRow>>("/api/customers?limit=100&sort=name", fetcher);
  const actions = useInvoiceActions(() => mutate());

  const counts = data?.counts ?? {};
  const countFor = (v: string) => (v ? v.split(",").reduce((s, k) => s + (counts[k] ?? 0), 0) : Object.values(counts).reduce((a, b) => a + b, 0));
  const filtered = !!(search || customer || from || to || status);
  const reset = (fn: () => void) => {
    fn();
    setPage(1);
  };

  const menu = (inv: InvoiceListRow) => [
    { label: "View", icon: Eye, onSelect: () => router.push(`/invoices/${inv.id}`) },
    { label: "Edit", icon: Pencil, onSelect: () => router.push(`/invoices/${inv.id}/edit`) },
    { label: "Send to customer", icon: Send, onSelect: () => actions.send(inv), hidden: inv.status === "cancelled" },
    { label: "Copy share link", icon: Link2, onSelect: () => actions.copyLink(inv), hidden: inv.status === "draft" || inv.status === "cancelled" },
    { label: "Download PDF", icon: Download, onSelect: () => actions.download(inv) },
    { label: "Print", icon: Printer, onSelect: () => actions.print(inv) },
    { label: "Duplicate", icon: Copy, onSelect: () => actions.duplicate(inv) },
    { label: "Cancel invoice", icon: Ban, onSelect: () => actions.setStatus(inv, "cancelled"), hidden: inv.status === "cancelled" || inv.status === "paid" },
    { label: "Delete", icon: Trash2, onSelect: () => actions.remove(inv), danger: true },
  ];

  return (
    <>
      <PageHeader
        title="Invoices"
        description="Everything you've billed, and what's still owed."
        actions={
          <ButtonLink href="/invoices/new" icon={<Plus className="size-4" />}>
            New invoice
          </ButtonLink>
        }
      />

      <Segmented label="Filter by status" className="mb-4" value={status} onChange={(v) => reset(() => setStatus(v))} options={TABS.map((t) => ({ ...t, count: data ? countFor(t.value) : undefined }))} />

      <Panel>
        <div className="flex flex-col gap-3 border-b border-line p-3 md:flex-row md:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-faint" aria-hidden />
            <Input value={q} onChange={(e) => reset(() => setQ(e.target.value))} placeholder="Search number, customer or reference" aria-label="Search invoices" className="pl-9" />
          </div>
          <div className="grid grid-cols-2 gap-2 sm:flex">
            <Select aria-label="Customer" value={customer} onChange={(e) => reset(() => setCustomer(e.target.value))} className="sm:w-44">
              <option value="">All customers</option>
              {customers.data?.items.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
            <Select aria-label="Sort" value={sort} onChange={(e) => reset(() => setSort(e.target.value))} className="sm:w-40">
              <option value="date">Newest first</option>
              <option value="-date">Oldest first</option>
              <option value="due">Due soonest</option>
              <option value="amount">Highest amount</option>
              <option value="-amount">Lowest amount</option>
            </Select>
            <Input type="date" aria-label="Issued from" value={from} onChange={(e) => reset(() => setFrom(e.target.value))} className="sm:w-38" />
            <Input type="date" aria-label="Issued to" value={to} onChange={(e) => reset(() => setTo(e.target.value))} className="sm:w-38" />
          </div>
          {filtered && (
            <Button
              variant="ghost"
              size="sm"
              icon={<X className="size-4" />}
              onClick={() =>
                reset(() => {
                  setQ("");
                  setStatus("");
                  setCustomer("");
                  setFrom("");
                  setTo("");
                })
              }
            >
              Clear
            </Button>
          )}
        </div>

        {error ? (
          <ErrorState message="Couldn't load invoices." onRetry={() => mutate()} />
        ) : isLoading && !data ? (
          <TableSkeleton />
        ) : !data?.items.length ? (
          filtered ? (
            <EmptyState icon={Search} title="No invoices match" body="Try a different search or clear the filters." />
          ) : (
            <EmptyState
              icon={FileText}
              title="No invoices yet"
              body="Create your first invoice. It takes about a minute, and you can send it as a link or a PDF."
              action={
                <ButtonLink href="/invoices/new" icon={<Plus className="size-4" />}>
                  Create an invoice
                </ButtonLink>
              }
            />
          )
        ) : (
          <>
            {/* Desktop table */}
            <div className={cn("hidden overflow-x-auto md:block", isLoading && "opacity-60")}>
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-line text-left text-xs text-ink-faint">
                    <th className="px-4 py-2.5 font-medium">Invoice</th>
                    <th className="px-4 py-2.5 font-medium">Customer</th>
                    <th className="px-4 py-2.5 font-medium">Issued</th>
                    <th className="px-4 py-2.5 font-medium">Due</th>
                    <th className="px-4 py-2.5 text-right font-medium">Amount</th>
                    <th className="px-4 py-2.5 font-medium">Status</th>
                    <th className="px-4 py-2.5 font-medium">Payment</th>
                    <th className="w-10 px-2" aria-label="Actions" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {data.items.map((inv) => {
                    const pay = payLabel(inv);
                    return (
                      <tr key={inv.id} onClick={() => router.push(`/invoices/${inv.id}`)} className="cursor-pointer hover:bg-paper/70">
                        <td className="px-4 py-3">
                          <Link href={`/invoices/${inv.id}`} className="font-semibold hover:underline" onClick={(e) => e.stopPropagation()}>
                            {inv.number}
                          </Link>
                        </td>
                        <td className="max-w-56 px-4 py-3">
                          <p className="truncate font-medium">{inv.billTo?.name}</p>
                          {inv.billTo?.company && inv.billTo.company !== inv.billTo.name && <p className="truncate text-xs text-ink-faint">{inv.billTo.company}</p>}
                        </td>
                        <td className="num px-4 py-3 whitespace-nowrap text-ink-soft">{formatDate(inv.issueDate)}</td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <span className="num text-ink-soft">{formatDate(inv.dueDate)}</span>
                          {inv.amountDue > 0 && inv.status !== "draft" && inv.status !== "cancelled" && (
                            <span className={cn("block text-xs", inv.status === "overdue" ? "text-late" : "text-ink-faint")}>{relativeDays(inv.dueDate)}</span>
                          )}
                        </td>
                        <td className="num px-4 py-3 text-right font-semibold whitespace-nowrap">{formatMoney(inv.totals.grandTotal, inv.currency)}</td>
                        <td className="px-4 py-3">
                          <StatusBadge status={inv.status} />
                        </td>
                        <td className={cn("num px-4 py-3 text-xs whitespace-nowrap", pay.cls)}>{pay.text}</td>
                        <td className="px-2 py-3">
                          <ActionMenu items={menu(inv)} label={`Actions for ${inv.number}`} />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile cards */}
            <ul className="divide-y divide-line md:hidden">
              {data.items.map((inv) => (
                <li key={inv.id} className="flex items-start gap-3 px-4 py-3.5">
                  <Link href={`/invoices/${inv.id}`} className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate font-semibold">{inv.billTo?.name}</p>
                      <p className="num shrink-0 font-semibold">{formatMoney(inv.totals.grandTotal, inv.currency)}</p>
                    </div>
                    <div className="mt-1 flex items-center justify-between gap-2 text-xs text-ink-faint">
                      <span>
                        {inv.number} · due {formatDate(inv.dueDate)}
                      </span>
                      <StatusBadge status={inv.status} />
                    </div>
                  </Link>
                  <ActionMenu items={menu(inv)} label={`Actions for ${inv.number}`} />
                </li>
              ))}
            </ul>
            <Pagination page={data.page} total={data.total} limit={data.limit} onPage={setPage} />
          </>
        )}
      </Panel>
    </>
  );
}
