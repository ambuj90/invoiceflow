"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { customerSchema, type CustomerInput } from "@/lib/validation";
import { api, ClientError } from "@/lib/client/api";
import type { CustomerRow } from "@/lib/client/types";
import { Field, Input, Textarea, TextField, Checkbox } from "@/components/ui/field";
import { Button } from "@/components/ui/button";
import { useUi } from "@/components/ui/toast";
import { useState } from "react";

/** Add / edit customer form. Used in the customer drawer and inside the invoice editor. */
export function CustomerForm({
  customer,
  onSaved,
  onCancel,
}: {
  customer?: CustomerRow | null;
  onSaved: (c: CustomerRow) => void;
  onCancel: () => void;
}) {
  const { toast } = useUi();
  const [sameShipping, setSameShipping] = useState(!customer || !customer.shippingAddress || customer.shippingAddress === customer.billingAddress);
  const { register, handleSubmit, setError, formState } = useForm<CustomerInput>({
    resolver: zodResolver(customerSchema),
    defaultValues: customer ?? { name: "", company: "", email: "", phone: "", billingAddress: "", shippingAddress: "", taxId: "", notes: "" },
  });
  const e = formState.errors;

  const onSubmit = handleSubmit(async (values) => {
    const body = { ...values, shippingAddress: sameShipping ? "" : values.shippingAddress };
    try {
      const saved = customer
        ? await api<CustomerRow>(`/api/customers/${customer.id}`, { method: "PATCH", body })
        : await api<CustomerRow>("/api/customers", { body });
      toast(customer ? "Customer updated" : `${saved.name} added`);
      onSaved(saved);
    } catch (err) {
      if (err instanceof ClientError) {
        Object.entries(err.fields).forEach(([k, m]) => setError(k as keyof CustomerInput, { message: m }));
        toast(err.message, "error");
      }
    }
  });

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label="Contact name" error={e.name?.message} {...register("name")} data-autofocus />
        <TextField label="Company" optional error={e.company?.message} {...register("company")} />
        <TextField label="Email" type="email" optional error={e.email?.message} {...register("email")} />
        <TextField label="Phone" type="tel" optional error={e.phone?.message} {...register("phone")} />
      </div>
      <Field label="Billing address" optional error={e.billingAddress?.message} htmlFor="c-billing">
        <Textarea id="c-billing" rows={3} {...register("billingAddress")} />
      </Field>
      <Checkbox label="Ship to the billing address" checked={sameShipping} onChange={(ev) => setSameShipping(ev.target.checked)} />
      {!sameShipping && (
        <Field label="Shipping address" error={e.shippingAddress?.message} htmlFor="c-shipping">
          <Textarea id="c-shipping" rows={3} {...register("shippingAddress")} />
        </Field>
      )}
      <TextField label="Tax ID (GSTIN, VAT no.)" optional error={e.taxId?.message} {...register("taxId")} />
      <Field label="Private notes" optional hint="Only you see these." htmlFor="c-notes">
        <Input id="c-notes" {...register("notes")} />
      </Field>
      <div className="flex justify-end gap-2 pt-2">
        <Button variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" loading={formState.isSubmitting}>
          {customer ? "Save customer" : "Add customer"}
        </Button>
      </div>
    </form>
  );
}
