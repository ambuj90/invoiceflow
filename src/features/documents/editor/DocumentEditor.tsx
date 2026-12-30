"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { useForm, useWatch, type Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import useSWR from "swr";
import { ArrowLeft, ChevronDown, Eye, PencilLine, Plus, Send, UserPlus } from "lucide-react";
import { estimateSchema, invoiceSchema } from "@/lib/validation";
import { CURRENCIES, formatMoney } from "@/lib/currency";
import { calculateDocument } from "@/lib/calc";
import { buildDocumentView } from "@/lib/document-view";
import { addDays, daysBetween, todayIso } from "@/lib/dates";
import { defaultDesign } from "@/lib/templates";
import { api, ClientError, fetcher } from "@/lib/client/api";
import type { CustomerRow, FullDocument, Paged, Party, ProductRow, SettingsResponse } from "@/lib/client/types";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { Modal } from "@/components/ui/overlay";
import { Panel, Segmented, Skeleton } from "@/components/ui/misc";
import { useUi } from "@/components/ui/toast";
import { CustomerForm } from "@/features/customers/CustomerForm";
import { DocumentPreview } from "../DocumentPreview";
import { FitPreview } from "./FitPreview";
import { ItemsEditor, blankItem } from "./ItemsEditor";
import { DesignPanel } from "./DesignPanel";
import type { DocForm } from "./types";
import { rememberDemoBill } from "@/lib/client/keep-bill";
import { cn } from "@/lib/cn";

type Kind = "invoice" | "estimate";

const EMPTY_PARTY: Party = { name: "", company: "", email: "", phone: "", address: "", shippingAddress: "", website: "", taxId: "", registrationNumber: "" };

const TERM_OPTIONS = [
  { days: 0, label: "Due on receipt" },
  { days: 7, label: "Net 7" },
  { days: 15, label: "Net 15" },
  { days: 30, label: "Net 30" },
  { days: 45, label: "Net 45" },
  { days: 60, label: "Net 60" },
];

function customerToParty(c: CustomerRow): Party {
  return {
    ...EMPTY_PARTY,
    name: c.name,
    company: c.company,
    email: c.email,
    phone: c.phone,
    address: c.billingAddress,
    shippingAddress: c.shippingAddress,
    taxId: c.taxId,
  };
}

/** Builds starting values for a new document from the business settings. */
function newDefaults(kind: Kind, s: SettingsResponse, customer?: CustomerRow): DocForm {
  const today = todayIso();
  const days = s.settings.defaultPaymentTermsDays;
  const design = { ...defaultDesign(), ...s.settings.design, title: kind === "invoice" ? s.settings.design?.title || "Invoice" : "Estimate" };
  return {
    customerId: customer?.id ?? "",
    number: "",
    issueDate: today,
    dueDate: addDays(today, days),
    expiryDate: addDays(today, 30),
    paymentTerms: TERM_OPTIONS.find((t) => t.days === days)?.label ?? `Net ${days}`,
    reference: "",
    currency: s.settings.defaultCurrency,
    from: {
      ...EMPTY_PARTY,
      name: s.business.name,
      email: s.business.email,
      phone: s.business.phone,
      address: s.business.address,
      website: s.business.website,
      taxId: s.business.taxId,
      registrationNumber: s.business.registrationNumber,
    },
    billTo: customer ? customerToParty(customer) : EMPTY_PARTY,
    items: [blankItem(s.settings.defaultTaxRateId)],
    taxRates: s.settings.taxRates,
    shipping: 0,
    otherCharges: 0,
    otherChargesLabel: "",
    notes: s.settings.defaultNotes,
    terms: s.settings.defaultTerms,
    paymentInfo: kind === "invoice" ? s.settings.paymentInfo : "",
    design,
  };
}

