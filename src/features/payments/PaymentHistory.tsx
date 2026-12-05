"use client";

import Link from "next/link";
import { useState } from "react";
import useSWR from "swr";
import { Wallet } from "lucide-react";
import { fetcher } from "@/lib/client/api";
import { qs } from "@/lib/client/hooks";
import type { Paged, PaymentRow } from "@/lib/client/types";
import { PAYMENT_METHODS, PAYMENT_METHOD_LABELS } from "@/lib/status";
import { formatMoney } from "@/lib/currency";
import { formatDate } from "@/lib/document-view";
import { Select } from "@/components/ui/field";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState, ErrorState, PageHeader, Pagination, Panel, TableSkeleton } from "@/components/ui/misc";

export function PaymentHistory() {
  const [method, setMethod] = useState("");
  const [page, setPage] = useState(1);
  const { data, error, isLoading, mutate } = useSWR<Paged<PaymentRow>>(`/api/payments${qs({ method, page })}`, fetcher, { keepPreviousData: true });

  return (
    <>
      <PageHeader
        title="Payments"
        description="Money received against your invoices. Record new payments from the invoice itself."
        actions={
          <Select aria-label="Payment method" value={method} onChange={(e) => (setMethod(e.target.value), setPage(1))} className="w-48">
            <option value="">All methods</option>
            {PAYMENT_METHODS.map((m) => (
              <option key={m} value={m}>
                {PAYMENT_METHOD_LABELS[m]}
              </option>
            ))}
          </Select>
        }
      />
      <Panel>
        {error ? (
          <ErrorState message="Couldn't load payments." onRetry={() => mutate()} />
        ) : isLoading && !data ? (
          <TableSkeleton />
        ) : !data?.items.length ? (
          <EmptyState
            icon={Wallet}
            title={method ? "No payments with this method" : "No payments yet"}
            body={method ? "Try another method." : "When a customer pays, open the invoice and choose Record payment. Its balance and status update automatically."}
            action={!method ? <ButtonLink href="/invoices" variant="secondary">Go to invoices</ButtonLink> : undefined}
          />
        ) : (
          <>
            <ul className="divide-y divide-line">
              {data.items.map((p) => (
                <li key={p.id} className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-0.5 px-4 py-3 sm:grid-cols-[110px_1fr_150px_140px_auto]">
                  <span className="num text-sm text-ink-soft">{formatDate(p.date)}</span>
                  <span className="num text-right font-semibold text-brand-700 sm:order-4">{formatMoney(p.amount, p.currency)}</span>
                  <span className="truncate text-sm font-medium sm:order-1">{p.customerName}</span>
                  <span className="text-xs text-ink-faint sm:order-2 sm:text-sm">
                    {PAYMENT_METHOD_LABELS[p.method]}
                    {p.reference && <span className="block truncate text-xs">{p.reference}</span>}
                  </span>
                  <Link href={`/invoices/${p.invoiceId}`} className="text-right text-sm font-semibold text-brand-600 hover:underline sm:order-3 sm:text-left">
                    {p.invoiceNumber}
                  </Link>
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
