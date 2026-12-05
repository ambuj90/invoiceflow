"use client";

import Link from "next/link";
import useSWR from "swr";
import { ArrowUpRight, FileText, Plus, Users } from "lucide-react";
import { fetcher } from "@/lib/client/api";
import type { CustomerRow, InvoiceListRow } from "@/lib/client/types";
import { formatMoney, type CurrencyCode } from "@/lib/currency";
import { formatDate } from "@/lib/document-view";
import { STATUS_LABELS, type InvoiceStatus } from "@/lib/status";
import { ButtonLink } from "@/components/ui/button";
import { StatusBadge, statusDotClass } from "@/components/ui/badge";
import { EmptyState, ErrorState, Panel, Skeleton } from "@/components/ui/misc";
import { RevenueChart } from "./RevenueChart";

interface DashboardData {
  currency: CurrencyCode;
  counts: { total: number; draft: number; sent: number; partiallyPaid: number; paid: number; overdue: number; cancelled: number };
  statusBreakdown: { status: InvoiceStatus; count: number; amount: number }[];
  money: { billed: number; paid: number; outstanding: number; overdue: number };
  months: { month: string; billed: number; collected: number }[];
  recentInvoices: InvoiceListRow[];
  recentCustomers: CustomerRow[];
  otherCurrencies: { currency: string; count: number }[];
}

