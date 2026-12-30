"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { registerSchema } from "@/lib/validation";
import { api, ClientError } from "@/lib/client/api";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/field";

type Values = z.input<typeof registerSchema>;

export default function RegisterPage() {
  const router = useRouter();
  const [formError, setFormError] = useState("");
  const { register, handleSubmit, setError, formState } = useForm<Values>({ resolver: zodResolver(registerSchema) });

  const onSubmit = handleSubmit(async (values) => {
    setFormError("");
    try {
      await api("/api/auth/register", { body: values });
      router.replace("/settings?welcome=1");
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
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        {formError && (
          <p role="alert" className="rounded-field bg-late-soft px-3 py-2.5 text-sm text-late">
            {formError}
          </p>
        )}
        <TextField label="Your name" autoComplete="name" error={e.name?.message} {...register("name")} />
        <TextField label="Business name" autoComplete="organization" hint="Shown on your invoices. You can change it later." error={e.businessName?.message} {...register("businessName")} />
        <TextField label="Work email" type="email" autoComplete="email" error={e.email?.message} {...register("email")} />
        <TextField label="Password" type="password" autoComplete="new-password" hint="At least 8 characters, with a letter and a number." error={e.password?.message} {...register("password")} />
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
