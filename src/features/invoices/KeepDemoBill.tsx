"use client";

import useSWR from "swr";
import { api, fetcher } from "@/lib/client/api";
import { isOwnDemoBill, keepBill } from "@/lib/client/keep-bill";
import type { FullDocument, SessionUser } from "@/lib/client/types";
import { Button } from "@/components/ui/button";
import { isDemoEmail } from "@/lib/demo-email";

/** Shown to a demo visitor on a bill they made themselves. */
export function KeepDemoBill({ inv }: { inv: FullDocument }) {
  const { data } = useSWR<{ user: SessionUser }>("/api/auth/session", fetcher);
  if (!isDemoEmail(data?.user.email) || !isOwnDemoBill(inv.id)) return null;

  async function keep() {
    keepBill(inv);
    await api("/api/auth/logout", { method: "POST" });
    // A full load, so nothing of the demo business stays in memory.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.assign("/register");
  }

  return (
    <div className="mb-6 flex flex-col gap-3 rounded-panel border border-brand-200 bg-brand-50 p-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <p className="font-semibold text-brand-800">Want to keep this bill?</p>
        <p className="text-sm text-brand-700">Create a free account and it is saved there in your own business name.</p>
      </div>
      <Button onClick={keep} className="justify-center">
        Save it in my name
      </Button>
    </div>
  );
}
