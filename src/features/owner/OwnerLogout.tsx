"use client";

import { useRouter } from "next/navigation";
import { api } from "@/lib/client/api";

export function OwnerLogout() {
  const router = useRouter();
  return (
    <button
      onClick={async () => {
        await api("/api/owner", { method: "DELETE" });
        router.refresh();
      }}
      className="text-sm font-semibold text-ink-soft hover:text-ink"
    >
      बाहर निकलें
    </button>
  );
}