/** Merges the document's stored tax snapshot with current settings so old rates keep working. */
function existingDefaults(doc: FullDocument, s: SettingsResponse): DocForm {
  const own = doc.taxRates ?? [];
  const rates = [...own, ...s.settings.taxRates.filter((r) => !own.some((d) => d.id === r.id))];
  return {
    customerId: doc.customerId,
    number: doc.number,
    issueDate: doc.issueDate,
    dueDate: doc.dueDate ?? addDays(doc.issueDate, 15),
    expiryDate: doc.expiryDate ?? addDays(doc.issueDate, 30),
    paymentTerms: doc.paymentTerms ?? "",
    reference: doc.reference,
    currency: doc.currency,
    from: { ...EMPTY_PARTY, ...doc.from },
    billTo: { ...EMPTY_PARTY, ...doc.billTo },
    items: doc.items.map((i) => ({ ...i, productId: i.productId ?? "" })),
    taxRates: rates,
    shipping: doc.shipping,
    otherCharges: doc.otherCharges,
    otherChargesLabel: doc.otherChargesLabel,
    notes: doc.notes,
    terms: doc.terms,
    paymentInfo: doc.paymentInfo,
    design: { ...defaultDesign(), ...doc.design },
  };
}

export function DocumentEditor({ kind, id, initialCustomerId }: { kind: Kind; id?: string; initialCustomerId?: string }) {
  const settings = useSWR<SettingsResponse>("/api/settings", fetcher);
  const customers = useSWR<Paged<CustomerRow>>("/api/customers?limit=100&sort=name", fetcher);
  const products = useSWR<Paged<ProductRow>>("/api/products?limit=200", fetcher);
  const existing = useSWR<FullDocument>(id ? `/api/${kind}s/${id}` : null, fetcher);

  const error = settings.error || customers.error || existing.error;
  if (error) {
    return (
      <div className="rounded-panel border border-late/30 bg-late-soft p-6 text-sm text-late">
        {error instanceof ClientError && error.status === 404 ? `This ${kind} doesn't exist or was deleted.` : "Couldn't load the editor. Refresh to try again."}{" "}
        <Link href={`/${kind}s`} className="font-semibold underline">
          Back to {kind}s
        </Link>
      </div>
    );
  }
  if (!settings.data || !customers.data || !products.data || (id && !existing.data)) return <EditorSkeleton />;

  const initialCustomer = customers.data.items.find((c) => c.id === initialCustomerId);
  const defaults = existing.data ? existingDefaults(existing.data, settings.data) : newDefaults(kind, settings.data, initialCustomer);

  return (
    <EditorForm
      kind={kind}
      id={id}
      defaults={defaults}
      settings={settings.data}
      customers={customers.data.items}
      products={products.data.items}
      onCustomerAdded={() => customers.mutate()}
      locked={existing.data?.status === "converted"}
      currentStatus={existing.data?.status}
    />
  );
}