export function Dashboard() {
  const { data, error, mutate } = useSWR<DashboardData>("/api/dashboard", fetcher);

  if (error) return <ErrorState message="Couldn't load the dashboard." onRetry={() => mutate()} />;
  if (!data) return <DashboardSkeleton />;

  const { money, counts, currency } = data;
  const fmt = (n: number) => formatMoney(n, currency);
  const segments = [
    { key: "paid", label: "Collected", value: money.paid, cls: "bg-brand-500", text: "text-brand-700", href: "/invoices" },
    { key: "outstanding", label: "Not yet due", value: money.outstanding, cls: "bg-info", text: "text-info", href: "/invoices" },
    { key: "overdue", label: "Overdue", value: money.overdue, cls: "bg-late", text: "text-late", href: "/invoices" },
  ];
  const billed = Math.max(money.billed, 0.01);

  if (counts.total === 0) {
    return (
      <>
        <h1 className="mb-6 text-2xl font-semibold sm:text-[1.75rem]">Dashboard</h1>
        <Panel>
          <EmptyState
            icon={FileText}
            title="Your dashboard fills in as you invoice"
            body="Create your first invoice to see what you've billed, collected and what's overdue."
            action={
              <ButtonLink href="/invoices/new" icon={<Plus className="size-4" />}>
                Create an invoice
              </ButtonLink>
            }
          />
        </Panel>
      </>
    );
  }

  const maxCount = Math.max(1, ...data.statusBreakdown.map((s) => s.count));

  return (
    <>
      <div className="mb-6 flex items-end justify-between gap-4">
        <h1 className="text-2xl font-semibold sm:text-[1.75rem]">Dashboard</h1>
        <ButtonLink href="/invoices/new" icon={<Plus className="size-4" />} className="hidden sm:inline-flex">
          New invoice
        </ButtonLink>
      </div>

      {/* Money flow: the whole billed amount, split by where it is now */}
      <Panel className="p-5 sm:p-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-sm text-ink-soft">Total billed</p>
            <p className="num font-display text-[2.25rem] leading-tight font-semibold sm:text-5xl">{fmt(money.billed)}</p>
          </div>
          <p className="max-w-xs text-xs text-ink-faint">Sent invoices in {currency}, excluding drafts and cancelled ones.</p>
        </div>
        <div className="mt-5 flex h-4 w-full overflow-hidden rounded-full bg-paper" role="img" aria-label={segments.map((s) => `${s.label} ${fmt(s.value)}`).join(", ")}>
          {segments.map((s) =>
            s.value > 0 ? <div key={s.key} className={`${s.cls} h-full first:rounded-l-full last:rounded-r-full`} style={{ width: `${(s.value / billed) * 100}%` }} /> : null,
          )}
        </div>
        <dl className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
          {segments.map((s) => (
            <div key={s.key} className="flex items-start gap-2.5">
              <span className={`mt-1.5 size-2.5 shrink-0 rounded-full ${s.cls}`} aria-hidden />
              <div>
                <dt className="text-sm text-ink-soft">{s.label}</dt>
                <dd className={`num text-xl font-semibold ${s.text}`}>{fmt(s.value)}</dd>
                <dd className="num text-xs text-ink-faint">{Math.round((s.value / billed) * 100)}% of billed</dd>
              </div>
            </div>
          ))}
        </dl>
        {data.otherCurrencies.length > 0 && (
          <p className="mt-4 border-t border-line pt-3 text-xs text-ink-faint">
            Not included: {data.otherCurrencies.map((c) => `${c.count} invoice${c.count > 1 ? "s" : ""} in ${c.currency}`).join(", ")}.
          </p>
        )}
      </Panel>

      {/* Invoice counts */}
      <div className="mt-4 grid grid-cols-2 overflow-hidden rounded-panel border border-line bg-white sm:grid-cols-5">
        {[
          { label: "All invoices", value: counts.total },
          { label: "Drafts", value: counts.draft },
          { label: "Sent", value: counts.sent + counts.partiallyPaid },
          { label: "Paid", value: counts.paid },
          { label: "Overdue", value: counts.overdue, alert: counts.overdue > 0 },
        ].map((c, i) => (
          <Link key={c.label} href="/invoices" className={`px-4 py-3.5 hover:bg-paper ${i > 0 ? "border-line sm:border-l" : ""} ${i > 1 ? "border-t sm:border-t-0" : ""} ${i === 1 ? "border-l" : ""}`}>
            <p className="text-xs text-ink-soft">{c.label}</p>
            <p className={`num font-display text-2xl font-semibold ${c.alert ? "text-late" : ""}`}>{c.value}</p>
          </Link>
        ))}
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
        <Panel className="p-5">
          <h2 className="mb-4 text-base font-semibold">Last 12 months</h2>
          <RevenueChart months={data.months} currency={currency} />
        </Panel>
        <Panel className="p-5">
          <h2 className="mb-4 text-base font-semibold">By status</h2>
          <ul className="space-y-3">
            {data.statusBreakdown
              .slice()
              .sort((a, b) => b.count - a.count)
              .map((s) => (
                <li key={s.status}>
                  <div className="mb-1 flex items-baseline justify-between text-sm">
                    <span className="inline-flex items-center gap-2">
                      <span className={`size-2 rounded-full ${statusDotClass(s.status)}`} aria-hidden />
                      {STATUS_LABELS[s.status]}
                    </span>
                    <span className="num text-ink-soft">
                      <strong className="text-ink">{s.count}</strong> · {formatMoney(s.amount, currency)}
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-paper">
                    <div className={`h-full rounded-full ${statusDotClass(s.status)}`} style={{ width: `${(s.count / maxCount) * 100}%` }} />
                  </div>
                </li>
              ))}
          </ul>
        </Panel>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
        <Panel>
          <div className="flex items-center justify-between px-5 pt-4 pb-2">
            <h2 className="text-base font-semibold">Recent invoices</h2>
            <Link href="/invoices" className="inline-flex items-center gap-1 text-sm font-semibold text-brand-600 hover:underline">
              All invoices <ArrowUpRight className="size-3.5" />
            </Link>
          </div>
          <ul className="divide-y divide-line">
            {data.recentInvoices.map((inv) => (
              <li key={inv.id}>
                <Link href={`/invoices/${inv.id}`} className="grid grid-cols-[1fr_auto] items-center gap-x-4 px-5 py-3 hover:bg-paper/70 sm:grid-cols-[100px_1fr_110px_auto_120px]">
                  <span className="text-sm font-semibold">{inv.number}</span>
                  <span className="num text-right font-semibold sm:order-4 sm:text-right">{formatMoney(inv.totals.grandTotal, inv.currency)}</span>
                  <span className="truncate text-sm text-ink-soft sm:order-1">{inv.billTo?.name}</span>
                  <span className="num hidden text-sm text-ink-faint sm:order-2 sm:block">{formatDate(inv.issueDate)}</span>
                  <span className="hidden sm:order-3 sm:block">
                    <StatusBadge status={inv.status} />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </Panel>
        <Panel>
          <div className="flex items-center justify-between px-5 pt-4 pb-2">
            <h2 className="text-base font-semibold">New customers</h2>
            <Link href="/customers" className="inline-flex items-center gap-1 text-sm font-semibold text-brand-600 hover:underline">
              All <ArrowUpRight className="size-3.5" />
            </Link>
          </div>
          {data.recentCustomers.length ? (
            <ul className="divide-y divide-line">
              {data.recentCustomers.map((c) => (
                <li key={c.id}>
                  <Link href={`/customers/${c.id}`} className="flex items-center gap-3 px-5 py-3 hover:bg-paper/70">
                    <span className="grid size-8 shrink-0 place-items-center rounded-full bg-brand-100 text-xs font-bold text-brand-700">{c.name.slice(0, 1).toUpperCase()}</span>
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold">{c.name}</span>
                      <span className="block truncate text-xs text-ink-faint">{c.company || c.email}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState icon={Users} title="No customers yet" body="Add the people you bill." />
          )}
        </Panel>
      </div>
    </>
  );
}

function DashboardSkeleton() {
  return (
    <div role="status" aria-label="Loading dashboard" className="space-y-4">
      <Skeleton className="h-9 w-48" />
      <Panel className="space-y-4 p-6">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-12 w-64" />
        <Skeleton className="h-4 w-full rounded-full" />
        <div className="grid grid-cols-3 gap-4">
          <Skeleton className="h-12" />
          <Skeleton className="h-12" />
          <Skeleton className="h-12" />
        </div>
      </Panel>
      <Skeleton className="h-20 w-full" />
      <Skeleton className="h-64 w-full" />
    </div>
  );
}
