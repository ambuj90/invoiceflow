"use client";

import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { MailCheck, MessageCircle } from "lucide-react";
import { forgotSchema } from "@/lib/validation";
import { api, ClientError } from "@/lib/client/api";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/field";
import { CONTACT_EMAIL } from "@/lib/site";
import { supportLink } from "@/lib/support";

type Values = z.input<typeof forgotSchema>;

export default function ForgotPasswordPage() {
  const [sent, setSent] = useState<{ devLink?: string; mailOff?: boolean } | null>(null);
  const [formError, setFormError] = useState("");
  const { register, handleSubmit, formState } = useForm<Values>({ resolver: zodResolver(forgotSchema) });

  const onSubmit = handleSubmit(async (values) => {
    setFormError("");
    try {
      setSent(await api<{ devLink?: string; mailOff?: boolean }>("/api/auth/forgot", { body: values }));
    } catch (err) {
      setFormError(err instanceof ClientError ? err.message : "Couldn't send the link. Try again.");
    }
  });

  if (sent?.mailOff) {
    return (
      <div>
        <h1 className="text-[1.75rem] font-semibold">Ask us to reset it</h1>
        <p className="mt-2 text-sm leading-relaxed text-ink-soft">
          We can&apos;t email reset links yet. Message us and we&apos;ll send you a link to set a new password.
        </p>
        {supportLink().whatsapp && (
          <a href={supportLink().href} target="_blank" rel="noopener noreferrer" className="mt-5 inline-flex h-11 items-center gap-2 rounded-field bg-brand-600 px-4 text-sm font-semibold text-white hover:bg-brand-700">
            <MessageCircle className="size-4" aria-hidden /> Ask on WhatsApp
          </a>
        )}
        <p className="mt-4 text-sm leading-relaxed text-ink-soft">
          Or write to{" "}
          <a href={`mailto:${CONTACT_EMAIL}?subject=InvoiceFlow%20password%20reset`} className="font-semibold text-brand-600 underline">
            {CONTACT_EMAIL}
          </a>{" "}
          from the email you sign in with.
        </p>
        <Link href="/login" className="mt-8 inline-block text-sm font-semibold text-brand-600 hover:underline">
          Back to sign in
        </Link>
      </div>
    );
  }

  if (sent) {
    return (
      <div>
        <MailCheck className="mb-4 size-10 text-brand-600" aria-hidden />
        <h1 className="text-[1.75rem] font-semibold">Check your inbox</h1>
        <p className="mt-2 text-sm leading-relaxed text-ink-soft">
          If that email has an account, a reset link is on its way. It works for 30 minutes.
        </p>
        {sent.devLink && (
          <p className="mt-4 rounded-field border border-dashed border-line-strong p-3 text-xs break-all text-ink-soft">
            Development mode, no email provider set up:{" "}
            <a href={sent.devLink} className="font-semibold text-brand-600 underline">
              open the reset link
            </a>
          </p>
        )}
        <Link href="/login" className="mt-8 inline-block text-sm font-semibold text-brand-600 hover:underline">
          Back to sign in
        </Link>
      </div>
    );
  }

  return (
    <>
      <h1 className="text-[1.75rem] font-semibold">Reset your password</h1>
      <p className="mt-1 mb-8 text-sm text-ink-soft">Enter the email you sign in with and we&apos;ll send you a reset link.</p>
      <form method="post" onSubmit={onSubmit} className="space-y-4" noValidate>
        {formError && (
          <p role="alert" className="rounded-field bg-late-soft px-3 py-2.5 text-sm text-late">
            {formError}
          </p>
        )}
        <TextField label="Email" type="email" autoComplete="email" error={formState.errors.email?.message} {...register("email")} />
        <Button type="submit" className="w-full justify-center" size="lg" loading={formState.isSubmitting}>
          Send reset link
        </Button>
      </form>
      <Link href="/login" className="mt-6 inline-block text-sm font-semibold text-brand-600 hover:underline">
        Back to sign in
      </Link>
    </>
  );
}
