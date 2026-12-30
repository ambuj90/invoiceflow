"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useRef, useState } from "react";
import useSWR from "swr";
import { useFieldArray, useForm, useWatch, type Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { ImageUp, Plus, Sparkles, Trash2 } from "lucide-react";
import { api, ClientError, fetcher } from "@/lib/client/api";
import type { SettingsResponse, Settings } from "@/lib/client/types";
import { businessSchema, settingsSchema } from "@/lib/validation";
import { CURRENCIES } from "@/lib/currency";
import { totalRate } from "@/lib/calc";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea, TextField } from "@/components/ui/field";
import { PageHeader, Panel, Segmented, Skeleton } from "@/components/ui/misc";
import { useUi } from "@/components/ui/toast";
import { DesignPanel } from "@/features/documents/editor/DesignPanel";
import { ContactPanel } from "./ContactPanel";

type Tab = "business" | "invoicing" | "taxes" | "appearance";
type BusinessValues = z.input<typeof businessSchema>;

export function SettingsPage() {
  const params = useSearchParams();
  const router = useRouter();
  const [tab, setTab] = useState<Tab>((params.get("tab") as Tab) || "business");
  const { data, error, mutate } = useSWR<SettingsResponse>("/api/settings", fetcher);
  const welcome = params.get("welcome") === "1";

  return (
    <>
      <PageHeader title="Settings" description="Your business details and the defaults used on every new invoice." />
      {welcome && (
        <div className="mb-5 flex gap-3 rounded-panel border border-brand-200 bg-brand-50 p-4 text-sm">
          <Sparkles className="mt-0.5 size-5 shrink-0 text-brand-600" />
          <div>
            <p className="font-semibold text-brand-800">Welcome to InvoiceFlow</p>
            <p className="text-brand-700">Add your address, tax number and logo first. They appear on every invoice you send.</p>
          </div>
        </div>
      )}
      <Segmented
        label="Settings sections"
        className="mb-5"
        value={tab}
        onChange={(t) => {
          setTab(t);
          router.replace(`/settings?tab=${t}`, { scroll: false });
        }}
        options={[
          { value: "business", label: "Business" },
          { value: "invoicing", label: "Invoicing" },
          { value: "taxes", label: "Taxes" },
          { value: "appearance", label: "Appearance" },
        ]}
      />
      {error ? (
        <p className="text-sm text-late">Couldn&apos;t load settings. Refresh to try again.</p>
      ) : !data ? (
        <Skeleton className="h-96 w-full max-w-3xl" />
      ) : tab === "business" ? (
        <>
          <BusinessForm data={data} onSaved={mutate} />
          <ContactPanel />
        </>
      ) : (
        <DefaultsForm key={tab} tab={tab} data={data} onSaved={mutate} />
      )}
    </>
  );
}

