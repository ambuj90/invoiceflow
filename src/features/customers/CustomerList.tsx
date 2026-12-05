"use client";

import Link from "next/link";
import { useState } from "react";
import useSWR from "swr";
import { Plus, Search, Users } from "lucide-react";
import { fetcher } from "@/lib/client/api";
import { qs, useDebounced } from "@/lib/client/hooks";
import type { CustomerRow, Paged, SettingsResponse } from "@/lib/client/types";
import { formatMoney } from "@/lib/currency";
import { formatDate } from "@/lib/document-view";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/field";
import { Drawer } from "@/components/ui/overlay";
import { EmptyState, ErrorState, PageHeader, Pagination, Panel, TableSkeleton } from "@/components/ui/misc";
import { CustomerForm } from "./CustomerForm";

export function CustomerList() {
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState("all");
  const [sort, setSort] = useState("name");
  const [page, setPage] = useState(1);
  const [adding, setAdding] = useState(false);
  const search = useDebounced(q);
  const { data, error, isLoading, mutate } = useSWR<Paged<CustomerRow>>(`/api/customers${qs({ q: search, filter, sort, page })}`, fetcher, { keepPreviousData: true });
  const { data: settings } = useSWR<SettingsResponse>("/api/settings", fetcher);
  const currency = settings?.settings.defaultCurrency ?? "INR";

  return (
    <>
      <PageHeader
        title="Customers"
        description="The people and companies you bill."
        actions={
          <Button onClick={() => setAdding(true)} icon={<Plus className="size-4" />}>
            Add customer
          </Button>
        }
      />
      <Panel>
        <div className="flex flex-col gap-2 border-b border-line p-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-faint" aria-hidden />
            <Input value={q} onChange={(e) => (setQ(e.target.value), setPage(1))} placeholder="Search name, company, email or phone" aria-label="Search customers" className="pl-9" />
          </div>
          <div className="grid grid-cols-2 gap-2 sm:flex">
            <Select aria-label="Filter" value={filter} onChange={(e) => (setFilter(e.target.value), setPage(1))} className="sm:w-48">
              <option value="all">All customers</option>
              <option value="outstanding">With money owed</option>
              <option value="none">Not invoiced yet</option>
            </Select>
            <Select aria-label="Sort" value={sort} onChange={(e) => (setSort(e.target.value), setPage(1))} className="sm:w-44">
              <option value="name">Name A–Z</option>
              <option value="-name">Name Z–A</option>
              <option value="outstanding">Most owed</option>
              <option value="billed">Most billed</option>
              <option value="recent">Recently invoiced</option>
              <option value="created">Newest</option>
            </Select>
          </div>
        </div>
        {error ? (
          <ErrorState message="Couldn't load customers." onRetry={() => mutate()} />
        ) : isLoading && !data ? (
          <TableSkeleton />
        ) : !data?.items.length ? (
          <EmptyState
            icon={Users}
            title={search || filter !== "all" ? "No customers match" : "No customers yet"}
            body={search || filter !== "all" ? "Try another search or filter." : "Add a customer once and reuse their details on every invoice."}
            action={
              !search && filter === "all" ? (
                <Button onClick={() => setAdding(true)} icon={<Plus className="size-4" />}>
                  Add customer
                </Button>
              ) : undefined
            }
          />
        ) : (
          <>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-line text-left text-xs text-ink-faint">
                    <th className="px-4 py-2.5 font-medium">Customer</th>
                    <th className="px-4 py-2.5 font-medium">Contact</th>
                    <th className="px-4 py-2.5 text-right font-medium">Invoices</th>
                    <th className="px-4 py-2.5 text-right font-medium">Billed</th>
                    <th className="px-4 py-2.5 text-right font-medium">Owed</th>
                    <th className="px-4 py-2.5 font-medium">Last invoice</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {data.items.map((c) => (
                    <tr key={c.id} className="hover:bg-paper/70">
                      <td className="px-4 py-3">
                        <Link href={`/customers/${c.id}`} className="font-semibold hover:underline">
                          {c.name}
                        </Link>
                        {c.company && <p className="text-xs text-ink-faint">{c.company}</p>}
                      </td>
                      <td className="px-4 py-3 text-ink-soft">
                        <p>{c.email || "—"}</p>
                        <p className="text-xs text-ink-faint">{c.phone}</p>
                      </td>
                      <td className="num px-4 py-3 text-right">{c.stats?.invoices ?? 0}</td>
                      <td className="num px-4 py-3 text-right">{formatMoney(c.stats?.billed ?? 0, currency)}</td>
                      <td className={`num px-4 py-3 text-right font-semibold ${(c.stats?.outstanding ?? 0) > 0 ? "text-due" : "text-ink-faint"}`}>{formatMoney(c.stats?.outstanding ?? 0, currency)}</td>
                      <td className="num px-4 py-3 text-ink-soft">{c.stats?.lastInvoice ? formatDate(c.stats.lastInvoice) : "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <ul className="divide-y divide-line md:hidden">
              {data.items.map((c) => (
                <li key={c.id}>
                  <Link href={`/customers/${c.id}`} className="flex items-center justify-between gap-3 px-4 py-3.5">
                    <div className="min-w-0">
                      <p className="truncate font-semibold">{c.name}</p>
                      <p className="truncate text-xs text-ink-faint">{c.company || c.email}</p>
                    </div>
                    {(c.stats?.outstanding ?? 0) > 0 && <span className="num shrink-0 text-sm font-semibold text-due">{formatMoney(c.stats!.outstanding, currency)} owed</span>}
                  </Link>
                </li>
              ))}
            </ul>
            <Pagination page={data.page} total={data.total} limit={data.limit} onPage={setPage} />
          </>
        )}
      </Panel>
      <p className="mt-3 text-xs text-ink-faint">Amounts are in {currency}. Invoices in other currencies count towards the invoice total only.</p>
      <Drawer open={adding} onClose={() => setAdding(false)} title="Add customer">
        <CustomerForm onCancel={() => setAdding(false)} onSaved={() => (setAdding(false), mutate())} />
      </Drawer>
    </>
  );
}
