"use client";

import Link from "next/link";
import { useState } from "react";
import useSWR from "swr";
import { FileSignature, Plus, Search } from "lucide-react";
import { fetcher } from "@/lib/client/api";
import { qs, useDebounced } from "@/lib/client/hooks";
import type { EstimateListRow, Paged } from "@/lib/client/types";
import { formatMoney } from "@/lib/currency";
import { formatDate } from "@/lib/document-view";
import { ButtonLink } from "@/components/ui/button";
import { Input } from "@/components/ui/field";
import { StatusBadge } from "@/components/ui/badge";
import { EmptyState, ErrorState, PageHeader, Pagination, Panel, Segmented, TableSkeleton } from "@/components/ui/misc";

const TABS = ["", "draft", "sent", "accepted", "rejected", "expired", "converted"] as const;
const LABEL: Record<string, string> = { "": "All", draft: "Draft", sent: "Sent", accepted: "Accepted", rejected: "Declined", expired: "Expired", converted: "Converted" };

export function EstimateList() {
  const [status, setStatus] = useState("");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const search = useDebounced(q);
  const { data, error, isLoading, mutate } = useSWR<Paged<EstimateListRow>>(`/api/estimates${qs({ q: search, status, page })}`, fetcher, { keepPreviousData: true });

  return (
    <>
      <PageHeader
        title="Estimates"
        description="Quotes you've sent. Convert an accepted one into an invoice in one step."
        actions={
          <ButtonLink href="/estimates/new" icon={<Plus className="size-4" />}>
            New estimate
          </ButtonLink>
        }
      />
      <Segmented label="Filter by status" className="mb-4" value={status} onChange={(v) => (setStatus(v), setPage(1))} options={TABS.map((t) => ({ value: t, label: LABEL[t] }))} />
      <Panel>
        <div className="border-b border-line p-3">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-faint" aria-hidden />
            <Input value={q} onChange={(e) => (setQ(e.target.value), setPage(1))} placeholder="Search number or customer" aria-label="Search estimates" className="pl-9" />
          </div>
        </div>
        {error ? (
          <ErrorState message="Couldn't load estimates." onRetry={() => mutate()} />
        ) : isLoading && !data ? (
          <TableSkeleton />
        ) : !data?.items.length ? (
          <EmptyState
            icon={FileSignature}
            title={search || status ? "No estimates match" : "No estimates yet"}
            body={search || status ? "Try a different search or status." : "Send a quote before the work starts. When it's accepted, turn it into an invoice."}
            action={
              !search && !status ? (
                <ButtonLink href="/estimates/new" icon={<Plus className="size-4" />}>
                  Create an estimate
                </ButtonLink>
              ) : undefined
            }
          />
        ) : (
          <>
            <ul className="divide-y divide-line">
              {data.items.map((e) => (
                <li key={e.id}>
                  <Link href={`/estimates/${e.id}`} className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 px-4 py-3.5 hover:bg-paper/70 sm:grid-cols-[120px_1fr_140px_140px_120px]">
                    <span className="font-semibold">{e.number}</span>
                    <span className="num text-right font-semibold sm:order-4">{formatMoney(e.totals.grandTotal, e.currency)}</span>
                    <span className="truncate text-sm sm:order-1">{e.billTo?.name}</span>
                    <span className="num text-right text-xs text-ink-faint sm:order-2 sm:text-left sm:text-sm">valid to {formatDate(e.expiryDate)}</span>
                    <span className="hidden sm:order-3 sm:block">
                      <StatusBadge status={e.status} />
                    </span>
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
