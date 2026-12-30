"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { passwordSchema } from "@/lib/validation";
import { api, ClientError } from "@/lib/client/api";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/field";
import { useUi } from "@/components/ui/toast";

const schema = z
  .object({ password: passwordSchema, confirm: z.string() })
  .refine((v) => v.password === v.confirm, { message: "Passwords don't match", path: ["confirm"] });
type Values = z.input<typeof schema>;

function ResetForm() {
  const token = useSearchParams().get("token") ?? "";
  const router = useRouter();
  const { toast } = useUi();
  const [formError, setFormError] = useState("");
  const { register, handleSubmit, formState } = useForm<Values>({ resolver: zodResolver(schema) });

  const onSubmit = handleSubmit(async ({ password }) => {
    setFormError("");
    try {
      await api("/api/auth/reset", { body: { token, password } });
      toast("Password updated. Sign in with your new password.");
      router.replace("/login");
    } catch (err) {
      setFormError(err instanceof ClientError ? err.message : "Couldn't reset the password. Try again.");
    }
  });

  if (!token) {
    return (
      <div>
        <h1 className="text-[1.75rem] font-semibold">This link is incomplete</h1>
        <p className="mt-2 text-sm text-ink-soft">Open the link from your email again, or request a new one.</p>
        <Link href="/forgot-password" className="mt-6 inline-block text-sm font-semibold text-brand-600 hover:underline">
          Request a new link
        </Link>
      </div>
    );
  }

  return (
    <>
      <h1 className="text-[1.75rem] font-semibold">Choose a new password</h1>
      <p className="mt-1 mb-8 text-sm text-ink-soft">You&apos;ll be signed out of every other device.</p>
      <form method="post" onSubmit={onSubmit} className="space-y-4" noValidate>
        {formError && (
          <p role="alert" className="rounded-field bg-late-soft px-3 py-2.5 text-sm text-late">
            {formError}{" "}
            <Link href="/forgot-password" className="font-semibold underline">
              Request a new link
            </Link>
          </p>
        )}
        <TextField label="New password" type="password" autoComplete="new-password" hint="At least 8 characters, with a letter and a number." error={formState.errors.password?.message} {...register("password")} />
        <TextField label="Confirm password" type="password" autoComplete="new-password" error={formState.errors.confirm?.message} {...register("confirm")} />
        <Button type="submit" className="w-full justify-center" size="lg" loading={formState.isSubmitting}>
          Update password
        </Button>
      </form>
    </>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense>
      <ResetForm />
    </Suspense>
  );
}
