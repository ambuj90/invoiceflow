"use client";

import { useFieldArray, useWatch, type Control, type FieldErrors, type UseFormRegister, type UseFormSetValue } from "react-hook-form";
import { ArrowDown, ArrowUp, Copy, PackageSearch, Plus, Trash2 } from "lucide-react";
import { calculateLine, type TaxRate } from "@/lib/calc";
import { formatMoney, type CurrencyCode } from "@/lib/currency";
import type { DocItem, ProductRow } from "@/lib/client/types";
import { Input, Select, Textarea } from "@/components/ui/field";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import type { DocForm } from "./types";

export function blankItem(taxRateId = ""): DocItem {
  return { productId: "", name: "", description: "", quantity: 1, unit: "", hsn: "", unitPrice: 0, discountType: "percent", discountValue: 0, taxRateId };
}

const label = "mb-1 block text-xs font-medium text-ink-soft";

export function ItemsEditor({
  control,
  register,
  setValue,
  errors,
  products,
  taxRates,
  currency,
  defaultTaxRateId,
}: {
  control: Control<DocForm>;
  register: UseFormRegister<DocForm>;
  setValue: UseFormSetValue<DocForm>;
  errors: FieldErrors<DocForm>;
  products: ProductRow[];
  taxRates: TaxRate[];
  currency: CurrencyCode;
  defaultTaxRateId: string;
}) {
  const { fields, append, remove, move, insert } = useFieldArray({ control, name: "items" });
  const items = useWatch({ control, name: "items" });

  function applyProduct(index: number, productId: string) {
    const p = products.find((x) => x.id === productId);
    setValue(`items.${index}.productId`, productId, { shouldDirty: true });
    if (!p) return;
    setValue(`items.${index}.name`, p.name, { shouldDirty: true, shouldValidate: true });
    setValue(`items.${index}.description`, p.description, { shouldDirty: true });
    setValue(`items.${index}.unit`, p.unit, { shouldDirty: true });
    setValue(`items.${index}.hsn`, p.hsn ?? "", { shouldDirty: true });
    setValue(`items.${index}.unitPrice`, p.price, { shouldDirty: true, shouldValidate: true });
    if (taxRates.some((t) => t.id === p.taxRateId)) setValue(`items.${index}.taxRateId`, p.taxRateId, { shouldDirty: true });
  }

  const itemErrors = errors.items as unknown as (Record<string, { message?: string }> | undefined)[] | undefined;

  return (
    <div className="space-y-3">
      {fields.map((field, index) => {
        const item = items?.[index] ?? field;
        const line = calculateLine(item, taxRates);
        const err = itemErrors?.[index];
        return (
          <div key={field.id} className="rounded-panel border border-line bg-white p-3.5 sm:p-4">
            <div className="mb-3 flex items-center gap-2">
              <span className="grid size-6 shrink-0 place-items-center rounded-full bg-paper text-xs font-semibold text-ink-soft">{index + 1}</span>
              {products.length > 0 && (
                <div className="relative min-w-0 flex-1">
                  <PackageSearch className="pointer-events-none absolute top-1/2 left-2.5 z-10 size-4 -translate-y-1/2 text-ink-faint" aria-hidden />
                  <Select
                    aria-label={`Fill item ${index + 1} from your catalogue`}
                    className="h-8 pl-8 text-[0.8125rem]"
                    value={item.productId ?? ""}
                    onChange={(e) => applyProduct(index, e.target.value)}
                  >
                    <option value="">Fill from catalogue…</option>
                    {products.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} · {formatMoney(p.price, currency)}
                      </option>
                    ))}
                  </Select>
                </div>
              )}
              <div className="ml-auto flex shrink-0 items-center">
                <IconBtn label="Move up" disabled={index === 0} onClick={() => move(index, index - 1)}>
                  <ArrowUp className="size-4" />
                </IconBtn>
                <IconBtn label="Move down" disabled={index === fields.length - 1} onClick={() => move(index, index + 1)}>
                  <ArrowDown className="size-4" />
                </IconBtn>
                <IconBtn label="Duplicate item" onClick={() => insert(index + 1, { ...item, id: undefined })}>
                  <Copy className="size-4" />
                </IconBtn>
                <IconBtn label="Remove item" disabled={fields.length === 1} onClick={() => remove(index)} danger>
                  <Trash2 className="size-4" />
                </IconBtn>
              </div>
            </div>

            <div className="grid gap-3">
              <div>
                <label className={label} htmlFor={`item-${index}-name`}>
                  Item or service
                </label>
                <Input id={`item-${index}-name`} placeholder="e.g. Website design" aria-invalid={err?.name ? true : undefined} {...register(`items.${index}.name`)} />
                {err?.name && <p className="mt-1 text-xs text-late">{err.name.message}</p>}
              </div>
              <div>
                <label className={label} htmlFor={`item-${index}-desc`}>
                  Description <span className="font-normal text-ink-faint">(optional)</span>
                </label>
                <Textarea id={`item-${index}-desc`} rows={1} className="min-h-10" {...register(`items.${index}.description`)} />
              </div>
              <div className="sm:max-w-60">
                <label className={label} htmlFor={`item-${index}-hsn`}>
                  HSN/SAC <span className="font-normal text-ink-faint">(optional)</span>
                </label>
                <Input id={`item-${index}-hsn`} inputMode="numeric" placeholder="e.g. 9983" className="num" aria-invalid={err?.hsn ? true : undefined} {...register(`items.${index}.hsn`)} />
                {err?.hsn && <p className="mt-1 text-xs text-late">{err.hsn.message}</p>}
              </div>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-[0.8fr_0.7fr_1.2fr]">
                <div>
                  <label className={label} htmlFor={`item-${index}-qty`}>
                    Quantity
                  </label>
                  <Input id={`item-${index}-qty`} type="number" step="any" min="0" inputMode="decimal" className="num" aria-invalid={err?.quantity ? true : undefined} {...register(`items.${index}.quantity`, { valueAsNumber: true })} />
                  {err?.quantity && <p className="mt-1 text-xs text-late">{err.quantity.message}</p>}
                </div>
                <div>
                  <label className={label} htmlFor={`item-${index}-unit`}>
                    Unit
                  </label>
                  <Input id={`item-${index}-unit`} placeholder="hrs" {...register(`items.${index}.unit`)} />
                </div>
                <div className="col-span-2 sm:col-span-1">
                  <label className={label} htmlFor={`item-${index}-price`}>
                    Unit price
                  </label>
                  <Input id={`item-${index}-price`} type="number" step="0.01" min="0" inputMode="decimal" className="num" aria-invalid={err?.unitPrice ? true : undefined} {...register(`items.${index}.unitPrice`, { valueAsNumber: true })} />
                  {err?.unitPrice && <p className="mt-1 text-xs text-late">{err.unitPrice.message}</p>}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-[1.4fr_1.2fr_1fr]">
                <div>
                  <span className={label}>Discount</span>
                  <div className="flex">
                    <Input type="number" step="0.01" min="0" inputMode="decimal" aria-label="Discount amount" className="num rounded-r-none" {...register(`items.${index}.discountValue`, { valueAsNumber: true })} />
                    <select
                      aria-label="Discount type"
                      className="h-10 rounded-r-field border border-l-0 border-line-strong bg-paper px-2 text-sm text-ink-soft focus:outline-none"
                      {...register(`items.${index}.discountType`)}
                    >
                      <option value="percent">%</option>
                      <option value="amount">{currency}</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className={label} htmlFor={`item-${index}-tax`}>
                    Tax
                  </label>
                  <Select id={`item-${index}-tax`} {...register(`items.${index}.taxRateId`)}>
                    <option value="">No tax</option>
                    {taxRates.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </Select>
                </div>
                <div className="col-span-2 flex flex-col justify-end text-right sm:col-span-1">
                  <span className="text-xs text-ink-faint">Line total</span>
                  <span className="num text-base font-semibold">{formatMoney(line.total, currency)}</span>
                  {line.tax > 0 && <span className="num text-xs text-ink-faint">incl. {formatMoney(line.tax, currency)} tax</span>}
                </div>
              </div>
            </div>
          </div>
        );
      })}
      {typeof errors.items?.message === "string" && <p className="text-sm text-late">{errors.items.message}</p>}
      <Button variant="secondary" icon={<Plus className="size-4" />} onClick={() => append(blankItem(defaultTaxRateId))} className="w-full justify-center border-dashed">
        Add item
      </Button>
    </div>
  );
}

function IconBtn({ label, onClick, disabled, danger, children }: { label: string; onClick: () => void; disabled?: boolean; danger?: boolean; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      disabled={disabled}
      className={cn("grid size-8 place-items-center rounded-md text-ink-faint disabled:opacity-25", danger ? "hover:bg-late-soft hover:text-late" : "hover:bg-ink/5 hover:text-ink")}
    >
      {children}
    </button>
  );
}