function BusinessForm({ data, onSaved }: { data: SettingsResponse; onSaved: () => void }) {
  const { toast } = useUi();
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const { register, handleSubmit, setError, formState } = useForm<BusinessValues>({
    resolver: zodResolver(businessSchema),
    defaultValues: data.business,
  });
  const e = formState.errors;

  const onSubmit = handleSubmit(async (values) => {
    try {
      await api("/api/settings", { method: "PUT", body: { business: values } });
      toast("Business details saved");
      onSaved();
    } catch (err) {
      if (err instanceof ClientError) {
        Object.entries(err.fields).forEach(([k, m]) => setError(k.replace(/^business\./, "") as keyof BusinessValues, { message: m }));
        toast(err.message, "error");
      }
    }
  });

  async function upload(file: File) {
    setUploading(true);
    try {
      const body = new FormData();
      body.append("logo", file);
      await api("/api/settings/logo", { body });
      toast("Logo updated");
      onSaved();
    } catch (err) {
      toast(err instanceof ClientError ? err.message : "Couldn't upload the logo", "error");
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  async function removeLogo() {
    await api("/api/settings/logo", { method: "DELETE" });
    toast("Logo removed");
    onSaved();
  }

  return (
    <form onSubmit={onSubmit} className="max-w-3xl space-y-5" noValidate>
      <Panel className="p-5">
        <h2 className="text-base font-semibold">Logo</h2>
        <p className="mt-0.5 text-sm text-ink-soft">PNG, JPEG or WebP, up to 300 KB. A wide logo on a transparent background looks best.</p>
        <div className="mt-4 flex flex-wrap items-center gap-4">
          <div className="grid h-20 w-44 place-items-center rounded-panel border border-dashed border-line-strong bg-paper p-2">
            {data.business.logo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={data.business.logo} alt="Current logo" className="max-h-full max-w-full object-contain" />
            ) : (
              <span className="text-xs text-ink-faint">No logo</span>
            )}
          </div>
          <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={(ev) => ev.target.files?.[0] && upload(ev.target.files[0])} />
          <Button variant="secondary" loading={uploading} onClick={() => fileRef.current?.click()} icon={<ImageUp className="size-4" />}>
            {data.business.logo ? "Replace logo" : "Upload logo"}
          </Button>
          {data.business.logo && (
            <Button variant="danger-ghost" onClick={removeLogo} icon={<Trash2 className="size-4" />}>
              Remove
            </Button>
          )}
        </div>
      </Panel>
      <Panel className="p-5">
        <h2 className="mb-4 text-base font-semibold">Business details</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label="Business name" error={e.name?.message} {...register("name")} />
          <TextField label="Email" type="email" optional error={e.email?.message} {...register("email")} />
          <TextField label="Phone" optional error={e.phone?.message} {...register("phone")} />
          <TextField label="Website" optional error={e.website?.message} {...register("website")} />
          <Field label="Address" optional htmlFor="b-address" className="sm:col-span-2">
            <Textarea id="b-address" rows={3} {...register("address")} />
          </Field>
          <TextField label="Tax number (GSTIN, VAT, ABN…)" optional error={e.taxId?.message} {...register("taxId")} />
          <TextField label="Registration number" optional error={e.registrationNumber?.message} {...register("registrationNumber")} />
        </div>
      </Panel>
      <div className="flex justify-end">
        <Button type="submit" loading={formState.isSubmitting}>
          Save business details
        </Button>
      </div>
    </form>
  );
}

function DefaultsForm({ tab, data, onSaved }: { tab: Exclude<Tab, "business">; data: SettingsResponse; onSaved: () => void }) {
  const { toast } = useUi();
  const { register, handleSubmit, control, setValue, formState } = useForm<Settings>({
    resolver: zodResolver(settingsSchema) as unknown as Resolver<Settings>,
    defaultValues: data.settings,
  });
  const taxes = useFieldArray({ control, name: "taxRates", keyName: "_key" });
  const e = formState.errors;
  const values = useWatch({ control }) as Settings;
  const taxRates = values.taxRates ?? [];

  const onSubmit = handleSubmit(
    async (values) => {
      try {
        await api("/api/settings", { method: "PUT", body: { settings: values } });
        toast("Settings saved");
        onSaved();
      } catch (err) {
        toast(err instanceof ClientError ? err.message : "Couldn't save settings", "error");
      }
    },
    () => toast("Some fields need attention", "error"),
  );

  const sample = `${values.invoicePrefix}${String(values.nextInvoiceNumber || 1).padStart(Number(values.numberPadding) || 1, "0")}`;

  return (
    <form onSubmit={onSubmit} className="max-w-3xl space-y-5" noValidate>
      {tab === "invoicing" && (
        <>
          <Panel className="p-5">
            <h2 className="mb-4 text-base font-semibold">Defaults for new invoices</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Currency" htmlFor="s-cur" hint="Dashboard totals use this currency">
                <Select id="s-cur" {...register("defaultCurrency")}>
                  {CURRENCIES.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.code} — {c.name}
                    </option>
                  ))}
                </Select>
              </Field>
              <TextField label="Payment due after (days)" type="number" min={0} max={365} error={e.defaultPaymentTermsDays?.message} {...register("defaultPaymentTermsDays", { valueAsNumber: true })} />
              <Field label="Default tax on new items" htmlFor="s-tax">
                <Select id="s-tax" {...register("defaultTaxRateId")}>
                  <option value="">No tax</option>
                  {taxRates.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </Select>
              </Field>
            </div>
          </Panel>
          <Panel className="p-5">
            <h2 className="text-base font-semibold">Numbering</h2>
            <p className="mt-0.5 mb-4 text-sm text-ink-soft">
              Your next invoice will be <strong className="text-ink">{sample}</strong>.
            </p>
            <div className="grid gap-4 sm:grid-cols-3">
              <TextField label="Invoice prefix" error={e.invoicePrefix?.message} {...register("invoicePrefix")} />
              <TextField label="Next invoice number" type="number" min={1} error={e.nextInvoiceNumber?.message} {...register("nextInvoiceNumber", { valueAsNumber: true })} />
              <TextField label="Digits" type="number" min={1} max={8} hint="Pads with zeros, e.g. 0042" error={e.numberPadding?.message} {...register("numberPadding", { valueAsNumber: true })} />
              <TextField label="Estimate prefix" error={e.estimatePrefix?.message} {...register("estimatePrefix")} />
              <TextField label="Next estimate number" type="number" min={1} error={e.nextEstimateNumber?.message} {...register("nextEstimateNumber", { valueAsNumber: true })} />
            </div>
          </Panel>
          <Panel className="space-y-4 p-5">
            <h2 className="text-base font-semibold">Default text</h2>
            <Field label="Payment details" htmlFor="s-pay" hint="Bank account, IFSC, UPI ID or payment link">
              <Textarea id="s-pay" rows={4} {...register("paymentInfo")} />
            </Field>
            <Field label="Notes" htmlFor="s-notes">
              <Textarea id="s-notes" rows={2} {...register("defaultNotes")} />
            </Field>
            <Field label="Terms and conditions" htmlFor="s-terms">
              <Textarea id="s-terms" rows={3} {...register("defaultTerms")} />
            </Field>
          </Panel>
        </>
      )}

      {tab === "taxes" && (
        <Panel className="p-5">
          <h2 className="text-base font-semibold">Tax rates</h2>
          <p className="mt-0.5 mb-4 text-sm text-ink-soft">
            Set up whatever your country uses. A rate can be split into parts, like GST 18% as CGST 9% and SGST 9%. Invoices keep the rates they were created with.
          </p>
          <div className="space-y-3">
            {taxes.fields.map((field, i) => (
              <TaxRow key={field._key} index={i} register={register} control={control} onRemove={() => taxes.remove(i)} total={totalRate(taxRates[i])} errors={e.taxRates?.[i]} />
            ))}
          </div>
          {typeof e.taxRates?.message === "string" && <p className="mt-2 text-sm text-late">{e.taxRates.message}</p>}
          {e.taxRates?.root?.message && <p className="mt-2 text-sm text-late">{e.taxRates.root.message}</p>}
          <Button
            variant="secondary"
            className="mt-4"
            icon={<Plus className="size-4" />}
            onClick={() => taxes.append({ id: `tax${Date.now().toString(36)}`, name: "", components: [{ name: "", rate: 0 }] })}
          >
            Add a tax rate
          </Button>
        </Panel>
      )}

      {tab === "appearance" && (
        <Panel className="p-5">
          <h2 className="text-base font-semibold">Default look</h2>
          <p className="mt-0.5 mb-5 text-sm text-ink-soft">New invoices and estimates start with this template. You can still change it per document.</p>
          <DesignPanel value={values.design} onChange={(d) => setValue("design", d, { shouldDirty: true })} />
        </Panel>
      )}

      <div className="flex justify-end">
        <Button type="submit" loading={formState.isSubmitting}>
          Save settings
        </Button>
      </div>
    </form>
  );
}

