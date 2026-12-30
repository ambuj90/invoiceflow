"use client";

import { useState } from "react";
import useSWR from "swr";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Package, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { api, ClientError, fetcher } from "@/lib/client/api";
import { qs, useDebounced } from "@/lib/client/hooks";
import type { Paged, ProductRow, SettingsResponse } from "@/lib/client/types";
import { productSchema, type ProductInput } from "@/lib/validation";
import { formatMoney } from "@/lib/currency";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea, TextField } from "@/components/ui/field";
import { Drawer } from "@/components/ui/overlay";
import { ActionMenu } from "@/components/ui/menu";
import { EmptyState, ErrorState, PageHeader, Pagination, Panel, TableSkeleton } from "@/components/ui/misc";
import { useUi } from "@/components/ui/toast";

function ProductForm({ product, settings, categories, onSaved, onCancel }: { product: ProductRow | null; settings?: SettingsResponse; categories: string[]; onSaved: () => void; onCancel: () => void }) {
  const { toast } = useUi();
  const { register, handleSubmit, setError, formState } = useForm<ProductInput>({
    resolver: zodResolver(productSchema),
    defaultValues: product ?? { name: "", sku: "", description: "", unit: "", hsn: "", price: 0, taxRateId: settings?.settings.defaultTaxRateId ?? "", category: "" },
  });
  const e = formState.errors;
  const onSubmit = handleSubmit(async (values) => {
    try {
      if (product) await api(`/api/products/${product.id}`, { method: "PATCH", body: values });
      else await api("/api/products", { body: values });
      toast(product ? `${values.name} updated` : `${values.name} added to your catalogue`);
      onSaved();
    } catch (err) {
      if (err instanceof ClientError) {
        Object.entries(err.fields).forEach(([k, m]) => setError(k as keyof ProductInput, { message: m }));
        toast(err.status === 409 ? "Another item already uses that SKU" : err.message, "error");
      }
    }
  });
  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      <TextField label="Name" error={e.name?.message} {...register("name")} data-autofocus />
      <Field label="Description" optional htmlFor="p-desc" hint="Copied onto invoice lines">
        <Textarea id="p-desc" rows={2} {...register("description")} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label="Price" type="number" step="0.01" min="0" inputMode="decimal" className="num" error={e.price?.message} {...register("price", { valueAsNumber: true })} />
        <TextField label="Unit" optional placeholder="hrs, pcs, month" error={e.unit?.message} {...register("unit")} />
        <TextField label="HSN/SAC" optional placeholder="e.g. 9983" inputMode="numeric" error={e.hsn?.message} {...register("hsn")} />
        <Field label="Tax" htmlFor="p-tax">
          <Select id="p-tax" {...register("taxRateId")}>
            <option value="">No tax</option>
            {settings?.settings.taxRates.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </Select>
        </Field>
        <TextField label="SKU" optional error={e.sku?.message} {...register("sku")} />
        <Field label="Category" optional htmlFor="p-cat" className="sm:col-span-2">
          <Input id="p-cat" list="product-categories" {...register("category")} />
          <datalist id="product-categories">
            {categories.map((c) => (
              <option key={c} value={c} />
            ))}
          </datalist>
        </Field>
      </div>
      <div className="flex justify-end gap-2 pt-2">
        <Button variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" loading={formState.isSubmitting}>
          {product ? "Save changes" : "Add to catalogue"}
        </Button>
      </div>
    </form>
  );
}

