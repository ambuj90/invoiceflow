"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { loginSchema } from "@/lib/validation";
import { api, ClientError } from "@/lib/client/api";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/field";
import { PasswordField } from "@/components/ui/password-field";

type Values = z.input<typeof loginSchema>;

function safeNext(next: string | null) {
  return next && next.startsWith("/") && !next.startsWith("//") ? next : "/dashboard";
}

export function LoginForm({ demoEnabled }: { demoEnabled: boolean }) {
  const router = useRouter();
  const params = useSearchParams();
  const [formError, setFormError] = useState("");
  const [demoLoading, setDemoLoading] = useState(false);
  const { register, handleSubmit, formState } = useForm<Values>({ resolver: zodResolver(loginSchema) });

  const onSubmit = handleSubmit(async (values) => {
    setFormError("");
    try {
      await api("/api/auth/login", { body: values });
      router.replace(safeNext(params.get("next")));
      router.refresh();
    } catch (err) {
      setFormError(err instanceof ClientError ? err.message : "Couldn't sign in. Check your connection and try again.");
    }
  });

  async function tryDemo() {
    setDemoLoading(true);
    setFormError("");
    try {
      await api("/api/auth/demo", { method: "POST" });
      router.replace("/dashboard");
      router.refresh();
    } catch (err) {
      setFormError(err instanceof ClientError ? err.message : "Demo sign-in failed");
      setDemoLoading(false);
    }
  }

  return (
    <>
      <h1 className="text-[1.75rem] font-semibold">Sign in</h1>
      <p className="mt-1 mb-8 text-sm text-ink-soft">
        New to InvoiceFlow?{" "}
        <Link href="/register" className="font-semibold text-brand-600 hover:underline">
          Create an account
        </Link>
      </p>
      <form method="post" onSubmit={onSubmit} className="space-y-4" noValidate>
        {formError && (
          <p role="alert" className="rounded-field bg-late-soft px-3 py-2.5 text-sm text-late">
            {formError}
          </p>
        )}
        <TextField label="Email" type="email" autoComplete="email" error={formState.errors.email?.message} {...register("email")} />
        <div>
          <PasswordField label="Password" autoComplete="current-password" error={formState.errors.password?.message} {...register("password")} />
          <Link href="/forgot-password" className="mt-2 inline-block text-xs font-semibold text-brand-600 hover:underline">
            Forgot password?
          </Link>
        </div>
        <Button type="submit" className="w-full justify-center" size="lg" loading={formState.isSubmitting}>
          Sign in
        </Button>
      </form>
      {demoEnabled && (
        <div className="mt-6 rounded-panel border border-dashed border-line-strong p-4">
          <p className="text-sm font-semibold">Just looking around?</p>
          <p className="mt-0.5 text-xs text-ink-soft">Open a demo business with sample customers, invoices and payments.</p>
          <Button variant="secondary" size="sm" className="mt-3" onClick={tryDemo} loading={demoLoading}>
            Open the demo
          </Button>
        </div>
      )}
    </>
  );
}