function EditorForm({
  kind,
  id,
  defaults,
  settings,
  customers,
  products,
  onCustomerAdded,
  locked,
  currentStatus,
}: {
  kind: Kind;
  id?: string;
  defaults: DocForm;
  settings: SettingsResponse;
  customers: CustomerRow[];
  products: ProductRow[];
  onCustomerAdded: () => void;
  locked?: boolean;
  currentStatus?: string;
}) {
  const router = useRouter();
  const { toast } = useUi();
  const [mobileTab, setMobileTab] = useState<"edit" | "preview">("edit");
  const [addingCustomer, setAddingCustomer] = useState(false);
  const [saving, setSaving] = useState<"draft" | "send" | null>(null);
  const [localCustomers, setLocalCustomers] = useState(customers);

  const schema = kind === "invoice" ? invoiceSchema : estimateSchema;
  const form = useForm<DocForm>({
    resolver: zodResolver(schema) as unknown as Resolver<DocForm>,
    defaultValues: defaults,
    mode: "onTouched",
  });
  const { register, control, handleSubmit, setValue, setError, formState } = form;
  const values = useWatch({ control }) as DocForm;
  const errors = formState.errors;

  // Warn before leaving with unsaved changes.
  useEffect(() => {
    const handler = (e: BeforeUnloadEvent) => {
      if (formState.isDirty && !formState.isSubmitSuccessful) e.preventDefault();
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [formState.isDirty, formState.isSubmitSuccessful]);

  const view = useMemo(
    () =>
      buildDocumentView({
        kind,
        number: values.number,
        issueDate: values.issueDate,
        dueDate: kind === "invoice" ? values.dueDate : values.expiryDate,
        reference: values.reference,
        paymentTerms: kind === "invoice" ? values.paymentTerms : "",
        currency: values.currency,
        from: values.from,
        billTo: values.billTo,
        logo: settings.business.logo,
        items: (values.items ?? []).map((i) => ({ ...i, quantity: Number(i.quantity) || 0, unitPrice: Number(i.unitPrice) || 0, discountValue: Number(i.discountValue) || 0 })),
        taxRates: values.taxRates ?? [],
        shipping: Number(values.shipping) || 0,
        otherCharges: Number(values.otherCharges) || 0,
        otherChargesLabel: values.otherChargesLabel,
        notes: values.notes,
        terms: values.terms,
        paymentInfo: values.paymentInfo,
        design: values.design,
      }),
    [values, kind, settings.business.logo],
  );

  const totals = calculateDocument(
    { items: (values.items ?? []).map((i) => ({ ...i, quantity: Number(i.quantity) || 0, unitPrice: Number(i.unitPrice) || 0, discountValue: Number(i.discountValue) || 0 })), shipping: Number(values.shipping) || 0, otherCharges: Number(values.otherCharges) || 0 },
    values.taxRates ?? [],
  );

  function pickCustomer(customerId: string) {
    setValue("customerId", customerId, { shouldDirty: true, shouldValidate: true });
    const c = localCustomers.find((x) => x.id === customerId);
    if (c) setValue("billTo", customerToParty(c), { shouldDirty: true });
  }

  function applyTerms(days: number) {
    const label = TERM_OPTIONS.find((t) => t.days === days)?.label ?? "";
    setValue("paymentTerms", label, { shouldDirty: true });
    setValue("dueDate", addDays(values.issueDate || todayIso(), days), { shouldDirty: true, shouldValidate: true });
  }

  const save = (mode: "draft" | "send") =>
    handleSubmit(
      async (data) => {
        setSaving(mode);
        // New documents start as drafts; "send" marks them sent; plain edits keep the current status.
        const status = mode === "send" ? "sent" : id ? undefined : "draft";
        const payload = { ...data, ...(status ? { status } : {}) };
        try {
          const saved = id
            ? await api<{ id: string; number: string }>(`/api/${kind}s/${id}`, { method: "PUT", body: payload })
            : await api<{ id: string; number: string }>(`/api/${kind}s`, { body: payload });
          toast(mode === "send" ? `${saved.number} saved and marked as sent` : id ? `${saved.number} saved` : `${saved.number} created`);
          if (!id && kind === "invoice") rememberDemoBill(saved.id);
          router.push(`/${kind}s/${saved.id}`);
          router.refresh();
        } catch (err) {
          if (err instanceof ClientError) {
            Object.entries(err.fields).forEach(([k, m]) => setError(k as keyof DocForm, { message: m }));
            toast(err.message, "error");
          } else toast("Couldn't save. Check your connection and try again.", "error");
          setSaving(null);
        }
      },
      () => {
        toast("Some fields need attention before saving", "error");
        setMobileTab("edit");
      },
    )();

  const termDays = daysBetween(values.issueDate || todayIso(), values.dueDate || todayIso());
  const noun = kind === "invoice" ? "invoice" : "estimate";
  const showSend = !id || currentStatus === "draft";

  return (
    <div className="pb-20 lg:pb-0">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <Link href={id ? `/${kind}s/${id}` : `/${kind}s`} className="mb-1 inline-flex items-center gap-1 text-sm text-ink-soft hover:text-ink">
            <ArrowLeft className="size-4" /> {id ? `Back to ${defaults.number}` : `All ${noun}s`}
          </Link>
          <h1 className="text-2xl font-semibold">{id ? `Edit ${defaults.number}` : `New ${noun}`}</h1>
        </div>
        <div className="hidden gap-2 lg:flex">
          <Button variant="secondary" onClick={() => save("draft")} loading={saving === "draft"} disabled={!!saving || locked}>
            {id ? "Save changes" : "Save as draft"}
          </Button>
          {showSend && (
            <Button onClick={() => save("send")} loading={saving === "send"} disabled={!!saving || locked} icon={<Send className="size-4" />}>
              Save and mark as sent
            </Button>
          )}
        </div>
      </div>

      {locked && (
        <p className="mb-4 rounded-panel border border-due/30 bg-due-soft px-4 py-3 text-sm text-due">
          This estimate has been converted to an invoice, so it can no longer be edited.
        </p>
      )}

      <Segmented
        label="Editor view"
        className="mb-4 lg:hidden"
        value={mobileTab}
        onChange={setMobileTab}
        options={[
          { value: "edit", label: "Edit" },
          { value: "preview", label: "Preview" },
        ]}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] xl:grid-cols-[minmax(0,640px)_minmax(0,1fr)]">
        <form className={cn("space-y-5", mobileTab === "preview" && "hidden lg:block")} onSubmit={(e) => e.preventDefault()} noValidate>
          <Section title="Customer">
            <div className="flex gap-2">
              <div className="flex-1">
                <Select aria-label="Customer" aria-invalid={errors.customerId ? true : undefined} value={values.customerId} onChange={(e) => pickCustomer(e.target.value)}>
                  <option value="">Choose a customer…</option>
                  {localCustomers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                      {c.company ? ` — ${c.company}` : ""}
                    </option>
                  ))}
                </Select>
                {errors.customerId && <p className="mt-1 text-xs text-late">{errors.customerId.message === "Invalid id" ? "Choose a customer" : errors.customerId.message}</p>}
              </div>
              <Button variant="secondary" onClick={() => setAddingCustomer(true)} icon={<UserPlus className="size-4" />}>
                <span className="hidden sm:inline">New</span>
              </Button>
            </div>
            {values.customerId && (
              <Collapsible title="Billing details on this document" hint="Changes here only affect this document">
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label="Name" htmlFor="bt-name" error={errors.billTo?.name?.message}>
                    <Input id="bt-name" {...register("billTo.name")} />
                  </Field>
                  <Field label="Company" htmlFor="bt-company">
                    <Input id="bt-company" {...register("billTo.company")} />
                  </Field>
                  <Field label="Email" htmlFor="bt-email" error={errors.billTo?.email?.message}>
                    <Input id="bt-email" type="email" {...register("billTo.email")} />
                  </Field>
                  <Field label="Phone" htmlFor="bt-phone">
                    <Input id="bt-phone" {...register("billTo.phone")} />
                  </Field>
                  <Field label="Billing address" htmlFor="bt-address" className="sm:col-span-2">
                    <Textarea id="bt-address" rows={2} {...register("billTo.address")} />
                  </Field>
                  <Field label="Shipping address" htmlFor="bt-ship" hint="Leave empty to ship to the billing address" className="sm:col-span-2">
                    <Textarea id="bt-ship" rows={2} {...register("billTo.shippingAddress")} />
                  </Field>
                  <Field label="Tax ID" htmlFor="bt-tax">
                    <Input id="bt-tax" {...register("billTo.taxId")} />
                  </Field>
                </div>
              </Collapsible>
            )}
          </Section>

          <Section title={kind === "invoice" ? "Invoice details" : "Estimate details"}>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={kind === "invoice" ? "Invoice number" : "Estimate number"} htmlFor="d-number" hint={id ? undefined : "Leave blank to use the next number"} error={errors.number?.message}>
                <Input id="d-number" placeholder={id ? "" : `${kind === "invoice" ? settings.settings.invoicePrefix : settings.settings.estimatePrefix}${String(kind === "invoice" ? settings.settings.nextInvoiceNumber : settings.settings.nextEstimateNumber).padStart(settings.settings.numberPadding, "0")}`} {...register("number")} />
              </Field>
              <Field label="Reference" optional htmlFor="d-ref" hint="PO number or project code" error={errors.reference?.message}>
                <Input id="d-ref" {...register("reference")} />
              </Field>
              <Field label={kind === "invoice" ? "Invoice date" : "Estimate date"} htmlFor="d-issue" error={errors.issueDate?.message}>
                <Input id="d-issue" type="date" {...register("issueDate")} />
              </Field>
              {kind === "invoice" ? (
                <Field label="Due date" htmlFor="d-due" error={errors.dueDate?.message}>
                  <Input id="d-due" type="date" {...register("dueDate")} />
                </Field>
              ) : (
                <Field label="Valid until" htmlFor="d-exp" error={errors.expiryDate?.message}>
                  <Input id="d-exp" type="date" {...register("expiryDate")} />
                </Field>
              )}
              {kind === "invoice" && (
                <Field label="Payment terms" htmlFor="d-terms">
                  <Select id="d-terms" value={TERM_OPTIONS.some((t) => t.days === termDays) ? String(termDays) : "custom"} onChange={(e) => e.target.value !== "custom" && applyTerms(Number(e.target.value))}>
                    {TERM_OPTIONS.map((t) => (
                      <option key={t.days} value={t.days}>
                        {t.label}
                      </option>
                    ))}
                    <option value="custom">Custom due date</option>
                  </Select>
                </Field>
              )}
              <Field label="Currency" htmlFor="d-cur">
                <Select id="d-cur" {...register("currency")}>
                  {CURRENCIES.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.code} — {c.name}
                    </option>
                  ))}
                </Select>
              </Field>
            </div>
          </Section>

          <Section title="Items">
            <ItemsEditor
              control={control}
              register={register}
              setValue={setValue}
              errors={errors}
              products={products}
              taxRates={values.taxRates ?? []}
              currency={values.currency}
              defaultTaxRateId={settings.settings.defaultTaxRateId}
            />
            {!values.from?.taxId?.trim() && totals.taxSummary.some((t) => /GST/i.test(t.name) && t.amount > 0) && (
              <p role="note" className="mt-3 rounded-field bg-due-soft px-3 py-2.5 text-sm text-due">
                This {kind} charges GST but has no GSTIN. Only a GST-registered business can charge GST. Add your GSTIN in Settings, or set Tax to none.
              </p>
            )}
            {(values.taxRates ?? []).length === 0 && (
              <p className="mt-3 text-xs text-ink-soft">
                No taxes set up yet.{" "}
                <Link href="/settings?tab=taxes" className="font-semibold text-brand-600 hover:underline">
                  Add GST, VAT or your own rates
                </Link>
              </p>
            )}
          </Section>

          <Section title="Charges and totals">
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Shipping" htmlFor="c-ship" error={errors.shipping?.message}>
                <Input id="c-ship" type="number" step="0.01" min="0" inputMode="decimal" className="num" {...register("shipping", { valueAsNumber: true })} />
              </Field>
              <Field label="Other charges" htmlFor="c-other" error={errors.otherCharges?.message}>
                <Input id="c-other" type="number" step="0.01" min="0" inputMode="decimal" className="num" {...register("otherCharges", { valueAsNumber: true })} />
              </Field>
              <Field label="Label for other charges" htmlFor="c-other-label">
                <Input id="c-other-label" placeholder="Packaging" {...register("otherChargesLabel")} />
              </Field>
            </div>
            <dl className="mt-5 space-y-1.5 rounded-panel bg-paper p-4 text-sm">
              <Row label="Subtotal" value={formatMoney(totals.subtotal, values.currency)} />
              {totals.discountTotal > 0 && <Row label="Discounts" value={`− ${formatMoney(totals.discountTotal, values.currency)}`} />}
              {totals.taxSummary.map((t) => (
                <Row key={`${t.name}${t.rate}`} label={`${t.name} ${t.rate}%`} value={formatMoney(t.amount, values.currency)} muted />
              ))}
              {totals.shipping > 0 && <Row label="Shipping" value={formatMoney(totals.shipping, values.currency)} />}
              {totals.otherCharges > 0 && <Row label={values.otherChargesLabel || "Other charges"} value={formatMoney(totals.otherCharges, values.currency)} />}
              <div className="mt-2 flex items-baseline justify-between border-t border-line-strong pt-2.5">
                <dt className="font-semibold">Total</dt>
                <dd className="num font-display text-xl font-semibold">{formatMoney(totals.grandTotal, values.currency)}</dd>
              </div>
            </dl>
          </Section>

          <Section title="Notes, terms and payment details">
            <div className="grid gap-4">
              {kind === "invoice" && (
                <Field label="Payment details" htmlFor="n-pay" hint="Bank account, UPI ID or payment link shown on the invoice">
                  <Textarea id="n-pay" rows={3} {...register("paymentInfo")} />
                </Field>
              )}
              <Field label="Notes to the customer" htmlFor="n-notes">
                <Textarea id="n-notes" rows={2} {...register("notes")} />
              </Field>
              <Field label="Terms and conditions" htmlFor="n-terms">
                <Textarea id="n-terms" rows={3} {...register("terms")} />
              </Field>
            </div>
          </Section>

          <Section title="Your business on this document" collapsible defaultOpen={!defaults.from.name}>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Business name" htmlFor="f-name" error={errors.from?.name?.message}>
                <Input id="f-name" {...register("from.name")} />
              </Field>
              <Field label="Email" htmlFor="f-email" error={errors.from?.email?.message}>
                <Input id="f-email" type="email" {...register("from.email")} />
              </Field>
              <Field label="Phone" htmlFor="f-phone">
                <Input id="f-phone" {...register("from.phone")} />
              </Field>
              <Field label="Website" htmlFor="f-web">
                <Input id="f-web" {...register("from.website")} />
              </Field>
              <Field label="Address" htmlFor="f-address" className="sm:col-span-2">
                <Textarea id="f-address" rows={2} {...register("from.address")} />
              </Field>
              <Field label="Tax ID (GSTIN, VAT no.)" htmlFor="f-tax">
                <Input id="f-tax" {...register("from.taxId")} />
              </Field>
              <Field label="Registration number" htmlFor="f-reg">
                <Input id="f-reg" {...register("from.registrationNumber")} />
              </Field>
            </div>
            <p className="mt-3 text-xs text-ink-soft">
              {settings.business.logo ? "Your logo comes from " : "No logo yet. Upload one in "}
              <Link href="/settings" className="font-semibold text-brand-600 hover:underline">
                Settings
              </Link>
              .
            </p>
          </Section>

          <Section title="Appearance" collapsible defaultOpen>
            <DesignPanel value={values.design} onChange={(d) => setValue("design", d, { shouldDirty: true })} />
          </Section>
        </form>

        <div className={cn("lg:block", mobileTab === "edit" && "hidden")}>
          <div className="lg:sticky lg:top-6">
            <div className="mb-2 hidden items-center justify-between text-xs text-ink-faint lg:flex">
              <span className="inline-flex items-center gap-1.5">
                <Eye className="size-3.5" /> Live preview
              </span>
              <span>The PDF uses this exact layout</span>
            </div>
            <div className="rounded-panel bg-[#e9ecf1] p-3 sm:p-5 lg:max-h-[calc(100dvh-5rem)] lg:overflow-y-auto">
              <FitPreview>
                <DocumentPreview view={view} />
              </FitPreview>
            </div>
          </div>
        </div>
      </div>

      {/* Sticky actions on phones and tablets */}
      <div className="fixed inset-x-0 bottom-[calc(57px+env(safe-area-inset-bottom))] z-20 flex gap-2 border-t border-line bg-white/95 px-4 py-3 backdrop-blur lg:hidden">
        <Button variant="secondary" className="flex-1 justify-center" onClick={() => save("draft")} loading={saving === "draft"} disabled={!!saving || locked}>
          {id ? "Save" : "Save draft"}
        </Button>
        {showSend ? (
          <Button className="flex-1 justify-center" onClick={() => save("send")} loading={saving === "send"} disabled={!!saving || locked}>
            Save and send
          </Button>
        ) : (
          <Button variant="ghost" onClick={() => setMobileTab(mobileTab === "edit" ? "preview" : "edit")} icon={mobileTab === "edit" ? <Eye className="size-4" /> : <PencilLine className="size-4" />}>
            {mobileTab === "edit" ? "Preview" : "Edit"}
          </Button>
        )}
      </div>

      <Modal open={addingCustomer} onClose={() => setAddingCustomer(false)} title="New customer" description="They'll be saved to your customer list.">
        <CustomerForm
          onCancel={() => setAddingCustomer(false)}
          onSaved={(c) => {
            setLocalCustomers((list) => [...list, c].sort((a, b) => a.name.localeCompare(b.name)));
            setValue("customerId", c.id, { shouldDirty: true, shouldValidate: true });
            setValue("billTo", customerToParty(c), { shouldDirty: true });
            setAddingCustomer(false);
            onCustomerAdded();
          }}
        />
      </Modal>
    </div>
  );
}

