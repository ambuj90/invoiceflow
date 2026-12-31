"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useSyncExternalStore } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { registerSchema } from "@/lib/validation";
import { api, ClientError } from "@/lib/client/api";
import { Button } from "@/components/ui/button";
import { Checkbox, TextField } from "@/components/ui/field";
import { PasswordField } from "@/components/ui/password-field";
import { CONTACT_LABEL } from "@/lib/contact";
import { hasKeptBill, saveKeptBill } from "@/lib/client/keep-bill";

type Values = z.input<typeof registerSchema>;
const never = () => () => {};

export default function RegisterPage() {
  const router = useRouter();
  const [formError, setFormError] = useState("");
  const keeping = useSyncExternalStore(never, hasKeptBill, () => false);
  const { register, handleSubmit, setError, formState } = useForm<Values>({ resolver: zodResolver(registerSchema) });

  const onSubmit = handleSubmit(async (values) => {
    setFormError("");
    try {
      await api("/api/auth/register", { body: values });
      // The account exists now, so a problem with the demo bill must not look like a failed sign-up.
      const bill = await saveKeptBill().catch(() => null);
      router.replace(bill ? `/invoices/${bill}?welcome=1` : "/settings?welcome=1");
      router.refresh();
    } catch (err) {
      if (err instanceof ClientError) {
        Object.entries(err.fields).forEach(([k, m]) => setError(k as keyof Values, { message: m }));
        setFormError(err.message);
      } else setFormError("Couldn't create the account. Try again.");
    }
  });

  const e = formState.errors;
  return (
    <>
      <h1 className="text-[1.75rem] font-semibold">Create your account</h1>
      <p className="mt-1 mb-8 text-sm text-ink-soft">
        Already have one?{" "}
        <Link href="/login" className="font-semibold text-brand-600 hover:underline">
          Sign in
        </Link>
      </p>
      {keeping && (
        <p role="note" className="mb-5 rounded-panel bg-brand-50 px-4 py-3 text-sm text-brand-700">
          The bill you made in the demo will be saved here as a draft, in your business name.
        </p>
      )}
      <form method="post" onSubmit={onSubmit} className="space-y-4" noValidate>
        {formError && (
          <p role="alert" className="rounded-field bg-late-soft px-3 py-2.5 text-sm text-late">
            {formError}
          </p>
        )}
        <TextField label="Your name" autoComplete="name" error={e.name?.message} {...register("name")} />
        <TextField label="Business name" autoComplete="organization" hint="Shown on your invoices. You can change it later." error={e.businessName?.message} {...register("businessName")} />
        <TextField label="Work email" type="email" autoComplete="email" error={e.email?.message} {...register("email")} />
        <PasswordField label="Password" autoComplete="new-password" hint="At least 8 characters, with a letter and a number. Tap the eye to check it." error={e.password?.message} {...register("password")} />
        <TextField label="WhatsApp number" optional type="tel" autoComplete="tel" hint="Only if you want help from us. It isn't shown on your invoices." error={e.phone?.message} {...register("phone")} />
        <Checkbox className="items-start leading-snug [&>input]:mt-0.5 [&>input]:shrink-0" label={CONTACT_LABEL} {...register("contactOk")} />
        <Button type="submit" className="w-full justify-center" size="lg" loading={formState.isSubmitting}>
          Create account
        </Button>
        <p className="text-xs text-ink-faint">
          By creating an account you agree to the{" "}
          <Link href="/terms" className="underline hover:text-ink">
            terms
          </Link>{" "}
          and{" "}
          <Link href="/privacy" className="underline hover:text-ink">
            privacy page
          </Link>
          .
        </p>
      </form>
    </>
  );
}