function TaxRow({
  index,
  register,
  control,
  onRemove,
  total,
  errors,
}: {
  index: number;
  register: ReturnType<typeof useForm<Settings>>["register"];
  control: ReturnType<typeof useForm<Settings>>["control"];
  onRemove: () => void;
  total: number;
  errors?: { name?: { message?: string }; components?: unknown };
}) {
  const parts = useFieldArray({ control, name: `taxRates.${index}.components` as const });
  return (
    <div className="rounded-panel border border-line p-3.5">
      <div className="flex items-start gap-2">
        <div className="flex-1">
          <Input aria-label="Tax name" placeholder="e.g. GST 18%" aria-invalid={errors?.name ? true : undefined} {...register(`taxRates.${index}.name`)} />
          {errors?.name && <p className="mt-1 text-xs text-late">{errors.name.message}</p>}
        </div>
        <span className="num mt-2.5 w-14 text-right text-sm font-semibold">{total}%</span>
        <button type="button" onClick={onRemove} aria-label="Remove tax rate" className="mt-1 grid size-8 place-items-center rounded-md text-ink-faint hover:bg-late-soft hover:text-late">
          <Trash2 className="size-4" />
        </button>
      </div>
      <div className="mt-2 space-y-2 pl-3">
        {parts.fields.map((f, j) => (
          <div key={f.id} className="flex items-center gap-2">
            <Input aria-label="Component name" placeholder="CGST" className="h-9 flex-1" {...register(`taxRates.${index}.components.${j}.name`)} />
            <div className="relative w-28">
              <Input aria-label="Component rate" type="number" step="0.01" min="0" max="100" className="num h-9 pr-7" {...register(`taxRates.${index}.components.${j}.rate`, { valueAsNumber: true })} />
              <span className="pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2 text-xs text-ink-faint">%</span>
            </div>
            <button type="button" disabled={parts.fields.length === 1} onClick={() => parts.remove(j)} aria-label="Remove component" className="grid size-8 place-items-center rounded-md text-ink-faint hover:bg-ink/5 disabled:opacity-25">
              <Trash2 className="size-3.5" />
            </button>
          </div>
        ))}
        {parts.fields.length < 4 && (
          <button type="button" onClick={() => parts.append({ name: "", rate: 0 })} className="text-xs font-semibold text-brand-600 hover:underline">
            Split into another part
          </button>
        )}
      </div>
    </div>
  );
}
