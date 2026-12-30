"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { api, ClientError } from "@/lib/client/api";
import { Logo } from "@/components/brand/Logo";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/field";

export function OwnerLogin() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await api("/api/owner", { body: { key: String(new FormData(e.currentTarget).get("key") ?? "") } });
      router.refresh();
    } catch (err) {
      setError(err instanceof ClientError ? err.message : "फिर से कोशिश कीजिए");
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-sm flex-col justify-center px-5 py-10">
      <Logo />
      <h1 className="mt-8 text-2xl font-semibold">Users की list</h1>
      <form method="post" onSubmit={submit} className="mt-6 space-y-4">
        <TextField label="Owner key" name="key" type="password" autoComplete="current-password" hint="वही key जो Vercel में OWNER_KEY में रखी है।" error={error} required />
        <Button type="submit" className="w-full justify-center" size="lg" loading={busy}>
          खोलें
        </Button>
      </form>
    </main>
  );
}