function Section({ title, children, collapsible, defaultOpen = true }: { title: string; children: ReactNode; collapsible?: boolean; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <Panel className="p-4 sm:p-5">
      {collapsible ? (
        <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="flex w-full items-center justify-between text-left">
          <h2 className="text-base font-semibold">{title}</h2>
          <ChevronDown className={cn("size-5 text-ink-faint transition-transform", open && "rotate-180")} />
        </button>
      ) : (
        <h2 className="text-base font-semibold">{title}</h2>
      )}
      {(!collapsible || open) && <div className="mt-4">{children}</div>}
    </Panel>
  );
}

function Collapsible({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="mt-3">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="inline-flex items-center gap-1 text-[0.8125rem] font-semibold text-brand-600">
        <Plus className={cn("size-4 transition-transform", open && "rotate-45")} /> {title}
      </button>
      {open && (
        <div className="mt-3">
          {hint && <p className="mb-3 text-xs text-ink-faint">{hint}</p>}
          {children}
        </div>
      )}
    </div>
  );
}

function Row({ label, value, muted }: { label: string; value: string; muted?: boolean }) {
  return (
    <div className={cn("flex justify-between", muted && "text-ink-soft")}>
      <dt>{label}</dt>
      <dd className="num">{value}</dd>
    </div>
  );
}

function EditorSkeleton() {
  return (
    <div className="grid gap-6 lg:grid-cols-2" role="status" aria-label="Loading editor">
      <div className="space-y-5">
        <Skeleton className="h-9 w-52" />
        {[0, 1, 2].map((i) => (
          <Panel key={i} className="space-y-3 p-5">
            <Skeleton className="h-5 w-32" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-2/3" />
          </Panel>
        ))}
      </div>
      <Skeleton className="hidden aspect-[1/1.41] w-full lg:block" />
    </div>
  );
}