export function ProductCatalogue() {
  const { toast, confirm } = useUi();
  const [q, setQ] = useState("");
  const [category, setCategory] = useState("");
  const [sort, setSort] = useState("name");
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<ProductRow | null | "new">(null);
  const search = useDebounced(q);
  const { data, error, isLoading, mutate } = useSWR<Paged<ProductRow> & { categories: string[] }>(`/api/products${qs({ q: search, category, sort, page, limit: 25 })}`, fetcher, { keepPreviousData: true });
  const { data: settings } = useSWR<SettingsResponse>("/api/settings", fetcher);
  const currency = settings?.settings.defaultCurrency ?? "INR";
  const taxName = (id: string) => settings?.settings.taxRates.find((t) => t.id === id)?.name ?? "—";

  async function remove(p: ProductRow) {
    const ok = await confirm({ title: `Delete ${p.name}?`, message: "It will be removed from your catalogue. Invoices that already use it won't change.", confirmLabel: "Delete item", danger: true });
    if (!ok) return;
    try {
      await api(`/api/products/${p.id}`, { method: "DELETE" });
      toast(`${p.name} deleted`);
      mutate();
    } catch (err) {
      toast(err instanceof ClientError ? err.message : "Couldn't delete", "error");
    }
  }

  return (
    <>
      <PageHeader
        title="Products & services"
        description="Things you sell often. Pick them while writing an invoice to fill in the price, unit and tax."
        actions={
          <Button onClick={() => setEditing("new")} icon={<Plus className="size-4" />}>
            Add item
          </Button>
        }
      />
      <Panel>
        <div className="flex flex-col gap-2 border-b border-line p-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-faint" aria-hidden />
            <Input value={q} onChange={(e) => (setQ(e.target.value), setPage(1))} placeholder="Search name, SKU or description" aria-label="Search products" className="pl-9" />
          </div>
          <div className="grid grid-cols-2 gap-2 sm:flex">
            <Select aria-label="Category" value={category} onChange={(e) => (setCategory(e.target.value), setPage(1))} className="sm:w-44">
              <option value="">All categories</option>
              {data?.categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </Select>
            <Select aria-label="Sort" value={sort} onChange={(e) => setSort(e.target.value)} className="sm:w-40">
              <option value="name">Name</option>
              <option value="price">Price, low to high</option>
              <option value="-price">Price, high to low</option>
              <option value="recent">Recently added</option>
            </Select>
          </div>
        </div>
        {error ? (
          <ErrorState message="Couldn't load your catalogue." onRetry={() => mutate()} />
        ) : isLoading && !data ? (
          <TableSkeleton />
        ) : !data?.items.length ? (
          <EmptyState
            icon={Package}
            title={search || category ? "Nothing matches" : "Your catalogue is empty"}
            body={search || category ? "Try another search or category." : "Save the services and products you bill for, so invoices take seconds."}
            action={
              !search && !category ? (
                <Button onClick={() => setEditing("new")} icon={<Plus className="size-4" />}>
                  Add your first item
                </Button>
              ) : undefined
            }
          />
        ) : (
          <>
            <ul className="divide-y divide-line">
              {data.items.map((p) => (
                <li key={p.id} className="flex items-center gap-4 px-4 py-3">
                  <button onClick={() => setEditing(p)} className="min-w-0 flex-1 text-left">
                    <p className="font-semibold">
                      {p.name}
                      {p.sku && <span className="ml-2 text-xs font-normal text-ink-faint">{p.sku}</span>}
                    </p>
                    <p className="truncate text-xs text-ink-faint">{[p.category, p.description].filter(Boolean).join(" — ") || "No description"}</p>
                  </button>
                  <span className="hidden w-28 text-xs text-ink-soft sm:block">{taxName(p.taxRateId)}</span>
                  <span className="num w-32 text-right font-semibold">
                    {formatMoney(p.price, currency)}
                    {p.unit && <span className="block text-xs font-normal text-ink-faint">per {p.unit}</span>}
                  </span>
                  <ActionMenu
                    label={`Actions for ${p.name}`}
                    items={[
                      { label: "Edit", icon: Pencil, onSelect: () => setEditing(p) },
                      { label: "Delete", icon: Trash2, danger: true, onSelect: () => remove(p) },
                    ]}
                  />
                </li>
              ))}
            </ul>
            <Pagination page={data.page} total={data.total} limit={data.limit} onPage={setPage} />
          </>
        )}
      </Panel>
      <Drawer open={editing !== null} onClose={() => setEditing(null)} title={editing === "new" ? "Add item" : "Edit item"}>
        {editing !== null && (
          <ProductForm
            product={editing === "new" ? null : editing}
            settings={settings}
            categories={data?.categories ?? []}
            onCancel={() => setEditing(null)}
            onSaved={() => (setEditing(null), mutate())}
          />
        )}
      </Drawer>
    </>
  );
}
