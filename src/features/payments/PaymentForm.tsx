"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { paymentUpdateSchema } from "@/lib/validation";
import { PAYMENT_METHODS, PAYMENT_METHOD_LABELS } from "@/lib/status";
import { formatMoney, type CurrencyCode } from "@/lib/currency";
import { todayIso } from "@/lib/dates";
import { api, ClientError } from "@/lib/client/api";
import type { PaymentRow } from "@/lib/client/types";
import { Field, Input, Select, TextField } from "@/components/ui/field";
import { Button } from "@/components/ui/button";
import { useUi } from "@/components/ui/toast";

type Values = z.input<typeof paymentUpdateSchema>;

/** Record a new payment against an invoice, or edit an existing one. */
export function PaymentForm({
  invoiceId,
  invoiceNumber,
  currency,
  amountDue,
  payment,
  onDone,
  onCancel,
}: {
  invoiceId: string;
  invoiceNumber: string;
  currency: CurrencyCode;
  amountDue: number;
  payment?: PaymentRow | null;
  onDone: () => void;
  onCancel: () => void;
}) {
  const { toast } = useUi();
  const { register, handleSubmit, setValue, setError, formState } = useForm<Values>({
    resolver: zodResolver(paymentUpdateSchema),
    defaultValues: payment
      ? { date: payment.date.slice(0, 10), amount: payment.amount, method: payment.method, reference: payment.reference, notes: payment.notes }
      : { date: todayIso(), amount: amountDue, method: "bank_transfer", reference: "", notes: "" },
  });
  const e = formState.errors;

  const onSubmit = handleSubmit(async (values) => {
    try {
      if (payment) await api(`/api/payments/${payment.id}`, { method: "PATCH", body: values });
      else await api("/api/payments", { body: { ...values, invoiceId } });
      toast(payment ? "Payment updated" : `Payment of ${formatMoney(values.amount, currency)} recorded on ${invoiceNumber}`);
      onDone();
    } catch (err) {
      if (err instanceof ClientError) {
        Object.entries(err.fields).forEach(([k, m]) => setError(k as keyof Values, { message: m }));
        toast(err.message, "error");
      }
    }
  });

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      {!payment && (
        <p className="rounded-field bg-paper px-3 py-2 text-sm text-ink-soft">
          Balance due on {invoiceNumber}: <strong className="num text-ink">{formatMoney(amountDue, currency)}</strong>
        </p>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={`Amount (${currency})`} htmlFor="p-amount" error={e.amount?.message}>
          <div className="flex gap-2">
            <Input id="p-amount" type="number" step="0.01" min="0" inputMode="decimal" className="num" aria-invalid={e.amount ? true : undefined} {...register("amount", { valueAsNumber: true })} data-autofocus />
            {!payment && (
              <Button variant="secondary" size="sm" className="h-10" onClick={() => setValue("amount", amountDue, { shouldValidate: true })}>
                Full
              </Button>
            )}
          </div>
        </Field>
        <TextField label="Payment date" type="date" error={e.date?.message} {...register("date")} />
        <Field label="Method" htmlFor="p-method">
          <Select id="p-method" {...register("method")}>
            {PAYMENT_METHODS.map((m) => (
              <option key={m} value={m}>
                {PAYMENT_METHOD_LABELS[m]}
              </option>
            ))}
          </Select>
        </Field>
        <TextField label="Reference" optional placeholder="UTR, cheque no., transaction ID" error={e.reference?.message} {...register("reference")} />
      </div>
      <TextField label="Notes" optional error={e.notes?.message} {...register("notes")} />
      <div className="flex justify-end gap-2 pt-1">
        <Button variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" loading={formState.isSubmitting}>
          {payment ? "Save payment" : "Record payment"}
        </Button>
      </div>
    </form>
  );
}
